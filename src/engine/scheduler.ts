import {
  DAYS,
  LUNCH_PERIODS,
  PERIODS,
  TEACHER_MAX_PERIODS,
  TEACHER_MIN_PERIODS,
  WEDNESDAY_ACTIVITY,
} from '../constants/schedule';
import type {
  AppDatabase,
  ConstraintSummary,
  ConstraintViolation,
  CourseOffering,
  DayOfWeek,
  PeriodNumber,
  Room,
  ScheduleSlot,
  StudentGroup,
  Subject,
  Teacher,
} from '../types';

export interface SolverOptions {
  termId: string;
  includeActivityInTeacherLoad: boolean;
  includeHomeRoomInTeacherLoad: boolean;
  enforceTeacherMinMaxHard: boolean;
}

interface PlacementTask {
  id: string;
  offering: CourseOffering;
  subject: Subject;
  teacher: Teacher;
  duration: number;
  blockIndex: number;
}

function getRoomPool(subject: Subject, offering: CourseOffering, rooms: Room[]): Room[] {
  if (offering.roomId) {
    const specific = rooms.find((r) => r.id === offering.roomId);
    if (specific) return [specific];
  }
  const matched = rooms.filter((r) => r.roomType === subject.requiredRoomType);
  if (matched.length > 0) return matched;
  const nonExternal = rooms.filter((r) => r.roomType !== 'external');
  return nonExternal.length > 0 ? nonExternal : rooms;
}

export function isReservedActivitySlot(day: DayOfWeek, period: PeriodNumber): boolean {
  return day === WEDNESDAY_ACTIVITY.day && WEDNESDAY_ACTIVITY.periods.includes(period);
}

export function getPeriodsRange(start: PeriodNumber, duration: number): PeriodNumber[] {
  const result: PeriodNumber[] = [];
  for (let p = start; p < start + duration; p++) {
    result.push(p as PeriodNumber);
  }
  return result;
}

export function canPlaceBlock(
  slots: ScheduleSlot[],
  params: {
    day: DayOfWeek;
    startPeriod: PeriodNumber;
    duration: number;
    teacherId: string;
    groupIds: string[];
    room: Room;
    ignoreSlotId?: string;
  }
): { ok: boolean; reason?: string } {
  const { day, startPeriod, duration, teacherId, groupIds, room, ignoreSlotId } = params;

  if (startPeriod < 1 || startPeriod + duration - 1 > 11) {
    return { ok: false, reason: 'เกินช่วงคาบ 1–11 (08:30–19:30)' };
  }

  const targetPeriods = getPeriodsRange(startPeriod, duration);

  for (const p of targetPeriods) {
    if (isReservedActivitySlot(day, p)) {
      return { ok: false, reason: 'วันพุธ คาบ 8–9 สงวนไว้สำหรับคาบกิจกรรม' };
    }
  }

  const sameDaySlots = slots.filter((s) => s.day === day && s.id !== ignoreSlotId);

  // Check teacher, group, and room overlaps
  for (const existing of sameDaySlots) {
    const existingPeriods = getPeriodsRange(existing.startPeriod, existing.duration);
    const overlaps = targetPeriods.some((p) => existingPeriods.includes(p));
    if (!overlaps) continue;

    if (existing.teacherId && existing.teacherId === teacherId) {
      return { ok: false, reason: 'ครูผู้สอนมีคาบสอนซ้ำในเวลานี้' };
    }

    const groupOverlap = existing.groupIds.some((gId) => groupIds.includes(gId));
    if (groupOverlap) {
      return { ok: false, reason: 'กลุ่มเรียนมีวิชาอื่นในเวลานี้' };
    }

    if (
      room.roomType !== 'external' &&
      existing.roomId === room.id &&
      existing.type !== 'activity'
    ) {
      return { ok: false, reason: `ห้อง ${room.roomCode} ถูกใช้งานในเวลานี้` };
    }
  }

  // Hard constraint: each student group must keep at least 1 free period in {4, 5}
  const touchesLunch = targetPeriods.some((p) => LUNCH_PERIODS.includes(p));
  if (touchesLunch) {
    for (const gId of groupIds) {
      const occupiedLunch = new Set<PeriodNumber>();
      for (const p of targetPeriods) {
        if (LUNCH_PERIODS.includes(p)) occupiedLunch.add(p);
      }
      for (const existing of sameDaySlots) {
        if (!existing.groupIds.includes(gId)) continue;
        const existingPeriods = getPeriodsRange(existing.startPeriod, existing.duration);
        for (const p of existingPeriods) {
          if (LUNCH_PERIODS.includes(p)) occupiedLunch.add(p);
        }
      }
      if (LUNCH_PERIODS.every((lp) => occupiedLunch.has(lp))) {
        return { ok: false, reason: 'กลุ่มเรียนต้องมีคาบพักกลางวัน (คาบ 4 หรือ 5 อย่างน้อย 1 คาบ)' };
      }
    }
  }

  return { ok: true };
}

