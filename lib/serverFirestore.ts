// Server-side database calls with the same shape the table routes already use (doc, getDoc, setDoc,
// updateDoc, runTransaction). They run with the server's database access, not a browser's, so the
// table routes work for guests while the database rules stay strict for everyone else.
// Each route checks the guest's token itself before it writes.
import type { DocumentReference, Transaction, DocumentData, SetOptions } from 'firebase-admin/firestore';
import { adminDb } from '@/lib/firebaseAdmin';

export const db = {} as const;

// The server SDK rejects undefined values; the browser SDK ignored them. Drop them the same way.
function clean<T>(v: T): T {
  if (Array.isArray(v)) return v.map(clean) as unknown as T;
  if (v && typeof v === 'object' && Object.getPrototypeOf(v) === Object.prototype) {
    return Object.fromEntries(
      Object.entries(v as Record<string, unknown>)
        .filter(([, x]) => x !== undefined)
        .map(([k, x]) => [k, clean(x)]),
    ) as T;
  }
  return v;
}

export interface RefLike {
  readonly col: string;
  readonly id: string;
  readonly _ref: DocumentReference;
}

export interface SnapLike {
  exists: () => boolean;
  data: () => DocumentData;
  id: string;
}

const wrapSnap = (s: { exists: boolean; data: () => DocumentData | undefined; id: string }): SnapLike => ({
  exists: () => s.exists,
  data: () => (s.data() ?? {}) as DocumentData,
  id: s.id,
});

export function doc(_db: unknown, collection: string, id?: string): RefLike {
  const ref = id ? adminDb().collection(collection).doc(id) : adminDb().collection(collection).doc();
  return { col: collection, id: ref.id, _ref: ref };
}

export async function getDoc(ref: RefLike): Promise<SnapLike> {
  return wrapSnap(await ref._ref.get());
}

export async function setDoc(ref: RefLike, data: DocumentData, options?: SetOptions): Promise<void> {
  if (options) await ref._ref.set(clean(data), options);
  else await ref._ref.set(clean(data));
}

export async function updateDoc(ref: RefLike, data: DocumentData): Promise<void> {
  await ref._ref.update(clean(data));
}

export interface TxLike {
  get: (ref: RefLike) => Promise<SnapLike>;
  set: (ref: RefLike, data: DocumentData) => void;
  update: (ref: RefLike, data: DocumentData) => void;
}

export function runTransaction<T>(_db: unknown, fn: (tx: TxLike) => Promise<T>): Promise<T> {
  return adminDb().runTransaction((tx: Transaction) => {
    const wrapped: TxLike = {
      get: async (ref) => wrapSnap(await tx.get(ref._ref)),
      set: (ref, data) => {
        tx.set(ref._ref, clean(data));
      },
      update: (ref, data) => {
        tx.update(ref._ref, clean(data));
      },
    };
    return fn(wrapped);
  });
}
