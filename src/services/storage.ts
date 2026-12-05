import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  setDoc,
} from 'firebase/firestore';
import { getFirebaseDb } from '../lib/firebase';
import { createSeedDatabase } from '../data/seedData';
import type { AppDatabase } from '../types';

const LOCAL_STORAGE_KEY = 'learn_table_db_v1';

export type CollectionKey = keyof AppDatabase;

const COLLECTION_KEYS: CollectionKey[] = [
  'schools',
  'departments',
  'terms',
  'teachers',
  'rooms',
  'studentGroups',
  'subjects',
  'courseOfferings',
  'timetables',
];

export interface SyncStatus {
  mode: 'firebase' | 'local';
  message: string;
}

export function loadLocalDatabase(): AppDatabase | null {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as AppDatabase;
  } catch {
    return null;
  }
}

export function saveLocalDatabase(db: AppDatabase): void {
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(db));
  } catch (err) {
    console.error('Failed to save to localStorage:', err);
  }
}

export async function loadDatabase(): Promise<{ data: AppDatabase; status: SyncStatus }> {
  const firestore = getFirebaseDb();
  if (firestore) {
    try {
      const partial: Partial<AppDatabase> = {};
      let hasAnyDocs = false;

      await Promise.all(
        COLLECTION_KEYS.map(async (key) => {
          const snap = await getDocs(collection(firestore, key));
          const items = snap.docs.map((d) => d.data() as never);
          if (items.length > 0) hasAnyDocs = true;
          partial[key] = items as never;
        })
      );

      if (hasAnyDocs) {
        const seed = createSeedDatabase();
        const merged: AppDatabase = {
          schools: partial.schools?.length ? partial.schools : seed.schools,
          departments: partial.departments?.length ? partial.departments : seed.departments,
          terms: partial.terms?.length ? partial.terms : seed.terms,
          teachers: partial.teachers ?? [],
          rooms: partial.rooms ?? [],
          studentGroups: partial.studentGroups ?? [],
          subjects: partial.subjects ?? [],
          courseOfferings: partial.courseOfferings ?? [],
          timetables: partial.timetables ?? [],
        };
        saveLocalDatabase(merged);
        return {
          data: merged,
          status: { mode: 'firebase', message: 'เชื่อมต่อ Cloud Firestore สำเร็จ' },
        };
      }

      // First-time seed into Firestore
      const seed = createSeedDatabase();
      await seedAllToFirestore(seed);
      saveLocalDatabase(seed);
      return {
        data: seed,
        status: { mode: 'firebase', message: 'นำเข้าข้อมูลตั้งต้นสู่ Firestore สำเร็จ' },
      };
    } catch (err) {
      console.warn('Firestore unavailable, falling back to localStorage:', err);
      const local = loadLocalDatabase() || createSeedDatabase();
      saveLocalDatabase(local);
      return {
        data: local,
        status: {
          mode: 'local',
          message: 'โหมดออฟไลน์/LocalStorage (ตรวจสอบสิทธิ์ Firestore Rules หากต้องการซิงค์คลาวด์)',
        },
      };
    }
  }

  const local = loadLocalDatabase() || createSeedDatabase();
  saveLocalDatabase(local);
  return {
    data: local,
    status: { mode: 'local', message: 'โหมด LocalStorage' },
  };
}

function stripUndefined<T>(obj: T): T {
  return JSON.parse(JSON.stringify(obj)) as T;
}

export async function upsertItem<K extends CollectionKey>(
  key: K,
  item: AppDatabase[K][number]
): Promise<boolean> {
  const firestore = getFirebaseDb();
  if (!firestore) return false;
  try {
    await setDoc(doc(firestore, key, item.id), stripUndefined(item));
    return true;
  } catch (err) {
    console.warn(`Firestore upsert failed (${key}/${item.id}):`, err);
    return false;
  }
}

export async function removeItem<K extends CollectionKey>(
  key: K,
  id: string
): Promise<boolean> {
  const firestore = getFirebaseDb();
  if (!firestore) return false;
  try {
    await deleteDoc(doc(firestore, key, id));
    return true;
  } catch (err) {
    console.warn(`Firestore delete failed (${key}/${id}):`, err);
    return false;
  }
}

export async function seedAllToFirestore(seed: AppDatabase): Promise<boolean> {
  const firestore = getFirebaseDb();
  if (!firestore) return false;
  try {
    for (const key of COLLECTION_KEYS) {
      const list = seed[key];
      await Promise.all(
        list.map((item) => setDoc(doc(firestore, key, item.id), stripUndefined(item)))
      );
    }
    return true;
  } catch (err) {
    console.warn('Firestore seed failed:', err);
    return false;
  }
}
