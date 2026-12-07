// End-to-end check of the staff routes against the Firebase emulators (Firestore + Auth). Skipped in a normal
// `npm test`; it runs only when the emulators are up. To run it:
//   npm run test:emulators
import { describe, it, expect, beforeAll, vi } from 'vitest';
import { createHash } from 'crypto';
import { NextRequest } from 'next/server';
import { initializeApp, getApps } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';

const emulated = !!process.env.FIRESTORE_EMULATOR_HOST && !!process.env.FIREBASE_AUTH_EMULATOR_HOST;

function app() {
  return getApps()[0] ?? initializeApp({ projectId: 'demo-vyapar' });
}
vi.mock('@/lib/firebaseAdmin', () => ({
  adminAuth: () => getAuth(app()),
  adminDb: () => getFirestore(app()),
}));

const OWNER = 'ownerX';
const OTHER = 'ownerY';

async function idTokenFor(uid: string, claims?: Record<string, unknown>): Promise<string> {
  const custom = await getAuth(app()).createCustomToken(uid, claims);
  const res = await fetch(`http://${process.env.FIREBASE_AUTH_EMULATOR_HOST}/identitytoolkit.googleapis.com/v1/accounts:signInWithCustomToken?key=fake`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token: custom, returnSecureToken: true }),
  });
  return (await res.json()).idToken;
}

