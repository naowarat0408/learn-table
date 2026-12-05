import React, { useState } from 'react';
import {
  Building2,
  Calendar,
  DoorOpen,
  Edit2,
  GraduationCap,
  Layers,
  Plus,
  SlidersHorizontal,
  Trash2,
  Users,
  BookOpen,
  X,
} from 'lucide-react';
import { DAYS, PERIODS, getDefaultBlocks } from '../constants/schedule';
import { useApp } from '../context/AppContext';
import type {
  DayOfWeek,
  Department,
  EducationLevel,
  PeriodNumber,
  Room,
  RoomType,
  School,
  StudentGroup,
  Subject,
  Teacher,
  Term,
  TimeSlotRef,
} from '../types';

type MasterTab =
  | 'teachers'
  | 'subjects'
  | 'groups'
  | 'rooms'
  | 'departments'
  | 'terms'
  | 'school';

const TABS: { id: MasterTab; label: string; icon: React.ReactNode }[] = [
  { id: 'teachers', label: 'ข้อมูลครู', icon: <Users className="w-4 h-4" /> },
  { id: 'subjects', label: 'ข้อมูลรายวิชา', icon: <BookOpen className="w-4 h-4" /> },
  { id: 'groups', label: 'ข้อมูลกลุ่มเรียน', icon: <GraduationCap className="w-4 h-4" /> },
  { id: 'rooms', label: 'ข้อมูลห้องเรียน', icon: <DoorOpen className="w-4 h-4" /> },
  { id: 'departments', label: 'ข้อมูลแผนกวิชา', icon: <Layers className="w-4 h-4" /> },
  { id: 'terms', label: 'ข้อมูลภาคเรียน', icon: <Calendar className="w-4 h-4" /> },
  { id: 'school', label: 'ข้อมูลสถานศึกษา', icon: <Building2 className="w-4 h-4" /> },
];

function uid(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
}

