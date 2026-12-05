import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { createSeedDatabase } from '../data/seedData';
import {
  type CollectionKey,
  loadDatabase,
  removeItem,
  saveLocalDatabase,
  seedAllToFirestore,
  type SyncStatus,
  upsertItem,
} from '../services/storage';
import type { AppDatabase, Term, Timetable } from '../types';

interface AppContextValue {
  db: AppDatabase;
  loading: boolean;
  syncStatus: SyncStatus;
  activeTerm: Term;
  upsertRecord: <K extends CollectionKey>(key: K, item: AppDatabase[K][number]) => Promise<void>;
  deleteRecord: <K extends CollectionKey>(key: K, id: string) => Promise<void>;
  setActiveTerm: (termId: string) => Promise<void>;
  saveTimetable: (timetable: Timetable) => Promise<void>;
  resetToSeedData: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [db, setDb] = useState<AppDatabase>(() => createSeedDatabase());
  const [loading, setLoading] = useState(true);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>({
    mode: 'local',
    message: 'กำลังเชื่อมต่อฐานข้อมูล...',
  });

  useEffect(() => {
    let mounted = true;
    loadDatabase().then(({ data, status }) => {
      if (!mounted) return;
      setDb(data);
      setSyncStatus(status);
      setLoading(false);
    });
    return () => {
      mounted = false;
    };
  }, []);

  const upsertRecord = useCallback(
    async <K extends CollectionKey>(key: K, item: AppDatabase[K][number]) => {
      setDb((prev) => {
        const list = prev[key] as AppDatabase[K];
        const exists = list.some((x) => x.id === item.id);
        const updatedList = exists
          ? list.map((x) => (x.id === item.id ? item : x))
          : [...list, item];
        const next = { ...prev, [key]: updatedList } as AppDatabase;
        saveLocalDatabase(next);
        return next;
      });
      const ok = await upsertItem(key, item);
      if (ok) {
        setSyncStatus({ mode: 'firebase', message: 'ซิงค์ข้อมูลกับ Cloud Firestore แล้ว' });
      }
    },
    []
  );

  const deleteRecord = useCallback(async <K extends CollectionKey>(key: K, id: string) => {
    setDb((prev) => {
      const list = prev[key] as AppDatabase[K];
      const updatedList = list.filter((x) => x.id !== id);
      const next = { ...prev, [key]: updatedList } as AppDatabase;
      saveLocalDatabase(next);
      return next;
    });
    await removeItem(key, id);
  }, []);

  const setActiveTerm = useCallback(
    async (termId: string) => {
      let updatedTerms: Term[] = [];
      setDb((prev) => {
        updatedTerms = prev.terms.map((t) => ({
          ...t,
          isActive: t.id === termId,
        }));
        const next = { ...prev, terms: updatedTerms };
        saveLocalDatabase(next);
        return next;
      });
      await Promise.all(updatedTerms.map((t) => upsertItem('terms', t)));
    },
    []
  );

  const saveTimetable = useCallback(
    async (timetable: Timetable) => {
      await upsertRecord('timetables', timetable);
    },
    [upsertRecord]
  );

  const resetToSeedData = useCallback(async () => {
    const seed = createSeedDatabase();
    setDb(seed);
    saveLocalDatabase(seed);
    const ok = await seedAllToFirestore(seed);
    if (ok) {
      setSyncStatus({ mode: 'firebase', message: 'รีเซ็ตและซิงค์ข้อมูลตั้งต้นสู่ Firestore สำเร็จ' });
    } else {
      setSyncStatus({ mode: 'local', message: 'รีเซ็ตข้อมูลตั้งต้นใน LocalStorage สำเร็จ' });
    }
  }, []);

  const activeTerm =
    db.terms.find((t) => t.isActive) ||
    db.terms[0] || {
      id: 'term-2569-2',
      semester: 2,
      academicYear: '2569',
      isActive: true,
    };

  return (
    <AppContext.Provider
      value={{
        db,
        loading,
        syncStatus,
        activeTerm,
        upsertRecord,
        deleteRecord,
        setActiveTerm,
        saveTimetable,
        resetToSeedData,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