function scorePlacement(
  slots: ScheduleSlot[],
  task: PlacementTask,
  day: DayOfWeek,
  startPeriod: PeriodNumber,
  room: Room
): number {
  let score = 0;
  const targetPeriods = getPeriodsRange(startPeriod, task.duration);

  // Soft 1: Teacher unavailable slots
  for (const p of targetPeriods) {
    const isUnavailable = task.teacher.unavailableSlots.some(
      (u) => u.day === day && u.period === p
    );
    if (isUnavailable) {
      score -= 1000;
    }
  }

  // Prefer spreading blocks of the same offering across different days
  const sameOfferingSameDay = slots.some(
    (s) => s.offeringId === task.offering.id && s.day === day
  );
  if (sameOfferingSameDay) {
    score -= 120;
  }

  // Prefer preferred room type exact match
  if (room.roomType === task.subject.requiredRoomType) {
    score += 20;
  }

  // Prefer earlier daytime periods (1-8) over evening periods (10-11)
  if (startPeriod + task.duration - 1 <= 9) {
    score += 15;
  } else {
    score -= (startPeriod + task.duration - 1 - 9) * 15;
  }

  // Prefer keeping groups' schedules compact (adjacent to existing classes on same day)
  const groupSlotsToday = slots.filter(
    (s) => s.day === day && s.groupIds.some((g) => task.offering.groupIds.includes(g))
  );
  if (groupSlotsToday.length > 0) {
    const touchesExisting = groupSlotsToday.some((s) => {
      const end = s.startPeriod + s.duration;
      return end === startPeriod || startPeriod + task.duration === s.startPeriod;
    });
    if (touchesExisting) score += 12;
  }

  return score;
}

