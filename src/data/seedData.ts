import type {
  AppDatabase,
  CourseOffering,
  Department,
  Room,
  School,
  StudentGroup,
  Subject,
  Teacher,
  Term,
} from '../types';
import { getDefaultBlocks } from '../constants/schedule';

export function createSeedDatabase(): AppDatabase {
  const schools: School[] = [
    {
      id: 'school-rayong-tech',
      name: 'วิทยาลัยเทคนิคระยอง',
      address: 'ต.ท่าประดู่ อ.เมืองระยอง จ.ระยอง',
      logoUrl: '',
      signatories: [
        { role: 'หัวหน้าแผนกวิชา', name: 'นางสาวทัศนีย์ โชติภักดี' },
        { role: 'หัวหน้างานพัฒนาหลักสูตรฯ', name: 'นางสาวญาธิดา แสงรัตน์' },
        { role: 'รองผู้อำนวยการฝ่ายวิชาการ', name: 'นางรักชนก โคตรพันธ์' },
        { role: 'ผู้อำนวยการ', name: 'นายกิตติพงค์ อุตตมะเวทิน' },
      ],
    },
  ];

  const departments: Department[] = [
    {
      id: 'dept-901',
      code: '901',
      name: 'เทคโนโลยีสารสนเทศและการสื่อสาร',
    },
  ];

  const terms: Term[] = [
    { id: 'term-2569-2', semester: 2, academicYear: '2569', isActive: true },
    { id: 'term-2569-1', semester: 1, academicYear: '2569', isActive: false },
  ];

  const teachers: Teacher[] = [
    {
      id: 't-901001',
      teacherCode: '901001',
      fullName: 'นางสาวทัศนีย์ โชติภักดี',
      education: 'ศึกษาศาสตรบัณฑิต',
      specialPosition: 'หัวหน้าแผนกวิชาเทคโนโลยีสารสนเทศ',
      departmentId: 'dept-901',
      minPeriods: 18,
      maxPeriods: 50,
      unavailableSlots: [],
      homeRoom: { enabled: false, day: 1, period: 1, groupId: 'g-692190101' },
    },
    {
      id: 't-901002',
      teacherCode: '901002',
      fullName: 'นายปริญญา จำเนียรพล',
      nickname: 'อ.โจ้',
      education: 'วิทยาศาสตรมหาบัณฑิต',
      specialPosition: 'หัวหน้างานศูนย์ดิจิทัลและสื่อสารองค์กร',
      departmentId: 'dept-901',
      minPeriods: 18,
      maxPeriods: 50,
      unavailableSlots: [],
      homeRoom: { enabled: true, day: 3, period: 10, groupId: 'g-693190101' },
    },
    {
      id: 't-901003',
      teacherCode: '901003',
      fullName: 'นายคมสรรค์ ภูทอง',
      nickname: 'อ.ต้อม',
      education: 'ครุศาสตรอุตสาหกรรมดุษฎีบัณฑิต',
      specialPosition: '',
      departmentId: 'dept-901',
      minPeriods: 18,
      maxPeriods: 50,
      unavailableSlots: [],
      homeRoom: { enabled: false, day: 1, period: 1, groupId: 'g-693190102' },
    },
    {
      id: 't-901004',
      teacherCode: '901004',
      fullName: 'นางสาวปิติณัช พุกอ่อน',
      education: 'วิทยาศาสตรมหาบัณฑิต',
      specialPosition: 'หัวหน้างานส่งเสริมธุรกิจและการเป็นผู้ประกอบการ',
      departmentId: 'dept-901',
      minPeriods: 18,
      maxPeriods: 50,
      unavailableSlots: [],
    },
    {
      id: 't-901005',
      teacherCode: '901005',
      fullName: 'นายสันติชัย มีชอบ',
      nickname: 'อ.สัน',
      education: 'วิทยาศาสตรบัณฑิต',
      specialPosition: '',
      departmentId: 'dept-901',
      minPeriods: 18,
      maxPeriods: 50,
      unavailableSlots: [],
    },
    {
      id: 't-901006',
      teacherCode: '901006',
      fullName: 'นายจักรกฤษณ์ ทับทิมทอง',
      education: 'วิทยาศาสตรบัณฑิต',
      specialPosition: '',
      departmentId: 'dept-901',
      minPeriods: 18,
      maxPeriods: 50,
      unavailableSlots: [],
    },
    {
      id: 't-901007',
      teacherCode: '901007',
      fullName: 'นายภูบดี แผ่ตระกูล',
      education: 'Bachelor of Education',
      specialPosition: '',
      departmentId: 'dept-901',
      minPeriods: 18,
      maxPeriods: 50,
      unavailableSlots: [],
    },
    {
      id: 't-901008',
      teacherCode: '901008',
      fullName: 'นางสาวสุภัค พุ่มจำปา',
      education: 'ครุศาสตรอุตสาหกรรมบัณฑิต',
      specialPosition: '',
      departmentId: 'dept-901',
      minPeriods: 18,
      maxPeriods: 50,
      unavailableSlots: [],
    },
    {
      id: 't-901009',
      teacherCode: '901009',
      fullName: 'นายชนาวีร์ พรเอนก',
      education: 'ครุศาสตรอุตสาหกรรมบัณฑิต',
      specialPosition: '',
      departmentId: 'dept-901',
      minPeriods: 18,
      maxPeriods: 50,
      unavailableSlots: [],
    },
    {
      id: 't-901010',
      teacherCode: '901010',
      fullName: 'นางสาวศิริอาภา ทองเพ็ง',
      education: 'ครุศาสตรอุตสาหกรรมบัณฑิต',
      specialPosition: '',
      departmentId: 'dept-901',
      minPeriods: 18,
      maxPeriods: 50,
      unavailableSlots: [],
    },
  ];

  const rooms: Room[] = [
    { id: 'r-it1', roomCode: 'IT1', roomName: 'ห้องปฏิบัติการคอมพิวเตอร์ 1', roomType: 'lab', capacity: 45, departmentId: 'dept-901' },
    { id: 'r-it2', roomCode: 'IT2', roomName: 'ห้องปฏิบัติการคอมพิวเตอร์ 2', roomType: 'lab', capacity: 45, departmentId: 'dept-901' },
    { id: 'r-it3', roomCode: 'IT3', roomName: 'ห้องปฏิบัติการคอมพิวเตอร์ 3', roomType: 'lab', capacity: 45, departmentId: 'dept-901' },
    { id: 'r-it4', roomCode: 'IT4', roomName: 'ห้องปฏิบัติการคอมพิวเตอร์ 4', roomType: 'lab', capacity: 40, departmentId: 'dept-901' },
    { id: 'r-it5', roomCode: 'IT5', roomName: 'ห้องปฏิบัติการคอมพิวเตอร์ 5', roomType: 'lab', capacity: 40, departmentId: 'dept-901' },
    { id: 'r-it6', roomCode: 'IT6', roomName: 'ห้องบรรยาย IT6', roomType: 'lecture', capacity: 60, departmentId: 'dept-901' },
    { id: 'r-ext', roomCode: 'สถานประกอบการ', roomName: 'ฝึกอาชีพในสถานประกอบการ', roomType: 'external', capacity: 50, departmentId: 'dept-901' },
  ];

  const studentGroups: StudentGroup[] = [
    { id: 'g-692190101', groupCode: '692190101', name: 'เทคโนโลยีสารสนเทศ 1/1', shortName: 'IT.1/1', level: 'ปวช.', yearLevel: 1, studentCount: 25, departmentId: 'dept-901' },
    { id: 'g-692190102', groupCode: '692190102', name: 'เทคโนโลยีสารสนเทศ 1/2', shortName: 'IT.1/2', level: 'ปวช.', yearLevel: 1, studentCount: 25, departmentId: 'dept-901' },
    { id: 'g-682190101', groupCode: '682190101', name: 'เทคโนโลยีสารสนเทศและการสื่อสาร 2/1', shortName: 'IT.2/1', level: 'ปวช.', yearLevel: 2, studentCount: 25, departmentId: 'dept-901' },
    { id: 'g-682190102', groupCode: '682190102', name: 'เทคโนโลยีสารสนเทศและการสื่อสาร 2/2', shortName: 'IT.2/2', level: 'ปวช.', yearLevel: 2, studentCount: 25, departmentId: 'dept-901' },
    { id: 'g-682190103', groupCode: '682190103', name: 'เทคโนโลยีสารสนเทศและการสื่อสาร 2/3', shortName: 'IT.2/3', level: 'ปวช.', yearLevel: 2, studentCount: 25, departmentId: 'dept-901' },
    { id: 'g-672190101', groupCode: '672190101', name: 'เทคโนโลยีสารสนเทศ 3/1', shortName: 'IT.3/1', level: 'ปวช.', yearLevel: 3, studentCount: 22, departmentId: 'dept-901' },
    { id: 'g-672190102', groupCode: '672190102', name: 'เทคโนโลยีสารสนเทศ 3/2', shortName: 'IT.3/2', level: 'ปวช.', yearLevel: 3, studentCount: 22, departmentId: 'dept-901' },
    { id: 'g-672190103', groupCode: '672190103', name: 'เทคโนโลยีสารสนเทศ 3/3', shortName: 'IT.3/3', level: 'ปวช.', yearLevel: 3, studentCount: 22, departmentId: 'dept-901' },
    { id: 'g-693190101', groupCode: '693190101', name: 'เทคโนโลยีสารสนเทศ 1/1', shortName: 'สIT.1/1', level: 'ปวส.', yearLevel: 1, studentCount: 17, advisorTeacherId: 't-901002', departmentId: 'dept-901' },
    { id: 'g-693190102', groupCode: '693190102', name: 'เทคโนโลยีสารสนเทศ 1/2', shortName: 'สIT.1/2', level: 'ปวส.', yearLevel: 1, studentCount: 29, departmentId: 'dept-901' },
    { id: 'g-683190101', groupCode: '683190101', name: 'เทคโนโลยีสารสนเทศ 2/1', shortName: 'สIT.2/1', level: 'ปวส.', yearLevel: 2, studentCount: 25, departmentId: 'dept-901' },
    { id: 'g-683190102', groupCode: '683190102', name: 'เทคโนโลยีสารสนเทศ 2/2', shortName: 'สIT.2/2', level: 'ปวส.', yearLevel: 2, studentCount: 36, departmentId: 'dept-901' },
  ];

  const makeSubject = (
    id: string,
    subjectCode: string,
    subjectName: string,
    t: number,
    p: number,
    c: number,
    periods: number,
    roomType: 'lecture' | 'lab' | 'external' = p > 0 ? 'lab' : 'lecture'
  ): Subject => ({
    id,
    subjectCode,
    subjectName,
    theoryHours: t,
    practiceHours: p,
    credits: c,
    periodsPerWeek: periods,
    requiredRoomType: roomType,
    preferredBlocks: getDefaultBlocks(periods),
  });

  const subjects: Subject[] = [
    // ปวช. 1
    makeSubject('s-20001-1004', '20001-1004', 'กฎหมายแรงงาน', 1, 0, 1, 1, 'lecture'),
    makeSubject('s-21900-1001', '21900-1001', 'การเขียนโปรแกรมคอมพิวเตอร์', 1, 2, 2, 3),
    makeSubject('s-21900-1004', '21900-1004', 'หลักการวิเคราะห์และออกแบบระบบเชิงวัตถุ', 1, 2, 2, 3),
    makeSubject('s-21901-2008', '21901-2008', 'การออกแบบส่วนติดต่อผู้ใช้', 1, 2, 2, 3),
    makeSubject('s-21901-2001', '21901-2001', 'ภาษาสอบถามข้อมูลเชิงโครงสร้างเบื้องต้น', 1, 2, 2, 3),
    makeSubject('s-21901-2004', '21901-2004', 'การซ่อมและบำรุงรักษาคอมพิวเตอร์', 1, 3, 2, 4),
    makeSubject('s-21901-2010', '21901-2010', 'การสร้างภาพเคลื่อนไหวเบื้องต้น', 1, 4, 3, 5),
    makeSubject('s-21910-2005', '21910-2005', 'โปรแกรมตารางคำนวณ', 1, 2, 2, 3),

    // ปวช. 2
    makeSubject('s-20001-1001', '20001-1001', 'สุขภาพความปลอดภัยและสิ่งแวดล้อม', 1, 2, 2, 3),
    makeSubject('s-20001-1002', '20001-1002', 'การพัฒนาอย่างยั่งยืน', 1, 2, 2, 3),
    makeSubject('s-20001-1003', '20001-1003', 'ธุรกิจเบื้องต้น', 1, 2, 2, 3),
    makeSubject('s-21901-2007', '21901-2007', 'เทคโนโลยีระบบสมองกลฝังตัวและไอโอที', 1, 2, 2, 3),
    makeSubject('s-21901-2015', '21901-2015', 'การติดตั้งระบบเครือข่ายคอมพิวเตอร์เบื้องต้น', 1, 3, 2, 4),
    makeSubject('s-21901-2017', '21901-2017', 'เทคโนโลยีการนำเข้าข้อมูลเข้าสู่ระบบคอมพิวเตอร์', 1, 2, 2, 3),
    makeSubject('s-21910-2021', '21910-2021', 'สื่อโมชันกราฟิก', 2, 2, 3, 4),

    // ปวช. 3
    makeSubject('s-21901-2019', '21901-2019', 'ปฏิบัติงานซ่อมและบำรุงรักษาคอมพิวเตอร์', 0, 6, 2, 2),
    makeSubject('s-21901-2020', '21901-2020', 'ปฏิบัติงานบริการคอมพิวเตอร์และเทคโนโลยีสารสนเทศ', 0, 6, 2, 2),
    makeSubject('s-21901-2009', '21901-2009', 'การสร้างเกมคอมพิวเตอร์', 1, 4, 3, 5),
    makeSubject('s-21901-2011', '21901-2011', 'การพัฒนาแอปพลิเคชันบนอุปกรณ์เคลื่อนที่', 1, 4, 3, 5),
    makeSubject('s-21901-2012', '21901-2012', 'การพัฒนาระบบร่วมกันด้วยแพลตฟอร์ม', 1, 2, 2, 3),
    makeSubject('s-21901-2021', '21901-2021', 'โครงงานด้านเทคโนโลยีสารสนเทศ', 0, 12, 4, 4),

    // ปวส. 1
    makeSubject('s-31901-2002', '31901-2002', 'ระบบปฏิบัติการเครื่องแม่ข่าย', 1, 4, 3, 5),
    makeSubject('s-21901-2005', '21901-2005', 'การพัฒนาซอฟต์แวร์ด้วยเทคโนโลยี Back-End', 1, 4, 3, 5),
    makeSubject('s-31901-2006', '31901-2006', 'การพัฒนาซอฟต์แวร์เชิงวัตถุ', 1, 4, 3, 5),
    makeSubject('s-31901-2011', '31901-2011', 'การจัดการระบบเครือข่าย', 1, 4, 3, 5),
    makeSubject('s-31901-2013', '31901-2013', 'การพัฒนาไฮบริดแอพพลิเคชั่น', 1, 4, 3, 5),
    makeSubject('s-31901-2008', '31901-2008', 'การพัฒนาซอฟต์แวร์รูปแบบเดฟออฟส์ (DevOps)', 1, 4, 3, 5),
    makeSubject('s-31906-2014', '31906-2014', 'การสร้างสรรค์งานศิลปะด้วยเจเนอเรทีฟเอไอ', 1, 4, 3, 5),
    makeSubject('s-31900-0003', '31900-0003', 'ระบบฐานข้อมูลและการประยุกต์', 1, 4, 3, 5),
    makeSubject('s-31900-0004', '31900-0004', 'ระบบเครือข่ายคอมพิวเตอร์', 1, 4, 3, 5),

    // ปวส. 2 (2 ชม./กลุ่ม ตามข้อมูลใน Excel)
    makeSubject('s-31900-1003', '31900-1003', 'การสร้างสื่อดิจิทัล', 1, 4, 3, 2),
    makeSubject('s-31901-2003', '31901-2003', 'การวิเคราะห์และออกแบบระบบเชิงวัตถุ', 1, 4, 3, 2),
    makeSubject('s-31901-2008-d2', '31901-2008', 'การพัฒนาซอฟต์แวร์รูปแบบเดฟออฟส์ (DevOps) (ปวส.2)', 1, 4, 3, 2, 'external'),
    makeSubject('s-31901-2012', '31901-2012', 'การวิเคราะห์และนำเสนอข้อมูล', 1, 4, 3, 2),
    makeSubject('s-31901-2017', '31901-2017', 'โครงงานด้านเทคโนโลยีสารสนเทศ 2', 0, 6, 2, 2),
  ];

  let idx = 1;
  const offer = (
    subjectId: string,
    teacherId: string,
    groupIds: string[],
    periods: number,
    isMergedGroup: boolean,
    roomId?: string,
    note?: string
  ): CourseOffering => ({
    id: `co-${idx++}`,
    termId: 'term-2569-2',
    subjectId,
    teacherId,
    groupIds,
    isMergedGroup,
    roomId,
    periodsPerWeek: periods,
    blocks: getDefaultBlocks(periods),
    note,
  });

  const p1 = ['g-692190101', 'g-692190102'];
  const p2 = ['g-682190101', 'g-682190102'];
  const p3 = ['g-672190101', 'g-672190102'];

  const courseOfferings: CourseOffering[] = [
    // ปวช. 1 (เรียนรวม)
    offer('s-20001-1004', 't-901001', p1, 1, true),
    offer('s-21900-1001', 't-901006', p1, 3, true),
    offer('s-21900-1004', 't-901008', p1, 3, true),
    offer('s-21901-2008', 't-901008', p1, 3, true),
    offer('s-21901-2001', 't-901004', p1, 3, true),
    offer('s-21901-2004', 't-901006', p1, 4, true),
    offer('s-21901-2010', 't-901007', p1, 5, true),
    offer('s-21910-2005', 't-901004', p1, 3, true),

    // ปวช. 2 (เรียนรวม)
    offer('s-20001-1001', 't-901006', p2, 3, true),
    offer('s-20001-1002', 't-901001', p2, 3, true),
    offer('s-20001-1003', 't-901004', p2, 3, true),
    offer('s-21901-2001', 't-901004', p2, 3, true),
    offer('s-21901-2007', 't-901009', p2, 3, true),
    offer('s-21901-2015', 't-901006', p2, 4, true),
    offer('s-21901-2017', 't-901001', p2, 3, true),
    offer('s-21910-2021', 't-901001', p2, 4, true),

    // ปวช. 3 (เรียนรวม)
    offer('s-21901-2019', 't-901001', p3, 2, true),
    offer('s-21901-2020', 't-901007', p3, 2, true),
    offer('s-20001-1004', 't-901001', p3, 1, true),
    offer('s-21901-2009', 't-901008', p3, 5, true),
    offer('s-21901-2011', 't-901009', p3, 5, true),
    offer('s-21901-2012', 't-901009', p3, 3, true),
    offer('s-21901-2021', 't-901001', p3, 4, true),

    // ปวส. 1 (เรียนแยก 1/1 และ 1/2)
    offer('s-31901-2002', 't-901005', ['g-693190101'], 5, false),
    offer('s-31901-2002', 't-901005', ['g-693190102'], 5, false),
    offer('s-21901-2005', 't-901002', ['g-693190101'], 5, false, 'r-it4'),
    offer('s-21901-2005', 't-901002', ['g-693190102'], 5, false, 'r-it5', 'จบ.ม.6,ต่างสาขา'),
    offer('s-31901-2006', 't-901003', ['g-693190101'], 5, false),
    offer('s-31901-2006', 't-901003', ['g-693190102'], 5, false),
    offer('s-31901-2011', 't-901003', ['g-693190101'], 5, false),
    offer('s-31901-2011', 't-901003', ['g-693190102'], 5, false),
    offer('s-31901-2013', 't-901005', ['g-693190101'], 5, false),
    offer('s-31901-2013', 't-901005', ['g-693190102'], 5, false),
    offer('s-31901-2008', 't-901002', ['g-693190101'], 5, false, 'r-it4'),
    offer('s-31901-2008', 't-901002', ['g-693190102'], 5, false, 'r-it5', 'จบ.ม.6,ต่างสาขา'),
    offer('s-31906-2014', 't-901002', ['g-693190101'], 5, false, 'r-it4'),
    offer('s-31906-2014', 't-901002', ['g-693190102'], 5, false),
    offer('s-31900-0003', 't-901003', ['g-693190101'], 5, false),
    offer('s-31900-0004', 't-901005', ['g-693190101'], 5, false),

    // ปวส. 2 (เรียนแยก 2/1 และ 2/2)
    offer('s-31900-1003', 't-901005', ['g-683190101'], 2, false),
    offer('s-31900-1003', 't-901005', ['g-683190102'], 2, false),
    offer('s-31901-2003', 't-901003', ['g-683190101'], 2, false),
    offer('s-31901-2003', 't-901003', ['g-683190102'], 2, false),
    offer('s-31901-2008-d2', 't-901002', ['g-683190101'], 2, false, 'r-ext'),
    offer('s-31901-2008-d2', 't-901002', ['g-683190102'], 2, false, 'r-ext', 'ม.6,ต่างสาขา'),
    offer('s-31901-2012', 't-901005', ['g-683190101'], 2, false),
    offer('s-31901-2012', 't-901005', ['g-683190102'], 2, false),
    offer('s-31901-2017', 't-901003', ['g-683190101'], 2, false),
    offer('s-31901-2017', 't-901005', ['g-683190102'], 2, false),
  ];

  return {
    schools,
    departments,
    terms,
    teachers,
    rooms,
    studentGroups,
    subjects,
    courseOfferings,
    timetables: [],
  };
}
