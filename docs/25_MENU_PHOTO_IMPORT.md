# 25. Menu Photo Import

## What it does

The owner photographs a menu card. The photo is sent to Google Gemini, which returns the categories, dishes and prices. The owner reviews them and saves them to the outlet's menu, which syncs to the cloud.

## Where it lives

- Server route: [app/api/extract-menu/route.ts](../app/api/extract-menu/route.ts)
- Browser helper: [lib/extractMenu.ts](../lib/extractMenu.ts) (resizes the photo, calls the route, shows errors)
- Menu screens: `app/menu-dashboard/`
- Saving: `bulkSaveExtractedItems` in [lib/store.tsx](../lib/store.tsx)

## How the server chooses a model

- Keys are read from `GEMINI_API_KEY`, then `GEMINI_API_KEY_1` to `GEMINI_API_KEY_5`. Duplicates are removed.
- Models are tried in order: `gemini-3.8-flash`, `gemini-3.5-flash-lite`, `gemini-3.5-flash`, `gemini-flash-latest`. Google retires models over time; when every photo fails with the same model error, check the names against the live model list and update `GEMINI_MODELS` in `app/api/extract-menu/route.ts`.
- Each model is tried twice on temporary errors (429, 500, 502, 503, 504) with a short wait.
- Output is requested as JSON.
- Returned prices are normalised; items without a name or price are dropped; categories with no items are dropped.

## Error messages the owner can see

- No photo received.
- Menu AI not configured (no key on the server).
- Photo could not be read right now (try again later).
- Result could not be understood (try a clearer photo).
- No dishes with prices found (use a brighter, straight-on photo).

## How to use

1. Menu Dashboard → Upload → choose or take a photo of the card.
2. Wait for the progress screen.
3. Review every category and dish. Edit names and prices. Remove anything wrong.
4. Choose **Append** to add to the selected menu card, or **Replace** to replace only that card. Other cards and their items are kept.
5. Save. Items sync to the cloud and appear on the POS, the QR menu and the online ordering page.

## Setup

- Add `GEMINI_API_KEY` (and optionally `_1` to `_5`) in the server environment, for example in Vercel's project settings. `.env` is not deployed.
- Gemini keys starting with `AQ.` are accepted as well as those starting with `AIza`.

## Limits

- Accuracy depends on the photo. Handwritten or very small menus may need manual correction.
- HEIC/HEIF photos are converted to JPEG in the browser before upload.
- Gemini requests are limited to 15 seconds each and a 42-second total AI budget, so a stalled provider call returns a readable retry message before the route limit.
- The 2.5 Flash models stopped being available to new keys, which made every photo fail until the model list was updated. The server log names the failing model.
- The browser's Tesseract text reader has been removed from the flow, because its output was unreliable.
