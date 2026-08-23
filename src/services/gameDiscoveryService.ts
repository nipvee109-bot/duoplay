import type { GameType } from '../types';
import { GAME_DEFINITIONS, GameDefinitionFull, getAllGamesIncludingCanary } from '../games/gameDefinitions';
import { recentGameService } from './recentGameService';
import { favoriteService } from './favoriteService';

// ─── CANONICAL CATEGORIES ───────────────────────────────────────────────────

export type CanonicalCategory =
  | 'quick'
  | 'party'
  | 'brain'
  | 'speed'
  | 'action'
  | 'drawing'
  | 'deduction'
  | 'racing'
  | 'sports'
  | 'couple'
  | 'chance'
  | 'trivia';

export interface CategoryDefinition {
  id: CanonicalCategory;
  name: string;
  nameEn: string;
  icon: string;
  emoji: string;
  description: string;
  color: string;
}

export const CANONICAL_CATEGORIES: CategoryDefinition[] = [
  { id: 'quick', name: 'เกมไว', nameEn: 'Quick', icon: 'Zap', emoji: '🎯', description: 'เกมจบไวใน 1-3 นาที เล่นง่ายไม่ต้องคิดนาน', color: 'from-amber-500 to-orange-500' },
  { id: 'party', name: 'ปาร์ตี้ & เฮฮา', nameEn: 'Party', icon: 'Sparkles', emoji: '🎉', description: 'เกมวงเหล้า สังสรรค์ แกล้งเพื่อน ละลายพฤติกรรม', color: 'from-pink-500 to-rose-500' },
  { id: 'brain', name: 'ลับสมอง', nameEn: 'Brain', icon: 'Brain', emoji: '🧠', description: 'เกมประลองปัญญา ไหวพริบ ความจำ และการคิดวิเคราะห์', color: 'from-purple-500 to-indigo-500' },
  { id: 'speed', name: 'ประลองความไว', nameEn: 'Speed', icon: 'Timer', emoji: '⚡', description: 'แข่งปฏิกิริยาตอบสนอง ใครนิ้วไวสุดชนะ', color: 'from-yellow-400 to-amber-600' },
  { id: 'action', name: 'แอ็กชัน & ต่อสู้', nameEn: 'Action', icon: 'Swords', emoji: '🥊', description: 'ควบคุมตัวละคร หลบหลีก โจมตี และเอาชีวิตรอด', color: 'from-red-500 to-rose-600' },
  { id: 'drawing', name: 'วาดรูปทายใจ', nameEn: 'Drawing', icon: 'Pencil', emoji: '🎨', description: 'โชว์ฝีมือศิลปะ วาดให้เพื่อนทายลายเส้นสุดฮา', color: 'from-cyan-500 to-blue-500' },
  { id: 'deduction', name: 'สืบสวน & จับโกหก', nameEn: 'Deduction', icon: 'Eye', emoji: '🔍', description: 'ค้นหาคนร้าย จับผิดคนโกหก และถอดรหัสลับ', color: 'from-emerald-500 to-teal-600' },
  { id: 'racing', name: 'ซิ่งแข่งรถ', nameEn: 'Racing', icon: 'Gauge', emoji: '🏎️', description: 'ดริฟต์เข้าโค้ง ชิงจังหวะแซง และเหยียบไนโตรมิดไมล์', color: 'from-blue-600 to-indigo-600' },
  { id: 'sports', name: 'กีฬา & ฟิสิกส์', nameEn: 'Sports', icon: 'Flag', emoji: '⛳', description: 'เล็งมุม กะแรง ตีชิ่ง และคำนวณวิถีแม่นยำ', color: 'from-green-500 to-emerald-600' },
  { id: 'couple', name: 'คู่รัก & สนิทสนม', nameEn: 'Couple', icon: 'Heart', emoji: '❤️', description: 'ถามใจ วัดความเข้ากัน รำลึกความทรงจำหวานๆ', color: 'from-rose-400 to-pink-600' },
  { id: 'chance', name: 'วัดดวง & เสี่ยงโชค', nameEn: 'Chance', icon: 'Dice5', emoji: '🎲', description: 'ทอดลูกเต๋า หมุนวงล้อ รูเล็ต และลุ้นโชค', color: 'from-violet-500 to-purple-600' },
  { id: 'trivia', name: 'ตอบคำถาม & ทายคำ', nameEn: 'Trivia', icon: 'MessageCircleQuestion', emoji: '🎤', description: 'ตอบคำถามรอบรู้ เพลงไทย หนัง วัฒนธรรม และทายคำศัพท์', color: 'from-sky-500 to-indigo-500' },
];

// ─── GAME DISCOVERY METADATA ────────────────────────────────────────────────

export type DeviceType = 'desktop' | 'mobile' | 'tablet';
export type PlayerFilterRange = '2' | '3-4' | '5-8' | '9+';
export type DifficultyLevel = 'easy' | 'normal' | 'hard';
export type DurationRange = '< 1 min' | '1-3 min' | '3-5 min' | '5-10 min';

export interface DeviceCompatibility {
  keyboard: boolean;
  mouse: boolean;
  touch: boolean;
  mobileSupported: boolean;
  tabletSupported: boolean;
  desktopSupported: boolean;
}

export interface GameDiscoveryMetadata {
  id: GameType;
  name: string;
  desc: string;
  icon: string;
  primaryCategory: CanonicalCategory;
  secondaryCategories: CanonicalCategory[];
  categories: CanonicalCategory[];
  minPlayers: number;
  maxPlayers: number;
  supportedPlayerFilters: PlayerFilterRange[];
  difficulty: DifficultyLevel;
  estimatedDuration: DurationRange;
  controls: DeviceCompatibility;
  isNew: boolean;
  isPopular: boolean;
  qualityScore: number;
  howToPlay: string;
  rules: string[];
  tags: string[];
}

