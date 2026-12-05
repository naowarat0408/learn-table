import React, { useMemo, useState } from 'react';
import { Printer } from 'lucide-react';
import { DAYS, FLAG_CEREMONY_TIME, PERIODS } from '../constants/schedule';
import { useApp } from '../context/AppContext';
import { getGroupNames } from '../engine/scheduler';

type PrintMode = 'teacher' | 'group' | 'room';

export const PrintTimetablePage: React.FC = () => {
  const { db, activeTerm } = useApp();
  const timetable = db.timetables.find((t) => t.termId === activeTerm.id);

  const [mode, setMode] = useState<PrintMode>('teacher');
  const [entityId, setEntityId] = useState<string>(db.teachers[0]?.id || '');

  const school = db.schools[0];
  const dept = db.departments[0];

  const handleModeChange = (next: PrintMode) => {
    setMode(next);
    if (next === 'teacher') setEntityId(db.teachers[0]?.id || '');
    if (next === 'group') setEntityId(db.studentGroups[0]?.id || '');
    if (next === 'room') setEntityId(db.rooms[0]?.id || '');
  };

  const slots = useMemo(() => {
    if (!timetable) return [];
    return timetable.slots.filter((s) => {
      if (mode === 'teacher') {
        return s.teacherId === entityId || s.type === 'activity';
      }
      if (mode === 'group') return s.groupIds.includes(entityId);
      return s.roomId === entityId;
    });
  }, [timetable, mode, entityId]);

  const subjectMap = new Map(db.subjects.map((s) => [s.id, s]));
  const offeringMap = new Map(db.courseOfferings.map((o) => [o.id, o]));
  const roomMap = new Map(db.rooms.map((r) => [r.id, r]));
  const teacherMap = new Map(db.teachers.map((t) => [t.id, t]));

  // Summary of subjects for the selected entity
  const summaryRows = useMemo(() => {
    const map = new Map<
      string,
      { code: string; name: string; t: number; p: number; c: number; hours: number }
    >();
    for (const s of slots) {
      const offering = s.offeringId ? offeringMap.get(s.offeringId) : undefined;
      const subject = offering ? subjectMap.get(offering.subjectId) : undefined;
      const key = `${s.subjectCode}__${s.subjectName}`;
      const existing = map.get(key);
      if (existing) {
        existing.hours += s.duration;
      } else {
        map.set(key, {
          code: s.subjectCode,
          name: s.subjectName,
          t: subject?.theoryHours ?? (s.type === 'activity' ? 0 : 0),
          p: subject?.practiceHours ?? (s.type === 'activity' ? 2 : 0),
          c: subject?.credits ?? 0,
          hours: s.duration,
        });
      }
    }
    return Array.from(map.values());
  }, [slots]);

  const totals = summaryRows.reduce(
    (acc, r) => ({
      t: acc.t + r.t,
      p: acc.p + r.p,
      c: acc.c + r.c,
      hours: acc.hours + r.hours,
    }),
    { t: 0, p: 0, c: 0, hours: 0 }
  );

  const selectedTeacher = mode === 'teacher' ? teacherMap.get(entityId) : undefined;
  const selectedGroup =
    mode === 'group' ? db.studentGroups.find((g) => g.id === entityId) : undefined;
  const selectedRoom = mode === 'room' ? roomMap.get(entityId) : undefined;

  if (!timetable) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 p-8 text-center">
        <h3 className="text-lg font-semibold text-slate-900">ยังไม่มีตารางสอนที่บันทึกไว้</h3>
        <p className="text-sm text-slate-500 mt-1">
          กรุณาไปที่เมนู <strong>จัดตารางสอนอัตโนมัติ</strong> แล้วกดจัดตารางและบันทึกตารางสอนก่อนครับ
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Controls (Hidden on print) */}
      <div className="no-print bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg bg-slate-100 p-1 text-xs font-medium">
            {(['teacher', 'group', 'room'] as PrintMode[]).map((m) => (
              <button
                key={m}
                onClick={() => handleModeChange(m)}
                className={`px-3 py-1.5 rounded-md cursor-pointer ${
                  mode === m ? 'bg-white shadow-xs text-indigo-700' : 'text-slate-600'
                }`}
              >
                {m === 'teacher' ? 'ตารางสอนครู' : m === 'group' ? 'ตารางเรียนกลุ่ม' : 'ตารางห้องเรียน'}
              </button>
            ))}
          </div>

          <select
            value={entityId}
            onChange={(e) => setEntityId(e.target.value)}
            className="px-3 py-1.5 rounded-lg border border-slate-300 text-sm bg-white"
          >
            {mode === 'teacher' &&
              db.teachers.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.fullName}
                </option>
              ))}
            {mode === 'group' &&
              db.studentGroups.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.shortName} - {g.name}
                </option>
              ))}
            {mode === 'room' &&
              db.rooms.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.roomCode} - {r.roomName}
                </option>
              ))}
          </select>
        </div>

        <button
          onClick={() => window.print()}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium bg-indigo-600 text-white hover:bg-indigo-700 cursor-pointer"
        >
          <Printer className="w-4 h-4" />
          <span>พิมพ์ตาราง (A4 แนวนอน)</span>
        </button>
      </div>

      {/* Official Printable Sheet */}
      <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs print-container font-official text-black">
        {/* Top Header */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 mb-4 items-start">
          <div className="lg:col-span-5 text-sm space-y-1">
            {school?.logoUrl && (
              <img
                src={school.logoUrl}
                alt="School Logo"
                className="h-12 w-auto object-contain mb-1"
              />
            )}
            <div className="font-bold text-base">{school?.name || 'วิทยาลัยเทคนิคระยอง'}</div>
            <div>
              ภาคเรียนที่ {activeTerm.semester}/{activeTerm.academicYear}
            </div>
            {selectedTeacher && (
              <>
                <div>
                  <strong>ผู้สอน:</strong> {selectedTeacher.fullName}
                </div>
                <div>
                  <strong>วุฒิการศึกษา:</strong> {selectedTeacher.education || '-'}
                </div>
                <div>
                  <strong>แผนกวิชา:</strong> {dept?.name || 'เทคโนโลยีสารสนเทศและการสื่อสาร'}
                </div>
                <div>
                  <strong>หน้าที่พิเศษ:</strong> {selectedTeacher.specialPosition || '-'}
                </div>
              </>
            )}
            {selectedGroup && (
              <>
                <div>
                  <strong>กลุ่มเรียน:</strong> {selectedGroup.shortName} ({selectedGroup.name})
                </div>
                <div>
                  <strong>ระดับ:</strong> {selectedGroup.level} ปีที่ {selectedGroup.yearLevel} •
                  จำนวน {selectedGroup.studentCount} คน
                </div>
                <div>
                  <strong>แผนกวิชา:</strong> {dept?.name}
                </div>
              </>
            )}
            {selectedRoom && (
              <>
                <div>
                  <strong>ห้องเรียน:</strong> {selectedRoom.roomCode} ({selectedRoom.roomName})
                </div>
                <div>
                  <strong>ความจุ:</strong> {selectedRoom.capacity} คน
                </div>
              </>
            )}
          </div>

          <div className="lg:col-span-7">
            <table className="w-full border-collapse text-xs">
              <thead>
                <tr className="bg-slate-100">
                  <th className="border border-slate-400 px-2 py-1 text-left">รหัสวิชา</th>
                  <th className="border border-slate-400 px-2 py-1 text-left">ชื่อรายวิชา</th>
                  <th className="border border-slate-400 px-1.5 py-1 text-center w-8">ท.</th>
                  <th className="border border-slate-400 px-1.5 py-1 text-center w-8">ป.</th>
                  <th className="border border-slate-400 px-1.5 py-1 text-center w-8">น.</th>
                  <th className="border border-slate-400 px-1.5 py-1 text-center w-8">ช.</th>
                </tr>
              </thead>
              <tbody>
                {summaryRows.map((r, i) => (
                  <tr key={i}>
                    <td className="border border-slate-400 px-2 py-0.5 font-mono">{r.code}</td>
                    <td className="border border-slate-400 px-2 py-0.5">{r.name}</td>
                    <td className="border border-slate-400 px-1.5 py-0.5 text-center">{r.t}</td>
                    <td className="border border-slate-400 px-1.5 py-0.5 text-center">{r.p}</td>
                    <td className="border border-slate-400 px-1.5 py-0.5 text-center">{r.c}</td>
                    <td className="border border-slate-400 px-1.5 py-0.5 text-center font-semibold">
                      {r.hours}
                    </td>
                  </tr>
                ))}
                <tr className="font-bold bg-slate-50">
                  <td colSpan={2} className="border border-slate-400 px-2 py-1 text-right">
                    รวม
                  </td>
                  <td className="border border-slate-400 px-1.5 py-1 text-center">{totals.t}</td>
                  <td className="border border-slate-400 px-1.5 py-1 text-center">{totals.p}</td>
                  <td className="border border-slate-400 px-1.5 py-1 text-center">{totals.c}</td>
                  <td className="border border-slate-400 px-1.5 py-1 text-center">
                    {totals.hours}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* Official Grid */}
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-[11px]">
            <thead>
              <tr className="bg-slate-100">
                <th className="border border-slate-400 p-1.5 w-20">เวลา / วัน</th>
                <th className="border border-slate-400 p-1 text-center w-16">
                  <div>{FLAG_CEREMONY_TIME}</div>
                  <div className="text-[9px] font-normal">หน้าเสาธง</div>
                </th>
                {PERIODS.map((p) => (
                  <th key={p.value} className="border border-slate-400 p-1 text-center">
                    <div className="text-[10px] font-normal">{p.time}</div>
                    <div className="font-bold">คาบ {p.value}</div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {DAYS.map((day, dIdx) => {
                const cells: React.ReactNode[] = [];
                let p = 1;
                while (p <= 11) {
                  const slot = slots.find((s) => s.day === day.value && s.startPeriod === p);
                  if (slot) {
                    const room = roomMap.get(slot.roomId);
                    const teacher = teacherMap.get(slot.teacherId);
                    cells.push(
                      <td
                        key={p}
                        colSpan={slot.duration}
                        className={`border border-slate-400 p-1 text-center align-middle ${
                          slot.type === 'activity' ? 'bg-amber-50' : ''
                        }`}
                      >
                        <div className="font-bold">{slot.subjectCode}</div>
                        <div className="text-[10px] leading-tight">
                          {slot.type === 'activity'
                            ? 'กิจกรรม'
                            : slot.type === 'homeroom'
                            ? `Home Room (${getGroupNames(slot.groupIds, db.studentGroups)})`
                            : `${room?.roomCode || '-'} • ${getGroupNames(
                                slot.groupIds,
                                db.studentGroups
                              )}`}
                        </div>
                        {mode !== 'teacher' && teacher && (
                          <div className="text-[9px] text-slate-600">{teacher.fullName}</div>
                        )}
                      </td>
                    );
                    p += slot.duration;
                  } else {
                    const covered = slots.some(
                      (s) =>
                        s.day === day.value &&
                        p > s.startPeriod &&
                        p < s.startPeriod + s.duration
                    );
                    if (!covered) {
                      cells.push(
                        <td key={p} className="border border-slate-400 p-1 h-12" />
                      );
                    }
                    p++;
                  }
                }

                return (
                  <tr key={day.value}>
                    <td className="border border-slate-400 p-1.5 font-bold bg-slate-50">
                      {day.label}
                    </td>
                    {dIdx === 0 && (
                      <td
                        rowSpan={5}
                        className="border border-slate-400 p-1 text-center align-middle bg-slate-50"
                      >
                        <span className="inline-block [writing-mode:vertical-rl] rotate-180 text-[10px]">
                          กิจกรรมหน้าเสาธง
                        </span>
                      </td>
                    )}
                    {cells}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* 4 Signatories */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-8 text-center text-xs">
          {(school?.signatories || []).map((sig, i) => (
            <div key={i} className="space-y-1">
              <div className="pt-4">ลงชื่อ......................................................</div>
              <div>({sig.name || '...........................................'})</div>
              <div className="font-medium">{sig.role}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
