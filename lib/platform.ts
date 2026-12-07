import { db, doc, setDoc, collection, addDoc } from '@/lib/firebase';

export const PRESENCE_WINDOW_MS = 5 * 60 * 1000;

export async function logAdminAction(
  actor: { uid: string; email?: string | null },
  action: string,
  target: { uid?: string; name?: string },
  detail?: string
) {
  try {
    await addDoc(collection(db, 'admin_audit'), {
      actor_uid: actor.uid,
      actor_email: actor.email || '',
      action,
      target_uid: target.uid || '',
      target_name: target.name || '',
      detail: detail || '',
      at: new Date().toISOString(),
    });
  } catch (e) {
    console.warn('Audit log write failed:', e);
  }
}

export async function sendHeartbeat(uid: string) {
  try {
    await setDoc(doc(db, 'users', uid), { last_active_at: new Date().toISOString() }, { merge: true });
  } catch (e) {
    console.warn('Heartbeat failed:', e);
  }
}