function post(url: string, body: unknown, token?: string, ip = '10.0.0.1') {
  return new NextRequest(`http://localhost${url}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-forwarded-for': ip, ...(token ? { authorization: `Bearer ${token}` } : {}) },
    body: JSON.stringify(body),
  });
}

describe.skipIf(!emulated)('staff routes (emulators)', () => {
  let ownerToken = '';
  let manage: (req: NextRequest) => Promise<Response>;
  let login: (req: NextRequest) => Promise<Response>;
  let verifyPinRoute: (req: NextRequest) => Promise<Response>;
  let staffSessionBlocked: (d: any) => Promise<Response | null>;
  const db = () => getFirestore(app());

  const call = async (body: Record<string, unknown>, token = ownerToken) => {
    const r = await manage(post('/api/staff/manage', body, token));
    return { status: r.status, json: await r.json() };
  };
  const signIn = async (code: string, pin: string, ip = '10.0.0.2') => {
    const r = await login(post('/api/staff-login', { code, pin }, undefined, ip));
    return { status: r.status, json: await r.json() };
  };

  beforeAll(async () => {
    manage = (await import('@/app/api/staff/manage/route')).POST;
    login = (await import('@/app/api/staff-login/route')).POST;
    verifyPinRoute = (await import('@/app/api/staff/verify-pin/route')).POST;
    staffSessionBlocked = (await import('@/lib/staffSession')).staffSessionBlocked as any;
    await db().collection('users').doc(OWNER).set({ uid: OWNER, restaurant_name: 'X' });
    await db().collection('users').doc(OTHER).set({ uid: OTHER, restaurant_name: 'Y' });
    ownerToken = await idTokenFor(OWNER);
  });

  it('creates staff with the PIN and link kept off the staff record', async () => {
    const r = await call({ action: 'create', name: 'Asha', role: 'cashier', phone: '9876543210', pin: '4321' });
    expect(r.status).toBe(200);
    const id = r.json.id as string;
    const staff = (await db().collection('staff').doc(id).get()).data()!;
    expect(staff).toMatchObject({ owner_id: OWNER, name: 'Asha', role: 'cashier', active: true, phone: '9876543210' });
    expect(staff.pin_hash).toBeUndefined();
    expect(staff.login_code).toBeUndefined();
    const pin = (await db().collection('staff_pins').doc(id).get()).data()!;
    expect(pin.owner_id).toBe(OWNER);
    expect(pin.pin).toMatch(/^s1\$/);
    const link = (await db().collection('staff_links').doc(id).get()).data()!;
    expect(link.login_code).toMatch(/^[a-z0-9]{24}$/);
  });

  it('lets that person sign in with the right PIN and refuses the wrong one', async () => {
    const created = await call({ action: 'create', name: 'Ravi', role: 'manager', pin: '2468' });
    const id = created.json.id as string;
    const code = (await db().collection('staff_links').doc(id).get()).data()!.login_code as string;
    const bad = await signIn(code, '1111', '10.0.1.1');
    expect(bad.status).toBe(401);
    const good = await signIn(code, '2468', '10.0.1.2');
    expect(good.status).toBe(200);
    expect(good.json.role).toBe('manager');
    expect(typeof good.json.token).toBe('string');
  });

  it('locks sign-in after three wrong PINs, even for the right PIN while locked', async () => {
    const created = await call({ action: 'create', name: 'Lock Me', role: 'cashier', pin: '1357' });
    const id = created.json.id as string;
    const code = (await db().collection('staff_links').doc(id).get()).data()!.login_code as string;
    // Different IPs, so only the per-person lockout can stop this.
    expect((await signIn(code, '0000', '10.0.2.1')).status).toBe(401);
    expect((await signIn(code, '0001', '10.0.2.2')).status).toBe(401);
    expect((await signIn(code, '0002', '10.0.2.3')).status).toBe(423);
    const whileLocked = await signIn(code, '1357', '10.0.2.4');
    expect(whileLocked.status).toBe(423);
    // The sign-in lockout does not lock the same person's manager approvals.
    expect((await db().collection('pin_lockouts').doc(id).get()).exists).toBe(false);
  });

  it('only accepts the owner own session, and only for that owner staff', async () => {
    const created = await call({ action: 'create', name: 'Mine', role: 'cashier', pin: '9999' });
    const id = created.json.id as string;

    const staffToken = await idTokenFor(`staff_${id}`, { owner_id: OWNER, role: 'manager', staff_id: id, name: 'Mine' });
    expect((await call({ action: 'create', name: 'Evil', role: 'owner', pin: '1234' }, staffToken)).status).toBe(403);
    expect((await call({ action: 'set-pin', id, pin: '0000' }, staffToken)).status).toBe(403);

    const otherToken = await idTokenFor(OTHER);
    expect((await call({ action: 'set-pin', id, pin: '0000' }, otherToken)).status).toBe(404);
    expect((await call({ action: 'remove', id }, otherToken)).status).toBe(404);
    expect((await db().collection('staff').doc(id).get()).exists).toBe(true);

    expect((await manage(post('/api/staff/manage', { action: 'create' }))).status).toBe(401);
  });

  it('validates what it is given', async () => {
    expect((await call({ action: 'create', name: '', role: 'cashier', pin: '1234' })).status).toBe(400);
    expect((await call({ action: 'create', name: 'A', role: 'superuser', pin: '1234' })).status).toBe(400);
    expect((await call({ action: 'create', name: 'A', role: 'cashier', pin: '12' })).status).toBe(400);
    expect((await call({ action: 'create', name: 'A', role: 'cashier', pin: '1234', phone: '123' })).status).toBe(400);
    expect((await call({ action: 'nope' })).status).toBe(400);
  });

  it('changes a PIN, which clears a lockout and works at once', async () => {
    const created = await call({ action: 'create', name: 'Reset', role: 'cashier', pin: '1212' });
    const id = created.json.id as string;
    const code = (await db().collection('staff_links').doc(id).get()).data()!.login_code as string;
    await signIn(code, '0000', '10.0.3.1');
    await signIn(code, '0001', '10.0.3.2');
    expect((await signIn(code, '0002', '10.0.3.3')).status).toBe(423);
    expect((await call({ action: 'set-pin', id, pin: '3434' })).status).toBe(200);
    expect((await signIn(code, '1212', '10.0.3.4')).status).toBe(401); // old PIN no longer works
    expect((await signIn(code, '3434', '10.0.3.5')).status).toBe(200);
  });

  it('a new login link stops the old one', async () => {
    const created = await call({ action: 'create', name: 'Link', role: 'waiter', pin: '5656' });
    const id = created.json.id as string;
    const oldCode = (await db().collection('staff_links').doc(id).get()).data()!.login_code as string;
    expect((await call({ action: 'new-link', id })).status).toBe(200);
    const newCode = (await db().collection('staff_links').doc(id).get()).data()!.login_code as string;
    expect(newCode).not.toBe(oldCode);
    expect((await signIn(oldCode, '5656', '10.0.4.1')).status).toBe(404);
    expect((await signIn(newCode, '5656', '10.0.4.2')).status).toBe(200);
  });

  it('pausing or demoting someone ends their access at once, and removing deletes everything', async () => {
    const created = await call({ action: 'create', name: 'Gone', role: 'manager', pin: '7878' });
    const id = created.json.id as string;
    const code = (await db().collection('staff_links').doc(id).get()).data()!.login_code as string;
    const session = await signIn(code, '7878', '10.0.5.1');
    expect(session.status).toBe(200);

    // The ID token the staff browser holds.
    const claims = { owner_id: OWNER, role: 'manager', staff_id: id, name: 'Gone' };
    const decoded = await getAuth(app()).verifyIdToken(await idTokenFor(`staff_${id}`, claims));
    expect(await staffSessionBlocked(decoded)).toBeNull();

    // Demoted: the token still says manager, the record says cashier.
    expect((await call({ action: 'update', id, name: 'Gone', role: 'cashier', phone: '' })).status).toBe(200);
    expect((await staffSessionBlocked(decoded))!.status).toBe(403);
    // Put back, then paused.
    await call({ action: 'update', id, name: 'Gone', role: 'manager', phone: '' });
    expect(await staffSessionBlocked(decoded)).toBeNull();
    const before = (await getAuth(app()).getUser(`staff_${id}`)).tokensValidAfterTime;
    await new Promise((r) => setTimeout(r, 1100));
    expect((await call({ action: 'set-active', id, active: false })).status).toBe(200);
    expect((await staffSessionBlocked(decoded))!.status).toBe(403);
    expect((await getAuth(app()).getUser(`staff_${id}`)).tokensValidAfterTime).not.toBe(before);
    expect((await signIn(code, '7878', '10.0.5.2')).status).toBe(403);

    expect((await call({ action: 'remove', id })).status).toBe(200);
    for (const c of ['staff', 'staff_pins', 'staff_links']) expect((await db().collection(c).doc(id).get()).exists).toBe(false);
    expect((await signIn(code, '7878', '10.0.5.3')).status).toBe(404);
    expect((await staffSessionBlocked(decoded))!.status).toBe(403);
  });

  it('keeps the owner own session working through staffSessionBlocked', async () => {
    const decoded = await getAuth(app()).verifyIdToken(ownerToken);
    expect(await staffSessionBlocked(decoded)).toBeNull();
  });

  it('keeps existing staff working (old sha256 PIN, code on the staff record), then upgrades and migrates them', async () => {
    const legacyId = 'staff-legacy-1';
    const legacyCode = 'legacycode0123456789abcd';
    await db().collection('staff').doc(legacyId).set({
      owner_id: OWNER, name: 'Old Timer', role: 'cashier', active: true,
      pin_hash: createHash('sha256').update(`${OWNER}:4321`).digest('hex'),
      login_code: legacyCode,
    });
    // Wrong PIN refused, right PIN accepted, with no migration yet.
    expect((await signIn(legacyCode, '0000', '10.0.6.1')).status).toBe(401);
    expect((await signIn(legacyCode, '4321', '10.0.6.2')).status).toBe(200);
    // The right PIN upgraded the hash and removed it from the staff record.
    const pin = (await db().collection('staff_pins').doc(legacyId).get()).data()!;
    expect(pin.pin).toMatch(/^s1\$/);
    expect((await db().collection('staff').doc(legacyId).get()).data()!.pin_hash).toBeUndefined();
    // Still signs in with the upgraded hash.
    expect((await signIn(legacyCode, '4321', '10.0.6.3')).status).toBe(200);

    // Migration moves the login code that was still on the record.
    const r = await call({ action: 'migrate' });
    expect(r.status).toBe(200);
    expect(r.json.moved).toBeGreaterThanOrEqual(1);
    const after = (await db().collection('staff').doc(legacyId).get()).data()!;
    expect(after.login_code).toBeUndefined();
    expect((await db().collection('staff_links').doc(legacyId).get()).data()!.login_code).toBe(legacyCode);
    expect((await signIn(legacyCode, '4321', '10.0.6.4')).status).toBe(200);
    // Running it again changes nothing.
    expect((await call({ action: 'migrate' })).json.moved).toBe(0);
  });

  it('migrates a record that still has both fields, without overwriting a PIN already set the new way', async () => {
    const id = 'staff-legacy-2';
    await db().collection('staff').doc(id).set({
      owner_id: OWNER, name: 'Both', role: 'waiter', active: true,
      pin_hash: createHash('sha256').update(`${OWNER}:1111`).digest('hex'), login_code: 'bothcode0123456789abcdef',
    });
    await db().collection('staff_pins').doc(id).set({ owner_id: OWNER, pin: 'KEEP-ME' });
    expect((await call({ action: 'migrate' })).status).toBe(200);
    expect((await db().collection('staff_pins').doc(id).get()).data()!.pin).toBe('KEEP-ME');
    expect((await db().collection('staff').doc(id).get()).data()!.pin_hash).toBeUndefined();
  });

  it('checks a PIN for the owner device lock screen, with its own lockout', async () => {
    const created = await call({ action: 'create', name: 'Desk', role: 'cashier', pin: '6060' });
    const id = created.json.id as string;
    const check = async (pin: string) => {
      const r = await verifyPinRoute(post('/api/staff/verify-pin', { staff_id: id, pin }, ownerToken));
      return { status: r.status, json: await r.json() };
    };
    expect((await check('0000')).status).toBe(401);
    const ok = await check('6060');
    expect(ok.status).toBe(200);
    expect(ok.json.staff).toMatchObject({ id, role: 'cashier' });
    // Three wrong PINs here lock only this screen.
    await check('1111'); await check('2222');
    expect((await check('3333')).status).toBe(423);
    expect((await db().collection('pin_lockouts').doc(id).get()).exists).toBe(false);
    // A staff token is refused: this is for the owner's device.
    const staffToken = await idTokenFor(`staff_${id}`, { owner_id: OWNER, role: 'cashier', staff_id: id, name: 'Desk' });
    expect((await verifyPinRoute(post('/api/staff/verify-pin', { staff_id: id, pin: '6060' }, staffToken))).status).toBe(403);
  });
});
