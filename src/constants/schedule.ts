import type { DayOfWeek, PeriodNumber } from '../types';

export const DAYS: { value: DayOfWeek; label: string; short: string }[] = [
  { value: 1, label: 'วันจันทร์', short: 'จ.' },
  { value: 2, label: 'วันอังคาร', short: 'อ.' },
  { value: 3, label: 'วันพุธ', short: 'พ.' },
  { value: 4, label: 'วันพฤหัสบดี', short: 'พฤ.' },
  { value: 5, label: 'วันศุกร์', short: 'ศ.' },
];

export const PERIODS: { value: PeriodNumber; time: string; start: string; end: string }[] = [
  { value: 1, time: '08:30-09:30', start: '08:30', end: '09:30' },
  { value: 2, time: '09:30-10:30', start: '09:30', end: '10:30' },
  { value: 3, time: '10:30-11:30', start: '10:30', end: '11:30' },
  { value: 4, time: '11:30-12:30', start: '11:30', end: '12:30' },
  { value: 5, time: '12:30-13:30', start: '12:30', end: '13:30' },
  { value: 6, time: '13:30-14:30', start: '13:30', end: '14:30' },
  { value: 7, time: '14:30-15:30', start: '14:30', end: '15:30' },
  { value: 8, time: '15:30-16:30', start: '15:30', end: '16:30' },
  { value: 9, time: '16:30-17:30', start: '16:30', end: '17:30' },
  { value: 10, time: '17:30-18:30', start: '17:30', end: '18:30' },
  { value: 11, time: '18:30-19:30', start: '18:30', end: '19:30' },
];

export const FLAG_CEREMONY_TIME = '08:00-08:30';
export const LUNCH_PERIODS: PeriodNumber[] = [4, 5];
export const WEDNESDAY_ACTIVITY = {
  day: 3 as DayOfWeek,
  periods: [8, 9] as PeriodNumber[],
  startPeriod: 8 as PeriodNumber,
  duration: 2,
  subjectCode: '30000-2002',
  subjectName: 'กิจกรรมองค์การวิชาชีพ / กิจกรรม',
};

export const TEACHER_MIN_PERIODS = 18;
export const TEACHER_MAX_PERIODS = 50;

export function getDefaultBlocks(periodsPerWeek: number): number[] {
  if (periodsPerWeek <= 0) return [];
  if (periodsPerWeek <= 3) return [periodsPerWeek];
  if (periodsPerWeek === 4) return [2, 2];
  if (periodsPerWeek === 5) return [3, 2];
  if (periodsPerWeek === 6) return [3, 3];
  const blocks: number[] = [];
  let rem = periodsPerWeek;
  while (rem > 0) {
    const chunk = rem >= 3 && rem !== 4 ? 3 : 2;
    blocks.push(Math.min(chunk, rem));
    rem -= Math.min(chunk, rem);
  }
  return blocks;
}