export function evaluateTimetable(
  slots: ScheduleSlot[],
  db: AppDatabase,
  options: SolverOptions
): ConstraintSummary {
  const hardViolations: ConstraintViolation[] = [];
  const softViolations: ConstraintViolation[] = [];

  const termOfferings = db.courseOfferings.filter((o) => o.termId === options.termId);
  const teacherMap = new Map(db.teachers.map((t) => [t.id, t]));
  const groupMap = new Map(db.studentGroups.map((g) => [g.id, g]));
  const roomMap = new Map(db.rooms.map((r) => [r.id, r]));

  // 1. Check all days/periods bounds and Wed 8-9 activity reservation
  for (const slot of slots) {
    if (slot.day < 1 || slot.day > 5 || slot.startPeriod < 1 || slot.startPeriod + slot.duration - 1 > 11) {
      hardViolations.push({
        code: 'INVALID_TIME',
        severity: 'hard',
        message: `${slot.subjectCode} อยู่นอกช่วงวันจันทร์–ศุกร์ คาบ 1–11`,
      });
    }

    if (slot.type !== 'activity') {
      const ps = getPeriodsRange(slot.startPeriod, slot.duration);
      if (ps.some((p) => isReservedActivitySlot(slot.day, p))) {
        hardViolations.push({
          code: 'WED_ACTIVITY_CONFLICT',
          severity: 'hard',
          message: `วิชา ${slot.subjectCode} ไปทับวันพุธ คาบ 8–9 ที่สงวนเป็นคาบกิจกรรม`,
        });
      }
    }
  }

  // Check Wednesday activity presence for groups with classes
  const activeGroupIds = new Set<string>();
  termOfferings.forEach((o) => o.groupIds.forEach((g) => activeGroupIds.add(g)));

  for (const gId of activeGroupIds) {
    const hasActivity = slots.some(
      (s) =>
        s.type === 'activity' &&
        s.day === WEDNESDAY_ACTIVITY.day &&
        s.startPeriod === WEDNESDAY_ACTIVITY.startPeriod &&
        s.groupIds.includes(gId)
    );
    if (!hasActivity) {
      hardViolations.push({
        code: 'MISSING_WED_ACTIVITY',
        severity: 'hard',
        message: `กลุ่ม ${groupMap.get(gId)?.shortName || gId} ยังไม่มีคาบกิจกรรมวันพุธ คาบ 8–9`,
      });
    }
  }

  // 2. Check overlaps per day & period
  for (const day of DAYS) {
    for (const period of PERIODS) {
      const activeAtSlot = slots.filter(
        (s) =>
          s.day === day.value &&
          period.value >= s.startPeriod &&
          period.value < s.startPeriod + s.duration
      );

      // Teacher conflicts
      const seenTeachers = new Map<string, ScheduleSlot>();
      const seenGroups = new Map<string, ScheduleSlot>();
      const seenRooms = new Map<string, ScheduleSlot>();

      for (const s of activeAtSlot) {
        if (s.teacherId) {
          const prev = seenTeachers.get(s.teacherId);
          if (prev) {
            hardViolations.push({
              code: 'TEACHER_CONFLICT',
              severity: 'hard',
              message: `${teacherMap.get(s.teacherId)?.fullName || s.teacherId} สอนชนกันใน${day.label} คาบ ${period.value}`,
            });
          } else {
            seenTeachers.set(s.teacherId, s);
          }
        }

        for (const gId of s.groupIds) {
          const prev = seenGroups.get(gId);
          if (prev) {
            hardViolations.push({
              code: 'GROUP_CONFLICT',
              severity: 'hard',
              message: `กลุ่ม ${groupMap.get(gId)?.shortName || gId} เรียนชนกันใน${day.label} คาบ ${period.value}`,
            });
          } else {
            seenGroups.set(gId, s);
          }
        }

        if (s.roomId && s.type !== 'activity') {
          const room = roomMap.get(s.roomId);
          if (room && room.roomType !== 'external') {
            const prev = seenRooms.get(s.roomId);
            if (prev) {
              hardViolations.push({
                code: 'ROOM_CONFLICT',
                severity: 'hard',
                message: `ห้อง ${room.roomCode} ใช้ซ้ำกันใน${day.label} คาบ ${period.value}`,
              });
            } else {
              seenRooms.set(s.roomId, s);
            }
          }
        }
      }
    }

    // 3. Lunch break check per group per day (at least one of period 4 or 5 must be free)
    for (const gId of activeGroupIds) {
      const p4Busy = slots.some(
        (s) =>
          s.day === day.value &&
          s.groupIds.includes(gId) &&
          4 >= s.startPeriod &&
          4 < s.startPeriod + s.duration
      );
      const p5Busy = slots.some(
        (s) =>
          s.day === day.value &&
          s.groupIds.includes(gId) &&
          5 >= s.startPeriod &&
          5 < s.startPeriod + s.duration
      );
      if (p4Busy && p5Busy) {
        hardViolations.push({
          code: 'NO_LUNCH_BREAK',
          severity: 'hard',
          message: `กลุ่ม ${groupMap.get(gId)?.shortName || gId} ไม่มีคาบพักกลางวัน (คาบ 4 หรือ 5) ใน${day.label}`,
        });
      }
    }
  }

  // 4. Teacher weekly load check (18 - 50 periods/week)
  const teacherLoads = db.teachers.map((t) => {
    const teacherSlots = slots.filter((s) => s.teacherId === t.id);
    let periods = 0;
    for (const s of teacherSlots) {
      if (s.type === 'class') periods += s.duration;
      else if (s.type === 'activity' && options.includeActivityInTeacherLoad) periods += s.duration;
      else if (s.type === 'homeroom' && options.includeHomeRoomInTeacherLoad) periods += s.duration;
    }
    const min = t.minPeriods || TEACHER_MIN_PERIODS;
    const max = t.maxPeriods || TEACHER_MAX_PERIODS;
    const inRange = periods >= min && periods <= max;

    if (!inRange) {
      const msg = `${t.fullName} มีคาบสอน ${periods} คาบ/สัปดาห์ (เกณฑ์ต้องอยู่ระหว่าง ${min}–${max} คาบ)`;
      if (options.enforceTeacherMinMaxHard) {
        hardViolations.push({
          code: 'TEACHER_LOAD_OUT_OF_RANGE',
          severity: 'hard',
          message: msg,
          relatedIds: [t.id],
        });
      } else {
        softViolations.push({
          code: 'TEACHER_LOAD_OUT_OF_RANGE',
          severity: 'soft',
          message: msg,
          relatedIds: [t.id],
        });
      }
    }

    return {
      teacherId: t.id,
      teacherName: t.fullName,
      periods,
      inRange,
    };
  });

  // 5. Soft Constraint checks
  let softTotal = 0;
  let softAchieved = 0;

  if (!options.enforceTeacherMinMaxHard) {
    for (const tl of teacherLoads) {
      softTotal++;
      if (tl.inRange) softAchieved++;
    }
  }

  // Soft 1: Teacher unavailable slots
  for (const s of slots) {
    if (s.type !== 'class' || !s.teacherId) continue;
    const teacher = teacherMap.get(s.teacherId);
    if (!teacher) continue;
    const ps = getPeriodsRange(s.startPeriod, s.duration);
    for (const p of ps) {
      if (teacher.unavailableSlots.length > 0) {
        softTotal++;
        const violated = teacher.unavailableSlots.some(
          (u) => u.day === s.day && u.period === p
        );
        if (violated) {
          softViolations.push({
            code: 'TEACHER_UNAVAILABLE',
            severity: 'soft',
            message: `${teacher.fullName} ถูกจัดสอนวิชา ${s.subjectCode} ในช่วงที่ไม่สะดวก (${DAYS.find((d) => d.value === s.day)?.label} คาบ ${p})`,
          });
        } else {
          softAchieved++;
        }
      }
    }
  }

  // Soft 2: Home Room preference
  for (const t of db.teachers) {
    if (t.homeRoom?.enabled) {
      softTotal++;
      const matched = slots.some(
        (s) =>
          s.type === 'homeroom' &&
          s.teacherId === t.id &&
          s.day === t.homeRoom?.day &&
          s.startPeriod === t.homeRoom?.period
      );
      if (matched) {
        softAchieved++;
      } else {
        const dayLabel = DAYS.find((d) => d.value === t.homeRoom?.day)?.label || '';
        softViolations.push({
          code: 'HOMEROOM_UNMET',
          severity: 'soft',
          message: `ไม่สามารถจัดคาบ Home Room ให้ ${t.fullName} ใน${dayLabel} คาบ ${t.homeRoom.period}`,
        });
      }
    }
  }

  const softScore =
    softTotal === 0
      ? 100
      : Math.max(0, Math.round((softAchieved / softTotal) * 100));

  return {
    hardPassed: hardViolations.length === 0,
    hardViolations,
    softScore,
    softViolations,
    teacherLoads,
  };
}