export const MasterDataPage: React.FC = () => {
  const { db, upsertRecord, deleteRecord, setActiveTerm } = useApp();
  const [subTab, setSubTab] = useState<MasterTab>('teachers');

  // Teacher modal state
  const [editingTeacher, setEditingTeacher] = useState<Teacher | null>(null);
  const [constraintTeacher, setConstraintTeacher] = useState<Teacher | null>(null);

  // Subject modal state
  const [editingSubject, setEditingSubject] = useState<Subject | null>(null);
  const [blocksText, setBlocksText] = useState('');

  // Group modal state
  const [editingGroup, setEditingGroup] = useState<StudentGroup | null>(null);

  // Room modal state
  const [editingRoom, setEditingRoom] = useState<Room | null>(null);

  // Department modal state
  const [editingDept, setEditingDept] = useState<Department | null>(null);

  // Term modal state
  const [editingTerm, setEditingTerm] = useState<Term | null>(null);

  // School edit state
  const currentSchool: School = db.schools[0] || {
    id: 'school-1',
    name: 'วิทยาลัยเทคนิคระยอง',
    address: '',
    logoUrl: '',
    signatories: [
      { role: 'หัวหน้าแผนกวิชา', name: '' },
      { role: 'หัวหน้างานพัฒนาหลักสูตรฯ', name: '' },
      { role: 'รองผู้อำนวยการฝ่ายวิชาการ', name: '' },
      { role: 'ผู้อำนวยการ', name: '' },
    ],
  };
  const [schoolForm, setSchoolForm] = useState<School>(currentSchool);
  const [schoolSavedMsg, setSchoolSavedMsg] = useState('');

  const toggleUnavailable = (day: DayOfWeek, period: PeriodNumber) => {
    if (!constraintTeacher) return;
    const exists = constraintTeacher.unavailableSlots.some(
      (s) => s.day === day && s.period === period
    );
    const nextSlots: TimeSlotRef[] = exists
      ? constraintTeacher.unavailableSlots.filter(
          (s) => !(s.day === day && s.period === period)
        )
      : [...constraintTeacher.unavailableSlots, { day, period }];
    setConstraintTeacher({ ...constraintTeacher, unavailableSlots: nextSlots });
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">จัดการข้อมูลพื้นฐาน (CRUD)</h2>
        <p className="text-sm text-slate-500 mt-1">
          เพิ่ม แก้ไข ลบ ข้อมูลครู รายวิชา กลุ่มเรียน ห้องเรียน แผนกวิชา ภาคเรียน และสถานศึกษา
        </p>
      </div>

      {/* Sub-navigation */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setSubTab(t.id)}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium transition cursor-pointer ${
              subTab === t.id
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            {t.icon}
            <span>{t.label}</span>
          </button>
        ))}
      </div>

      {/* 1. TEACHERS */}
      {subTab === 'teachers' && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-slate-200 flex items-center justify-between">
            <h3 className="font-semibold text-slate-900">
              รายชื่อครูผู้สอน ({db.teachers.length} ท่าน)
            </h3>
            <button
              onClick={() =>
                setEditingTeacher({
                  id: '',
                  teacherCode: '',
                  fullName: '',
                  nickname: '',
                  education: '',
                  specialPosition: '',
                  departmentId: db.departments[0]?.id || 'dept-901',
                  minPeriods: 18,
                  maxPeriods: 50,
                  unavailableSlots: [],
                })
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-medium bg-indigo-600 text-white hover:bg-indigo-700 cursor-pointer"
            >
              <Plus className="w-4 h-4" /> เพิ่มครู
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-xs text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3">รหัส</th>
                  <th className="px-4 py-3">ชื่อ-สกุล</th>
                  <th className="px-4 py-3">วุฒิการศึกษา</th>
                  <th className="px-4 py-3">ตำแหน่ง</th>
                  <th className="px-4 py-3">เงื่อนไขรอง (Soft)</th>
                  <th className="px-4 py-3 text-right">จัดการ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {db.teachers.map((t) => (
                  <tr key={t.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-mono text-xs">{t.teacherCode}</td>
                    <td className="px-4 py-3 font-medium text-slate-900">
                      {t.fullName}
                      {t.nickname && (
                        <span className="ml-1 text-xs text-slate-400">({t.nickname})</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">{t.education}</td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      {t.specialPosition || '-'}
                    </td>
                    <td className="px-4 py-3">
                      <button
                        onClick={() => setConstraintTeacher(t)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium bg-indigo-50 text-indigo-700 hover:bg-indigo-100 cursor-pointer"
                      >
                        <SlidersHorizontal className="w-3.5 h-3.5" />
                        <span>
                          ไม่สะดวก ({t.unavailableSlots.length})
                          {t.homeRoom?.enabled ? ' • มี Home Room' : ''}
                        </span>
                      </button>
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap space-x-1">
                      <button
                        onClick={() => setEditingTeacher(t)}
                        className="p-1.5 rounded-md text-slate-500 hover:bg-slate-100 hover:text-indigo-600 cursor-pointer"
                        title="แก้ไข"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => {
                          if (window.confirm(`ลบ ${t.fullName} หรือไม่?`)) {
                            deleteRecord('teachers', t.id);
                          }
                        }}
                        className="p-1.5 rounded-md text-slate-500 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                        title="ลบ"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 2. SUBJECTS */}
      {subTab === 'subjects' && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-slate-200 flex items-center justify-between">
            <h3 className="font-semibold text-slate-900">
              ข้อมูลรายวิชา ({db.subjects.length} วิชา)
            </h3>
            <button
              onClick={() => {
                const sub: Subject = {
                  id: '',
                  subjectCode: '',
                  subjectName: '',
                  theoryHours: 1,
                  practiceHours: 2,
                  credits: 2,
                  periodsPerWeek: 3,
                  requiredRoomType: 'lab',
                  preferredBlocks: [3],
                };
                setEditingSubject(sub);
                setBlocksText('3');
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-medium bg-indigo-600 text-white hover:bg-indigo-700 cursor-pointer"
            >
              <Plus className="w-4 h-4" /> เพิ่มรายวิชา
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-xs text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3">รหัสวิชา</th>
                  <th className="px-4 py-3">ชื่อวิชา</th>
                  <th className="px-4 py-3 text-center">ท-ป-น</th>
                  <th className="px-4 py-3 text-center">ชม./สัปดาห์</th>
                  <th className="px-4 py-3 text-center">แบ่งคาบ</th>
                  <th className="px-4 py-3 text-center">ประเภทห้อง</th>
                  <th className="px-4 py-3 text-right">จัดการ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {db.subjects.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-mono text-xs">{s.subjectCode}</td>
                    <td className="px-4 py-3 font-medium text-slate-900">{s.subjectName}</td>
                    <td className="px-4 py-3 text-center text-xs">
                      {s.theoryHours}-{s.practiceHours}-{s.credits}
                    </td>
                    <td className="px-4 py-3 text-center font-semibold">{s.periodsPerWeek}</td>
                    <td className="px-4 py-3 text-center text-xs text-slate-500">
                      {s.preferredBlocks.join('+')}
                    </td>
                    <td className="px-4 py-3 text-center text-xs">
                      <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                        {s.requiredRoomType === 'lab'
                          ? 'ปฏิบัติการ'
                          : s.requiredRoomType === 'lecture'
                          ? 'บรรยาย'
                          : 'ภายนอก'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap space-x-1">
                      <button
                        onClick={() => {
                          setEditingSubject(s);
                          setBlocksText(s.preferredBlocks.join(', '));
                        }}
                        className="p-1.5 rounded-md text-slate-500 hover:bg-slate-100 hover:text-indigo-600 cursor-pointer"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => {
                          if (window.confirm(`ลบรายวิชา ${s.subjectName} หรือไม่?`)) {
                            deleteRecord('subjects', s.id);
                          }
                        }}
                        className="p-1.5 rounded-md text-slate-500 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 3. STUDENT GROUPS */}
      {subTab === 'groups' && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-slate-200 flex items-center justify-between">
            <h3 className="font-semibold text-slate-900">
              ข้อมูลกลุ่มเรียน ({db.studentGroups.length} กลุ่ม)
            </h3>
            <button
              onClick={() =>
                setEditingGroup({
                  id: '',
                  groupCode: '',
                  name: '',
                  shortName: '',
                  level: 'ปวช.',
                  yearLevel: 1,
                  studentCount: 25,
                  departmentId: db.departments[0]?.id || 'dept-901',
                })
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-medium bg-indigo-600 text-white hover:bg-indigo-700 cursor-pointer"
            >
              <Plus className="w-4 h-4" /> เพิ่มกลุ่มเรียน
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-xs text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3">รหัสกลุ่ม</th>
                  <th className="px-4 py-3">ชื่อย่อ</th>
                  <th className="px-4 py-3">ชื่อกลุ่มเรียน</th>
                  <th className="px-4 py-3 text-center">ระดับ / ชั้นปี</th>
                  <th className="px-4 py-3 text-center">จำนวนนักศึกษา</th>
                  <th className="px-4 py-3 text-right">จัดการ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {db.studentGroups.map((g) => (
                  <tr key={g.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-mono text-xs">{g.groupCode}</td>
                    <td className="px-4 py-3 font-semibold text-indigo-700">{g.shortName}</td>
                    <td className="px-4 py-3 text-slate-900">{g.name}</td>
                    <td className="px-4 py-3 text-center text-xs">
                      {g.level} ปี {g.yearLevel}
                    </td>
                    <td className="px-4 py-3 text-center">{g.studentCount}</td>
                    <td className="px-4 py-3 text-right space-x-1">
                      <button
                        onClick={() => setEditingGroup(g)}
                        className="p-1.5 rounded-md text-slate-500 hover:bg-slate-100 hover:text-indigo-600 cursor-pointer"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => {
                          if (window.confirm(`ลบกลุ่ม ${g.shortName} หรือไม่?`)) {
                            deleteRecord('studentGroups', g.id);
                          }
                        }}
                        className="p-1.5 rounded-md text-slate-500 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 4. ROOMS */}
      {subTab === 'rooms' && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-slate-200 flex items-center justify-between">
            <h3 className="font-semibold text-slate-900">
              ข้อมูลห้องเรียน ({db.rooms.length} ห้อง)
            </h3>
            <button
              onClick={() =>
                setEditingRoom({
                  id: '',
                  roomCode: '',
                  roomName: '',
                  roomType: 'lab',
                  capacity: 40,
                  departmentId: db.departments[0]?.id || 'dept-901',
                })
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-medium bg-indigo-600 text-white hover:bg-indigo-700 cursor-pointer"
            >
              <Plus className="w-4 h-4" /> เพิ่มห้องเรียน
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-xs text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3">รหัสห้อง</th>
                  <th className="px-4 py-3">ชื่อห้อง</th>
                  <th className="px-4 py-3 text-center">ประเภท</th>
                  <th className="px-4 py-3 text-center">ความจุ (คน)</th>
                  <th className="px-4 py-3 text-right">จัดการ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {db.rooms.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-semibold text-slate-900">{r.roomCode}</td>
                    <td className="px-4 py-3 text-slate-700">{r.roomName}</td>
                    <td className="px-4 py-3 text-center text-xs">
                      {r.roomType === 'lab'
                        ? 'ห้องปฏิบัติการ'
                        : r.roomType === 'lecture'
                        ? 'ห้องบรรยาย'
                        : 'สถานประกอบการ/ภายนอก'}
                    </td>
                    <td className="px-4 py-3 text-center">{r.capacity}</td>
                    <td className="px-4 py-3 text-right space-x-1">
                      <button
                        onClick={() => setEditingRoom(r)}
                        className="p-1.5 rounded-md text-slate-500 hover:bg-slate-100 hover:text-indigo-600 cursor-pointer"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => {
                          if (window.confirm(`ลบห้อง ${r.roomCode} หรือไม่?`)) {
                            deleteRecord('rooms', r.id);
                          }
                        }}
                        className="p-1.5 rounded-md text-slate-500 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 5. DEPARTMENTS */}
      {subTab === 'departments' && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-slate-200 flex items-center justify-between">
            <h3 className="font-semibold text-slate-900">
              ข้อมูลแผนกวิชา ({db.departments.length} แผนก)
            </h3>
            <button
              onClick={() => setEditingDept({ id: '', code: '', name: '' })}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-medium bg-indigo-600 text-white hover:bg-indigo-700 cursor-pointer"
            >
              <Plus className="w-4 h-4" /> เพิ่มแผนกวิชา
            </button>
          </div>
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-xs text-slate-600 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3">รหัสแผนก</th>
                <th className="px-4 py-3">ชื่อแผนกวิชา</th>
                <th className="px-4 py-3 text-right">จัดการ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {db.departments.map((d) => (
                <tr key={d.id}>
                  <td className="px-4 py-3 font-mono">{d.code}</td>
                  <td className="px-4 py-3 font-medium text-slate-900">{d.name}</td>
                  <td className="px-4 py-3 text-right space-x-1">
                    <button
                      onClick={() => setEditingDept(d)}
                      className="p-1.5 rounded-md text-slate-500 hover:bg-slate-100 hover:text-indigo-600 cursor-pointer"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => deleteRecord('departments', d.id)}
                      className="p-1.5 rounded-md text-slate-500 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* 6. TERMS */}
      {subTab === 'terms' && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-slate-200 flex items-center justify-between">
            <h3 className="font-semibold text-slate-900">ข้อมูลภาคเรียน ({db.terms.length})</h3>
            <button
              onClick={() =>
                setEditingTerm({ id: '', semester: 1, academicYear: '2569', isActive: false })
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-medium bg-indigo-600 text-white hover:bg-indigo-700 cursor-pointer"
            >
              <Plus className="w-4 h-4" /> เพิ่มภาคเรียน
            </button>
          </div>
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-xs text-slate-600 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3">ภาคเรียนที่</th>
                <th className="px-4 py-3">ปีการศึกษา</th>
                <th className="px-4 py-3">สถานะใช้งาน</th>
                <th className="px-4 py-3 text-right">จัดการ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {db.terms.map((tm) => (
                <tr key={tm.id}>
                  <td className="px-4 py-3 font-medium">{tm.semester}</td>
                  <td className="px-4 py-3">{tm.academicYear}</td>
                  <td className="px-4 py-3">
                    {tm.isActive ? (
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700">
                        กำลังใช้งานอยู่
                      </span>
                    ) : (
                      <button
                        onClick={() => setActiveTerm(tm.id)}
                        className="text-xs text-indigo-600 hover:underline cursor-pointer"
                      >
                        ตั้งเป็นภาคเรียนปัจจุบัน
                      </button>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right space-x-1">
                    <button
                      onClick={() => setEditingTerm(tm)}
                      className="p-1.5 rounded-md text-slate-500 hover:bg-slate-100 hover:text-indigo-600 cursor-pointer"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    {!tm.isActive && (
                      <button
                        onClick={() => deleteRecord('terms', tm.id)}
                        className="p-1.5 rounded-md text-slate-500 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* 7. SCHOOL */}
      {subTab === 'school' && (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            await upsertRecord('schools', schoolForm);
            setSchoolSavedMsg('บันทึกข้อมูลสถานศึกษาเรียบร้อยแล้ว');
            setTimeout(() => setSchoolSavedMsg(''), 3000);
          }}
          className="bg-white rounded-xl border border-slate-200 shadow-xs p-6 space-y-5 max-w-3xl"
        >
          <h3 className="font-semibold text-lg text-slate-900">ข้อมูลชื่อสถานศึกษาและผู้ลงนาม</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">ชื่อสถานศึกษา</label>
              <input
                type="text"
                required
                value={schoolForm.name}
                onChange={(e) => setSchoolForm({ ...schoolForm, name: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">ที่อยู่ / จังหวัด</label>
              <input
                type="text"
                value={schoolForm.address || ''}
                onChange={(e) => setSchoolForm({ ...schoolForm, address: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              URL โลโก้สถานศึกษา (ไม่บังคับ)
            </label>
            <input
              type="text"
              placeholder="https://..."
              value={schoolForm.logoUrl || ''}
              onChange={(e) => setSchoolForm({ ...schoolForm, logoUrl: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>

          <div className="space-y-3">
            <div className="text-sm font-medium text-slate-800">
              ผู้ลงนามท้ายตารางสอน (4 ตำแหน่ง)
            </div>
            {schoolForm.signatories.map((sig, i) => (
              <div key={i} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  value={sig.role}
                  onChange={(e) => {
                    const next = [...schoolForm.signatories];
                    next[i] = { ...sig, role: e.target.value };
                    setSchoolForm({ ...schoolForm, signatories: next });
                  }}
                  placeholder="ตำแหน่ง"
                  className="px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
                <input
                  type="text"
                  value={sig.name}
                  onChange={(e) => {
                    const next = [...schoolForm.signatories];
                    next[i] = { ...sig, name: e.target.value };
                    setSchoolForm({ ...schoolForm, signatories: next });
                  }}
                  placeholder="ชื่อ-สกุล"
                  className="px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
            ))}
          </div>

          <div className="flex items-center gap-3">
            <button
              type="submit"
              className="px-5 py-2 rounded-lg text-sm font-medium bg-indigo-600 text-white hover:bg-indigo-700 cursor-pointer"
            >
              บันทึกข้อมูลสถานศึกษา
            </button>
            {schoolSavedMsg && (
              <span className="text-sm text-emerald-600 font-medium">{schoolSavedMsg}</span>
            )}
          </div>
        </form>
      )}

      {/* MODAL: Edit Teacher */}
      {editingTeacher && (
        <Modal
          title={editingTeacher.id ? 'แก้ไขข้อมูลครู' : 'เพิ่มข้อมูลครู'}
          onClose={() => setEditingTeacher(null)}
        >
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await upsertRecord('teachers', {
                ...editingTeacher,
                id: editingTeacher.id || uid('t'),
              });
              setEditingTeacher(null);
            }}
            className="space-y-3"
          >
            <div className="grid grid-cols-2 gap-3">
              <Field label="รหัสครู">
                <input
                  required
                  value={editingTeacher.teacherCode}
                  onChange={(e) =>
                    setEditingTeacher({ ...editingTeacher, teacherCode: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </Field>
              <Field label="ชื่อเล่น">
                <input
                  value={editingTeacher.nickname || ''}
                  onChange={(e) =>
                    setEditingTeacher({ ...editingTeacher, nickname: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </Field>
            </div>
            <Field label="ชื่อ-สกุล">
              <input
                required
                value={editingTeacher.fullName}
                onChange={(e) =>
                  setEditingTeacher({ ...editingTeacher, fullName: e.target.value })
                }
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </Field>
            <Field label="วุฒิการศึกษา">
              <input
                value={editingTeacher.education}
                onChange={(e) =>
                  setEditingTeacher({ ...editingTeacher, education: e.target.value })
                }
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </Field>
            <Field label="ตำแหน่งพิเศษ">
              <input
                value={editingTeacher.specialPosition || ''}
                onChange={(e) =>
                  setEditingTeacher({ ...editingTeacher, specialPosition: e.target.value })
                }
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="คาบสอนขั้นต่ำ/สัปดาห์">
                <input
                  type="number"
                  min={0}
                  max={50}
                  value={editingTeacher.minPeriods}
                  onChange={(e) =>
                    setEditingTeacher({ ...editingTeacher, minPeriods: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </Field>
              <Field label="คาบสอนสูงสุด/สัปดาห์">
                <input
                  type="number"
                  min={1}
                  max={55}
                  value={editingTeacher.maxPeriods}
                  onChange={(e) =>
                    setEditingTeacher({ ...editingTeacher, maxPeriods: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </Field>
            </div>
            <div className="pt-2 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingTeacher(null)}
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
        </Modal>
      )}

      {/* MODAL: Teacher Soft Constraints (Unavailable + Home Room) */}
      {constraintTeacher && (
        <Modal
          title={`เงื่อนไขรอง: ${constraintTeacher.fullName}`}
          onClose={() => setConstraintTeacher(null)}
          wide
        >
          <div className="space-y-5">
            <div>
              <h4 className="text-sm font-semibold text-slate-800 mb-1">
                1. วัน/คาบที่ไม่สะดวกสอน (คลิกเพื่อสลับสถานะ)
              </h4>
              <p className="text-xs text-slate-500 mb-3">
                ช่องสีแดง = ครูไม่ต้องการสอนในเวลานั้น (Soft Constraint)
              </p>
              <div className="overflow-x-auto">
                <table className="w-full text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-100">
                      <th className="border border-slate-200 p-1.5 text-left">วัน / คาบ</th>
                      {PERIODS.map((p) => (
                        <th key={p.value} className="border border-slate-200 p-1.5 text-center">
                          คาบ {p.value}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {DAYS.map((d) => (
                      <tr key={d.value}>
                        <td className="border border-slate-200 p-1.5 font-medium whitespace-nowrap">
                          {d.label}
                        </td>
                        {PERIODS.map((p) => {
                          const isActivity = d.value === 3 && (p.value === 8 || p.value === 9);
                          const isUnavail = constraintTeacher.unavailableSlots.some(
                            (s) => s.day === d.value && s.period === p.value
                          );
                          return (
                            <td key={p.value} className="border border-slate-200 p-0.5 text-center">
                              {isActivity ? (
                                <div className="py-1.5 rounded bg-amber-100 text-amber-800 font-medium">
                                  กิจกรรม
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => toggleUnavailable(d.value, p.value)}
                                  className={`w-full py-1.5 rounded transition cursor-pointer ${
                                    isUnavail
                                      ? 'bg-rose-500 text-white font-semibold'
                                      : 'bg-slate-50 hover:bg-slate-100 text-slate-500'
                                  }`}
                                >
                                  {isUnavail ? 'ไม่ว่าง' : 'ว่าง'}
                                </button>
                              )}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
              <label className="flex items-center gap-2 text-sm font-semibold text-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={!!constraintTeacher.homeRoom?.enabled}
                  onChange={(e) =>
                    setConstraintTeacher({
                      ...constraintTeacher,
                      homeRoom: {
                        enabled: e.target.checked,
                        day: constraintTeacher.homeRoom?.day || 1,
                        period: constraintTeacher.homeRoom?.period || 1,
                        groupId:
                          constraintTeacher.homeRoom?.groupId ||
                          db.studentGroups[0]?.id ||
                          '',
                      },
                    })
                  }
                />
                <span>2. กำหนดคาบ Home Room (1 คาบ/สัปดาห์)</span>
              </label>

              {constraintTeacher.homeRoom?.enabled && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <Field label="กลุ่มเรียน">
                    <select
                      value={constraintTeacher.homeRoom.groupId}
                      onChange={(e) =>
                        setConstraintTeacher({
                          ...constraintTeacher,
                          homeRoom: {
                            ...constraintTeacher.homeRoom!,
                            groupId: e.target.value,
                          },
                        })
                      }
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                    >
                      {db.studentGroups.map((g) => (
                        <option key={g.id} value={g.id}>
                          {g.shortName} - {g.name}
                        </option>
                      ))}
                    </select>
                  </Field>
                  <Field label="วัน">
                    <select
                      value={constraintTeacher.homeRoom.day}
                      onChange={(e) =>
                        setConstraintTeacher({
                          ...constraintTeacher,
                          homeRoom: {
                            ...constraintTeacher.homeRoom!,
                            day: Number(e.target.value) as DayOfWeek,
                          },
                        })
                      }
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                    >
                      {DAYS.map((d) => (
                        <option key={d.value} value={d.value}>
                          {d.label}
                        </option>
                      ))}
                    </select>
                  </Field>
                  <Field label="คาบ">
                    <select
                      value={constraintTeacher.homeRoom.period}
                      onChange={(e) =>
                        setConstraintTeacher({
                          ...constraintTeacher,
                          homeRoom: {
                            ...constraintTeacher.homeRoom!,
                            period: Number(e.target.value) as PeriodNumber,
                          },
                        })
                      }
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                    >
                      {PERIODS.map((p) => (
                        <option key={p.value} value={p.value}>
                          คาบ {p.value} ({p.time})
                        </option>
                      ))}
                    </select>
                  </Field>
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConstraintTeacher(null)}
                className="px-4 py-2 rounded-lg text-sm border border-slate-300 cursor-pointer"
              >
                ยกเลิก
              </button>
              <button
                type="button"
                onClick={async () => {
                  await upsertRecord('teachers', constraintTeacher);
                  setConstraintTeacher(null);
                }}
                className="px-4 py-2 rounded-lg text-sm bg-indigo-600 text-white cursor-pointer"
              >
                บันทึกเงื่อนไขรอง
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* MODAL: Subject */}
      {editingSubject && (
        <Modal
          title={editingSubject.id ? 'แก้ไขรายวิชา' : 'เพิ่มรายวิชา'}
          onClose={() => setEditingSubject(null)}
        >
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const parsedBlocks = blocksText
                .split(',')
                .map((x) => Number(x.trim()))
                .filter((x) => !Number.isNaN(x) && x > 0);
              const blocks =
                parsedBlocks.length > 0
                  ? parsedBlocks
                  : getDefaultBlocks(editingSubject.periodsPerWeek);
              await upsertRecord('subjects', {
                ...editingSubject,
                id: editingSubject.id || uid('s'),
                preferredBlocks: blocks,
              });
              setEditingSubject(null);
            }}
            className="space-y-3"
          >
            <Field label="รหัสวิชา">
              <input
                required
                value={editingSubject.subjectCode}
                onChange={(e) =>
                  setEditingSubject({ ...editingSubject, subjectCode: e.target.value })
                }
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </Field>
            <Field label="ชื่อวิชา">
              <input
                required
                value={editingSubject.subjectName}
                onChange={(e) =>
                  setEditingSubject({ ...editingSubject, subjectName: e.target.value })
                }
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </Field>
            <div className="grid grid-cols-4 gap-2">
              <Field label="ท.">
                <input
                  type="number"
                  min={0}
                  value={editingSubject.theoryHours}
                  onChange={(e) =>
                    setEditingSubject({ ...editingSubject, theoryHours: Number(e.target.value) })
                  }
                  className="w-full px-2 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </Field>
              <Field label="ป.">
                <input
                  type="number"
                  min={0}
                  value={editingSubject.practiceHours}
                  onChange={(e) =>
                    setEditingSubject({ ...editingSubject, practiceHours: Number(e.target.value) })
                  }
                  className="w-full px-2 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </Field>
              <Field label="น.">
                <input
                  type="number"
                  min={0}
                  value={editingSubject.credits}
                  onChange={(e) =>
                    setEditingSubject({ ...editingSubject, credits: Number(e.target.value) })
                  }
                  className="w-full px-2 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </Field>
              <Field label="คาบ/สัปดาห์">
                <input
                  type="number"
                  min={1}
                  max={12}
                  value={editingSubject.periodsPerWeek}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    setEditingSubject({ ...editingSubject, periodsPerWeek: val });
                    setBlocksText(getDefaultBlocks(val).join(', '));
                  }}
                  className="w-full px-2 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </Field>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Field label="ประเภทห้อง">
                <select
                  value={editingSubject.requiredRoomType}
                  onChange={(e) =>
                    setEditingSubject({
                      ...editingSubject,
                      requiredRoomType: e.target.value as RoomType,
                    })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                >
                  <option value="lab">ห้องปฏิบัติการ</option>
                  <option value="lecture">ห้องบรรยาย</option>
                  <option value="external">สถานประกอบการ</option>
                </select>
              </Field>
              <Field label="แบ่งคาบ (เช่น 3, 2)">
                <input
                  value={blocksText}
                  onChange={(e) => setBlocksText(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </Field>
            </div>
            <div className="pt-2 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingSubject(null)}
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
        </Modal>
      )}

      {/* MODAL: Group */}
      {editingGroup && (
        <Modal
          title={editingGroup.id ? 'แก้ไขกลุ่มเรียน' : 'เพิ่มกลุ่มเรียน'}
          onClose={() => setEditingGroup(null)}
        >
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await upsertRecord('studentGroups', {
                ...editingGroup,
                id: editingGroup.id || uid('g'),
              });
              setEditingGroup(null);
            }}
            className="space-y-3"
          >
            <div className="grid grid-cols-2 gap-3">
              <Field label="รหัสกลุ่มเรียน">
                <input
                  required
                  value={editingGroup.groupCode}
                  onChange={(e) =>
                    setEditingGroup({ ...editingGroup, groupCode: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </Field>
              <Field label="ชื่อย่อ (เช่น IT.1/1)">
                <input
                  required
                  value={editingGroup.shortName}
                  onChange={(e) =>
                    setEditingGroup({ ...editingGroup, shortName: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </Field>
            </div>
            <Field label="ชื่อกลุ่มเรียน">
              <input
                required
                value={editingGroup.name}
                onChange={(e) => setEditingGroup({ ...editingGroup, name: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </Field>
            <div className="grid grid-cols-3 gap-2">
              <Field label="ระดับ">
                <select
                  value={editingGroup.level}
                  onChange={(e) =>
                    setEditingGroup({
                      ...editingGroup,
                      level: e.target.value as EducationLevel,
                    })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                >
                  <option value="ปวช.">ปวช.</option>
                  <option value="ปวส.">ปวส.</option>
                </select>
              </Field>
              <Field label="ชั้นปี">
                <input
                  type="number"
                  min={1}
                  max={3}
                  value={editingGroup.yearLevel}
                  onChange={(e) =>
                    setEditingGroup({ ...editingGroup, yearLevel: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </Field>
              <Field label="จำนวนนักศึกษา">
                <input
                  type="number"
                  min={1}
                  value={editingGroup.studentCount}
                  onChange={(e) =>
                    setEditingGroup({ ...editingGroup, studentCount: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </Field>
            </div>
            <div className="pt-2 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingGroup(null)}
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
        </Modal>
      )}

      {/* MODAL: Room */}
      {editingRoom && (
        <Modal
          title={editingRoom.id ? 'แก้ไขห้องเรียน' : 'เพิ่มห้องเรียน'}
          onClose={() => setEditingRoom(null)}
        >
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await upsertRecord('rooms', {
                ...editingRoom,
                id: editingRoom.id || uid('r'),
              });
              setEditingRoom(null);
            }}
            className="space-y-3"
          >
            <Field label="รหัสห้อง (เช่น IT4)">
              <input
                required
                value={editingRoom.roomCode}
                onChange={(e) => setEditingRoom({ ...editingRoom, roomCode: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </Field>
            <Field label="ชื่อห้อง">
              <input
                required
                value={editingRoom.roomName}
                onChange={(e) => setEditingRoom({ ...editingRoom, roomName: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="ประเภทห้อง">
                <select
                  value={editingRoom.roomType}
                  onChange={(e) =>
                    setEditingRoom({ ...editingRoom, roomType: e.target.value as RoomType })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                >
                  <option value="lab">ห้องปฏิบัติการ</option>
                  <option value="lecture">ห้องบรรยาย</option>
                  <option value="external">สถานประกอบการ</option>
                </select>
              </Field>
              <Field label="ความจุ (คน)">
                <input
                  type="number"
                  min={1}
                  value={editingRoom.capacity}
                  onChange={(e) =>
                    setEditingRoom({ ...editingRoom, capacity: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </Field>
            </div>
            <div className="pt-2 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingRoom(null)}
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
        </Modal>
      )}

      {/* MODAL: Dept */}
      {editingDept && (
        <Modal
          title={editingDept.id ? 'แก้ไขแผนกวิชา' : 'เพิ่มแผนกวิชา'}
          onClose={() => setEditingDept(null)}
        >
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await upsertRecord('departments', {
                ...editingDept,
                id: editingDept.id || uid('dept'),
              });
              setEditingDept(null);
            }}
            className="space-y-3"
          >
            <Field label="รหัสแผนกวิชา">
              <input
                required
                value={editingDept.code}
                onChange={(e) => setEditingDept({ ...editingDept, code: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </Field>
            <Field label="ชื่อแผนกวิชา">
              <input
                required
                value={editingDept.name}
                onChange={(e) => setEditingDept({ ...editingDept, name: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </Field>
            <div className="pt-2 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingDept(null)}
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
        </Modal>
      )}

      {/* MODAL: Term */}
      {editingTerm && (
        <Modal
          title={editingTerm.id ? 'แก้ไขภาคเรียน' : 'เพิ่มภาคเรียน'}
          onClose={() => setEditingTerm(null)}
        >
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await upsertRecord('terms', {
                ...editingTerm,
                id: editingTerm.id || uid('term'),
              });
              setEditingTerm(null);
            }}
            className="space-y-3"
          >
            <Field label="ภาคเรียนที่">
              <input
                type="number"
                min={1}
                max={3}
                required
                value={editingTerm.semester}
                onChange={(e) =>
                  setEditingTerm({ ...editingTerm, semester: Number(e.target.value) })
                }
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </Field>
            <Field label="ปีการศึกษา">
              <input
                required
                value={editingTerm.academicYear}
                onChange={(e) =>
                  setEditingTerm({ ...editingTerm, academicYear: e.target.value })
                }
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </Field>
            <div className="pt-2 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingTerm(null)}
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
        </Modal>
      )}
    </div>
  );
};

const Field: React.FC<{ label: string; children: React.ReactNode }> = ({ label, children }) => (
  <div>
    <label className="block text-xs font-medium text-slate-600 mb-1">{label}</label>
    {children}
  </div>
);

const Modal: React.FC<{
  title: string;
  onClose: () => void;
  wide?: boolean;
  children: React.ReactNode;
}> = ({ title, onClose, wide, children }) => (
  <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
    <div
      className={`bg-white rounded-2xl shadow-xl border border-slate-200 w-full ${
        wide ? 'max-w-4xl' : 'max-w-lg'
      } max-h-[90vh] flex flex-col`}
    >
      <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
        <h3 className="font-semibold text-slate-900">{title}</h3>
        <button
          onClick={onClose}
          className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>
      <div className="p-5 overflow-y-auto">{children}</div>
    </div>
  </div>
);
