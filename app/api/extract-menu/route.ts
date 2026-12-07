import { verifyOwnerOrStaffToken } from '@/lib/verifiedFirebaseAuth';
import { NextRequest, NextResponse } from "next/server";
import { metric } from '@vercel/functions';
import { adminDb } from "@/lib/firebaseAdmin";
import { checkRateLimit, limitRequest } from "@/lib/rateLimit";
import { outletBlocked } from "@/lib/accountStatus";
import { staffSessionBlocked } from "@/lib/staffSession";
import { accessFor } from "@/lib/billingAccess";
import { DAILY_LIMIT, HOURLY_LIMIT, MAX_MODEL_CALLS, MENU_AI_BUDGET_MS, MENU_AI_CALL_TIMEOUT_MS, checkImagePayload, normaliseMenu } from "@/lib/menuExtractGuard";
import type { DecodedIdToken } from 'firebase-admin/auth';

export const runtime = "nodejs";
export const maxDuration = 60;

const GEMINI_MODELS = ["gemini-3.8-flash", "gemini-3.5-flash-lite", "gemini-3.5-flash", "gemini-flash-latest"];
const RETRYABLE_STATUS = new Set([429, 500, 502, 503, 504]);

const PROMPT = `You are an expert restaurant menu extraction AI.

First decide whether this image is actually a photo or scan of a food or drink menu: a menu
card, a price list, or a menu board of the kind a restaurant, cafe, cloud kitchen, bar or
bakery would hand to a customer or hang on a wall, with dish or drink names and prices. This
tool exists only to read menus — nothing else should ever be processed from it.

Set "is_menu_card" to false for anything that is not that: a person or selfie, an everyday
object, a landscape, a screenshot of something else, a different kind of document, a receipt,
packaging, or any image with no food/drink items and prices on it. When you set it to false,
return exactly {"is_menu_card": false, "reason": "<one short plain sentence saying what the
image actually shows, for example 'This looks like a photo of a person, not a menu.'>,
"categories": []} and nothing else — do not guess at menu items that are not really there.

Only when "is_menu_card" is true, extract ALL menu categories, item names, and prices from the
image EXACTLY as written, and return:
{
  "is_menu_card": true,
  "categories": [
    {
      "name": "CATEGORY NAME IN CAPS",
      "items": [
        {
          "name": "Exact Dish Name",
          "price": 229,
          "half_price": 129,
          "full_price": 229,
          "notes": "1 Person Rs.129 / 2 Persons Rs.229"
        }
      ]
    }
  ]
}

Rules when it is a menu:
- Extract EVERY item and category visible on the menu card. Do not omit any.
- If an item has two portion prices (1 Person / 2 Persons, Half / Full, Small / Large):
  half_price = the lower price as a number, full_price = the higher price as a number, price = the higher price, notes = the price text from the card.
- If an item has one price: price = that number, half_price = null, full_price = null.
- Prices are plain numbers without currency symbols.
- Category names are UPPERCASE. Item names are as written on the card.

Return ONLY a valid JSON object with no markdown and no extra text, in either case above.`;

function parseJsonSafely(rawText: string): any {
  let cleaned = rawText.replace(/```json/gi, "").replace(/```/g, "").trim();
  const firstBrace = cleaned.indexOf("{");
  const lastBrace = cleaned.lastIndexOf("}");
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    cleaned = cleaned.substring(firstBrace, lastBrace + 1);
  }
  cleaned = cleaned.replace(/,\s*([\}\]])/g, "$1");
  try {
    return JSON.parse(cleaned);
  } catch {
    return JSON.parse(cleaned.replace(/[\u0000-\u001F\u007F-\u009F]/g, ""));
  }
}

function geminiKeys(): string[] {
  const names = ["GEMINI_API_KEY", "GEMINI_API_KEY_1", "GEMINI_API_KEY_2", "GEMINI_API_KEY_3", "GEMINI_API_KEY_4", "GEMINI_API_KEY_5"];
  const keys = names.map((n) => process.env[n]?.trim()).filter((k): k is string => Boolean(k));
  return Array.from(new Set(keys));
}

