import React, { useState } from 'react';
import { Edit2, Plus, Trash2, Users, X } from 'lucide-react';
import { getDefaultBlocks } from '../constants/schedule';
import { useApp } from '../context/AppContext';
import { calculateTeacherAssignedPeriods, getGroupNames } from '../engine/scheduler';
import type { CourseOffering } from '../types';

export const OfferingsPage: React.FC = () => {
  const { db, activeTerm, upsertRecord, deleteRecord } = useApp();
  const [filterTeacher, setFilterTeacher] = useState<string>('all');
  const [editing, setEditing] = useState<CourseOffering | null>(null);
  const [blocksInput, setBlocksInput] = useState('3, 2');

  const termOfferings = db.courseOfferings.filter((o) => o.termId === activeTerm.id);
  const filtered =
    filterTeacher === 'all'
      ? termOfferings
      : termOfferings.filter((o) => o.teacherId === filterTeacher);

  const subjectMap = new Map(db.subjects.map((s) => [s.id, s]));
  const teacherMap = new Map(db.teachers.map((t) => [t.id, t]));
  const roomMap = new Map(db.rooms.map((r) => [r.id, r]));

  const openNew = () => {
    const firstSub = db.subjects[0];
    const periods = firstSub?.periodsPerWeek || 3;
    const item: CourseOffering = {
      id: '',
      termId: activeTerm.id,
      subjectId: firstSub?.id || '',
      teacherId: db.teachers[0]?.id || '',
      groupIds: db.studentGroups[0] ? [db.studentGroups[0].id] : [],
      isMergedGroup: false,
      roomId: '',
      periodsPerWeek: periods,
      blocks: getDefaultBlocks(periods),
      note: '',
    };
    setEditing(item);
    setBlocksInput(item.blocks.join(', '));
  };

  const openEdit = (o: CourseOffering) => {
    setEditing({ ...o });
    setBlocksInput(o.blocks.join(', '));
  };

  const toggleGroup = (gId: string) => {
    if (!editing) return;
    const exists = editing.groupIds.includes(gId);
    const next = exists
      ? editing.groupIds.filter((id) => id !== gId)
      : [...editing.groupIds, gId];
    setEditing({
      ...editing,
      groupIds: next,
      isMergedGroup: next.length > 1,
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">กำหนดรายวิชาที่เปิดสอน</h2>
          <p className="text-sm text-slate-500 mt-1">
            จับคู่รายวิชา + ครูผู้สอน + กลุ่มเรียน (รองรับเรียนรวม/เรียนแยก) ประจำภาคเรียน{' '}
            {activeTerm.semester}/{activeTerm.academicYear}
          </p>
        </div>
        <button
          onClick={openNew}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium bg-indigo-600 text-white hover:bg-indigo-700 shadow-xs cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>เพิ่มการมอบหมายสอน</span>
        </button>
      </div>

      {/* Filter */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-wrap items-center gap-4">
        <div className="flex items-center gap-2 text-sm text-slate-600">
          <Users className="w-4 h-4 text-slate-400" />
          <span>กรองตามครูผู้สอน:</span>
        </div>
        <select
          value={filterTeacher}
          onChange={(e) => setFilterTeacher(e.target.value)}
          className="px-3 py-1.5 rounded-lg border border-slate-300 text-sm bg-white"
        >
          <option value="all">ทั้งหมด ({termOfferings.length} รายการ)</option>
          {db.teachers.map((t) => {
            const total = calculateTeacherAssignedPeriods(termOfferings, t.id);
            return (
              <option key={t.id} value={t.id}>
                {t.fullName} ({total} คาบ)
              </option>
            );
          })}
        </select>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-xs text-slate-600 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3">รายวิชา</th>
                <th className="px-4 py-3">ครูผู้สอน</th>
                <th className="px-4 py-3">กลุ่มเรียน</th>
                <th className="px-4 py-3 text-center">รูปแบบ</th>
                <th className="px-4 py-3 text-center">คาบ/สัปดาห์</th>
                <th className="px-4 py-3 text-center">แบ่งบล็อก</th>
                <th className="px-4 py-3">ห้อง (กำหนดเอง)</th>
                <th className="px-4 py-3 text-right">จัดการ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((o) => {
                const sub = subjectMap.get(o.subjectId);
                const teacher = teacherMap.get(o.teacherId);
                const room = o.roomId ? roomMap.get(o.roomId) : undefined;
                return (
                  <tr key={o.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <div className="font-mono text-xs text-slate-500">
                        {sub?.subjectCode || o.subjectId}
                      </div>
                      <div className="font-medium text-slate-900">
                        {sub?.subjectName || '-'}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-slate-700">{teacher?.fullName || '-'}</td>
                    <td className="px-4 py-3 font-medium text-indigo-700">
                      {getGroupNames(o.groupIds, db.studentGroups)}
                    </td>
                    <td className="px-4 py-3 text-center text-xs">
                      {o.isMergedGroup ? (
                        <span className="px-2 py-0.5 rounded-full bg-violet-50 text-violet-700 font-medium">
                          เรียนรวม
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                          เรียนแยก
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-center font-semibold">{o.periodsPerWeek}</td>
                    <td className="px-4 py-3 text-center text-xs text-slate-500">
                      {o.blocks.join(' + ')}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      {room ? room.roomCode : 'อัตโนมัติ'}
                    </td>
                    <td className="px-4 py-3 text-right space-x-1">
                      <button
                        onClick={() => openEdit(o)}
                        className="p-1.5 rounded-md text-slate-500 hover:bg-slate-100 hover:text-indigo-600 cursor-pointer"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => {
                          if (window.confirm('ลบรายการมอบหมายสอนนี้หรือไม่?')) {
                            deleteRecord('courseOfferings', o.id);
                          }
                        }}
                        className="p-1.5 rounded-md text-slate-500 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal */}
      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="bg-white rounded-2xl shadow-xl border border-slate-200 w-full max-w-xl max-h-[90vh] flex flex-col">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="font-semibold text-slate-900">
                {editing.id ? 'แก้ไขการมอบหมายสอน' : 'เพิ่มการมอบหมายสอน'}
              </h3>
              <button
                onClick={() => setEditing(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (editing.groupIds.length === 0) {
                  alert('กรุณาเลือกกลุ่มเรียนอย่างน้อย 1 กลุ่ม');
                  return;
                }
                const parsedBlocks = blocksInput
                  .split(',')
                  .map((x) => Number(x.trim()))
                  .filter((x) => !Number.isNaN(x) && x > 0);
                const sumBlocks = parsedBlocks.reduce((a, b) => a + b, 0);
                const blocks =
                  sumBlocks === editing.periodsPerWeek && parsedBlocks.length > 0
                    ? parsedBlocks
                    : getDefaultBlocks(editing.periodsPerWeek);

                await upsertRecord('courseOfferings', {
                  ...editing,
                  id: editing.id || `co-${Date.now()}`,
                  blocks,
                  roomId: editing.roomId || undefined,
                });
                setEditing(null);
              }}
              className="p-5 space-y-4 overflow-y-auto"
            >
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">รายวิชา</label>
                <select
                  value={editing.subjectId}
                  onChange={(e) => {
                    const sub = subjectMap.get(e.target.value);
                    const periods = sub?.periodsPerWeek || editing.periodsPerWeek;
                    setEditing({
                      ...editing,
                      subjectId: e.target.value,
                      periodsPerWeek: periods,
                      blocks: sub?.preferredBlocks || getDefaultBlocks(periods),
                    });
                    setBlocksInput(
                      (sub?.preferredBlocks || getDefaultBlocks(periods)).join(', ')
                    );
                  }}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                >
                  {db.subjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.subjectCode} - {s.subjectName} ({s.periodsPerWeek} ชม.)
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">ครูผู้สอน</label>
                <select
                  value={editing.teacherId}
                  onChange={(e) => setEditing({ ...editing, teacherId: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                >
                  {db.teachers.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.fullName} (ปัจจุบัน {calculateTeacherAssignedPeriods(termOfferings, t.id)}{' '}
                      คาบ)
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1.5">
                  กลุ่มเรียน (เลือกได้มากกว่า 1 กลุ่มสำหรับเรียนรวม)
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {db.studentGroups.map((g) => {
                    const checked = editing.groupIds.includes(g.id);
                    return (
                      <button
                        type="button"
                        key={g.id}
                        onClick={() => toggleGroup(g.id)}
                        className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border text-left transition cursor-pointer ${
                          checked
                            ? 'bg-indigo-600 text-white border-indigo-600'
                            : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        {g.shortName}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    คาบ/สัปดาห์
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={12}
                    value={editing.periodsPerWeek}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setEditing({ ...editing, periodsPerWeek: val });
                      setBlocksInput(getDefaultBlocks(val).join(', '));
                    }}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    แบ่งบล็อกคาบ (เช่น 3, 2)
                  </label>
                  <input
                    value={blocksInput}
                    onChange={(e) => setBlocksInput(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    ห้องเรียน (ปล่อยว่างให้ระบบเลือกอัตโนมัติ)
                  </label>
                  <select
                    value={editing.roomId || ''}
                    onChange={(e) => setEditing({ ...editing, roomId: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                  >
                    <option value="">เลือกอัตโนมัติ</option>
                    {db.rooms.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.roomCode} - {r.roomName}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">หมายเหตุ</label>
                  <input
                    value={editing.note || ''}
                    onChange={(e) => setEditing({ ...editing, note: e.target.value })}
                    placeholder="เช่น จบ.ม.6,ต่างสาขา"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="px-4 py-2 rounded-lg text-sm border border-slate-300 cursor-pointer"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg text-sm bg-indigo-600 text-white cursor-pointer"
                >
                  บันทึก
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
