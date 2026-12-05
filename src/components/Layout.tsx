import React from 'react';
import {
  BookOpen,
  CalendarCog,
  Cloud,
  Database,
  HardDrive,
  LayoutDashboard,
  Printer,
  RefreshCw,
  TableProperties,
} from 'lucide-react';
import { useApp } from '../context/AppContext';

export type NavTab =
  | 'dashboard'
  | 'master-data'
  | 'offerings'
  | 'scheduler'
  | 'print-view';

interface LayoutProps {
  activeTab: NavTab;
  onChangeTab: (tab: NavTab) => void;
  children: React.ReactNode;
}

const NAV_ITEMS: { id: NavTab; label: string; icon: React.ReactNode }[] = [
  { id: 'dashboard', label: 'ภาพรวม & ภาระงาน', icon: <LayoutDashboard className="w-5 h-5" /> },
  { id: 'master-data', label: 'ข้อมูลพื้นฐาน (CRUD)', icon: <Database className="w-5 h-5" /> },
  { id: 'offerings', label: 'กำหนดวิชาสอน', icon: <BookOpen className="w-5 h-5" /> },
  { id: 'scheduler', label: 'จัดตารางสอนอัตโนมัติ', icon: <CalendarCog className="w-5 h-5" /> },
  { id: 'print-view', label: 'ดูตาราง & พิมพ์ A4', icon: <Printer className="w-5 h-5" /> },
];

export const Layout: React.FC<LayoutProps> = ({ activeTab, onChangeTab, children }) => {
  const { db, activeTerm, syncStatus, resetToSeedData } = useApp();
  const school = db.schools[0];
  const dept = db.departments[0];

  const handleReset = async () => {
    if (
      window.confirm(
        'ต้องการนำเข้า/รีเซ็ตข้อมูลตั้งต้นจากไฟล์ Excel (วิทยาลัยเทคนิคระยอง) ใหม่ทั้งหมดหรือไม่?'
      )
    ) {
      await resetToSeedData();
    }
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-slate-50">
      {/* Sidebar */}
      <aside className="no-print w-full lg:w-68 bg-slate-900 text-slate-100 flex flex-col shrink-0">
        <div className="p-5 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-600 flex items-center justify-center shadow-lg shadow-indigo-600/30">
              <TableProperties className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="font-bold text-base leading-tight">Learn-Table</h1>
              <p className="text-xs text-slate-400">ระบบจัดตารางสอนอัจฉริยะ</p>
            </div>
          </div>
          <div className="mt-4 p-3 rounded-lg bg-slate-800/70 border border-slate-700/60 text-xs space-y-1">
            <div className="font-semibold text-indigo-300 truncate">
              {school?.name || 'วิทยาลัยเทคนิคระยอง'}
            </div>
            <div className="text-slate-300 truncate">
              แผนก: {dept ? `${dept.code} ${dept.name}` : 'เทคโนโลยีสารสนเทศฯ'}
            </div>
            <div className="text-emerald-400 font-medium">
              ภาคเรียนที่ {activeTerm.semester}/{activeTerm.academicYear}
            </div>
          </div>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-x-auto lg:overflow-visible flex lg:flex-col gap-1">
          {NAV_ITEMS.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onChangeTab(item.id)}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition whitespace-nowrap w-full text-left cursor-pointer ${
                  active
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-800 space-y-3">
          <div
            className={`flex items-start gap-2 text-xs p-2.5 rounded-lg border ${
              syncStatus.mode === 'firebase'
                ? 'bg-emerald-950/50 border-emerald-800/60 text-emerald-300'
                : 'bg-amber-950/50 border-amber-800/60 text-amber-300'
            }`}
          >
            {syncStatus.mode === 'firebase' ? (
              <Cloud className="w-4 h-4 shrink-0 mt-0.5" />
            ) : (
              <HardDrive className="w-4 h-4 shrink-0 mt-0.5" />
            )}
            <span className="leading-relaxed">{syncStatus.message}</span>
          </div>

          <button
            onClick={handleReset}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>รีเซ็ตข้อมูลตั้งต้น Excel</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 print-container">{children}</main>
    </div>
  );
};