async function callGemini(key: string, model: string, imageBase64: string, mimeType: string, timeoutMs: number) {
  const startedAt = performance.now();
  const recordMetrics = (outcome: string) => {
    metric('menu_ai.calls', 1, { outcome });
    metric('menu_ai.call_duration_ms', performance.now() - startedAt, { outcome });
  };

  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": key },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                { text: PROMPT },
                { inline_data: { mime_type: mimeType, data: imageBase64 } },
              ],
            },
          ],
          generationConfig: {
            temperature: 0.1,
            maxOutputTokens: 8192,
            responseMimeType: "application/json",
          },
        }),
        signal: AbortSignal.timeout(timeoutMs),
      }
    );
    const data = await res.json().catch(() => ({}));
    recordMetrics(res.ok ? 'success' : 'provider_error');
    return { ok: res.ok, status: res.status, data };
  } catch (error) {
    const timedOut = error instanceof Error && error.name === 'TimeoutError';
    recordMetrics(timedOut ? 'timeout' : 'network_error');
    return {
      ok: false,
      status: timedOut ? 504 : 502,
      data: { error: { message: timedOut ? 'Gemini request timed out.' : 'Could not reach Gemini.' } },
    };
  }
}

export async function POST(req: NextRequest) {
  // This calls a paid, server-held Gemini key on every request, so it is guarded in layers: a real sign-in, an active
  // outlet with a live plan, a limit per OUTLET (not per token: a fresh token used to be a fresh allowance), limits on what
  // may be uploaded, and a hard cap on how many AI calls one request can make.
  const authHeader = req.headers.get("authorization") || "";
  const idToken = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : "";
  if (!idToken) {
    return NextResponse.json({ success: false, error: "Sign in again to use the menu photo reader." }, { status: 401 });
  }
  let decoded: DecodedIdToken;
  try {
    decoded = await verifyOwnerOrStaffToken(idToken);
  } catch (err) {
    console.warn("Menu extraction auth notice:", err);
    return NextResponse.json({ success: false, error: "Your session has expired. Sign in again and try again." }, { status: 401 });
  }

  // Only the people who manage the menu: the owner, or a manager. Not a cashier, waiter or kitchen session.
  const ownerId: string = decoded.owner_id || decoded.uid;
  if (decoded.staff_id && !["owner", "manager"].includes(String(decoded.role))) {
    return NextResponse.json({ success: false, error: "Only the owner or a manager can read a menu photo." }, { status: 403 });
  }
  const staffGone = await staffSessionBlocked(decoded);
  if (staffGone) return staffGone;
  const blocked = await outletBlocked(ownerId);
  if (blocked) return blocked;

  const ownerSnap = await adminDb().collection("users").doc(ownerId).get();
  const owner = ownerSnap.data() || {};
  if (owner.is_super_admin !== true && accessFor(owner, new Date()).state === "locked") {
    return NextResponse.json({ success: false, error: "Your plan has ended, so the menu photo reader is paused. Renew from the Billing page." }, { status: 403 });
  }

  // An outlet's allowance, whichever device or token it comes from. The per-IP limit is only a second net.
  const ipLimited = await limitRequest(req, "extract_menu_ip", 30, 15 * 60_000);
  if (ipLimited) return ipLimited;
  for (const [bucket, max, windowMs] of [["extract_menu_hour", HOURLY_LIMIT, 60 * 60_000], ["extract_menu_day", DAILY_LIMIT, 24 * 60 * 60_000]] as const) {
    const r = await checkRateLimit(bucket, ownerId, max, windowMs);
    if (!r.ok) {
      return NextResponse.json(
        { success: false, error: "You have read a lot of menu photos. Please wait a little and try again." },
        { status: 429, headers: { "Retry-After": String(r.retryAfterSec) } },
      );
    }
  }

  try {
    const body = await req.json().catch(() => null);
    const payload = checkImagePayload(body?.imageBase64, body?.mimeType);
    if (!payload.ok) return NextResponse.json({ success: false, error: payload.error }, { status: payload.status });
    const { imageBase64, mimeType } = payload.value;

    const keys = geminiKeys();
    if (keys.length === 0) {
      return NextResponse.json(
        { success: false, error: "The menu AI is not configured. Add GEMINI_API_KEY in the server environment and redeploy." },
        { status: 500 }
      );
    }

    const attempts: string[] = [];
    let text = "";
    let calls = 0;
    let timedOut = false;
    const aiDeadline = Date.now() + MENU_AI_BUDGET_MS;

    outer: for (const key of keys) {
      for (const model of GEMINI_MODELS) {
        for (let attempt = 0; attempt < 2; attempt++) {
          // One request can never make more than MAX_MODEL_CALLS paid calls, whatever fails along the way.
          if (calls >= MAX_MODEL_CALLS) break outer;
          const remainingMs = aiDeadline - Date.now();
          if (remainingMs <= 0) break outer;
          calls++;
          const r = await callGemini(key, model, imageBase64, mimeType, Math.min(MENU_AI_CALL_TIMEOUT_MS, remainingMs));
          const candidateText: string | undefined = r.data?.candidates?.[0]?.content?.parts?.[0]?.text;
          if (r.ok && candidateText) {
            text = candidateText;
            break outer;
          }
          const message: string = r.data?.error?.message || `HTTP ${r.status}`;
          attempts.push(`key#${keys.indexOf(key) + 1} ${model}: ${message.slice(0, 160)}`);
          if (r.status === 504) timedOut = true;
          if (!RETRYABLE_STATUS.has(r.status)) break;
          const retryDelayMs = 800 * (attempt + 1);
          if (Date.now() + retryDelayMs >= aiDeadline) break outer;
          await new Promise((res) => setTimeout(res, retryDelayMs));
        }
      }
    }

    if (!text) {
      console.warn("Menu extraction failed:", attempts);
      return NextResponse.json(
        {
          success: false,
          error: timedOut
            ? "Menu reading took too long. Please try again with a clearer or smaller photo."
            : "The menu AI could not read this photo right now. Please try again in a minute.",
        },
        { status: timedOut ? 504 : 502 }
      );
    }

    let parsed: any;
    try {
      parsed = parseJsonSafely(text);
    } catch {
      return NextResponse.json(
        { success: false, error: "The menu was read, but the result could not be understood. Try a clearer, straight-on photo." },
        { status: 422 }
      );
    }

    // The model classifies the photo before it ever tries to extract dishes from it. This is
    // not just "no dishes found" — it is "this is not a menu at all", so the app can show a
    // dedicated screen instead of a generic toast, and never invent menu items from a photo of
    // something unrelated (or inappropriate) that someone uploaded.
    if (parsed?.is_menu_card === false) {
      return NextResponse.json(
        {
          success: false,
          invalid_menu: true,
          error: "This doesn't look like a food menu. Please upload a clear photo of your restaurant's own menu card, price list, or menu board.",
          reason: typeof parsed?.reason === "string" ? parsed.reason.slice(0, 200) : undefined,
        },
        { status: 422 }
      );
    }

    const menu = normaliseMenu(parsed);

    if (menu.categories.length === 0) {
      return NextResponse.json(
        { success: false, error: "No dishes with prices were found in this photo. Use a brighter, straight-on photo of the menu card." },
        { status: 422 }
      );
    }

    return NextResponse.json({ success: true, data: menu });
  } catch (error: unknown) {
    console.error("Menu extraction route error:", error);
    return NextResponse.json({ success: false, error: "Menu extraction failed unexpectedly. Please try again." }, { status: 500 });
  }
}
