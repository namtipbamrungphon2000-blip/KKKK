export type ZoneGroup = 'front' | 'center' | 'left' | 'right';

export interface MapLocation {
  id: string;
  name: string;
  shortName: string;
  zone: ZoneGroup;
  zoneLabel: string;
  description: string;
  highlights: string[];
  /** World coordinates for the building center */
  position: [number, number, number];
  /** World coordinates for the floating Thai label */
  labelPosition: [number, number, number];
  /** Camera position when zooming into this building */
  cameraPosition: [number, number, number];
  /** OrbitControls target when focusing this building */
  targetPosition: [number, number, number];
  accentHex: string;
}

export const OVERVIEW_CAMERA = {
  position: [0, 34, 46] as [number, number, number],
  target: [0, 1.5, 2] as [number, number, number],
};

export const MAP_LOCATIONS: MapLocation[] = [
  {
    id: 'gate',
    name: 'ประตูทางเข้าและป้ายโรงเรียน',
    shortName: 'ประตูทางเข้า (ชีวถี)',
    zone: 'front',
    zoneLabel: 'ด้านหน้า (ทิศใต้)',
    description:
      'ซุ้มประตูทางเข้าหลักของศูนย์การเรียนรู้เศรษฐกิจพอเพียง ชีวถี วิทยาลัยเกษตรและเทคโนโลยีพะเยา พร้อมรั้วไม้สีขาวและแนวพุ่มดอกไม้ต้อนรับ',
    highlights: ['ป้ายชื่อศูนย์การเรียนรู้ ชีวถี', 'รั้วขาวทิศใต้', 'โคมไฟเสาประตู'],
    position: [0, 0, 23],
    labelPosition: [0, 7.6, 23],
    cameraPosition: [0, 8.5, 37],
    targetPosition: [0, 2.8, 22],
    accentHex: '#d97706',
  },
  {
    id: 'flower_arch',
    name: 'ซุ้มดอกไม้',
    shortName: 'ซุ้มดอกไม้',
    zone: 'center',
    zoneLabel: 'โซนกลาง',
    description:
      'ซุ้มไม้เลื้อยประดับดอกไม้สีชมพูสดใสใจกลางพื้นที่ เชื่อมต่อทางเดินจากประตูทางเข้าสู่โซนเรียนรู้ต่างๆ และประดับไฟระย้าในยามค่ำคืน',
    highlights: ['ซุ้มไม้ดอกไม้เลื้อย', 'กระถางไม้ประดับ 6 จุด', 'ไฟประดับซุ้มกลางคืน'],
    position: [0, 0, 5],
    labelPosition: [0, 6.2, 5],
    cameraPosition: [6.5, 6.5, 14.5],
    targetPosition: [0, 2.2, 5],
    accentHex: '#ec4899',
  },
  {
    id: 'reception',
    name: 'ซุ้มรับรอง',
    shortName: 'ซุ้มรับรอง',
    zone: 'left',
    zoneLabel: 'โซนซ้าย',
    description:
      'อาคารไม้สีครีมอบอุ่นสำหรับต้อนรับผู้เยี่ยมชมและคณะศึกษาดูงาน ตั้งอยู่บริเวณมุมซ้ายด้านหน้าใกล้แนวรั้วดอกไม้',
    highlights: ['เรือนไม้รับรองผู้เยี่ยมชม', 'ชานพักด้านหน้า', 'โคมไฟหน้าเรือน'],
    position: [-20, 0, 17],
    labelPosition: [-20, 6.4, 17],
    cameraPosition: [-10, 8, 27],
    targetPosition: [-20, 2.2, 17],
    accentHex: '#eab308',
  },
  {
    id: 'nursery',
    name: 'โรงเพาะชำ',
    shortName: 'โรงเพาะชำ',
    zone: 'left',
    zoneLabel: 'โซนซ้าย',
    description:
      'โรงเรือนไม้โทนสีอิฐสำหรับเพาะขยายพันธุ์กล้าไม้และต้นกล้าผักปลอดสาร พร้อมชั้นวางกระถางและรถเข็นอุปกรณ์',
    highlights: ['ชั้นวางต้นกล้า', 'กระถางเพาะชำ', 'รถเข็นไม้เกษตร'],
    position: [-21, 0, 7.5],
    labelPosition: [-21, 6.4, 7.5],
    cameraPosition: [-10, 7.5, 13.5],
    targetPosition: [-21, 2, 7.5],
    accentHex: '#ea580c',
  },
  {
    id: 'pigpen',
    name: 'คอกหมู',
    shortName: 'คอกหมู',
    zone: 'left',
    zoneLabel: 'โซนซ้าย',
    description:
      'โรงเรือนเลี้ยงสุกรและคอกกั้นไม้สำหรับเรียนรู้การเลี้ยงสัตว์แบบเกษตรพอเพียงและการจัดการปุ๋ยคอก',
    highlights: ['โรงเรือนหลังคาจั่ว', 'คอกกั้นไม้และรางอาหาร', 'น้องหมูอารมณ์ดี 3 ตัว'],
    position: [-21, 0, -1.5],
    labelPosition: [-21, 6.2, -1.5],
    cameraPosition: [-10, 7.5, 4.5],
    targetPosition: [-21, 1.8, -1.5],
    accentHex: '#f43f5e',
  },
  {
    id: 'mushroom_house',
    name: 'โรงเพาะเห็ด',
    shortName: 'โรงเพาะเห็ด',
    zone: 'left',
    zoneLabel: 'โซนซ้าย',
    description:
      'โรงเรือนทรงจั่วสูงสีน้ำตาลเข้มออกแบบให้ระบายอากาศและความชื้นได้ดี สำหรับเพาะเห็ดนางฟ้าและเห็ดเศรษฐกิจ',
    highlights: ['หลังคาทรงสูงระบายอากาศ', 'ชั้นก้อนเชื้อเห็ด', 'รั้วไม้รอบโรงเรือน'],
    position: [-21, 0, -10.5],
    labelPosition: [-21, 7.2, -10.5],
    cameraPosition: [-10, 8.5, -4],
    targetPosition: [-21, 2.5, -10.5],
    accentHex: '#a16207',
  },
  {
    id: 'house',
    name: 'บ้านพัก',
    shortName: 'บ้านพัก',
    zone: 'left',
    zoneLabel: 'โซนซ้าย',
    description:
      'บ้านพักผู้ดูแลศูนย์การเรียนรู้หลังคาสีแดงสดใส พร้อมหน้าต่างกรอบฟ้าและแปลงสวนครัวหลังบ้าน',
    highlights: ['เรือนพักอาศัยหลังคาแดง', 'หน้าต่างส่องสว่างยามค่ำ', 'แปลงผักข้างบ้านพัก'],
    position: [-20, 0, -19],
    labelPosition: [-20, 6.5, -19],
    cameraPosition: [-10, 8, -10.5],
    targetPosition: [-20, 2.2, -19],
    accentHex: '#dc2626',
  },
  {
    id: 'restroom',
    name: 'ห้องน้ำ',
    shortName: 'ห้องน้ำ',
    zone: 'left',
    zoneLabel: 'โซนซ้าย',
    description:
      'อาคารห้องน้ำสะอาดแยกชาย-หญิงบริเวณโซนด้านหลังฝั่งซ้าย พร้อมป้ายสัญลักษณ์ชัดเจนและไฟส่องสว่างตลอดคืน',
    highlights: ['แยกห้องน้ำชาย-หญิง', 'ป้ายสัญลักษณ์ชัดเจน', 'ไฟหน้าห้องน้ำยามค่ำ'],
    position: [-21, 0, -26.5],
    labelPosition: [-21, 5.8, -26.5],
    cameraPosition: [-11.5, 7, -18.5],
    targetPosition: [-21, 1.8, -26.5],
    accentHex: '#0284c7',
  },
  {
    id: 'frog_ponds',
    name: 'บ่อกบ (3 บ่อ)',
    shortName: 'บ่อกบ',
    zone: 'left',
    zoneLabel: 'โซนซ้าย',
    description:
      'บ่อเลี้ยงกบธรรมชาติ 3 บ่อเรียงตัวขนานกัน ล้อมรอบด้วยรั้วไม้คาวบอย พร้อมใบบัวและดอกบัวสีชมพู',
    highlights: ['บ่อน้ำใส 3 บ่อ', 'ใบบัวและดอกบัว', 'น้องกบตัวน้อย'],
    position: [-10.5, 0, 2],
    labelPosition: [-10.5, 3.8, 2],
    cameraPosition: [-4, 10, 12],
    targetPosition: [-10.5, 0.5, 2],
    accentHex: '#0ea5e9',
  },
  {
    id: 'veg_garden',
    name: 'แปลงผัก 3 แปลง',
    shortName: 'แปลงผัก 3 แปลง',
    zone: 'right',
    zoneLabel: 'โซนขวา',
    description:
      'โซนแปลงผักเกษตรอินทรีย์ล้อมรั้วไม้ ประกอบด้วยแปลงยกแคร่ 3 แปลงหลัก ได้แก่ แปลงกะหล่ำปลีและผักใบเขียว แปลงมะเขือเทศ และแปลงทานตะวัน-แครอท',
    highlights: ['แปลงผักยกแคร่ 3 แปลง', 'ซุ้มมะเขือเทศและทานตะวัน', 'บัวรดน้ำประจำแปลง'],
    position: [15.5, 0, 3],
    labelPosition: [15.5, 5.4, 3],
    cameraPosition: [15.5, 13, 18.5],
    targetPosition: [15.5, 1, 3],
    accentHex: '#16a34a',
  },
  {
    id: 'right_trees',
    name: 'สวนต้นไม้โซนขวา',
    shortName: 'ต้นไม้โซนขวา',
    zone: 'right',
    zoneLabel: 'โซนขวา',
    description:
      'กลุ่มต้นไม้ใหญ่ให้ร่มเงาและไม้ยืนต้นหลากสีสันทางโซนขวาหลังแปลงผัก ช่วยสร้างความร่มรื่นและระบบนิเวศที่สมดุล',
    highlights: ['ต้นไม้ใหญ่ให้ร่มเงา', 'แนวไม้ยืนต้นหลังแปลงผัก', 'โคมไฟส่องสว่างใต้ร่มไม้'],
    position: [18.5, 0, -12.5],
    labelPosition: [18.5, 9.2, -12.5],
    cameraPosition: [12, 11, 2],
    targetPosition: [18.5, 3.2, -12.5],
    accentHex: '#15803d',
  },
  {
    id: 'canal',
    name: 'คลองไส้ไก่',
    shortName: 'คลองไส้ไก่',
    zone: 'right',
    zoneLabel: 'โซนขวา',
    description:
      'คลองไส้ไก่โค้งคดเคี้ยวตามหลักศาสตร์พระราชา ช่วยกักเก็บน้ำและสร้างความชุ่มชื้นให้แปลงผักและพื้นที่โดยรอบ',
    highlights: ['ร่องน้ำคดเคี้ยวธรรมชาติ', 'สะพานไม้ข้ามคลอง', 'หิ่งห้อยยามค่ำคืน'],
    position: [16, 0, 17],
    labelPosition: [16, 4.2, 17],
    cameraPosition: [16, 11, 29],
    targetPosition: [16, 0.5, 17],
    accentHex: '#0891b2',
  },
];

export const ZONE_SECTIONS: { key: ZoneGroup; title: string }[] = [
  { key: 'front', title: 'ด้านหน้า (ทิศใต้)' },
  { key: 'center', title: 'โซนกลาง' },
  { key: 'left', title: 'โซนซ้าย' },
  { key: 'right', title: 'โซนขวา' },
];