export function generateTimetable(
  db: AppDatabase,
  options: SolverOptions
): {
  slots: ScheduleSlot[];
  unplacedTasks: { subjectCode: string; subjectName: string; reason: string }[];
  summary: ConstraintSummary;
} {
  const offerings = db.courseOfferings.filter((o) => o.termId === options.termId);
  const subjectMap = new Map(db.subjects.map((s) => [s.id, s]));
  const teacherMap = new Map(db.teachers.map((t) => [t.id, t]));
  const groupMap = new Map(db.studentGroups.map((g) => [g.id, g]));

  const slots: ScheduleSlot[] = [];

  // Step 1: Reserve Wednesday periods 8-9 for Activity for all active student groups
  const activeGroupIds = Array.from(
    new Set(offerings.flatMap((o) => o.groupIds))
  );
  if (activeGroupIds.length > 0) {
    slots.push({
      id: 'slot-wed-activity',
      subjectCode: WEDNESDAY_ACTIVITY.subjectCode,
      subjectName: WEDNESDAY_ACTIVITY.subjectName,
      teacherId: '',
      groupIds: activeGroupIds,
      roomId: '',
      day: WEDNESDAY_ACTIVITY.day,
      startPeriod: WEDNESDAY_ACTIVITY.startPeriod,
      duration: WEDNESDAY_ACTIVITY.duration,
      type: 'activity',
      note: 'คาบกิจกรรม (สงวนเวลา)',
    });
  }

  // Step 2: Try placing Soft Constraint Home Room slots first (if valid)
  for (const teacher of db.teachers) {
    if (!teacher.homeRoom?.enabled || !teacher.homeRoom.groupId) continue;
    const hr = teacher.homeRoom;
    const dummyRoom: Room = {
      id: 'r-homeroom',
      roomCode: 'HR',
      roomName: 'ห้องที่ปรึกษา',
      roomType: 'external',
      capacity: 100,
      departmentId: teacher.departmentId,
    };
    const check = canPlaceBlock(slots, {
      day: hr.day,
      startPeriod: hr.period,
      duration: 1,
      teacherId: teacher.id,
      groupIds: [hr.groupId],
      room: dummyRoom,
    });
    if (check.ok) {
      slots.push({
        id: `slot-hr-${teacher.id}`,
        subjectCode: 'HOMEROOM',
        subjectName: 'กิจกรรมโฮมรูม (Home Room)',
        teacherId: teacher.id,
        groupIds: [hr.groupId],
        roomId: '',
        day: hr.day,
        startPeriod: hr.period,
        duration: 1,
        type: 'homeroom',
      });
    }
  }

  // Step 3: Build placement tasks from offerings
  const tasks: PlacementTask[] = [];
  for (const offering of offerings) {
    const subject = subjectMap.get(offering.subjectId);
    const teacher = teacherMap.get(offering.teacherId);
    if (!subject || !teacher) continue;

    const blocks =
      offering.blocks && offering.blocks.length > 0
        ? offering.blocks
        : [offering.periodsPerWeek];

    blocks.forEach((duration, blockIndex) => {
      tasks.push({
        id: `${offering.id}-b${blockIndex}`,
        offering,
        subject,
        teacher,
        duration,
        blockIndex,
      });
    });
  }

  // Sort by MRV heuristic: merged groups first, larger duration first, teachers with more unavailability/load first
  const teacherTaskCount = new Map<string, number>();
  tasks.forEach((t) => {
    teacherTaskCount.set(
      t.teacher.id,
      (teacherTaskCount.get(t.teacher.id) || 0) + t.duration
    );
  });

  tasks.sort((a, b) => {
    if (a.offering.isMergedGroup !== b.offering.isMergedGroup) {
      return a.offering.isMergedGroup ? -1 : 1;
    }
    if (a.duration !== b.duration) return b.duration - a.duration;
    const loadDiff =
      (teacherTaskCount.get(b.teacher.id) || 0) -
      (teacherTaskCount.get(a.teacher.id) || 0);
    if (loadDiff !== 0) return loadDiff;
    return b.teacher.unavailableSlots.length - a.teacher.unavailableSlots.length;
  });

  // Step 4: Greedy + Backtracking repair placement
  const unplacedTasks: { subjectCode: string; subjectName: string; reason: string }[] = [];

  for (const task of tasks) {
    const roomPool = getRoomPool(task.subject, task.offering, db.rooms);
    let bestCandidate: {
      day: DayOfWeek;
      startPeriod: PeriodNumber;
      room: Room;
      score: number;
    } | null = null;

    for (const day of DAYS) {
      for (const period of PERIODS) {
        if (period.value + task.duration - 1 > 11) continue;
        for (const room of roomPool) {
          const check = canPlaceBlock(slots, {
            day: day.value,
            startPeriod: period.value,
            duration: task.duration,
            teacherId: task.teacher.id,
            groupIds: task.offering.groupIds,
            room,
          });
          if (!check.ok) continue;

          const score = scorePlacement(slots, task, day.value, period.value, room);
          if (!bestCandidate || score > bestCandidate.score) {
            bestCandidate = {
              day: day.value,
              startPeriod: period.value,
              room,
              score,
            };
          }
        }
      }
    }

    if (bestCandidate) {
      slots.push({
        id: `slot-${task.id}`,
        offeringId: task.offering.id,
        subjectCode: task.subject.subjectCode,
        subjectName: task.subject.subjectName,
        teacherId: task.teacher.id,
        groupIds: task.offering.groupIds,
        roomId: bestCandidate.room.id,
        day: bestCandidate.day,
        startPeriod: bestCandidate.startPeriod,
        duration: task.duration,
        type: 'class',
        note: task.offering.note,
      });
    } else {
      const groupNames = task.offering.groupIds
        .map((id) => groupMap.get(id)?.shortName || id)
        .join(', ');
      unplacedTasks.push({
        subjectCode: task.subject.subjectCode,
        subjectName: `${task.subject.subjectName} (${groupNames})`,
        reason: `ไม่พบช่องเวลาว่าง ${task.duration} คาบต่อเนื่องที่ไม่ขัดแย้งกับ Hard Constraints`,
      });
    }
  }

  const summary = evaluateTimetable(slots, db, options);
  if (unplacedTasks.length > 0) {
    summary.hardPassed = false;
    for (const u of unplacedTasks) {
      summary.hardViolations.push({
        code: 'UNPLACED_COURSE',
        severity: 'hard',
        message: `จัดลงตารางไม่สำเร็จ: ${u.subjectCode} ${u.subjectName} — ${u.reason}`,
      });
    }
  }

  return { slots, unplacedTasks, summary };
}

export function calculateTeacherAssignedPeriods(
  offerings: CourseOffering[],
  teacherId: string
): number {
  return offerings
    .filter((o) => o.teacherId === teacherId)
    .reduce((sum, o) => sum + o.periodsPerWeek, 0);
}

export function getGroupNames(groupIds: string[], groups: StudentGroup[]): string {
  return groupIds
    .map((id) => groups.find((g) => g.id === id)?.shortName || id)
    .join(', ');
}
