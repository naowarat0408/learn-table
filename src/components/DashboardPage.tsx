import React from 'react';
import {
  AlertTriangle,
  BookOpen,
  CalendarCheck,
  CheckCircle2,
  DoorOpen,
  GraduationCap,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { calculateTeacherAssignedPeriods } from '../engine/scheduler';
import type { NavTab } from './Layout';

interface DashboardPageProps {
  onNavigate: (tab: NavTab) => void;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({ onNavigate }) => {
  const { db, activeTerm } = useApp();
  const termOfferings = db.courseOfferings.filter((o) => o.termId === activeTerm.id);
  const totalWeeklyPeriods = termOfferings.reduce((sum, o) => sum + o.periodsPerWeek, 0);

  const teacherStats = db.teachers.map((t) => {
    const periods = calculateTeacherAssignedPeriods(termOfferings, t.id);
    const inRange = periods >= t.minPeriods && periods <= t.maxPeriods;
    return { teacher: t, periods, inRange };
  });

  const outOfRangeCount = teacherStats.filter((x) => !x.inRange).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">ภาพรวมระบบจัดตารางสอน</h2>
          <p className="text-sm text-slate-500 mt-1">
            ภาคเรียนที่ {activeTerm.semester}/{activeTerm.academicYear} •{' '}
            {db.schools[0]?.name} ({db.departments[0]?.name})
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => onNavigate('offerings')}
            className="px-4 py-2 rounded-lg text-sm font-medium bg-white border border-slate-300 text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            จัดการรายวิชาที่เปิดสอน
          </button>
          <button
            onClick={() => onNavigate('scheduler')}
            className="px-4 py-2 rounded-lg text-sm font-medium bg-indigo-600 text-white hover:bg-indigo-700 shadow-sm cursor-pointer flex items-center gap-2"
          >
            <CalendarCheck className="w-4 h-4" />
            <span>ไปหน้าจัดตารางอัตโนมัติ</span>
          </button>
        </div>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
            <span>ครูผู้สอน</span>
            <Users className="w-4 h-4 text-indigo-500" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900">{db.teachers.length}</div>
          <div className="text-xs text-slate-400 mt-1">คน</div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
            <span>กลุ่มเรียน</span>
            <GraduationCap className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900">{db.studentGroups.length}</div>
          <div className="text-xs text-slate-400 mt-1">กลุ่ม (ปวช./ปวส.)</div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
            <span>รายวิชาทั้งหมด</span>
            <BookOpen className="w-4 h-4 text-amber-500" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900">{db.subjects.length}</div>
          <div className="text-xs text-slate-400 mt-1">วิชา</div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
            <span>ห้องเรียน</span>
            <DoorOpen className="w-4 h-4 text-sky-500" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900">{db.rooms.length}</div>
          <div className="text-xs text-slate-400 mt-1">ห้อง</div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs col-span-2 lg:col-span-1">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
            <span>รายวิชาเปิดสอน</span>
            <CalendarCheck className="w-4 h-4 text-violet-500" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900">{termOfferings.length}</div>
          <div className="text-xs text-slate-400 mt-1">รวม {totalWeeklyPeriods} คาบสอน/สัปดาห์</div>
        </div>
      </div>

      {/* Constraints Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center gap-2 font-semibold text-slate-900 mb-3">
            <ShieldCheck className="w-5 h-5 text-rose-600" />
            <span>เงื่อนไขหลักที่ห้ามละเลย (Hard Constraints)</span>
          </div>
          <ul className="space-y-2 text-sm text-slate-600">
            <li>• จัดการเรียนการสอน <strong>วันจันทร์ – วันศุกร์</strong></li>
            <li>• คาบละ 1 ชั่วโมง จำนวน <strong>11 คาบ</strong> (08:30 น. – 19:30 น.)</li>
            <li>• ผู้เรียนทุกกลุ่มต้องได้พัก 1 คาบต่อวัน ใน <strong>คาบที่ 4 หรือ คาบที่ 5</strong></li>
            <li>• ครูแต่ละคนต้องมีคาบสอน <strong>18 – 50 คาบ/สัปดาห์</strong></li>
            <li>• <strong>วันพุธ คาบ 8–9</strong> (15:30–17:30 น.) สงวนไว้สำหรับคาบกิจกรรม</li>
          </ul>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center gap-2 font-semibold text-slate-900 mb-3">
            <Sparkles className="w-5 h-5 text-indigo-600" />
            <span>เงื่อนไขรอง (Soft Constraints)</span>
          </div>
          <ul className="space-y-2 text-sm text-slate-600">
            <li>• กำหนดวัน/คาบที่ครู <strong>ไม่สะดวกสอน</strong> ในหน้าข้อมูลครูได้</li>
            <li>• กำหนดวัน/คาบสำหรับ <strong>Home Room</strong> ของครูจำนวน 1 คาบ/สัปดาห์ได้</li>
            <li className="text-xs text-slate-400 pt-1">
              * ปัจจุบันมีครูตั้งค่าไม่สะดวกสอน{' '}
              {db.teachers.filter((t) => t.unavailableSlots.length > 0).length} ท่าน และตั้งค่า Home Room{' '}
              {db.teachers.filter((t) => t.homeRoom?.enabled).length} ท่าน
            </li>
          </ul>
        </div>
      </div>

      {/* Teacher Workload Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <h3 className="font-semibold text-slate-900">
              ตรวจสอบภาระงานสอนครูผู้สอน (เกณฑ์ 18 – 50 คาบ/สัปดาห์)
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              คำนวณจากรายวิชาที่มอบหมายในภาคเรียนที่ {activeTerm.semester}/{activeTerm.academicYear}
            </p>
          </div>
          {outOfRangeCount > 0 ? (
            <span className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200">
              <AlertTriangle className="w-3.5 h-3.5" />
              พบ {outOfRangeCount} ท่านที่คาบสอนไม่อยู่ในช่วงเกณฑ์
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
              <CheckCircle2 className="w-3.5 h-3.5" />
              ครูทุกท่านอยู่ในเกณฑ์ 18–50 คาบ
            </span>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-slate-600 text-xs uppercase border-b border-slate-200">
              <tr>
                <th className="px-4 py-3">รหัส</th>
                <th className="px-4 py-3">ชื่อ-สกุล</th>
                <th className="px-4 py-3">ตำแหน่งพิเศษ</th>
                <th className="px-4 py-3 text-center">คาบที่มอบหมาย</th>
                <th className="px-4 py-3 text-center">เกณฑ์ (Min–Max)</th>
                <th className="px-4 py-3 text-center">สถานะ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {teacherStats.map(({ teacher, periods, inRange }) => (
                <tr key={teacher.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3 font-mono text-xs text-slate-500">
                    {teacher.teacherCode}
                  </td>
                  <td className="px-4 py-3 font-medium text-slate-900">
                    {teacher.fullName}
                    {teacher.nickname && (
                      <span className="ml-1.5 text-xs text-slate-400">({teacher.nickname})</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-500">
                    {teacher.specialPosition || '-'}
                  </td>
                  <td className="px-4 py-3 text-center font-semibold text-slate-900">
                    {periods}
                  </td>
                  <td className="px-4 py-3 text-center text-xs text-slate-500">
                    {teacher.minPeriods}–{teacher.maxPeriods}
                  </td>
                  <td className="px-4 py-3 text-center">
                    {inRange ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700">
                        <CheckCircle2 className="w-3.5 h-3.5" /> ผ่านเกณฑ์
                      </span>
                    ) : periods < teacher.minPeriods ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-amber-50 text-amber-700">
                        <AlertTriangle className="w-3.5 h-3.5" /> ต่ำกว่าเกณฑ์ (ขาด{' '}
                        {teacher.minPeriods - periods} คาบ)
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-rose-50 text-rose-700">
                        <AlertTriangle className="w-3.5 h-3.5" /> เกิน {teacher.maxPeriods} คาบ
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
