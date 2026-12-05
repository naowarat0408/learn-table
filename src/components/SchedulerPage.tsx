import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Move,
  Play,
  Save,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { DAYS, PERIODS } from '../constants/schedule';
import { useApp } from '../context/AppContext';
import {
  canPlaceBlock,
  evaluateTimetable,
  generateTimetable,
  getGroupNames,
  isReservedActivitySlot,
  type SolverOptions,
} from '../engine/scheduler';
import type { DayOfWeek, PeriodNumber, ScheduleSlot, Timetable } from '../types';

type ViewBy = 'group' | 'teacher' | 'room';

export const SchedulerPage: React.FC = () => {
  const { db, activeTerm, saveTimetable } = useApp();

  const existingTimetable = db.timetables.find((t) => t.termId === activeTerm.id);

  const [options, setOptions] = useState<SolverOptions>({
    termId: activeTerm.id,
    includeActivityInTeacherLoad: false,
    includeHomeRoomInTeacherLoad: false,
    enforceTeacherMinMaxHard: true,
  });

  const [slots, setSlots] = useState<ScheduleSlot[]>(existingTimetable?.slots || []);
  const [selectedSlotId, setSelectedSlotId] = useState<string | null>(null);
  const [moveError, setMoveError] = useState<string>('');
  const [savedMsg, setSavedMsg] = useState<string>('');

  const [viewBy, setViewBy] = useState<ViewBy>('group');
  const [selectedEntityId, setSelectedEntityId] = useState<string>(
    db.studentGroups[0]?.id || ''
  );

  const summary = useMemo(
    () =>
      slots.length > 0
        ? evaluateTimetable(slots, db, { ...options, termId: activeTerm.id })
        : null,
    [slots, db, options, activeTerm.id]
  );

  const handleGenerate = () => {
    setMoveError('');
    setSelectedSlotId(null);
    const result = generateTimetable(db, { ...options, termId: activeTerm.id });
    setSlots(result.slots);
  };

  const handleSave = async () => {
    if (!summary) return;
    const tt: Timetable = {
      id: existingTimetable?.id || `tt-${activeTerm.id}`,
      termId: activeTerm.id,
      name: `ตารางสอน ภาคเรียน ${activeTerm.semester}/${activeTerm.academicYear}`,
      status: summary.hardPassed ? 'published' : 'draft',
      updatedAt: new Date().toISOString(),
      slots,
      summary,
    };
    await saveTimetable(tt);
    setSavedMsg('บันทึกตารางสอนเรียบร้อยแล้ว');
    setTimeout(() => setSavedMsg(''), 3000);
  };

  const handleChangeViewBy = (next: ViewBy) => {
    setViewBy(next);
    setSelectedSlotId(null);
    setMoveError('');
    if (next === 'group') setSelectedEntityId(db.studentGroups[0]?.id || '');
    if (next === 'teacher') setSelectedEntityId(db.teachers[0]?.id || '');
    if (next === 'room') setSelectedEntityId(db.rooms[0]?.id || '');
  };

  const filteredSlots = useMemo(() => {
    return slots.filter((s) => {
      if (viewBy === 'group') return s.groupIds.includes(selectedEntityId);
      if (viewBy === 'teacher') return s.teacherId === selectedEntityId;
      return s.roomId === selectedEntityId;
    });
  }, [slots, viewBy, selectedEntityId]);

  const teacherMap = new Map(db.teachers.map((t) => [t.id, t]));
  const roomMap = new Map(db.rooms.map((r) => [r.id, r]));

  const handleCellClick = (day: DayOfWeek, period: PeriodNumber) => {
    if (!selectedSlotId) return;
    const moving = slots.find((s) => s.id === selectedSlotId);
    if (!moving || moving.type === 'activity') return;

    const room = roomMap.get(moving.roomId) || {
      id: moving.roomId || 'r-none',
      roomCode: '-',
      roomName: '-',
      roomType: 'external' as const,
      capacity: 100,
      departmentId: '',
    };

    const check = canPlaceBlock(slots, {
      day,
      startPeriod: period,
      duration: moving.duration,
      teacherId: moving.teacherId,
      groupIds: moving.groupIds,
      room,
      ignoreSlotId: moving.id,
    });

    if (!check.ok) {
      setMoveError(check.reason || 'ไม่สามารถย้ายมาคาบนี้ได้');
      return;
    }

    setMoveError('');
    setSlots((prev) =>
      prev.map((s) =>
        s.id === moving.id ? { ...s, day, startPeriod: period } : s
      )
    );
    setSelectedSlotId(null);
  };

  const selectedTeacher =
    viewBy === 'teacher' ? teacherMap.get(selectedEntityId) : undefined;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">
            จัดตารางสอนอัตโนมัติ & แก้ไขตาราง
          </h2>
          <p className="text-sm text-slate-500 mt-1">
            ภาคเรียนที่ {activeTerm.semester}/{activeTerm.academicYear} • ตรวจสอบ Hard & Soft
            Constraints อัตโนมัติ
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={handleGenerate}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium bg-indigo-600 text-white hover:bg-indigo-700 shadow-sm cursor-pointer"
          >
            <Play className="w-4 h-4" />
            <span>จัดตารางสอนอัตโนมัติ</span>
          </button>

          {slots.length > 0 && (
            <button
              onClick={handleSave}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium bg-emerald-600 text-white hover:bg-emerald-700 shadow-sm cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>บันทึกตารางสอน</span>
            </button>
          )}
        </div>
      </div>

      {savedMsg && (
        <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm font-medium">
          {savedMsg}
        </div>
      )}

      {/* Options */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-wrap gap-5 text-sm">
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={options.enforceTeacherMinMaxHard}
            onChange={(e) =>
              setOptions({ ...options, enforceTeacherMinMaxHard: e.target.checked })
            }
          />
          <span>บังคับเกณฑ์ครู 18–50 คาบ/สัปดาห์ เป็น Hard Constraint</span>
        </label>
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={options.includeActivityInTeacherLoad}
            onChange={(e) =>
              setOptions({ ...options, includeActivityInTeacherLoad: e.target.checked })
            }
          />
          <span>นับคาบ Home Room/กิจกรรม รวมในภาระงาน</span>
        </label>
      </div>

      {/* Constraint Report */}
      {summary && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div
            className={`p-4 rounded-xl border ${
              summary.hardPassed
                ? 'bg-emerald-50/70 border-emerald-200'
                : 'bg-rose-50/70 border-rose-200'
            }`}
          >
            <div className="flex items-center gap-2 font-semibold text-sm mb-2">
              {summary.hardPassed ? (
                <>
                  <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                  <span className="text-emerald-800">
                    ผ่านเงื่อนไขหลัก (Hard Constraints) 100%
                  </span>
                </>
              ) : (
                <>
                  <ShieldAlert className="w-5 h-5 text-rose-600" />
                  <span className="text-rose-800">
                    พบข้อขัดแย้ง Hard Constraints ({summary.hardViolations.length} รายการ)
                  </span>
                </>
              )}
            </div>
            {summary.hardViolations.length > 0 && (
              <ul className="space-y-1 text-xs text-rose-700 max-h-36 overflow-y-auto">
                {summary.hardViolations.map((v, i) => (
                  <li key={i}>• {v.message}</li>
                ))}
              </ul>
            )}
          </div>

          <div className="p-4 rounded-xl border bg-white border-slate-200">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2 font-semibold text-sm text-slate-900">
                <Sparkles className="w-5 h-5 text-indigo-600" />
                <span>ความสอดคล้องเงื่อนไขรอง (Soft Constraints)</span>
              </div>
              <span className="text-sm font-bold text-indigo-700">{summary.softScore}%</span>
            </div>
            {summary.softViolations.length === 0 ? (
              <p className="text-xs text-emerald-700">
                จัดตารางสอดคล้องตามเงื่อนไขรองทั้งหมดที่กำหนดไว้
              </p>
            ) : (
              <ul className="space-y-1 text-xs text-amber-700 max-h-36 overflow-y-auto">
                {summary.softViolations.map((v, i) => (
                  <li key={i}>• {v.message}</li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}

      {/* View Switcher & Manual Move Hint */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg bg-slate-100 p-1 text-xs font-medium">
            {(['group', 'teacher', 'room'] as ViewBy[]).map((mode) => (
              <button
                key={mode}
                onClick={() => handleChangeViewBy(mode)}
                className={`px-3 py-1.5 rounded-md cursor-pointer ${
                  viewBy === mode ? 'bg-white shadow-xs text-indigo-700' : 'text-slate-600'
                }`}
              >
                {mode === 'group' ? 'รายกลุ่มเรียน' : mode === 'teacher' ? 'รายครู' : 'รายห้องเรียน'}
              </button>
            ))}
          </div>

          <select
            value={selectedEntityId}
            onChange={(e) => setSelectedEntityId(e.target.value)}
            className="px-3 py-1.5 rounded-lg border border-slate-300 text-sm bg-white"
          >
            {viewBy === 'group' &&
              db.studentGroups.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.shortName} - {g.name}
                </option>
              ))}
            {viewBy === 'teacher' &&
              db.teachers.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.fullName}
                </option>
              ))}
            {viewBy === 'room' &&
              db.rooms.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.roomCode} - {r.roomName}
                </option>
              ))}
          </select>
        </div>

        <div className="text-xs text-slate-500 flex items-center gap-1.5">
          <Move className="w-3.5 h-3.5 text-indigo-500" />
          <span>
            {selectedSlotId
              ? 'คลิกที่ช่องว่างปลายทางเพื่อย้ายคาบ (หรือคลิกซ้ำเพื่อยกเลิก)'
              : 'คลิกที่บล็อกวิชาเพื่อย้ายคาบด้วยตนเอง'}
          </span>
        </div>
      </div>

      {moveError && (
        <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-sm flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{moveError}</span>
        </div>
      )}

      {/* Interactive Grid */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-x-auto">
        <table className="w-full border-collapse text-xs min-w-[960px]">
          <thead>
            <tr className="bg-slate-100 text-slate-700">
              <th className="border border-slate-200 p-2 w-28 text-left">วัน / คาบ</th>
              {PERIODS.map((p) => (
                <th key={p.value} className="border border-slate-200 p-2 text-center">
                  <div className="font-bold">คาบ {p.value}</div>
                  <div className="text-[10px] text-slate-500 font-normal">{p.time}</div>
                  {(p.value === 4 || p.value === 5) && (
                    <div className="text-[9px] text-emerald-700 font-medium">พัก 4/5</div>
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {DAYS.map((day) => {
              const cells: React.ReactNode[] = [];
              let p = 1;
              while (p <= 11) {
                const slot = filteredSlots.find(
                  (s) => s.day === day.value && s.startPeriod === p
                );
                if (slot) {
                  const isSelected = selectedSlotId === slot.id;
                  const room = roomMap.get(slot.roomId);
                  const teacher = teacherMap.get(slot.teacherId);
                  const bg =
                    slot.type === 'activity'
                      ? 'bg-amber-50 border-amber-300 text-amber-900'
                      : slot.type === 'homeroom'
                      ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                      : isSelected
                      ? 'bg-indigo-600 text-white border-indigo-700 ring-2 ring-indigo-300'
                      : 'bg-indigo-50 border-indigo-200 text-indigo-950 hover:bg-indigo-100';

                  cells.push(
                    <td
                      key={p}
                      colSpan={slot.duration}
                      onClick={() => {
                        if (slot.type === 'activity') return;
                        setMoveError('');
                        setSelectedSlotId(isSelected ? null : slot.id);
                      }}
                      className={`border border-slate-200 p-1.5 align-top transition ${
                        slot.type !== 'activity' ? 'cursor-pointer' : ''
                      }`}
                    >
                      <div className={`p-2 rounded-lg border h-full ${bg}`}>
                        <div className="font-bold text-[11px]">{slot.subjectCode}</div>
                        <div className="text-[11px] leading-tight line-clamp-2 mt-0.5">
                          {slot.subjectName}
                        </div>
                        {slot.type === 'class' && (
                          <div
                            className={`mt-1 text-[10px] ${
                              isSelected ? 'text-indigo-100' : 'text-slate-600'
                            }`}
                          >
                            {viewBy !== 'teacher' && <div>{teacher?.fullName}</div>}
                            {viewBy !== 'group' && (
                              <div>กลุ่ม: {getGroupNames(slot.groupIds, db.studentGroups)}</div>
                            )}
                            <div>ห้อง: {room?.roomCode || '-'}</div>
                          </div>
                        )}
                      </div>
                    </td>
                  );
                  p += slot.duration;
                } else {
                  const covered = filteredSlots.some(
                    (s) =>
                      s.day === day.value &&
                      p > s.startPeriod &&
                      p < s.startPeriod + s.duration
                  );
                  if (!covered) {
                    const isWedAct = isReservedActivitySlot(day.value, p as PeriodNumber);
                    const isUnavail = selectedTeacher?.unavailableSlots.some(
                      (u) => u.day === day.value && u.period === p
                    );
                    const currentPeriod = p as PeriodNumber;
                    cells.push(
                      <td
                        key={p}
                        onClick={() => handleCellClick(day.value, currentPeriod)}
                        className={`border border-slate-200 p-1.5 h-20 text-center align-middle transition ${
                          isWedAct
                            ? 'bg-amber-50/70 text-amber-700'
                            : isUnavail
                            ? 'bg-rose-50/70 text-rose-500'
                            : selectedSlotId
                            ? 'hover:bg-indigo-50 cursor-pointer'
                            : 'bg-white'
                        }`}
                      >
                        {isWedAct ? (
                          <span className="text-[10px] font-medium">สงวนกิจกรรม</span>
                        ) : isUnavail ? (
                          <span className="text-[10px]">ไม่สะดวก</span>
                        ) : null}
                      </td>
                    );
                  }
                  p++;
                }
              }

              return (
                <tr key={day.value}>
                  <td className="border border-slate-200 p-2 font-semibold bg-slate-50 text-slate-800">
                    {day.label}
                  </td>
                  {cells}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
