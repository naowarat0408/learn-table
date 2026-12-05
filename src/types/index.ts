export type DayOfWeek = 1 | 2 | 3 | 4 | 5; // 1=Mon ... 5=Fri
export type PeriodNumber = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11;

export interface Signatory {
  role: string;
  name: string;
}

export interface School {
  id: string;
  name: string;
  address?: string;
  logoUrl?: string;
  signatories: Signatory[];
}

export interface Department {
  id: string;
  code: string;
  name: string;
}

export interface Term {
  id: string;
  semester: number;
  academicYear: string;
  isActive: boolean;
}

export interface TimeSlotRef {
  day: DayOfWeek;
  period: PeriodNumber;
}

export interface HomeRoomPreference {
  enabled: boolean;
  day: DayOfWeek;
  period: PeriodNumber;
  groupId: string;
}

export interface Teacher {
  id: string;
  teacherCode: string;
  fullName: string;
  nickname?: string;
  education: string;
  specialPosition?: string;
  departmentId: string;
  minPeriods: number;
  maxPeriods: number;
  unavailableSlots: TimeSlotRef[];
  homeRoom?: HomeRoomPreference;
}

export type RoomType = 'lecture' | 'lab' | 'external';

export interface Room {
  id: string;
  roomCode: string;
  roomName: string;
  roomType: RoomType;
  capacity: number;
  departmentId: string;
}

export type EducationLevel = 'ปวช.' | 'ปวส.';

export interface StudentGroup {
  id: string;
  groupCode: string;
  name: string;
  shortName: string;
  level: EducationLevel;
  yearLevel: number;
  studentCount: number;
  advisorTeacherId?: string;
  departmentId: string;
}

export interface Subject {
  id: string;
  subjectCode: string;
  subjectName: string;
  theoryHours: number;
  practiceHours: number;
  credits: number;
  periodsPerWeek: number;
  requiredRoomType: RoomType;
  preferredBlocks: number[]; // e.g., [3, 2] for 5 periods
}

export interface CourseOffering {
  id: string;
  termId: string;
  subjectId: string;
  teacherId: string;
  groupIds: string[];
  isMergedGroup: boolean;
  roomId?: string; // Optional specific room; solver assigns one if empty
  periodsPerWeek: number;
  blocks: number[]; // e.g., [3, 2]
  note?: string;
}

export type SlotType = 'class' | 'activity' | 'homeroom';

export interface ScheduleSlot {
  id: string;
  offeringId?: string;
  subjectCode: string;
  subjectName: string;
  teacherId: string;
  groupIds: string[];
  roomId: string;
  day: DayOfWeek;
  startPeriod: PeriodNumber;
  duration: number;
  type: SlotType;
  note?: string;
}

export interface ConstraintViolation {
  code: string;
  severity: 'hard' | 'soft';
  message: string;
  relatedIds?: string[];
}

export interface ConstraintSummary {
  hardPassed: boolean;
  hardViolations: ConstraintViolation[];
  softScore: number; // 0-100%
  softViolations: ConstraintViolation[];
  teacherLoads: {
    teacherId: string;
    teacherName: string;
    periods: number;
    inRange: boolean;
  }[];
}

export interface Timetable {
  id: string;
  termId: string;
  name: string;
  status: 'draft' | 'published';
  updatedAt: string;
  slots: ScheduleSlot[];
  summary: ConstraintSummary;
}

export interface AppDatabase {
  schools: School[];
  departments: Department[];
  terms: Term[];
  teachers: Teacher[];
  rooms: Room[];
  studentGroups: StudentGroup[];
  subjects: Subject[];
  courseOfferings: CourseOffering[];
  timetables: Timetable[];
}