export const GAME_DISCOVERY_REGISTRY: Record<string, GameDiscoveryMetadata> = {
  'guess-my-answer': {
    id: 'guess-my-answer',
    name: 'ทายใจ',
    desc: 'มาดูกันว่าใครรู้จักอีกฝ่ายมากกว่ากัน ตอบคำถามความชอบและนิสัย',
    icon: 'MessageCircleQuestion',
    primaryCategory: 'couple',
    secondaryCategories: ['party', 'trivia'],
    categories: ['couple', 'party', 'trivia'],
    minPlayers: 2,
    maxPlayers: 8,
    supportedPlayerFilters: ['2', '3-4', '5-8'],
    difficulty: 'easy',
    estimatedDuration: '3-5 min',
    controls: { keyboard: true, mouse: true, touch: true, mobileSupported: true, tabletSupported: true, desktopSupported: true },
    isNew: false,
    isPopular: true,
    qualityScore: 9.3,
    howToPlay: 'ผู้เล่นแต่ละคนเลือกคำตอบที่คิดว่าตรงกับใจของอีกฝ่าย จากนั้นระบบจะเปิดเผยพร้อมกันเพื่อดูคะแนนความรู้ใจ',
    rules: ['เลือกคำตอบภายในเวลาที่กำหนด', 'ได้แต้มเมื่อคำตอบตรงกัน', 'เล่นครบตามจำนวนรอบเพื่อสรุปผล'],
    tags: ['คู่รัก', 'ทายใจ', '2+ คน', 'หวานซึ้ง']
  },
  'this-or-that': {
    id: 'this-or-that',
    name: 'This or That',
    desc: 'เลือกข้างระหว่างสองตัวเลือก และดูว่าคุณคิดเหมือนกันไหม',
    icon: 'GitCompare',
    primaryCategory: 'couple',
    secondaryCategories: ['party', 'quick'],
    categories: ['couple', 'party', 'quick'],
    minPlayers: 2,
    maxPlayers: 8,
    supportedPlayerFilters: ['2', '3-4', '5-8'],
    difficulty: 'easy',
    estimatedDuration: '1-3 min',
    controls: { keyboard: true, mouse: true, touch: true, mobileSupported: true, tabletSupported: true, desktopSupported: true },
    isNew: false,
    isPopular: true,
    qualityScore: 9.4,
    howToPlay: 'เลือก 1 ใน 2 ตัวเลือกที่โดนใจคุณที่สุด แล้วมาลุ้นว่าเพื่อนหรือคนรักของคุณจะเลือกเหมือนกันหรือไม่',
    rules: ['เลือกตัวเลือก A หรือ B ภายในเวลา', 'ได้คะแนนความเข้ากันเมื่อเลือกตรงกัน'],
    tags: ['คู่รัก', 'เลือกข้าง', 'เกมไว', 'สังสรรค์']
  },
  'who-knows-better': {
    id: 'who-knows-better',
    name: 'ใครรู้จักใครมากกว่า',
    desc: 'ทดสอบว่าคุณรู้จักเรื่องราวและรายละเอียดของอีกฝ่ายดีแค่ไหน',
    icon: 'Brain',
    primaryCategory: 'couple',
    secondaryCategories: ['trivia', 'party'],
    categories: ['couple', 'trivia', 'party'],
    minPlayers: 2,
    maxPlayers: 6,
    supportedPlayerFilters: ['2', '3-4', '5-8'],
    difficulty: 'easy',
    estimatedDuration: '3-5 min',
    controls: { keyboard: true, mouse: true, touch: true, mobileSupported: true, tabletSupported: true, desktopSupported: true },
    isNew: false,
    isPopular: false,
    qualityScore: 9.2,
    howToPlay: 'ตอบคำถามเกี่ยวกับพฤติกรรมและเรื่องราวส่วนตัวเพื่อชิงตำแหน่งผู้ที่รู้ใจที่สุด',
    rules: ['ผลัดกันตอบคำถามความรู้ใจ', 'คะแนนสะสมสูงสุดเป็นผู้ชนะ'],
    tags: ['คู่รัก', 'ทดสอบความรู้ใจ', 'โรแมนติก']
  },
  'telepathy': {
    id: 'telepathy',
    name: 'ใจตรงกัน (Telepathy)',
    desc: 'ตอบโจทย์ให้ใจตรงกันเป๊ะโดยไม่ต้องนัดแนะเพื่อคว้าแต้มมิตรภาพ',
    icon: 'Sparkles',
    primaryCategory: 'couple',
    secondaryCategories: ['party', 'quick'],
    categories: ['couple', 'party', 'quick'],
    minPlayers: 2,
    maxPlayers: 8,
    supportedPlayerFilters: ['2', '3-4', '5-8'],
    difficulty: 'easy',
    estimatedDuration: '1-3 min',
    controls: { keyboard: true, mouse: true, touch: true, mobileSupported: true, tabletSupported: true, desktopSupported: true },
    isNew: false,
    isPopular: false,
    qualityScore: 9.15,
    howToPlay: 'เมื่อโจทย์ปรากฏ ให้คิดคำตอบคำแรกที่แวบขึ้นมาในหัวแล้วเลือกให้ตรงกัน',
    rules: ['ห้ามพูดใบ้หรือส่งสัญญาณ', 'คะแนนขึ้นอยู่กับจำนวนคนที่ใจตรงกัน'],
    tags: ['กระแสจิต', 'ใจตรงกัน', 'มิตรภาพ']
  },
  'red-flag-green-flag': {
    id: 'red-flag-green-flag',
    name: 'Red or Green Flag 🚩',
    desc: 'โหวตสถานการณ์ชีวิตรักและความสัมพันธ์ว่าแบบนี้คือธงแดงหรือเขียว',
    icon: 'Flag',
    primaryCategory: 'couple',
    secondaryCategories: ['party', 'trivia'],
    categories: ['couple', 'party', 'trivia'],
    minPlayers: 2,
    maxPlayers: 10,
    supportedPlayerFilters: ['2', '3-4', '5-8', '9+'],
    difficulty: 'easy',
    estimatedDuration: '3-5 min',
    controls: { keyboard: true, mouse: true, touch: true, mobileSupported: true, tabletSupported: true, desktopSupported: true },
    isNew: false,
    isPopular: true,
    qualityScore: 9.3,
    howToPlay: 'อ่านสถานการณ์ความสัมพันธ์ แล้วโหวตทันทีว่าเป็น Green Flag หรือ Red Flag พร้อมดูทัศนคติของทุกคน',
    rules: ['โหวตตามมุมมองความสัมพันธ์ของคุณ', 'ดู % ผลโหวตของห้อง'],
    tags: ['ความสัมพันธ์', 'ธงแดงธงเขียว', 'ถกเถียง']
  },
  'compatibility-quiz': {
    id: 'compatibility-quiz',
    name: 'เคมีความเข้ากัน 💖',
    desc: 'ตอบแบบทดสอบความสัมพันธ์เพื่อคำนวณ % ความเข้ากันได้ของคู่คุณ',
    icon: 'HeartHandshake',
    primaryCategory: 'couple',
    secondaryCategories: ['trivia'],
    categories: ['couple', 'trivia'],
    minPlayers: 2,
    maxPlayers: 6,
    supportedPlayerFilters: ['2', '3-4', '5-8'],
    difficulty: 'easy',
    estimatedDuration: '3-5 min',
    controls: { keyboard: true, mouse: true, touch: true, mobileSupported: true, tabletSupported: true, desktopSupported: true },
    isNew: false,
    isPopular: false,
    qualityScore: 9.2,
    howToPlay: 'ตอบชุดคำถามไลฟ์สไตล์และความคิด เพื่อให้ระบบประมวลผลดัชนีความเข้ากันได้',
    rules: ['ตอบตรงไปตรงมา', 'รับผลวิเคราะห์เคมีตอนจบเกม'],
    tags: ['คู่รัก', 'เคมีเข้ากัน', 'แบบทดสอบ']
  },
  'first-impression': {
    id: 'first-impression',
    name: 'ความประทับใจแรกเจอ',
    desc: 'แชร์ความรู้สึกตอนเจอกันครั้งแรกและสิ่งที่คิดในใจแบบเปิดเผย',
    icon: 'Eye',
    primaryCategory: 'couple',
    secondaryCategories: ['party'],
    categories: ['couple', 'party'],
    minPlayers: 2,
    maxPlayers: 6,
    supportedPlayerFilters: ['2', '3-4', '5-8'],
    difficulty: 'easy',
    estimatedDuration: '3-5 min',
    controls: { keyboard: true, mouse: true, touch: true, mobileSupported: true, tabletSupported: true, desktopSupported: true },
    isNew: false,
    isPopular: false,
    qualityScore: 9.2,
    howToPlay: 'ตอบคำถามเกี่ยวกับโมเมนต์แรกที่พบกัน แล้วแชร์ให้อีกฝ่ายเปิดอ่าน',
    rules: ['พิมพ์ความรู้สึกจริง', 'เปิดเผยพร้อมกัน'],
    tags: ['ความทรงจำ', 'แรกพบ', 'ซึ้ง']
  },
  'couple-memory-lane': {
    id: 'couple-memory-lane',
    name: 'รำลึกความทรงจำคู่รัก',
    desc: 'ทายสถานที่ วันสำคัญ และโมเมนต์หวานๆ ที่เคยผ่านมาด้วยกัน',
    icon: 'Camera',
    primaryCategory: 'couple',
    secondaryCategories: ['trivia'],
    categories: ['couple', 'trivia'],
    minPlayers: 2,
    maxPlayers: 4,
    supportedPlayerFilters: ['2', '3-4'],
    difficulty: 'easy',
    estimatedDuration: '3-5 min',
    controls: { keyboard: true, mouse: true, touch: true, mobileSupported: true, tabletSupported: true, desktopSupported: true },
    isNew: false,
    isPopular: false,
    qualityScore: 9.2,
    howToPlay: 'ตอบคำถามทบทวนเรื่องราวหวานๆ ของคู่รัก',
    rules: ['ผลัดกันตอบ', 'สะสมแต้มความทรงจำ'],
    tags: ['คู่รัก', 'วันครบรอบ', 'หวาน']
  },
  'secret-admiration': {
    id: 'secret-admiration',
    name: 'บอกรักผ่านข้อความลับ',
    desc: 'ส่งข้อความชมหรือความในใจให้อีกฝ่ายเปิดอ่านพร้อมกัน',
    icon: 'Heart',
    primaryCategory: 'couple',
    secondaryCategories: ['party'],
    categories: ['couple', 'party'],
    minPlayers: 2,
    maxPlayers: 6,
    supportedPlayerFilters: ['2', '3-4', '5-8'],
    difficulty: 'easy',
    estimatedDuration: '1-3 min',
    controls: { keyboard: true, mouse: true, touch: true, mobileSupported: true, tabletSupported: true, desktopSupported: true },
    isNew: false,
    isPopular: false,
    qualityScore: 9.15,
    howToPlay: 'เลือกข้อความชื่นชมหรือความรู้สึกดีๆ ส่งให้อีกฝ่าย',
    rules: ['ส่งข้อความเชิงบวก', 'เปิดอ่านพร้อมกัน'],
    tags: ['บอกรัก', 'ชมเชย', 'อบอุ่น']
  },
  'future-plans': {
    id: 'future-plans',
    name: 'ภาพฝันในอนาคต',
    desc: 'มาดูกันว่าแผนชีวิตในอนาคตของคุณและคนรักจะตรงกันไหม',
    icon: 'Compass',
    primaryCategory: 'couple',
    secondaryCategories: ['trivia'],
    categories: ['couple', 'trivia'],
    minPlayers: 2,
    maxPlayers: 4,
    supportedPlayerFilters: ['2', '3-4'],
    difficulty: 'easy',
    estimatedDuration: '3-5 min',
    controls: { keyboard: true, mouse: true, touch: true, mobileSupported: true, tabletSupported: true, desktopSupported: true },
    isNew: false,
    isPopular: false,
    qualityScore: 9.2,
    howToPlay: 'เลือกแผนการใช้ชีวิต ที่อยู่อาศัย และเป้าหมายเพื่อเทียบความตรงกัน',
    rules: ['เลือกเป้าหมายที่แท้จริง', 'สรุปความเข้ากันของแผนอนาคต'],
    tags: ['อนาคต', 'ชีวิตคู่', 'วางแผน']
  },
  'apology-style': {
    id: 'apology-style',
    name: 'วิธีง้อที่โดนใจ',
    desc: 'ทายว่าเวลาโกรธกัน อีกฝ่ายอยากให้ง้อด้วยวิธีไหนมากที่สุด',
    icon: 'Smile',
    primaryCategory: 'couple',
    secondaryCategories: ['quick'],
    categories: ['couple', 'quick'],
    minPlayers: 2,
    maxPlayers: 4,
    supportedPlayerFilters: ['2', '3-4'],
    difficulty: 'easy',
    estimatedDuration: '1-3 min',
    controls: { keyboard: true, mouse: true, touch: true, mobileSupported: true, tabletSupported: true, desktopSupported: true },
    isNew: false,
    isPopular: false,
    qualityScore: 9.15,
    howToPlay: 'เลือกวิธีง้อหรือสิ่งที่ทำให้อารมณ์ดีขึ้นเมื่อมีเรื่องผิดใจกัน',
    rules: ['ทายวิธีที่ตรงใจอีกฝ่าย', 'รับคำแนะนำในการปรับความเข้าใจ'],
    tags: ['วิธีง้อ', 'เข้าใจกัน', 'แฟน']
  },
  'food-compatibility': {
    id: 'food-compatibility',
    name: 'กินอะไรดีนะ? 🍕',
    desc: 'หมดปัญหาไม่รู้จะกินอะไร! ปัดเลือกเมนูอาหารที่ใจตรงกัน',
    icon: 'Utensils',
    primaryCategory: 'couple',
    secondaryCategories: ['quick', 'party'],
    categories: ['couple', 'quick', 'party'],
    minPlayers: 2,
    maxPlayers: 8,
    supportedPlayerFilters: ['2', '3-4', '5-8'],
    difficulty: 'easy',
    estimatedDuration: '1-3 min',
    controls: { keyboard: true, mouse: true, touch: true, mobileSupported: true, tabletSupported: true, desktopSupported: true },
    isNew: false,
    isPopular: true,
    qualityScore: 9.3,
    howToPlay: 'ปัดเมนูที่อยากกิน เมื่อทั้งสองคนเลือกตรงกัน ระบบจะสรุปเมนูมื้อนั้นทันที',
    rules: ['เลือกเมนูที่อยากทาน', 'Match เมนูที่ใจตรงกัน'],
    tags: ['เมนูอาหาร', 'แก้หิว', 'ของกิน']
  },
  'vacation-match': {
    id: 'vacation-match',
    name: 'ทริปในฝันของเรา ✈️',
    desc: 'เลือกที่เที่ยวและกิจกรรมวันหยุดที่อยากไปด้วยกัน',
    icon: 'MapPin',
    primaryCategory: 'couple',
    secondaryCategories: ['party', 'quick'],
    categories: ['couple', 'party', 'quick'],
    minPlayers: 2,
    maxPlayers: 6,
    supportedPlayerFilters: ['2', '3-4', '5-8'],
    difficulty: 'easy',
    estimatedDuration: '1-3 min',
    controls: { keyboard: true, mouse: true, touch: true, mobileSupported: true, tabletSupported: true, desktopSupported: true },
    isNew: false,
    isPopular: false,
    qualityScore: 9.2,
    howToPlay: 'เลือกสไตล์การเที่ยวและสถานที่โปรดเพื่อจัดทริปวันหยุดที่ลงตัว',
    rules: ['เลือกที่เที่ยวที่อยากไป', 'สรุปแพลนเที่ยวที่ตรงใจ'],
    tags: ['ท่องเที่ยว', 'ทริปวันหยุด', 'เที่ยวด้วยกัน']
  },
  'would-you-rather': {
    id: 'would-you-rather',
    name: 'Would You Rather',
    desc: 'เลือกระหว่างสองตัวเลือกสุดท้าทายที่ตัดสินใจยากเสมอ',
    icon: 'Scale',
    primaryCategory: 'party',
    secondaryCategories: ['couple', 'quick'],
    categories: ['party', 'couple', 'quick'],
    minPlayers: 2,
    maxPlayers: 10,
    supportedPlayerFilters: ['2', '3-4', '5-8', '9+'],
    difficulty: 'easy',
    estimatedDuration: '1-3 min',
    controls: { keyboard: true, mouse: true, touch: true, mobileSupported: true, tabletSupported: true, desktopSupported: true },
    isNew: false,
    isPopular: true,
    qualityScore: 9.35,
    howToPlay: 'เผชิญหน้ากับคำถามกลืนไม่เข้าคายไม่ออก เลือก 1 ทางเลือกแล้วดูความเห็นของทุกคน',
    rules: ['ต้องเลือก 1 ใน 2 ตัวเลือกเท่านั้น', 'ดูสถิติการเลือกของเพื่อน'],
    tags: ['ปาร์ตี้', 'เลือกยาก', 'ฮา', 'ถกเถียง']
  },
  'truth-or-dare': {
    id: 'truth-or-dare',
    name: 'Truth or Dare',
    desc: 'ความจริงหรือคำท้า เลือกว่าจะสารภาพความลับหรือทำภารกิจสุดปั่น',
    icon: 'Flame',
    primaryCategory: 'party',
    secondaryCategories: ['action'],
    categories: ['party', 'action'],
    minPlayers: 2,
    maxPlayers: 10,
    supportedPlayerFilters: ['2', '3-4', '5-8', '9+'],
    difficulty: 'easy',
    estimatedDuration: '5-10 min',
    controls: { keyboard: true, mouse: true, touch: true, mobileSupported: true, tabletSupported: true, desktopSupported: true },
    isNew: false,
    isPopular: true,
    qualityScore: 9.4,
    howToPlay: 'เลือก Truth เพื่อตอบความจริง หรือ Dare เพื่อรับคำท้าทำกิจกรรม',
    rules: ['ห้ามโกหกเมื่อเลือก Truth', 'ทำภารกิจให้สำเร็จเมื่อเลือก Dare'],
    tags: ['ปาร์ตี้', 'ความจริงหรือคำท้า', 'ท้าทาย', 'วงเหล้า']
  },
  'two-truths-one-lie': {
    id: 'two-truths-one-lie',
    name: 'Two Truths One Lie',
    desc: 'บอก 3 ข้อ มี 1 ข้อโกหก อีกฝ่ายต้องจับผิดให้ได้',
    icon: 'Eye',
    primaryCategory: 'deduction',
    secondaryCategories: ['party'],
    categories: ['deduction', 'party'],
    minPlayers: 2,
    maxPlayers: 8,
    supportedPlayerFilters: ['2', '3-4', '5-8'],
    difficulty: 'easy',
    estimatedDuration: '3-5 min',
    controls: { keyboard: true, mouse: true, touch: true, mobileSupported: true, tabletSupported: true, desktopSupported: true },
    isNew: false,
    isPopular: false,
    qualityScore: 9.15,
    howToPlay: 'อ่าน 3 เรื่องราว แล้วทายว่าเรื่องไหนคือเรื่องโกหกที่แต่งขึ้น',
    rules: ['หาข้อโกหกให้เจอ', 'คนแต่งเรื่องเนียนจะได้แต้ม'],
    tags: ['จับโกหก', 'สืบสวน', 'แกล้งเพื่อน']
  },
  'never-have-i-ever': {
    id: 'never-have-i-ever',
    name: 'Never Have I Ever',
    desc: 'เปิดเผยเรื่องราวสุดพีคที่ไม่เคยบอกใคร ใครเคยทำโดนหักแต้ม!',
    icon: 'HandMetal',
    primaryCategory: 'party',
    secondaryCategories: ['couple'],
    categories: ['party', 'couple'],
    minPlayers: 2,
    maxPlayers: 12,
    supportedPlayerFilters: ['2', '3-4', '5-8', '9+'],
    difficulty: 'easy',
    estimatedDuration: '3-5 min',
    controls: { keyboard: true, mouse: true, touch: true, mobileSupported: true, tabletSupported: true, desktopSupported: true },
    isNew: false,
    isPopular: true,
    qualityScore: 9.3,
    howToPlay: 'เมื่อโจทย์ "ฉันไม่เคย..." ขึ้นมา ใครเคยทำต้องกดยอมรับ',
    rules: ['เริ่มด้วยคะแนนเต็ม', 'ใครเคยทำข้อนั้นโดนหักคะแนน'],
    tags: ['ฉันไม่เคย', 'ความลับ', 'ปาร์ตี้', 'แฉเพื่อน']
  },
  'reaction-duel': {
    id: 'reaction-duel',
    name: 'ประลองความเร็ว ⚡',
    desc: 'แข่งความไวของนิ้ว! เมื่อสัญญาณเขียวขึ้น ใครแตะก่อนชนะ',
    icon: 'Zap',
    primaryCategory: 'speed',
    secondaryCategories: ['quick', 'action'],
    categories: ['speed', 'quick', 'action'],
    minPlayers: 2,
    maxPlayers: 8,
    supportedPlayerFilters: ['2', '3-4', '5-8'],
    difficulty: 'easy',
    estimatedDuration: '< 1 min',
    controls: { keyboard: true, mouse: true, touch: true, mobileSupported: true, tabletSupported: true, desktopSupported: true },
    isNew: false,
    isPopular: true,
    qualityScore: 9.35,
    howToPlay: 'จ้องหน้าจอให้ดี เมื่อหน้าจอเปลี่ยนเป็นสีเขียว ให้แตะหน้าจอให้เร็วที่สุด',
    rules: ['ห้ามแตะก่อนสัญญาณเขียว', 'แตะไวที่สุดรับแต้มความเร็ว'],
    tags: ['ความไว', 'เกมสปีด', 'ดวลสด', 'จบไว']
  },
  'confession-booth': {
    id: 'confession-booth',
    name: 'ห้องสารภาพบาป 🤫',
    desc: 'ตอบเรื่องลับๆ แบบนิรนาม แล้วมาเดากันว่าเรื่องของใคร',
    icon: 'Lock',
    primaryCategory: 'party',
    secondaryCategories: ['deduction'],
    categories: ['party', 'deduction'],
    minPlayers: 3,
    maxPlayers: 10,
    supportedPlayerFilters: ['3-4', '5-8', '9+'],
    difficulty: 'easy',
    estimatedDuration: '3-5 min',
    controls: { keyboard: true, mouse: true, touch: true, mobileSupported: true, tabletSupported: true, desktopSupported: true },
    isNew: false,
    isPopular: false,
    qualityScore: 9.2,
    howToPlay: 'สารภาพความลับตามโจทย์แบบไม่ระบุชื่อ แล้วทุกคนในห้องช่วยกันทายว่าเป็นของใคร',
    rules: ['ส่งคำตอบแบบไม่เปิดเผยชื่อ', 'ทายเจ้าของเรื่องให้ถูกต้อง'],
    tags: ['สารภาพ', 'ความลับ', 'ทายคน', 'แกล้งเพื่อน']
  },
  'embarrassing-moments': {
    id: 'embarrassing-moments',
    name: 'วีรกรรมหน้าแตก 🙈',
    desc: 'แชร์โมเมนต์เปิ่นๆ สุดฮา แล้วโหวตว่าเรื่องไหนพีคที่สุด',
    icon: 'Smile',
    primaryCategory: 'party',
    secondaryCategories: ['trivia'],
    categories: ['party', 'trivia'],
    minPlayers: 2,
    maxPlayers: 8,
    supportedPlayerFilters: ['2', '3-4', '5-8'],
    difficulty: 'easy',
    estimatedDuration: '3-5 min',
    controls: { keyboard: true, mouse: true, touch: true, mobileSupported: true, tabletSupported: true, desktopSupported: true },
    isNew: false,
    isPopular: false,
    qualityScore: 9.2,
    howToPlay: 'แชร์ประสบการณ์หน้าแตกในอดีต แล้วโหวตผู้ชนะเรื่องสุดฮา',
    rules: ['แชร์เรื่องจริง', 'โหวตเรื่องที่ขำที่สุด'],
    tags: ['หน้าแตก', 'เรื่องตลก', 'ฮาแตก']
  },
  'friendship-roast': {
    id: 'friendship-roast',
    name: 'แซวเพื่อนสนิท 🍗',
    desc: 'โหวตเพื่อนที่ตรงกับพฤติกรรมสุดแสบในแก๊งมากที่สุด',
    icon: 'Flame',
    primaryCategory: 'party',
    secondaryCategories: ['quick'],
    categories: ['party', 'quick'],
    minPlayers: 3,
    maxPlayers: 10,
    supportedPlayerFilters: ['3-4', '5-8', '9+'],
    difficulty: 'easy',
    estimatedDuration: '1-3 min',
    controls: { keyboard: true, mouse: true, touch: true, mobileSupported: true, tabletSupported: true, desktopSupported: true },
    isNew: false,
    isPopular: false,
    qualityScore: 9.15,
    howToPlay: 'อ่านโจทย์แซว แล้วโหวตเลือกชื่อเพื่อนในห้องที่ตรงกับข้อความที่สุด',
    rules: ['โหวตเพื่อนในกลุ่ม', 'คนได้คะแนนโหวตสูงสุดเป็นผู้ชนะประจำรอบ'],
    tags: ['แซวเพื่อน', 'ปาร์ตี้', 'เฮฮา']
  },
  'hot-takes': {
    id: 'hot-takes',
    name: 'ประเด็นร้อนวัดใจ 🔥',
    desc: 'ถกเถียงความเห็นสวนกระแส แล้วดูว่าใครคิดเหมือนหรือต่างกัน',
    icon: 'Flame',
    primaryCategory: 'party',
    secondaryCategories: ['trivia', 'quick'],
    categories: ['party', 'trivia', 'quick'],
    minPlayers: 2,
    maxPlayers: 10,
    supportedPlayerFilters: ['2', '3-4', '5-8', '9+'],
    difficulty: 'easy',
    estimatedDuration: '1-3 min',
    controls: { keyboard: true, mouse: true, touch: true, mobileSupported: true, tabletSupported: true, desktopSupported: true },
    isNew: false,
    isPopular: false,
    qualityScore: 9.2,
    howToPlay: 'เลือกจุดยืนในประเด็นร้อนที่คนมักเถียงกัน แล้วดูผลโหวตของเพื่อน',
    rules: ['เลือกฝ่ายที่สนับสนุน', 'ดูความเห็นส่วนรวม'],
    tags: ['ประเด็นร้อน', 'ถกเถียง', 'ความเห็น']
  },
  'celebrity-match': {
    id: 'celebrity-match',
    name: 'เพื่อนเราเหมือนดาราคนไหน 🌟',
    desc: 'จับคู่บุคลิกเพื่อนในกลุ่มกับบทบาทคนดังหรือตัวละคร',
    icon: 'Sparkles',
    primaryCategory: 'party',
    secondaryCategories: ['trivia'],
    categories: ['party', 'trivia'],
    minPlayers: 3,
    maxPlayers: 8,
    supportedPlayerFilters: ['3-4', '5-8'],
    difficulty: 'easy',
    estimatedDuration: '3-5 min',
    controls: { keyboard: true, mouse: true, touch: true, mobileSupported: true, tabletSupported: true, desktopSupported: true },
    isNew: false,
    isPopular: false,
    qualityScore: 9.15,
    howToPlay: 'โหวตว่าเพื่อนคนไหนเหมาะกับบทบาทคนดังตามโจทย์มากที่สุด',
    rules: ['โหวตเพื่อนในห้อง', 'สรุปบทบาทที่ได้รับ'],
    tags: ['คนดัง', 'ดารา', 'บทบาท']
  },
  'superpower-trade': {
    id: 'superpower-trade',
    name: 'แลกเปลี่ยนพลังวิเศษ 🦸',
    desc: 'เลือกพลังวิเศษที่อยากได้ที่สุด และดูความปรารถนาของเพื่อน',
    icon: 'Zap',
    primaryCategory: 'party',
    secondaryCategories: ['quick'],
    categories: ['party', 'quick'],
    minPlayers: 2,
    maxPlayers: 8,
    supportedPlayerFilters: ['2', '3-4', '5-8'],
    difficulty: 'easy',
    estimatedDuration: '1-3 min',
    controls: { keyboard: true, mouse: true, touch: true, mobileSupported: true, tabletSupported: true, desktopSupported: true },
    isNew: false,
    isPopular: false,
    qualityScore: 9.2,
    howToPlay: 'เลือกพลังวิเศษในฝันระหว่าง 2 ทางเลือกสุดเจ๋ง',
    rules: ['เลือกพลังที่ต้องการ', 'ดูว่าใครมีรสนิยมพลังวิเศษเหมือนกัน'],
    tags: ['พลังวิเศษ', 'จินตนาการ', 'ฮีโร่']
  },
  'zombie-survival': {
    id: 'zombie-survival',
    name: 'หนีซอมบี้ไปด้วยกัน 🧟',
    desc: 'จัดตำแหน่งหน้าที่เอาชีวิตรอดในวันสิ้นโลก ใครจะรอดเป็นคนสุดท้าย!',
    icon: 'ShieldAlert',
    primaryCategory: 'party',
    secondaryCategories: ['action', 'deduction'],
    categories: ['party', 'action', 'deduction'],
    minPlayers: 3,
    maxPlayers: 10,
    supportedPlayerFilters: ['3-4', '5-8', '9+'],
    difficulty: 'easy',
    estimatedDuration: '3-5 min',
    controls: { keyboard: true, mouse: true, touch: true, mobileSupported: true, tabletSupported: true, desktopSupported: true },
    isNew: false,
    isPopular: false,
    qualityScore: 9.2,
    howToPlay: 'โหวตมอบหมายหน้าที่เอาชีวิตรอดจากซอมบี้ให้เพื่อนแต่ละคน',
    rules: ['โหวตเลือกเพื่อนตามความเหมาะสม', 'ดูผลว่าใครจะรอดชีวิต'],
    tags: ['ซอมบี้', 'เอาชีวิตรอด', 'ปาร์ตี้']
  },
  'werewolf': {
    id: 'werewolf',
    name: 'Werewolf (หมาป่า)',
    desc: 'เกมบลัฟฟ์ระดับตำนาน! ชาวบ้านต้องหาหมาป่า หมาป่าต้องล่าชาวบ้าน',
    icon: 'Moon',
    primaryCategory: 'deduction',
    secondaryCategories: ['party'],
    categories: ['deduction', 'party'],
    minPlayers: 4,
    maxPlayers: 16,
    supportedPlayerFilters: ['3-4', '5-8', '9+'],
    difficulty: 'hard',
    estimatedDuration: '5-10 min',
    controls: { keyboard: true, mouse: true, touch: true, mobileSupported: true, tabletSupported: true, desktopSupported: true },
    isNew: false,
    isPopular: true,
    qualityScore: 9.45,
    howToPlay: 'กลางคืนหมาป่าเลือกเหยื่อ กลางวันทุกคนร่วมกันพูดคุยและโหวตแขวนคอผู้ต้องสงสัย',
    rules: ['หมาป่าต้องซ่อนตัวไม่ให้ถูกจับได้', 'ชาวบ้านชนะเมื่อกำจัดหมาป่าหมด', 'หมาป่าชนะเมื่อจำนวนเท่ากับชาวบ้าน'],
    tags: ['หมาป่า', 'สืบสวน', 'บลัฟฟ์', 'ปาร์ตี้ใหญ่']
  },
  'most-likely-to': {
    id: 'most-likely-to',
    name: 'ใครมีแววทำสิ่งนี้มากที่สุด',
    desc: 'โหวตว่าในกลุ่มนี้ ใครมีโอกาสทำเรื่องสุดแปลกหรือสุดฮามากที่สุด',
    icon: 'Users',
    primaryCategory: 'party',
    secondaryCategories: ['quick'],
    categories: ['party', 'quick'],
    minPlayers: 3,
    maxPlayers: 12,
    supportedPlayerFilters: ['3-4', '5-8', '9+'],
    difficulty: 'easy',
    estimatedDuration: '1-3 min',
    controls: { keyboard: true, mouse: true, touch: true, mobileSupported: true, tabletSupported: true, desktopSupported: true },
    isNew: false,
    isPopular: true,
    qualityScore: 9.3,
    howToPlay: 'อ่านโจทย์แล้วชี้หรือโหวตเพื่อนที่มีโอกาสทำสิ่งนั้นมากที่สุด',
    rules: ['โหวตเพื่อนในกลุ่ม', 'คนถูกโหวตเยอะสุดได้คะแนน'],
    tags: ['ใครมีแวว', 'โหวตเพื่อน', 'ปาร์ตี้']
  },
  'charades': {
    id: 'charades',
    name: 'ใบ้คำด้วยท่าทาง',
    desc: 'ห้ามพูด! ใช้แค่ท่าทางและภาษากายใบ้คำให้เพื่อนทายให้ถูก',
    icon: 'Hand',
    primaryCategory: 'party',
    secondaryCategories: ['action', 'trivia'],
    categories: ['party', 'action', 'trivia'],
    minPlayers: 2,
    maxPlayers: 12,
    supportedPlayerFilters: ['2', '3-4', '5-8', '9+'],
    difficulty: 'normal',
    estimatedDuration: '3-5 min',
    controls: { keyboard: true, mouse: true, touch: true, mobileSupported: true, tabletSupported: true, desktopSupported: true },
    isNew: false,
    isPopular: true,
    qualityScore: 9.3,
    howToPlay: 'คนใบ้ดูคำศัพท์แล้วทำท่าทางโดยไม่ส่งเสียง ให้เพื่อนทายคำให้ทันเวลา',
    rules: ['ห้ามออกเสียงหรือขยับปากพูด', 'ทายถูกรับแต้มทั้งทีม'],
    tags: ['ใบ้คำ', 'ท่าทาง', 'ปาร์ตี้']
  },
  'draw-and-guess': {
    id: 'draw-and-guess',
    name: 'วาดภาพทายคำ',
    desc: 'ผลัดกันวาดและทาย ลายเส้นสุดฮาที่จะทำให้ทุกคนหัวเราะไม่หยุด',
    icon: 'Pencil',
    primaryCategory: 'drawing',
    secondaryCategories: ['party', 'trivia'],
    categories: ['drawing', 'party', 'trivia'],
    minPlayers: 2,
    maxPlayers: 10,
    supportedPlayerFilters: ['2', '3-4', '5-8', '9+'],
    difficulty: 'normal',
    estimatedDuration: '5-10 min',
    controls: { keyboard: false, mouse: true, touch: true, mobileSupported: true, tabletSupported: true, desktopSupported: true },
    isNew: false,
    isPopular: true,
    qualityScore: 9.4,
    howToPlay: 'ผู้วาดดูคำศัพท์แล้ววาดรูปลงบนผืนผ้าใบ คนอื่นพิมพ์หรือเลือกคำตอบให้ถูกต้องเร็วที่สุด',
    rules: ['ห้ามเขียนตัวหนังสือคำตอบลงบนผ้าใบ', 'คนทายไวสุดได้คะแนนสูงสุด'],
    tags: ['วาดรูป', 'ศิลปะ', 'ทายคำ', 'ฮิต']
  },
  'five-second': {
    id: 'five-second',
    name: 'ตอบไวใน 5 วิ',
    desc: 'บอก 3 อย่างตามโจทย์ให้ทันใน 5 วินาที สมองตัน ลิ้นพันกันแน่นอน',
    icon: 'Timer',
    primaryCategory: 'speed',
    secondaryCategories: ['quick', 'brain'],
    categories: ['speed', 'quick', 'brain'],
    minPlayers: 2,
    maxPlayers: 8,
    supportedPlayerFilters: ['2', '3-4', '5-8'],
    difficulty: 'normal',
    estimatedDuration: '1-3 min',
    controls: { keyboard: true, mouse: true, touch: true, mobileSupported: true, tabletSupported: true, desktopSupported: true },
    isNew: false,
    isPopular: true,
    qualityScore: 9.3,
    howToPlay: 'เมื่อโจทย์ขึ้นมา ต้องพูดหรือตอบชื่อ 3 สิ่งตามหัวข้อให้เสร็จก่อนเวลานับถอยหลัง 5 วินาที',
    rules: ['ตอบให้ครบ 3 อย่างใน 5 วินาที', 'ห้ามพูดซ้ำกับเพื่อน'],
    tags: ['5วินาที', 'ตอบไว', 'ท้าทาย']
  },
  'spin-picker': {
    id: 'spin-picker',
    name: 'วงล้อสุ่มดวง',
    desc: 'หมุนวงล้อตัดสินใจ ใครโดนคนนั้นต้องทำภารกิจหรือรับบทลงโทษ',
    icon: 'RefreshCw',
    primaryCategory: 'chance',
    secondaryCategories: ['quick', 'party'],
    categories: ['chance', 'quick', 'party'],
    minPlayers: 2,
    maxPlayers: 12,
    supportedPlayerFilters: ['2', '3-4', '5-8', '9+'],
    difficulty: 'easy',
    estimatedDuration: '< 1 min',
    controls: { keyboard: true, mouse: true, touch: true, mobileSupported: true, tabletSupported: true, desktopSupported: true },
    isNew: false,
    isPopular: true,
    qualityScore: 9.25,
    howToPlay: 'กดหมุนวงล้อแล้วรอลุ้นว่าเข็มจะหยุดที่ชื่อหรือบทลงโทษของใคร',
    rules: ['ยอมรับผลของวงล้อ', 'สุ่มเลือกผู้โชคดี'],
    tags: ['วงล้อ', 'สุ่มดวง', 'ตัดสินใจ']
  },
  'word-chain': {
    id: 'word-chain',
    name: 'ต่อคำศัพท์ภาษาไทย',
    desc: 'ต่อพยางค์ท้ายด้วยพยางค์แรก ห้ามคิดนาน ห้ามซ้ำคำเดิม',
    icon: 'FileText',
    primaryCategory: 'trivia',
    secondaryCategories: ['brain', 'speed'],
    categories: ['trivia', 'brain', 'speed'],
    minPlayers: 2,
    maxPlayers: 8,
    supportedPlayerFilters: ['2', '3-4', '5-8'],
    difficulty: 'normal',
    estimatedDuration: '3-5 min',
    controls: { keyboard: true, mouse: true, touch: true, mobileSupported: true, tabletSupported: true, desktopSupported: true },
    isNew: false,
    isPopular: false,
    qualityScore: 9.2,
    howToPlay: 'นำพยางค์สุดท้ายของคำก่อนหน้ามาเป็นพยางค์แรกของคำใหม่ภายในเวลา',
    rules: ['คำต้องมีความหมายในภาษาไทย', 'ห้ามใช้คำซ้ำ'],
    tags: ['ต่อคำ', 'ภาษาไทย', 'คำศัพท์']
  },
  'emoji-decode': {
    id: 'emoji-decode',
    name: 'ถอดรหัสอิโมจิ',
    desc: 'ทายชื่อหนัง เพลง หรือสุภาษิตจากชุดอิโมจิปริศนา',
    icon: 'Smile',
    primaryCategory: 'trivia',
    secondaryCategories: ['brain', 'quick'],
    categories: ['trivia', 'brain', 'quick'],
    minPlayers: 2,
    maxPlayers: 8,
    supportedPlayerFilters: ['2', '3-4', '5-8'],
    difficulty: 'normal',
    estimatedDuration: '1-3 min',
    controls: { keyboard: true, mouse: true, touch: true, mobileSupported: true, tabletSupported: true, desktopSupported: true },
    isNew: false,
    isPopular: true,
    qualityScore: 9.3,
    howToPlay: 'วิเคราะห์ชุดอิโมจิแล้วเลือกคำตอบที่ถูกต้องให้ไวที่สุด',
    rules: ['จับคู่ความหมายอิโมจิ', 'ตอบถูกเร็วสุดได้แต้มโบนัส'],
    tags: ['อิโมจิ', 'ทายคำ', 'ปริศนา']
  },
  'thai-pop-trivia': {
    id: 'thai-pop-trivia',
    name: 'แฟนพันธุ์แท้เพลงไทย',
    desc: 'ทายชื่อเพลง ท่อนฮิต และศิลปิน T-POP ยุค 90 ถึงปัจจุบัน',
    icon: 'Sparkles',
    primaryCategory: 'trivia',
    secondaryCategories: ['party'],
    categories: ['trivia', 'party'],
    minPlayers: 2,
    maxPlayers: 10,
    supportedPlayerFilters: ['2', '3-4', '5-8', '9+'],
    difficulty: 'normal',
    estimatedDuration: '3-5 min',
    controls: { keyboard: true, mouse: true, touch: true, mobileSupported: true, tabletSupported: true, desktopSupported: true },
    isNew: false,
    isPopular: true,
    qualityScore: 9.45,
    howToPlay: 'ฟังท่อนฮิตหรืออ่านเนื้อเพลงแล้วเลือกชื่อเพลงหรือศิลปินให้ถูกต้อง',
    rules: ['ตอบถูกภายในเวลา', 'ได้คะแนนตามความเร็ว'],
    tags: ['เพลงไทย', 'T-POP', 'แฟนพันธุ์แท้', 'เนื้อเพลง']
  },
  'movie-buff-quiz': {
    id: 'movie-buff-quiz',
    name: 'คอหนังตัวจริง',
    desc: 'ทดสอบความรู้ภาพยนตร์ไทยและฮอลลีวูด ไดอะล็อกเด็ด และฉากจำ',
    icon: 'Eye',
    primaryCategory: 'trivia',
    secondaryCategories: ['brain'],
    categories: ['trivia', 'brain'],
    minPlayers: 2,
    maxPlayers: 8,
    supportedPlayerFilters: ['2', '3-4', '5-8'],
    difficulty: 'normal',
    estimatedDuration: '3-5 min',
    controls: { keyboard: true, mouse: true, touch: true, mobileSupported: true, tabletSupported: true, desktopSupported: true },
    isNew: false,
    isPopular: true,
    qualityScore: 9.4,
    howToPlay: 'อ่านคำใบ้ โควทเด็ด หรือฉากจำ แล้วตอบชื่อภาพยนตร์ให้ถูกต้อง',
    rules: ['เลือกคำตอบที่ถูกต้อง', 'สะสมแต้มคอหนัง'],
    tags: ['ภาพยนตร์', 'ดูหนัง', 'ควิซ']
  },
  'thai-culture-quiz': {
    id: 'thai-culture-quiz',
    name: 'รอบรู้วัฒนธรรมไทย',
    desc: 'ควิซอาหารไทย ประเพณี สถานที่ท่องเที่ยว และของดี 77 จังหวัด',
    icon: 'Flag',
    primaryCategory: 'trivia',
    secondaryCategories: ['brain'],
    categories: ['trivia', 'brain'],
    minPlayers: 2,
    maxPlayers: 8,
    supportedPlayerFilters: ['2', '3-4', '5-8'],
    difficulty: 'normal',
    estimatedDuration: '3-5 min',
    controls: { keyboard: true, mouse: true, touch: true, mobileSupported: true, tabletSupported: true, desktopSupported: true },
    isNew: false,
    isPopular: true,
    qualityScore: 9.4,
    howToPlay: 'ตอบคำถามเกี่ยวกับเกร็ดความรู้ อาหาร และสถานที่ในประเทศไทย',
    rules: ['ตอบถูกได้คะแนน', 'มีเวลาจำกัดแต่ละข้อ'],
    tags: ['วัฒนธรรมไทย', 'อาหารไทย', 'ท่องเที่ยว']
  },
  'reverse-words': {
    id: 'reverse-words',
    name: 'พูดกลับหลัง 🔄',
    desc: 'อ่านคำกลับหลังจากหลังมาหน้า ลิ้นพัน สมองสั่งการกลับทิศ',
    icon: 'RefreshCw',
    primaryCategory: 'brain',
    secondaryCategories: ['speed', 'quick'],
    categories: ['brain', 'speed', 'quick'],
    minPlayers: 2,
    maxPlayers: 6,
    supportedPlayerFilters: ['2', '3-4', '5-8'],
    difficulty: 'normal',
    estimatedDuration: '1-3 min',
    controls: { keyboard: true, mouse: true, touch: true, mobileSupported: true, tabletSupported: true, desktopSupported: true },
    isNew: false,
    isPopular: false,
    qualityScore: 9.2,
    howToPlay: 'อ่านคำหรือประโยคย้อนจากหลังมาหน้าให้ถูกต้องโดยไม่ติดขัด',
    rules: ['อ่านออกเสียงกลับทิศ', 'ตอบให้ทันเวลา'],
    tags: ['คำกลับหลัง', 'สมอง', 'ฮา']
  },
  'secret-agent': {
    id: 'secret-agent',
    name: 'สายลับจับไม่ได้ 🕵️',
    desc: 'ทุกคนรู้คำลับ ยกเว้นสายลับ! คุยเนียนๆ อย่าให้ใครจับได้',
    icon: 'Eye',
    primaryCategory: 'deduction',
    secondaryCategories: ['party'],
    categories: ['deduction', 'party'],
    minPlayers: 3,
    maxPlayers: 10,
    supportedPlayerFilters: ['3-4', '5-8', '9+'],
    difficulty: 'normal',
    estimatedDuration: '3-5 min',
    controls: { keyboard: true, mouse: true, touch: true, mobileSupported: true, tabletSupported: true, desktopSupported: true },
    isNew: false,
    isPopular: true,
    qualityScore: 9.35,
    howToPlay: 'ผลัดกันพูดใบ้คำลับ สายลับต้องแอบฟังและเนียนตาม ส่วนคนอื่นต้องหาตัวสายลับ',
    rules: ['สายลับเดาคำลับให้ถูกเพื่อชนะ', 'คนอื่นโหวตจับสายลับให้ได้'],
    tags: ['สายลับ', 'บลัฟฟ์', 'หาคนเนียน']
  },
  'pun-championship': {
    id: 'pun-championship',
    name: 'มุกแป้กชิงแชมป์ 🎤',
    desc: 'เล่นมุกตลก ปล่อยมุกแป้ก แล้วโหวตมุกที่ฮา (หรือฝืด) ที่สุด',
    icon: 'Smile',
    primaryCategory: 'party',
    secondaryCategories: ['trivia'],
    categories: ['party', 'trivia'],
    minPlayers: 2,
    maxPlayers: 8,
    supportedPlayerFilters: ['2', '3-4', '5-8'],
    difficulty: 'easy',
    estimatedDuration: '1-3 min',
    controls: { keyboard: true, mouse: true, touch: true, mobileSupported: true, tabletSupported: true, desktopSupported: true },
    isNew: false,
    isPopular: false,
    qualityScore: 9.15,
    howToPlay: 'อ่านมุกตลกหรือปล่อยมุกสด แล้วให้เพื่อนในห้องให้คะแนนความฮา',
    rules: ['แชร์มุกตลก', 'โหวตคะแนนความฝืด/ความฮา'],
    tags: ['มุกแป้ก', 'ตลก', 'คลายเครียด']
  },
  'rhyme-battle': {
    id: 'rhyme-battle',
    name: 'แร็ปสัมผัสเสียง 🎵',
    desc: 'ต่อกลอน สัมผัสสระ และแร็ปเสียงคล้องจองให้ลื่นไหล',
    icon: 'Sparkles',
    primaryCategory: 'trivia',
    secondaryCategories: ['brain', 'party'],
    categories: ['trivia', 'brain', 'party'],
    minPlayers: 2,
    maxPlayers: 6,
    supportedPlayerFilters: ['2', '3-4', '5-8'],
    difficulty: 'normal',
    estimatedDuration: '1-3 min',
    controls: { keyboard: true, mouse: true, touch: true, mobileSupported: true, tabletSupported: true, desktopSupported: true },
    isNew: false,
    isPopular: false,
    qualityScore: 9.2,
    howToPlay: 'หาคำที่ลงท้ายด้วยสระและมาตราตัวสะกดเดียวกันกับคำที่กำหนด',
    rules: ['คำต้องสัมผัสคล้องจอง', 'คิดคำให้ทันเวลา'],
    tags: ['คำคล้องจอง', 'แร็ป', 'สัมผัสสระ']
  },
  'riddle-master': {
    id: 'riddle-master',
    name: 'ปริศนาคำทาย อะไรเอ่ย? 🧩',
    desc: 'ทายปัญหาเชาวน์ ปริศนาคำทายกวนๆ สไตล์ไทย ใครคิดลึกแพ้แน่นอน',
    icon: 'Brain',
    primaryCategory: 'brain',
    secondaryCategories: ['trivia', 'party'],
    categories: ['brain', 'trivia', 'party'],
    minPlayers: 2,
    maxPlayers: 10,
    supportedPlayerFilters: ['2', '3-4', '5-8', '9+'],
    difficulty: 'normal',
    estimatedDuration: '3-5 min',
    controls: { keyboard: true, mouse: true, touch: true, mobileSupported: true, tabletSupported: true, desktopSupported: true },
    isNew: false,
    isPopular: true,
    qualityScore: 9.35,
    howToPlay: 'อ่านคำถามอะไรเอ่ย แล้วเลือกคำตอบที่หักมุมและถูกต้องที่สุด',
    rules: ['ระวังโดนหลอกด้วยคำพ้องรูปพ้องเสียง', 'ตอบถูกเร็วสุดรับคะแนนเต็ม'],
    tags: ['อะไรเอ่ย', 'ปัญหาเชาวน์', 'กวนๆ', 'ปริศนา']
  },
  'taboo-challenge': {
    id: 'taboo-challenge',
    name: 'คำต้องห้าม 🚫',
    desc: 'ใบ้คำให้เพื่อนรู้เรื่อง โดยห้ามพูดคำต้องห้ามเด็ดขาดแม้แต่คำเดียว',
    icon: 'ShieldAlert',
    primaryCategory: 'party',
    secondaryCategories: ['brain', 'trivia'],
    categories: ['party', 'brain', 'trivia'],
    minPlayers: 3,
    maxPlayers: 10,
    supportedPlayerFilters: ['3-4', '5-8', '9+'],
    difficulty: 'hard',
    estimatedDuration: '3-5 min',
    controls: { keyboard: true, mouse: true, touch: true, mobileSupported: true, tabletSupported: true, desktopSupported: true },
    isNew: false,
    isPopular: true,
    qualityScore: 9.3,
    howToPlay: 'อธิบายคำศัพท์เป้าหมายให้เพื่อนทาย โดยห้ามพูดคำในรายการต้องห้าม',
    rules: ['หลุดพูดคำต้องห้ามถูกตัดแต้ม', 'เพื่อนทายถูกได้แต้มคู่'],
    tags: ['คำต้องห้าม', 'ใบ้คำ', 'ท้าทาย']
  },
  'fast-math': {
    id: 'fast-math',
    name: 'คิดเลขเร็ว ⚡',
    desc: 'บวก ลบ คูณ หาร ตัวเลข คิดคำตอบในพริบตา แข่งกับเวลา',
    icon: 'Brain',
    primaryCategory: 'speed',
    secondaryCategories: ['brain', 'quick'],
    categories: ['speed', 'brain', 'quick'],
    minPlayers: 2,
    maxPlayers: 8,
    supportedPlayerFilters: ['2', '3-4', '5-8'],
    difficulty: 'hard',
    estimatedDuration: '1-3 min',
    controls: { keyboard: true, mouse: true, touch: true, mobileSupported: true, tabletSupported: true, desktopSupported: true },
    isNew: false,
    isPopular: true,
    qualityScore: 9.35,
    howToPlay: 'คำนวณโจทย์คณิตศาสตร์บนหน้าจอแล้วกดเลือกผลลัพธ์ให้เร็วและถูกต้องที่สุด',
    rules: ['ตอบผิดถูกหักคะแนน', 'ตอบถูกต่อเนื่องได้ตัวคูณคะแนน'],
    tags: ['คิดเลขเร็ว', 'คณิตศาสตร์', 'ฝึกสมอง']
  },
  'color-clash': {
    id: 'color-clash',
    name: 'สีลวงตา (Stroop Effect) 🎨',
    desc: 'อ่านชื่อสีแต่ตัวอักษรเป็นอีกสี! สมองตีกัน นิ้วต้องเลือกให้ถูก',
    icon: 'Sparkles',
    primaryCategory: 'speed',
    secondaryCategories: ['brain', 'quick'],
    categories: ['speed', 'brain', 'quick'],
    minPlayers: 2,
    maxPlayers: 8,
    supportedPlayerFilters: ['2', '3-4', '5-8'],
    difficulty: 'normal',
    estimatedDuration: '1-3 min',
    controls: { keyboard: true, mouse: true, touch: true, mobileSupported: true, tabletSupported: true, desktopSupported: true },
    isNew: false,
    isPopular: true,
    qualityScore: 9.3,
    howToPlay: 'ตอบว่า "ความหมายของข้อความ" ตรงกับ "สีของตัวอักษร" หรือไม่',
    rules: ['อย่าหลงกลสีที่มองเห็น', 'กดถูก/ผิดให้ทันเวลา'],
    tags: ['สีลวงตา', 'สมาธิ', 'ประสาทสัมผัส']
  },
  'higher-or-lower': {
    id: 'higher-or-lower',
    name: 'สูงกว่าหรือต่ำกว่า 📈',
    desc: 'ทายว่าตัวเลขถัดไปจะสูงกว่าหรือต่ำกว่า สถิติดังรอบโลก',
    icon: 'Scale',
    primaryCategory: 'chance',
    secondaryCategories: ['trivia', 'quick'],
    categories: ['chance', 'trivia', 'quick'],
    minPlayers: 2,
    maxPlayers: 8,
    supportedPlayerFilters: ['2', '3-4', '5-8'],
    difficulty: 'easy',
    estimatedDuration: '1-3 min',
    controls: { keyboard: true, mouse: true, touch: true, mobileSupported: true, tabletSupported: true, desktopSupported: true },
    isNew: false,
    isPopular: false,
    qualityScore: 9.2,
    howToPlay: 'ดูตัวเลขข้อมูลปัจจุบัน แล้วทายว่าสถิติอันถัดไปจะสูงกว่า (Higher) หรือต่ำกว่า (Lower)',
    rules: ['ทายถูกรับแต้มต่อเนื่อง', 'ทายผิดหยุดรอบ'],
    tags: ['สูงต่ำ', 'สถิติ', 'วัดดวง']
  },
  'rock-paper-scissors-duel': {
    id: 'rock-paper-scissors-duel',
    name: 'เป่ายิ้งฉุบดวลเดือด ✊✌️✋',
    desc: 'เป่ายิ้งฉุบ Real-Time ชนะได้แต้ม แพ้โดนตัดแต้ม ใครถึงเป้าก่อนชนะ',
    icon: 'Hand',
    primaryCategory: 'quick',
    secondaryCategories: ['chance', 'action'],
    categories: ['quick', 'chance', 'action'],
    minPlayers: 2,
    maxPlayers: 6,
    supportedPlayerFilters: ['2', '3-4', '5-8'],
    difficulty: 'easy',
    estimatedDuration: '< 1 min',
    controls: { keyboard: true, mouse: true, touch: true, mobileSupported: true, tabletSupported: true, desktopSupported: true },
    isNew: false,
    isPopular: true,
    qualityScore: 9.3,
    howToPlay: 'เลือก ค้อน กรรไกร หรือ กระดาษ ออกพร้อมกันเพื่อดวลแต้ม',
    rules: ['ค้อนชนะกรรไกร กรรไกรชนะกระดาษ กระดาษชนะค้อน', 'ใครได้ 3 แต้มก่อนชนะ'],
    tags: ['เป่ายิ้งฉุบ', 'เกมไว', 'ตัดสินใจเร็ว']
  },
  'fast-typing': {
    id: 'fast-typing',
    name: 'พิมพ์ไวไฟลุก ⌨️',
    desc: 'แข่งพิมพ์ข้อความภาษาไทยให้ไวและถูกต้องที่สุดในห้อง',
    icon: 'FileText',
    primaryCategory: 'speed',
    secondaryCategories: ['quick'],
    categories: ['speed', 'quick'],
    minPlayers: 2,
    maxPlayers: 8,
    supportedPlayerFilters: ['2', '3-4', '5-8'],
    difficulty: 'normal',
    estimatedDuration: '1-3 min',
    controls: { keyboard: true, mouse: true, touch: true, mobileSupported: true, tabletSupported: true, desktopSupported: true },
    isNew: false,
    isPopular: true,
    qualityScore: 9.3,
    howToPlay: 'พิมพ์ข้อความที่ปรากฏบนหน้าจอให้ครบถ้วนถูกต้องโดยเร็วที่สุด',
    rules: ['วัดความเร็วคำต่อนาที (WPM)', 'ความถูกต้องต้องเกิน 90%'],
    tags: ['พิมพ์เร็ว', 'คีย์บอร์ด', 'แข่งพิมพ์']
  },
  'odd-one-out': {
    id: 'odd-one-out',
    name: 'หาจุดต่าง สายตาเหยี่ยว 🔍',
    desc: 'ค้นหาตัวอักษรหรืออิโมจิที่แปลกแยกออกจากกลุ่มให้ไวที่สุด',
    icon: 'Eye',
    primaryCategory: 'brain',
    secondaryCategories: ['speed', 'quick'],
    categories: ['brain', 'speed', 'quick'],
    minPlayers: 2,
    maxPlayers: 8,
    supportedPlayerFilters: ['2', '3-4', '5-8'],
    difficulty: 'normal',
    estimatedDuration: '1-3 min',
    controls: { keyboard: true, mouse: true, touch: true, mobileSupported: true, tabletSupported: true, desktopSupported: true },
    isNew: false,
    isPopular: true,
    qualityScore: 9.35,
    howToPlay: 'กวาดสายตามองตาราง แล้วแตะตัวที่แตกต่างจากตัวอื่นทั้งหมดในตาราง',
    rules: ['แตะตัวที่ต่างเพียงตัวเดียว', 'ตอบถูกเร็วสุดได้คะแนนสูงสุด'],
    tags: ['จับผิดภาพ', 'สายตาเหยี่ยว', 'หาจุดต่าง']
  },
  'sound-match': {
    id: 'sound-match',
    name: 'ทายเสียงปริศนา 🔊',
    desc: 'ฟังเสียงรอบตัว เสียงสัตว์ หรือเสียงเครื่องใช้ แล้วทายให้ถูก',
    icon: 'Sparkles',
    primaryCategory: 'trivia',
    secondaryCategories: ['brain', 'quick'],
    categories: ['trivia', 'brain', 'quick'],
    minPlayers: 2,
    maxPlayers: 8,
    supportedPlayerFilters: ['2', '3-4', '5-8'],
    difficulty: 'easy',
    estimatedDuration: '1-3 min',
    controls: { keyboard: true, mouse: true, touch: true, mobileSupported: true, tabletSupported: true, desktopSupported: true },
    isNew: false,
    isPopular: false,
    qualityScore: 9.2,
    howToPlay: 'ฟังคลิปเสียงปริศนา แล้วเลือกคำตอบว่าเป็นเสียงของอะไร',
    rules: ['ฟังเสียงให้ชัดเจน', 'เลือกคำตอบที่ตรงกับเสียง'],
    tags: ['ฟังเสียง', 'หูทิพย์', 'ทายเสียง']
  },
  'dice-duel': {
    id: 'dice-duel',
    name: 'ดวลลูกเต๋า 🎲',
    desc: 'ทอยลูกเต๋าประลองแต้ม เลือกว่าจะหยุดหรือทอยต่อเสี่ยงโชค',
    icon: 'Dice5',
    primaryCategory: 'chance',
    secondaryCategories: ['quick'],
    categories: ['chance', 'quick'],
    minPlayers: 2,
    maxPlayers: 6,
    supportedPlayerFilters: ['2', '3-4', '5-8'],
    difficulty: 'easy',
    estimatedDuration: '< 1 min',
    controls: { keyboard: true, mouse: true, touch: true, mobileSupported: true, tabletSupported: true, desktopSupported: true },
    isNew: false,
    isPopular: false,
    qualityScore: 9.2,
    howToPlay: 'ทอยลูกเต๋าเพื่อสะสมแต้มให้ถึงเป้าหมายก่อนคู่แข่ง',
    rules: ['แต้มรวมสูงสุดชนะ', 'ทอยออก 1 เสียแต้มสะสมในรอบ'],
    tags: ['ลูกเต๋า', 'วัดดวง', 'เสี่ยงโชค']
  },
  'russian-roulette-party': {
    id: 'russian-roulette-party',
    name: 'รูเล็ตรอดหรือร่วง 🔫',
    desc: 'ผลัดกันเหนี่ยวไก ใครเจอลูกกระสุนเสียงดัง ตกรอบทันที!',
    icon: 'ShieldAlert',
    primaryCategory: 'chance',
    secondaryCategories: ['party', 'quick'],
    categories: ['chance', 'party', 'quick'],
    minPlayers: 2,
    maxPlayers: 8,
    supportedPlayerFilters: ['2', '3-4', '5-8'],
    difficulty: 'easy',
    estimatedDuration: '1-3 min',
    controls: { keyboard: true, mouse: true, touch: true, mobileSupported: true, tabletSupported: true, desktopSupported: true },
    isNew: false,
    isPopular: true,
    qualityScore: 9.3,
    howToPlay: 'ผลัดกันกดเหนี่ยวไกในรังเพลิง ใครรอดชีวิตเป็นคนสุดท้ายเป็นผู้ชนะ',
    rules: ['มีกระสุน 1 นัดในลูกโม่', 'ใครโดนกระสุนต้องรับบทลงโทษ'],
    tags: ['รูเล็ต', 'ระทึก', 'ปาร์ตี้']
  },
  'unpopular-opinion': {
    id: 'unpopular-opinion',
    name: 'ความเห็นขวางโลก 🌶️',
    desc: 'กล้าไหมที่จะยอมรับความชอบแปลกๆ ที่คนส่วนใหญ่ไม่เห็นด้วย',
    icon: 'Flame',
    primaryCategory: 'party',
    secondaryCategories: ['trivia'],
    categories: ['party', 'trivia'],
    minPlayers: 2,
    maxPlayers: 10,
    supportedPlayerFilters: ['2', '3-4', '5-8', '9+'],
    difficulty: 'easy',
    estimatedDuration: '1-3 min',
    controls: { keyboard: true, mouse: true, touch: true, mobileSupported: true, tabletSupported: true, desktopSupported: true },
    isNew: false,
    isPopular: false,
    qualityScore: 9.2,
    howToPlay: 'อ่านความเห็นแหวกแนว แล้วโหวตว่าคุณเห็นด้วยหรือมองว่าขวางโลก',
    rules: ['โหวตความเห็นจริงใจ', 'ดูว่าใครในห้องคือสายขวางโลกตัวจริง'],
    tags: ['ขวางโลก', 'ถกเถียง', 'ความเห็น']
  },
  'fastest-finger': {
    id: 'fastest-finger',
    name: 'ใครกดไวกว่ากัน 🏎️',
    desc: 'เรียงลำดับเหตุการณ์หรือตัวเลขให้ถูกต้องและไวที่สุดในเสี้ยววิ',
    icon: 'Timer',
    primaryCategory: 'speed',
    secondaryCategories: ['brain', 'quick'],
    categories: ['speed', 'brain', 'quick'],
    minPlayers: 2,
    maxPlayers: 10,
    supportedPlayerFilters: ['2', '3-4', '5-8', '9+'],
    difficulty: 'normal',
    estimatedDuration: '1-3 min',
    controls: { keyboard: true, mouse: true, touch: true, mobileSupported: true, tabletSupported: true, desktopSupported: true },
    isNew: false,
    isPopular: true,
    qualityScore: 9.35,
    howToPlay: 'เรียง 4 ตัวเลือกตามเงื่อนไข (เช่น จากน้อยไปมาก หรือจากอดีตไปปัจจุบัน) ให้ถูกต้องและไวที่สุด',
    rules: ['เรียงลำดับครบ 4 ข้อ', 'คนทำถูกและเร็วสุดชนะ'],
    tags: ['เรียงลำดับ', 'ใครกดไว', 'สปีดควิซ']
  },
  'guess-the-number': {
    id: 'guess-the-number',
    name: 'ทายตัวเลขปริศนา 🔢',
    desc: 'เดาตัวเลข 1-100 ระบบจะคอยใบ้ว่า "มากไป" หรือ "น้อยไป"',
    icon: 'Brain',
    primaryCategory: 'chance',
    secondaryCategories: ['brain', 'quick'],
    categories: ['chance', 'brain', 'quick'],
    minPlayers: 2,
    maxPlayers: 8,
    supportedPlayerFilters: ['2', '3-4', '5-8'],
    difficulty: 'easy',
    estimatedDuration: '1-3 min',
    controls: { keyboard: true, mouse: true, touch: true, mobileSupported: true, tabletSupported: true, desktopSupported: true },
    isNew: false,
    isPopular: false,
    qualityScore: 9.2,
    howToPlay: 'พิมพ์หรือเลือกตัวเลข แล้วใช้คำใบ้ตีกรอบช่วงตัวเลขเพื่อหาคำตอบที่ถูกต้อง',
    rules: ['เดาให้ถูกในจำนวนครั้งน้อยที่สุด', 'ใครทายถูกรับคะแนน'],
    tags: ['ทายเลข', 'บวกเลข', 'ตีวงแคบ']
  },
  'category-battle': {
    id: 'category-battle',
    name: 'แบทเทิลหมวดหมู่ ⚔️',
    desc: 'คิดคำศัพท์ในหมวดหมู่ที่กำหนด ห้ามซ้ำ ห้ามช้า ใครคิดไม่ออกแพ้!',
    icon: 'MessageCircleQuestion',
    primaryCategory: 'trivia',
    secondaryCategories: ['speed', 'party'],
    categories: ['trivia', 'speed', 'party'],
    minPlayers: 2,
    maxPlayers: 8,
    supportedPlayerFilters: ['2', '3-4', '5-8'],
    difficulty: 'normal',
    estimatedDuration: '3-5 min',
    controls: { keyboard: true, mouse: true, touch: true, mobileSupported: true, tabletSupported: true, desktopSupported: true },
    isNew: false,
    isPopular: true,
    qualityScore: 9.25,
    howToPlay: 'พิมพ์หรือพูดชื่อสิ่งของในหมวดหมู่ที่กำหนดให้ทันเวลานับถอยหลัง',
    rules: ['ห้ามตอบคำซ้ำ', 'หมดเวลาตกรอบ'],
    tags: ['หมวดหมู่', 'ดวลคำศัพท์', 'คิดไว']
  },
  'memory-match': {
    id: 'memory-match',
    name: 'เปิดการ์ดจับคู่ความจำ 🃏',
    desc: 'จำตำแหน่งการ์ดและเปิดจับคู่ภาพที่เหมือนกันให้ครบไวที่สุด',
    icon: 'Brain',
    primaryCategory: 'brain',
    secondaryCategories: ['quick'],
    categories: ['brain', 'quick'],
    minPlayers: 2,
    maxPlayers: 6,
    supportedPlayerFilters: ['2', '3-4', '5-8'],
    difficulty: 'normal',
    estimatedDuration: '1-3 min',
    controls: { keyboard: true, mouse: true, touch: true, mobileSupported: true, tabletSupported: true, desktopSupported: true },
    isNew: false,
    isPopular: true,
    qualityScore: 9.3,
    howToPlay: 'เปิดการ์ด 2 ใบ ถ้าภาพตรงกันจะได้คู่การ์ดและเล่นต่อ ถ้าไม่ตรงจะคว่ำการ์ดกลับ',
    rules: ['จับคู่ให้ครบทุกคู่', 'คนจับคู่ได้มากที่สุดชนะ'],
    tags: ['จับคู่การ์ด', 'ความจำ', 'ฝึกสมอง']
  },
  'who-is-faster': {
    id: 'who-is-faster',
    name: 'ใครสายตาว่องไวกว่า 👀',
    desc: 'มองหาวัตถุเป้าหมายที่โผล่ขึ้นมาเพียงเสี้ยววินาทีแล้วกดให้ทัน',
    icon: 'Eye',
    primaryCategory: 'speed',
    secondaryCategories: ['quick', 'action'],
    categories: ['speed', 'quick', 'action'],
    minPlayers: 2,
    maxPlayers: 8,
    supportedPlayerFilters: ['2', '3-4', '5-8'],
    difficulty: 'normal',
    estimatedDuration: '1-3 min',
    controls: { keyboard: true, mouse: true, touch: true, mobileSupported: true, tabletSupported: true, desktopSupported: true },
    isNew: false,
    isPopular: false,
    qualityScore: 9.2,
    howToPlay: 'สังเกตสัญลักษณ์เป้าหมายแล้วแตะเมื่อตรงกับเงื่อนไข',
    rules: ['ห้ามกดมั่ว', 'กดถูกต้องเร็วสุดได้คะแนนสูงสุด'],
    tags: ['ความไวตา', 'สังเกต', 'สปีด']
  },
  'brain-rush': {
    id: 'brain-rush',
    name: 'ระเบิดสมอง ประลองเชาวน์ 🧠',
    desc: 'ควิซวัด IQ คำถามวิทยาศาสตร์ ภูมิศาสตร์ คณิต และตรรกะสุดเข้มข้น',
    icon: 'Brain',
    primaryCategory: 'brain',
    secondaryCategories: ['trivia'],
    categories: ['brain', 'trivia'],
    minPlayers: 2,
    maxPlayers: 10,
    supportedPlayerFilters: ['2', '3-4', '5-8', '9+'],
    difficulty: 'hard',
    estimatedDuration: '3-5 min',
    controls: { keyboard: true, mouse: true, touch: true, mobileSupported: true, tabletSupported: true, desktopSupported: true },
    isNew: false,
    isPopular: true,
    qualityScore: 9.4,
    howToPlay: 'ตอบคำถามท้าทายสมองหลากหลายหมวดหมู่ แข่งคะแนนกับเพื่อน',
    rules: ['ตอบถูกรับแต้ม', 'ตอบไวได้คะแนนโบนัส'],
    tags: ['ควิซความรู้', 'IQ', 'วิทยาศาสตร์', 'ภูมิศาสตร์']
  },
  'who-is-lying': {
    id: 'who-is-lying',
    name: 'ใครคือคนโกหก? 🤥',
    desc: 'ผู้เล่นทุกคนได้คำลับเดียวกัน ยกเว้น 1 คนที่ไม่รู้เรื่องอะไรเลย!',
    icon: 'Eye',
    primaryCategory: 'deduction',
    secondaryCategories: ['party'],
    categories: ['deduction', 'party'],
    minPlayers: 3,
    maxPlayers: 10,
    supportedPlayerFilters: ['3-4', '5-8', '9+'],
    difficulty: 'normal',
    estimatedDuration: '5-10 min',
    controls: { keyboard: true, mouse: true, touch: true, mobileSupported: true, tabletSupported: true, desktopSupported: true },
    isNew: false,
    isPopular: true,
    qualityScore: 9.45,
    howToPlay: 'ผลัดกันพูด 1 ประโยคเกี่ยวกับคำลับ คนโกหกต้องเนียนคุยตามน้ำ แล้วโหวตจับคนโกหก',
    rules: ['คนโกหกไม่เห็นคำลับ', 'ชาวบ้านต้องจับผิดคนเนียน'],
    tags: ['จับคนโกหก', 'สืบสวน', 'บลัฟฟ์', 'ปาร์ตี้']
  },
  'beat-tap': {
    id: 'beat-tap',
    name: 'เคาะจังหวะดนตรี 🎵',
    desc: 'เคาะตามจังหวะบีตเพลงให้เป๊ะที่สุด วัดความแม่นยำทางดนตรี',
    icon: 'Timer',
    primaryCategory: 'speed',
    secondaryCategories: ['action', 'quick'],
    categories: ['speed', 'action', 'quick'],
    minPlayers: 2,
    maxPlayers: 6,
    supportedPlayerFilters: ['2', '3-4', '5-8'],
    difficulty: 'normal',
    estimatedDuration: '1-3 min',
    controls: { keyboard: true, mouse: true, touch: true, mobileSupported: true, tabletSupported: true, desktopSupported: true },
    isNew: false,
    isPopular: false,
    qualityScore: 9.25,
    howToPlay: 'กดปุ่มให้ตรงกับจังหวะที่โน้ตเลื่อนมาถึงเส้นกำหนด',
    rules: ['กดตรงจังหวะได้ Perfect', 'คะแนนรวมสูงสุดชนะ'],
    tags: ['จังหวะ', 'ดนตรี', 'กดตามบีต']
  },
  'sketch-and-guess': {
    id: 'sketch-and-guess',
    name: 'สเก็ตช์ภาพไว ทายภาพไว 🖌️',
    desc: 'วาดรูปภาพลายเส้นแบบสปีดดรอว์ แข่งกันทายว่าคืออะไร',
    icon: 'Pencil',
    primaryCategory: 'drawing',
    secondaryCategories: ['party', 'quick'],
    categories: ['drawing', 'party', 'quick'],
    minPlayers: 2,
    maxPlayers: 10,
    supportedPlayerFilters: ['2', '3-4', '5-8', '9+'],
    difficulty: 'normal',
    estimatedDuration: '3-5 min',
    controls: { keyboard: false, mouse: true, touch: true, mobileSupported: true, tabletSupported: true, desktopSupported: true },
    isNew: false,
    isPopular: true,
    qualityScore: 9.4,
    howToPlay: 'ผู้วาดสเก็ตช์ภาพลายเส้น คนทายพิมพ์หรือกดเลือกคำตอบ',
    rules: ['วาดให้เร็วและสื่อความหมาย', 'ทายถูกรับแต้มคู่'],
    tags: ['วาดรูป', 'สเก็ตช์', 'ทายภาพ']
  },
  'reaction-duel-pro': {
    id: 'reaction-duel-pro',
    name: 'ดวลความไวระดับโปร ⚡🔥',
    desc: 'ประลองความเร็วขั้นสูง มีหลอกสี หลอกเสียง ใครใจร้อนกดก่อนแพ้ทันที',
    icon: 'Zap',
    primaryCategory: 'speed',
    secondaryCategories: ['action', 'quick'],
    categories: ['speed', 'action', 'quick'],
    minPlayers: 2,
    maxPlayers: 8,
    supportedPlayerFilters: ['2', '3-4', '5-8'],
    difficulty: 'hard',
    estimatedDuration: '< 1 min',
    controls: { keyboard: true, mouse: true, touch: true, mobileSupported: true, tabletSupported: true, desktopSupported: true },
    isNew: false,
    isPopular: true,
    qualityScore: 9.35,
    howToPlay: 'รอสัญญาณไฟแท้ ห้ามกดเมื่อมีสัญญาณไฟหลอก ใครแตะถูกในเวลาสั้นสุดชนะ',
    rules: ['แตะตอนสัญญาณหลอกแพ้ทันที', 'วัดผลระดับมิลลิวินาที'],
    tags: ['โปรความเร็ว', 'แข่งไว', 'มิลลิวินาที']
  },
  'wrong-answer-wins': {
    id: 'wrong-answer-wins',
    name: 'ตอบผิดได้โล่ 🙃',
    desc: 'กลับด้านสมอง! คำถามง่ายๆ แต่ "ต้องตอบข้อที่ผิดเท่านั้น" ใครเผลอตอบถูกแพ้',
    icon: 'Brain',
    primaryCategory: 'brain',
    secondaryCategories: ['quick', 'party'],
    categories: ['brain', 'quick', 'party'],
    minPlayers: 2,
    maxPlayers: 10,
    supportedPlayerFilters: ['2', '3-4', '5-8', '9+'],
    difficulty: 'hard',
    estimatedDuration: '1-3 min',
    controls: { keyboard: true, mouse: true, touch: true, mobileSupported: true, tabletSupported: true, desktopSupported: true },
    isNew: false,
    isPopular: true,
    qualityScore: 9.35,
    howToPlay: 'อ่านคำถามแล้วจงใจเลือกคำตอบที่ผิดตามตรรกะ ห้ามเลือกข้อที่ถูกต้อง',
    rules: ['เลือกข้อผิดได้คะแนน', 'เผลอตอบถูกโดนตัดแต้ม'],
    tags: ['ตอบผิด', 'กลับด้านสมอง', 'ปั่น']
  },
  'target-rush': {
    id: 'target-rush',
    name: 'ยิงเป้าแม่นยำ 🎯',
    desc: 'แตะเป้าหมายที่โผล่ขึ้นมาตามจุดต่างๆ บนหน้าจอ แข่งความแม่นและความไว',
    icon: 'Flag',
    primaryCategory: 'action',
    secondaryCategories: ['speed', 'quick'],
    categories: ['action', 'speed', 'quick'],
    minPlayers: 2,
    maxPlayers: 6,
    supportedPlayerFilters: ['2', '3-4', '5-8'],
    difficulty: 'normal',
    estimatedDuration: '1-3 min',
    controls: { keyboard: true, mouse: true, touch: true, mobileSupported: true, tabletSupported: true, desktopSupported: true },
    isNew: false,
    isPopular: false,
    qualityScore: 9.25,
    howToPlay: 'แตะเป้าหมายที่ปรากฏตามจุดต่างๆ บนจอ หลีกเลี่ยงเป้าหมายต้องห้าม',
    rules: ['ยิงโดนเป้าหมายได้แต้ม', 'ยิงโดนระเบิดเสียแต้ม'],
    tags: ['ยิงเป้า', 'ความแม่น', 'แอ็กชัน']
  },
  'puzzle-relay': {
    id: 'puzzle-relay',
    name: 'พัซเซิลผลัดทีม 🧩',
    desc: 'ต่อจิ๊กซอว์ภาพและตัวเลขแบบผลัดกันเล่น แก้ปริศนาให้สำเร็จเป็นทีม',
    icon: 'Puzzle',
    primaryCategory: 'brain',
    secondaryCategories: ['party'],
    categories: ['brain', 'party'],
    minPlayers: 2,
    maxPlayers: 8,
    supportedPlayerFilters: ['2', '3-4', '5-8'],
    difficulty: 'normal',
    estimatedDuration: '3-5 min',
    controls: { keyboard: true, mouse: true, touch: true, mobileSupported: true, tabletSupported: true, desktopSupported: true },
    isNew: true,
    isPopular: true,
    qualityScore: 9.4,
    howToPlay: 'ผลัดกันขยับชิ้นส่วนพัซเซิลและไขรหัสเพื่อต่อภาพให้สมบูรณ์',
    rules: ['ทำงานร่วมกันเป็นทีม', 'แก้โจทย์ก่อนเวลาหมด'],
    tags: ['พัซเซิล', 'ผลัดกันเล่น', 'ทีมเวิร์ก']
  },
  'bluff-master-2': {
    id: 'bluff-master-2',
    name: 'เซียนบลัฟฟ์ 2 🃏',
    desc: 'ศึกการบลัฟฟ์ระดับสูง อ่านสายตา จับไต๋ และหลอกล่อคู่ต่อสู้ให้หลงกล',
    icon: 'Eye',
    primaryCategory: 'deduction',
    secondaryCategories: ['party'],
    categories: ['deduction', 'party'],
    minPlayers: 3,
    maxPlayers: 8,
    supportedPlayerFilters: ['3-4', '5-8'],
    difficulty: 'hard',
    estimatedDuration: '5-10 min',
    controls: { keyboard: true, mouse: true, touch: true, mobileSupported: true, tabletSupported: true, desktopSupported: true },
    isNew: true,
    isPopular: true,
    qualityScore: 9.4,
    howToPlay: 'ลงการ์ดคว่ำหน้าพร้อมประกาศค่าการ์ด อีกฝ่ายเลือกว่าจะเชื่อหรือจับโกหก',
    rules: ['จับโกหกสำเร็จได้การ์ดทั้งหมด', 'จับผิดพลาดต้องรับการ์ดไป'],
    tags: ['บลัฟฟ์', 'จับโกหก', 'จิตวิทยา']
  },
  'code-breaker': {
    id: 'code-breaker',
    name: 'Code Breaker ถอดรหัสลับ 🔐',
    desc: 'ถอดรหัสลับ 4 หลักด้วยคำใบ้และการวิเคราะห์ตำแหน่งจากเพื่อนร่วมทีม',
    icon: 'Lock',
    primaryCategory: 'brain',
    secondaryCategories: ['deduction'],
    categories: ['brain', 'deduction'],
    minPlayers: 2,
    maxPlayers: 8,
    supportedPlayerFilters: ['2', '3-4', '5-8'],
    difficulty: 'hard',
    estimatedDuration: '5-10 min',
    controls: { keyboard: true, mouse: true, touch: true, mobileSupported: true, tabletSupported: true, desktopSupported: true },
    isNew: true,
    isPopular: false,
    qualityScore: 9.35,
    howToPlay: 'ส่งตัวเลขคาดเดา ระบบจะบอกว่าตัวเลขใดถูกตำแหน่งและตัวเลขใดถูกค่าแต่ผิดตำแหน่ง',
    rules: ['ถอดรหัสให้ได้ในจำนวนรอบที่จำกัด', 'ทีมร่วมมือกันหาคำตอบ'],
    tags: ['ถอดรหัส', 'มาสเตอร์ไมนด์', 'ตรรกะ']
  },
  'turbo-race': {
    id: 'turbo-race',
    name: 'Turbo Race 🏎️',
    desc: 'แข่งรถ 2D Top-Down แบบ Real-Time เลี้ยว ดริฟต์ แซง และเก็บไนโตรบูสต์',
    icon: 'Gauge',
    primaryCategory: 'racing',
    secondaryCategories: ['speed', 'action'],
    categories: ['racing', 'speed', 'action'],
    minPlayers: 2,
    maxPlayers: 8,
    supportedPlayerFilters: ['2', '3-4', '5-8'],
    difficulty: 'normal',
    estimatedDuration: '1-3 min',
    controls: { keyboard: true, mouse: true, touch: true, mobileSupported: true, tabletSupported: true, desktopSupported: true },
    isNew: true,
    isPopular: true,
    qualityScore: 9.45,
    howToPlay: 'ควบคุมพวงมาลัย เร่งความเร็ว ดริฟต์เข้าโค้ง เก็บไอเทมบูสต์และเข้าเส้นชัยเป็นคันแรก',
    rules: ['เข้าเส้นชัยตามจำนวนรอบ', 'หลบสิ่งกีดขวางบนแทร็ก'],
    tags: ['แข่งรถ', 'ซิ่ง', 'เรียลไทม์', 'ไนโตร']
  },
  'battle-arena': {
    id: 'battle-arena',
    name: 'Battle Arena ⚔️',
    desc: 'สมรภูมิต่อสู้ Real-Time 2D โจมตี แดชหลบ ยิงพลัง และเก็บพาวเวอร์อัป',
    icon: 'Swords',
    primaryCategory: 'action',
    secondaryCategories: ['sports', 'party'],
    categories: ['action', 'sports', 'party'],
    minPlayers: 2,
    maxPlayers: 8,
    supportedPlayerFilters: ['2', '3-4', '5-8'],
    difficulty: 'normal',
    estimatedDuration: '3-5 min',
    controls: { keyboard: true, mouse: true, touch: true, mobileSupported: true, tabletSupported: true, desktopSupported: true },
    isNew: true,
    isPopular: true,
    qualityScore: 9.45,
    howToPlay: 'เคลื่อนที่ โจมตีคู่ต่อสู้ เก็บเกราะและอาวุธ เอาชีวิตรอดในอารีน่า',
    rules: ['ลด HP ศัตรูให้หมด', 'ยืนหยัดเป็นคนสุดท้ายเพื่อชัยชนะ'],
    tags: ['ต่อสู้', 'อารีน่า', 'แอ็กชัน', 'ดวลสด']
  },
  'mini-golf': {
    id: 'mini-golf',
    name: 'Mini Golf ⛳',
    desc: 'มินิกอล์ฟ 2D ฟิสิกส์แม่นยำ เล็งองศา ตีชิ่งกำแพง และพิชิตหลุมสุดท้าทาย',
    icon: 'Flag',
    primaryCategory: 'sports',
    secondaryCategories: ['brain'],
    categories: ['sports', 'brain'],
    minPlayers: 2,
    maxPlayers: 8,
    supportedPlayerFilters: ['2', '3-4', '5-8'],
    difficulty: 'normal',
    estimatedDuration: '3-5 min',
    controls: { keyboard: true, mouse: true, touch: true, mobileSupported: true, tabletSupported: true, desktopSupported: true },
    isNew: true,
    isPopular: true,
    qualityScore: 9.4,
    howToPlay: 'ลากเล็งองศาและกะแรงตีลูกกอล์ฟให้ลงหลุมด้วยจำนวนครั้งน้อยที่สุด',
    rules: ['ตีชิ่งกำแพงและใช้สภาพแวดล้อมให้เป็นประโยชน์', 'คนทำแต้มพัตต์น้อยสุดชนะ'],
    tags: ['กอล์ฟ', 'ฟิสิกส์', 'กีฬา', 'ชิ่ง']
  },
  '3d-mini-arena': {
    id: '3d-mini-arena',
    name: '3D Mini Arena 🥊',
    desc: 'สมรภูมิ 3D เรียลไทม์ ผลักคู่แข่งให้ตกเวที แดชหลบ และยืนหยัดเป็นคนสุดท้าย',
    icon: 'Swords',
    primaryCategory: 'action',
    secondaryCategories: ['party', 'sports'],
    categories: ['action', 'party', 'sports'],
    minPlayers: 2,
    maxPlayers: 4,
    supportedPlayerFilters: ['2', '3-4'],
    difficulty: 'normal',
    estimatedDuration: '1-3 min',
    controls: { keyboard: true, mouse: true, touch: true, mobileSupported: true, tabletSupported: true, desktopSupported: true },
    isNew: true,
    isPopular: true,
    qualityScore: 9.4,
    howToPlay: 'ควบคุมตัวละครในเวที 3D ชาร์จหมัด ผลักคู่ต่อสู้ให้ตกขอบเวที',
    rules: ['ตกเวทีตกรอบ', 'ผู้รอดชีวิตคนสุดท้ายชนะ'],
    tags: ['3D', 'ผลักตกเวที', 'ปาร์ตี้ต่อสู้']
  },
  'skyfall-dodge': {
    id: 'skyfall-dodge',
    name: 'Skyfall Dodge ☄️',
    desc: 'หลบหลีกอุกกาบาตและสิ่งกีดขวางที่ตกลงมาแบบเรียลไทม์ ยืนหยัดเป็นคนสุดท้ายเพื่อคว้าชัยชนะ',
    icon: 'Shield',
    primaryCategory: 'action',
    secondaryCategories: ['speed', 'party'],
    categories: ['action', 'speed', 'party'],
    minPlayers: 2,
    maxPlayers: 8,
    supportedPlayerFilters: ['2', '3-4', '5-8'],
    difficulty: 'normal',
    estimatedDuration: '1-3 min',
    controls: { keyboard: true, mouse: true, touch: true, mobileSupported: true, tabletSupported: true, desktopSupported: true },
    isNew: true,
    isPopular: true,
    qualityScore: 9.3,
    howToPlay: 'ควบคุมตัวละครหลบอุกกาบาตที่ตกลงมา เก็บไอเทมโล่และรักษาพลังชีวิตให้อยู่รอดนานที่สุด',
    rules: ['หลบพื้นที่สีแดงแจ้งเตือนอุกกาบาต', 'ถูกชนลดพลังชีวิต', 'ผู้รอดชีวิตคนสุดท้ายชนะ'],
    tags: ['หลบหลีก', 'อุกกาบาต', 'เอาชีวิตรอด', 'เรียลไทม์']
  },
  'color-collapse': {
    id: 'color-collapse',
    name: 'Color Collapse 🎨',
    desc: 'วิ่งเข้าสู่ช่องสีปลอดภัยก่อนเวลาหมด เอาตัวรอดจากการพังทลายของพื้นและยืนหยัดเป็นคนสุดท้าย',
    icon: 'Palette',
    primaryCategory: 'speed',
    secondaryCategories: ['action', 'party'],
    categories: ['speed', 'action', 'party'],
    minPlayers: 2,
    maxPlayers: 8,
    supportedPlayerFilters: ['2', '3-4', '5-8'],
    difficulty: 'normal',
    estimatedDuration: '1-3 min',
    controls: { keyboard: true, mouse: true, touch: true, mobileSupported: true, tabletSupported: true, desktopSupported: true },
    isNew: true,
    isPopular: true,
    qualityScore: 9.4,
    howToPlay: 'ดูสีเป้าหมายที่ปรากฏ แล้วรีบเคลื่อนที่ไปยืนบนช่องสีนั้นก่อนพื้นช่องอื่นจะถล่มลงไป',
    rules: ['ยืนบนสีที่ถูกต้องก่อนหมดเวลา', 'ช่องสีอื่นจะถล่มทำให้ตกรอบ', 'รอดได้มากรอบที่สุดชนะ'],
    tags: ['ช่องสี', 'พื้นถล่ม', 'ความไว', 'ปาร์ตี้']
  },
  'power-grid': {
    id: 'power-grid',
    name: 'Power Grid ⚡',
    desc: 'ร่วมมือกันจ่ายไฟและเชื่อมต่อโหนดพลังงานบนกริดนีออนให้ครบวงจรก่อนเวลาหมด',
    icon: 'Zap',
    primaryCategory: 'brain',
    secondaryCategories: ['party', 'action'],
    categories: ['brain', 'party', 'action'],
    minPlayers: 2,
    maxPlayers: 8,
    supportedPlayerFilters: ['2', '3-4', '5-8'],
    difficulty: 'normal',
    estimatedDuration: '1-3 min',
    controls: { keyboard: true, mouse: true, touch: true, mobileSupported: true, tabletSupported: true, desktopSupported: true },
    isNew: true,
    isPopular: false,
    qualityScore: 9.1,
    howToPlay: 'เดินเข้าไปแตะโหนดพลังงานเพื่อชาร์จไฟและเชื่อมสายส่งกระแสไฟฟ้าให้ครบทั้งสถานี',
    rules: ['เชื่อมต่อโหนดให้ครบก่อนเวลาหมด', 'ระวังโหนดที่โอเวอร์โหลด', 'ร่วมมือกันทำคะแนนสูงสุด'],
    tags: ['จ่ายไฟ', 'ร่วมมือ', 'ปริศนา', 'กริด']
  },
  'energy-clash': {
    id: 'energy-clash',
    name: 'Energy Clash ⚔️',
    desc: 'แบ่งทีม 2 ฝ่าย แข่งขันกันเก็บพลังงานและส่งกลับฐานเพื่อคว้าชัยชนะในสังเวียนนีออน',
    icon: 'Swords',
    primaryCategory: 'action',
    secondaryCategories: ['speed', 'party'],
    categories: ['action', 'speed', 'party'],
    minPlayers: 4,
    maxPlayers: 8,
    supportedPlayerFilters: ['3-4', '5-8'],
    difficulty: 'normal',
    estimatedDuration: '1-3 min',
    controls: { keyboard: true, mouse: true, touch: true, mobileSupported: true, tabletSupported: true, desktopSupported: true },
    isNew: true,
    isPopular: true,
    qualityScore: 9.3,
    howToPlay: 'เก็บลูกแก้วพลังงานในสนามแล้วนำกลับไปฝากที่ฐานของทีมคุณเพื่อสะสมคะแนน',
    rules: ['เก็บพลังงานนำส่งฐานทีม', 'ชนคู่ต่อสู้เพื่อแย่งพลังงาน', 'ทีมที่แต้มถึงเป้าหมายก่อนชนะ'],
    tags: ['แบ่งทีม', 'แย่งพลังงาน', 'ต่อสู้', 'นีออน']
  },
  'signal-hunt': {
    id: 'signal-hunt',
    name: 'Signal Hunt 📡',
    desc: 'สังเกตและวิเคราะห์ข้อมูลลับเฉพาะตัว ค้นหาผู้เล่นที่ได้รับสัญญาณรบกวน (Noise) หลอกทีม',
    icon: 'Radio',
    primaryCategory: 'deduction',
    secondaryCategories: ['brain', 'party'],
    categories: ['deduction', 'brain', 'party'],
    minPlayers: 4,
    maxPlayers: 8,
    supportedPlayerFilters: ['3-4', '5-8'],
    difficulty: 'normal',
    estimatedDuration: '3-5 min',
    controls: { keyboard: true, mouse: true, touch: true, mobileSupported: true, tabletSupported: true, desktopSupported: true },
    isNew: true,
    isPopular: false,
    qualityScore: 9.2,
    howToPlay: 'วิเคราะห์รหัสสัญญาณลับที่ทุกคนได้รับ โหวตหาคนที่มีสัญญาณแปลกปลอม (Impostor Signal)',
    rules: ['อ่านสัญญาณรหัสลับ', 'จับผิดสัญญาณที่คลาดเคลื่อน', 'โหวตจับคนร้ายให้ถูกต้อง'],
    tags: ['จับผิด', 'สืบสวน', 'สัญญาณลับ', 'ถอดรหัส']
  },
  'pulse-sync': {
    id: 'pulse-sync',
    name: 'Pulse Sync 💠',
    desc: 'จับจังหวะและกดคลื่นพลังให้ตรงกับเป้าหมาย รักษาคอมโบเพื่อคว้าคะแนนสูงสุด',
    icon: 'Activity',
    primaryCategory: 'speed',
    secondaryCategories: ['quick', 'party'],
    categories: ['speed', 'quick', 'party'],
    minPlayers: 2,
    maxPlayers: 8,
    supportedPlayerFilters: ['2', '3-4', '5-8'],
    difficulty: 'easy',
    estimatedDuration: '1-3 min',
    controls: { keyboard: true, mouse: true, touch: true, mobileSupported: true, tabletSupported: true, desktopSupported: true },
    isNew: true,
    isPopular: true,
    qualityScore: 9.3,
    howToPlay: 'แตะหน้าจอหรือกด Spacebar ในจังหวะที่คลื่นชีพจรขยายตัวพอดีกับวงแหวนเป้าหมาย',
    rules: ['กดตรงจังหวะได้ Perfect', 'รักษา Combo เพื่อคูณคะแนน', 'คะแนนสูงสุดชนะ'],
    tags: ['จับจังหวะ', 'ริทึ่ม', 'คอมโบ', 'ประลองความไว']
  },
  'memory-grid': {
    id: 'memory-grid',
    name: 'Memory Grid 🧠',
    desc: 'จดจำตำแหน่งและลำดับของช่องที่เรืองแสงบนตารางกริด แล้วแตะเลือกให้ถูกต้อง',
    icon: 'Brain',
    primaryCategory: 'brain',
    secondaryCategories: ['speed', 'party'],
    categories: ['brain', 'speed', 'party'],
    minPlayers: 2,
    maxPlayers: 8,
    supportedPlayerFilters: ['2', '3-4', '5-8'],
    difficulty: 'normal',
    estimatedDuration: '3-5 min',
    controls: { keyboard: true, mouse: true, touch: true, mobileSupported: true, tabletSupported: true, desktopSupported: true },
    isNew: true,
    isPopular: false,
    qualityScore: 9.1,
    howToPlay: 'จดจำแพทเทิร์นช่องตารางที่สว่างวาบขึ้นมา แล้วแตะตามลำดับให้ถูกต้องครบทุกช่อง',
    rules: ['จำตำแหน่งไฟกระพริบ', 'แตะตามลำดับภายในเวลา', 'ความแม่นยำและความเร็วได้แต้มเพิ่ม'],
    tags: ['ความจำ', 'ลับสมอง', 'ตารางไฟ', 'ไหวพริบ']
  },
  'signal-sketch': {
    id: 'signal-sketch',
    name: 'Signal Sketch ✏️',
    desc: 'ร่วมมือกันวาดภาพตามพิมพ์เขียวปริศนา โดยสื่อสารและประกอบรูปทรงให้ตรงตามเป้าหมาย',
    icon: 'Pencil',
    primaryCategory: 'drawing',
    secondaryCategories: ['party', 'brain'],
    categories: ['drawing', 'party', 'brain'],
    minPlayers: 2,
    maxPlayers: 8,
    supportedPlayerFilters: ['2', '3-4', '5-8'],
    difficulty: 'easy',
    estimatedDuration: '3-5 min',
    controls: { keyboard: true, mouse: true, touch: true, mobileSupported: true, tabletSupported: true, desktopSupported: true },
    isNew: true,
    isPopular: false,
    qualityScore: 9.2,
    howToPlay: 'ผลัดกันวาดและต่อเติมเส้นลายตามคำใบ้พิมพ์เขียว เพื่อให้เพื่อนทายรูปเป้าหมายได้ถูกต้อง',
    rules: ['วาดตามโจทย์พิมพ์เขียว', 'สื่อสารทายรูปทรง', 'ทายถูกได้คะแนนทั้งทีม'],
    tags: ['วาดรูป', 'ต่อเติมภาพ', 'สร้างสรรค์', 'พิมพ์เขียว']
  },
  'linked': {
    id: 'linked',
    name: 'LINKED ⚡ (Couple Co-op)',
    desc: 'เกม Co-op ข้อมูลไม่สมมาตรสำหรับ 2 คน Navigator สื่อสารแผนที่ และ Operator ควบคุมคอนโซล',
    icon: 'Zap',
    primaryCategory: 'couple',
    secondaryCategories: ['brain', 'quick'],
    categories: ['couple', 'brain', 'quick'],
    minPlayers: 2,
    maxPlayers: 2,
    supportedPlayerFilters: ['2'],
    difficulty: 'normal',
    estimatedDuration: '3-5 min',
    controls: { keyboard: true, mouse: true, touch: true, mobileSupported: true, tabletSupported: true, desktopSupported: true },
    isNew: true,
    isPopular: true,
    qualityScore: 9.5,
    howToPlay: 'ผู้เล่นที่ 1 ดูแผนที่และบอกทาง ผู้เล่นที่ 2 ควบคุมปุ่มเพื่อปลดชนวนและนำทางยานไปด้วยกัน',
    rules: ['สื่อสารด้วยคำพูดเท่านั้น', 'ห้ามมองจออีกฝ่าย', 'แก้ปริศนาให้สำเร็จก่อนหมดเวลา'],
    tags: ['คู่รัก', 'ร่วมมือ', 'สื่อสาร', 'สองคน']
  },
  'chaos-rush': {
    id: 'chaos-rush',
    name: 'CHAOS RUSH 🌪️ (Party Microgames)',
    desc: 'เกมปาร์ตี้สุดป่วน 3–6 คน แข่งขันผ่านมินิเกมสายฟ้าแลบ 12+ รูปแบบ แต่ละรอบเร็ว ไว วุ่นวาย และฮากระจาย!',
    icon: 'Flame',
    primaryCategory: 'party',
    secondaryCategories: ['speed', 'quick', 'action'],
    categories: ['party', 'speed', 'quick', 'action'],
    minPlayers: 3,
    maxPlayers: 6,
    supportedPlayerFilters: ['3-4', '5-8'],
    difficulty: 'easy',
    estimatedDuration: '5-10 min',
    controls: { keyboard: true, mouse: true, touch: true, mobileSupported: true, tabletSupported: true, desktopSupported: true },
    isNew: true,
    isPopular: true,
    qualityScore: 9.6,
    howToPlay: 'รับคำสั่งมินิเกมด่วนในแต่ละรอบ 5-10 วินาที ใครทำตามเงื่อนไขได้เร็วและแม่นยำที่สุดจะคว้าแต้มชิงบัลลังก์',
    rules: ['ทำภารกิจมินิเกมทันทีที่คำสั่งปรากฏ', 'แต่ละรอบจบไวใน 5-10 วินาที', 'แต้มรวมสูงสุดเป็นผู้ชนะ'],
    tags: ['ปาร์ตี้', 'มินิเกม', 'สายฟ้าแลบ', 'ฮากระจาย']
  },
  'the-haunting': {
    id: 'the-haunting',
    name: 'THE HAUNTING 👻 (Free-Roam Horror)',
    desc: 'ผจญภัยในคฤหาสน์ร้างวิคตอเรียน 1–6 คน เดินสำรวจอย่างอิสระตามหาฟิวส์ไฟฟ้า เปิดทางออกฉุกเฉิน ท่ามกลางระบบเสียงระแวงและผี 10 สายพันธุ์!',
    icon: 'Ghost',
    primaryCategory: 'action',
    secondaryCategories: ['party', 'brain'],
    categories: ['action', 'party', 'brain'],
    minPlayers: 1,
    maxPlayers: 6,
    supportedPlayerFilters: ['2', '3-4', '5-8'],
    difficulty: 'hard',
    estimatedDuration: '5-10 min',
    controls: { keyboard: true, mouse: true, touch: true, mobileSupported: true, tabletSupported: true, desktopSupported: true },
    isNew: true,
    isPopular: true,
    qualityScore: 9.8,
    howToPlay: 'ใช้ปุ่ม WASD หรือ Joystick เดินสำรวจคฤหาสน์ 3 มิติ ค้นหาฟิวส์ ซ่อมเครื่องกำเนิดไฟฟ้า และหาทางหนีเอาชีวิตรอด',
    rules: ['เก็บฟิวส์นำไปใส่เครื่องปั่นไฟ', 'ระวังผีตามห้องและเสียงหลอน', 'หนีออกทางประตูหลังหรือขับรถหนี'],
    tags: ['สยองขวัญ', '3D', 'สำรวจอิสระ', 'เอาชีวิตรอด', 'บ้านผีสิง']
  }
};

// ─── HELPER FUNCTIONS ───────────────────────────────────────────────────────

export interface DiscoveryFilterOptions {
  query?: string;
  categories?: CanonicalCategory[];
  playerCount?: number | PlayerFilterRange;
  device?: DeviceType;
  difficulty?: DifficultyLevel;
  duration?: DurationRange;
  onlyFavorites?: boolean;
  onlyRecent?: boolean;
  sortBy?: 'recommended' | 'popular' | 'rating' | 'name' | 'fastest';
  playerId?: string;
}

export interface RecommendationScoreBreakdown {
  gameId: GameType;
  gameQuality: number;
  quality: number;
  playerFit: number;
  deviceFit: number;
  freshness: number;
  favoriteBoost: number;
  categoryPreference: number;
  recentPenalty: number;
  finalScore: number;
  reason: string;
}

export interface QuickPlayResult {
  playerCount: number;
  device: DeviceType;
  excludedRecent: string[];
  eligibleGamesCount: number;
  selectedGame: GameDiscoveryMetadata;
  breakdown: RecommendationScoreBreakdown;
  reason: string;
  playerFit: string;
  deviceFit: string;
  durationFit: string;
}

export interface RandomGameResult {
  eligibleCount: number;
  excludedCount: number;
  selectedGame: GameDiscoveryMetadata;
  reason: string;
}

export const gameDiscoveryService = {
  getCanonicalCategories(): CategoryDefinition[] {
    return CANONICAL_CATEGORIES;
  },

  getAllMetadata(): GameDiscoveryMetadata[] {
    return Object.values(GAME_DISCOVERY_REGISTRY);
  },

  getMetadata(gameId: string): GameDiscoveryMetadata | undefined {
    return GAME_DISCOVERY_REGISTRY[gameId];
  },

  detectCurrentDevice(): DeviceType {
    if (typeof window === 'undefined') return 'desktop';
    const ua = navigator.userAgent.toLowerCase();
    const isMobile = /android|iphone|ipod|windows phone/i.test(ua) || (window.innerWidth <= 640);
    const isTablet = /ipad|tablet/i.test(ua) || (window.innerWidth > 640 && window.innerWidth <= 1024);
    if (isMobile) return 'mobile';
    if (isTablet) return 'tablet';
    return 'desktop';
  },

  searchGames(query: string, gamesList?: GameDiscoveryMetadata[]): GameDiscoveryMetadata[] {
    const list = gamesList || this.getAllMetadata();
    const clean = query.trim().toLowerCase();
    if (!clean) return list;

    return list.filter((game) => {
      const matchName = game.name.toLowerCase().includes(clean);
      const matchDesc = game.desc.toLowerCase().includes(clean);
      const matchId = game.id.toLowerCase().includes(clean);
      const matchTags = game.tags.some((t) => t.toLowerCase().includes(clean));
      const matchCat = game.categories.some((c) => c.toLowerCase().includes(clean));
      return matchName || matchDesc || matchId || matchTags || matchCat;
    });
  },

  filterGames(options: DiscoveryFilterOptions = {}): GameDiscoveryMetadata[] {
    let list = this.getAllMetadata();
    const favorites = favoriteService.getFavorites();
    const recents = recentGameService.getRecentGames();

    if (options.onlyFavorites) {
      list = list.filter((g) => favorites.includes(g.id));
    }

    if (options.onlyRecent) {
      list = list.filter((g) => recents.includes(g.id));
    }

    if (options.query && options.query.trim()) {
      list = this.searchGames(options.query, list);
    }

    if (options.categories && options.categories.length > 0) {
      list = list.filter((g) => options.categories!.some((c) => g.categories.includes(c)));
    }

    if (options.playerCount !== undefined) {
      if (typeof options.playerCount === 'number') {
        const count = options.playerCount;
        list = list.filter((g) => g.minPlayers <= count && g.maxPlayers >= count);
      } else {
        const range = options.playerCount;
        list = list.filter((g) => g.supportedPlayerFilters.includes(range));
      }
    }

    if (options.device) {
      const dev = options.device;
      list = list.filter((g) => {
        if (dev === 'mobile') return g.controls.mobileSupported;
        if (dev === 'tablet') return g.controls.tabletSupported;
        return g.controls.desktopSupported;
      });
    }

    if (options.difficulty) {
      list = list.filter((g) => g.difficulty === options.difficulty);
    }

    if (options.duration) {
      list = list.filter((g) => g.estimatedDuration === options.duration);
    }

    // Sort list
    const sortBy = options.sortBy || 'recommended';
    if (sortBy === 'popular') {
      list.sort((a, b) => (b.isPopular ? 1 : 0) - (a.isPopular ? 1 : 0) || b.qualityScore - a.qualityScore);
    } else if (sortBy === 'rating') {
      list.sort((a, b) => b.qualityScore - a.qualityScore);
    } else if (sortBy === 'name') {
      list.sort((a, b) => a.name.localeCompare(b.name, 'th'));
    } else if (sortBy === 'fastest') {
      const durOrder: Record<DurationRange, number> = { '< 1 min': 1, '1-3 min': 2, '3-5 min': 3, '5-10 min': 4 };
      list.sort((a, b) => durOrder[a.estimatedDuration] - durOrder[b.estimatedDuration]);
    } else {
      // Recommended sort
      const contextDevice = options.device || this.detectCurrentDevice();
      const numPlayers = typeof options.playerCount === 'number' ? options.playerCount : 2;
      list.sort((a, b) => {
        const scoreB = this.calculateRecommendationScore(b, { device: contextDevice, playerCount: numPlayers }).finalScore;
        const scoreA = this.calculateRecommendationScore(a, { device: contextDevice, playerCount: numPlayers }).finalScore;
        return scoreB - scoreA;
      });
    }

    return list;
  },

  calculateRecommendationScore(
    game: GameDiscoveryMetadata,
    context: { device?: DeviceType; playerCount?: number; preferredCategories?: CanonicalCategory[] } = {}
  ): RecommendationScoreBreakdown {
    const device = context.device || this.detectCurrentDevice();
    const playerCount = context.playerCount || 2;
    const favorites = favoriteService.getFavorites();
    const recents = recentGameService.getRecentGames();

    // 1. Base Game Quality (0 - 10)
    const gameQuality = Number((game.qualityScore || 9.0).toFixed(2));

    // 2. Device Fit (0 - 2.5)
    let deviceFit = 2.0;
    if (device === 'mobile' && game.controls.mobileSupported) deviceFit = 2.5;
    else if (device === 'tablet' && game.controls.tabletSupported) deviceFit = 2.5;
    else if (device === 'desktop' && game.controls.desktopSupported) deviceFit = 2.5;
    else deviceFit = 0.5;

    // 3. Player Fit (0 - 2.5)
    let playerFit = 1.0;
    if (playerCount >= game.minPlayers && playerCount <= game.maxPlayers) {
      playerFit = 2.5;
    } else if (playerCount < game.minPlayers) {
      playerFit = -2.0;
    } else {
      playerFit = 0.5;
    }

    // 4. Favorite Boost & Category Preference (0 - 2.0)
    let favoriteBoost = 0.0;
    if (favorites.includes(game.id)) {
      favoriteBoost = 1.5;
    }

    let categoryPreference = 0.5;
    if (context.preferredCategories && context.preferredCategories.length > 0) {
      if (context.preferredCategories.some((c) => game.categories.includes(c))) {
        categoryPreference = 2.0;
      }
    } else if (game.isPopular) {
      categoryPreference = 1.0;
    }

    // 5. Freshness (0 - 1.5)
    let freshness = 0.5;
    if (game.isNew) freshness = 1.5;
    else if (!recents.includes(game.id)) freshness = 1.0;

    // 6. Recent Penalty (0 - 4.0 penalty)
    let recentPenalty = 0.0;
    const recentIndex = recents.indexOf(game.id);
    if (recentIndex === 0) recentPenalty = 4.0;
    else if (recentIndex === 1) recentPenalty = 3.0;
    else if (recentIndex === 2) recentPenalty = 2.0;
    else if (recentIndex > 2) recentPenalty = 1.0;

    const finalScore = Number((gameQuality + deviceFit + playerFit + categoryPreference + freshness + favoriteBoost - recentPenalty).toFixed(2));

    let reason = `เหมาะกับ ${playerCount} คน • เล่นบน${device === 'mobile' ? 'มือถือ' : device === 'tablet' ? 'แท็บเล็ต' : 'คอม'}ได้ • จบใน ${game.estimatedDuration}`;
    if (favorites.includes(game.id)) reason = 'เกมในรายการโปรดของคุณ';
    else if (game.isNew) reason = 'เกมมาใหม่สุดฮิต';
    else if (playerFit === 2.5 && game.categories.includes('quick')) reason = `เหมาะกับ ${playerCount} คน • เล่นจบเร็ว • เล่นบน${device === 'mobile' ? 'มือถือ' : 'จอใหญ่'}ได้`;

    return {
      gameId: game.id,
      gameQuality,
      quality: gameQuality,
      deviceFit,
      playerFit,
      freshness,
      favoriteBoost,
      categoryPreference,
      recentPenalty,
      finalScore,
      reason
    };
  },

  getQuickPlayRecommendation(params: {
    playerCount?: number;
    device?: DeviceType;
    categories?: CanonicalCategory[];
    excludeRecentCount?: number;
  } = {}): QuickPlayResult {
    const playerCount = params.playerCount || 2;
    const device = params.device || this.detectCurrentDevice();
    const excludeCount = params.excludeRecentCount !== undefined ? params.excludeRecentCount : 3;
    const recents = recentGameService.getRecentGames().slice(0, excludeCount);

    let eligible = this.filterGames({
      playerCount,
      device,
      categories: params.categories
    });

    if (eligible.length === 0) {
      // Fallback to all player compatible
      eligible = this.filterGames({ playerCount, device });
    }

    if (eligible.length === 0) {
      // Fallback to all
      eligible = this.getAllMetadata();
    }

    // Score all eligible games
    const scored = eligible.map((game) => ({
      game,
      breakdown: this.calculateRecommendationScore(game, {
        device,
        playerCount,
        preferredCategories: params.categories
      })
    }));

    // Sort by finalScore descending
    scored.sort((a, b) => b.breakdown.finalScore - a.breakdown.finalScore);

    // Filter out recent top 3 if we have enough alternative candidates
    let best = scored[0];
    if (scored.length > 1 && recents.includes(best.game.id)) {
      const nonRecent = scored.find((s) => !recents.includes(s.game.id));
      if (nonRecent) {
        best = nonRecent;
      }
    }

    const playerFitDesc = `เหมาะกับ ${playerCount} คน (${best.game.minPlayers}-${best.game.maxPlayers} คน)`;
    const deviceFitDesc = `เล่นบน${device === 'mobile' ? 'มือถือ' : device === 'tablet' ? 'แท็บเล็ต' : 'คอมพิวเตอร์'}ได้`;
    const durationFitDesc = `เล่นจบเร็ว (${best.game.estimatedDuration})`;

    return {
      playerCount,
      device,
      excludedRecent: recents,
      eligibleGamesCount: eligible.length,
      selectedGame: best.game,
      breakdown: best.breakdown,
      reason: best.breakdown.reason,
      playerFit: playerFitDesc,
      deviceFit: deviceFitDesc,
      durationFit: durationFitDesc
    };
  },

  getRandomGame(params: {
    playerCount?: number;
    device?: DeviceType;
    categories?: CanonicalCategory[];
    currentGameId?: string;
  } = {}): RandomGameResult {
    const playerCount = params.playerCount;
    const device = params.device || this.detectCurrentDevice();
    const recents = recentGameService.getRecentGames().slice(0, 3);

    let pool = this.filterGames({
      playerCount,
      device,
      categories: params.categories
    });

    const initialCount = pool.length;
    let excludedCount = 0;

    // Exclude current game if specified
    if (params.currentGameId) {
      const before = pool.length;
      pool = pool.filter((g) => g.id !== params.currentGameId);
      excludedCount += (before - pool.length);
    }

    // Exclude top recent if pool is sufficient
    if (pool.length > 3) {
      const nonRecent = pool.filter((g) => !recents.includes(g.id));
      if (nonRecent.length > 0) {
        excludedCount += (pool.length - nonRecent.length);
        pool = nonRecent;
      }
    }

    if (pool.length === 0) {
      pool = this.getAllMetadata();
    }

    const selected = pool[Math.floor(Math.random() * pool.length)];

    return {
      eligibleCount: pool.length,
      excludedCount,
      selectedGame: selected,
      reason: `สุ่มจาก ${pool.length} เกมที่รองรับ ${device} และผู้เล่น ${playerCount || 'ทุกจำนวน'}`
    };
  }
};
