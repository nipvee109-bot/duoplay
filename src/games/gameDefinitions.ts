import type { GameType } from '../types';

export interface GameDefinitionFull {
  id: GameType;
  name: string;
  icon: string;
  desc: string;
  category: 'couple' | 'friends' | 'group';
  minPlayers: number;
  maxPlayers: number;
  tags: string[];
  color: 'pink' | 'amber' | 'indigo' | 'emerald' | 'rose';
  archetype: 'choice' | 'prompt-reveal' | 'voting' | 'challenge' | 'quiz' | 'speed' | 'custom';
  status?: 'PRODUCTION' | 'CANARY' | 'STAGING' | 'DISABLED' | 'RETIRED';
  version?: string;
  genre?: string;
  duration?: string;
  supportsRealtime?: boolean;
  supportsRecovery?: boolean;
  supportsRematch?: boolean;
}

export const GAME_DEFINITIONS: GameDefinitionFull[] = [
  // ─── หมวดคู่รัก (Couple & Romance) ─────────────────────────────
  {
    id: 'guess-my-answer',
    name: 'ทายใจ',
    icon: 'MessageCircleQuestion',
    desc: 'มาดูกันว่าใครรู้จักอีกฝ่ายมากกว่ากัน',
    category: 'couple',
    minPlayers: 2,
    maxPlayers: 8,
    tags: ['2+ คน', 'Couple'],
    color: 'pink',
    archetype: 'custom'
  },
  {
    id: 'this-or-that',
    name: 'This or That',
    icon: 'GitCompare',
    desc: 'เลือกข้างและดูว่าคุณคิดเหมือนกันไหม',
    category: 'couple',
    minPlayers: 2,
    maxPlayers: 8,
    tags: ['2+ คน', 'Couple'],
    color: 'pink',
    archetype: 'custom'
  },
  {
    id: 'who-knows-better',
    name: 'ใครรู้จักใครมากกว่า',
    icon: 'Brain',
    desc: 'ทดสอบว่าคุณรู้จักอีกฝ่ายดีแค่ไหน',
    category: 'couple',
    minPlayers: 2,
    maxPlayers: 6,
    tags: ['2+ คน', 'Couple'],
    color: 'pink',
    archetype: 'custom'
  },
  {
    id: 'telepathy',
    name: 'ใจตรงกัน (Telepathy)',
    icon: 'Sparkles',
    desc: 'ตอบโจทย์ให้ใจตรงกันเป๊ะเพื่อคว้าแต้มมิตรภาพ',
    category: 'couple',
    minPlayers: 2,
    maxPlayers: 8,
    tags: ['2+ คน', 'Couple'],
    color: 'pink',
    archetype: 'custom'
  },
  {
    id: 'red-flag-green-flag',
    name: 'Red or Green Flag 🚩',
    icon: 'Flag',
    desc: 'โหวตสถานการณ์ว่าแบบนี้คือธงแดงหรือเขียว',
    category: 'couple',
    minPlayers: 2,
    maxPlayers: 10,
    tags: ['2+ คน', 'Couple'],
    color: 'pink',
    archetype: 'custom'
  },
  {
    id: 'compatibility-quiz',
    name: 'เคมีความเข้ากัน 💖',
    icon: 'HeartHandshake',
    desc: 'ตอบแบบทดสอบเพื่อคำนวณ % ความเข้ากันได้',
    category: 'couple',
    minPlayers: 2,
    maxPlayers: 6,
    tags: ['2+ คน', 'Couple'],
    color: 'pink',
    archetype: 'custom'
  },
  {
    id: 'first-impression',
    name: 'ความประทับใจแรกเจอ',
    icon: 'Eye',
    desc: 'แชร์ความรู้สึกตอนเจอกันครั้งแรกและสิ่งที่คิดในใจ',
    category: 'couple',
    minPlayers: 2,
    maxPlayers: 6,
    tags: ['2+ คน', 'Couple', 'Deep'],
    color: 'pink',
    archetype: 'prompt-reveal'
  },
  {
    id: 'couple-memory-lane',
    name: 'รำลึกความทรงจำคู่รัก',
    icon: 'Camera',
    desc: 'ทายสถานที่ วันสำคัญ และโมเมนต์หวานๆ ที่เคยผ่านมา',
    category: 'couple',
    minPlayers: 2,
    maxPlayers: 4,
    tags: ['2+ คน', 'Couple'],
    color: 'pink',
    archetype: 'prompt-reveal'
  },
  {
    id: 'secret-admiration',
    name: 'บอกรักผ่านข้อความลับ',
    icon: 'Heart',
    desc: 'ส่งข้อความชมหรือความในใจให้อีกฝ่ายเปิดอ่านพร้อมกัน',
    category: 'couple',
    minPlayers: 2,
    maxPlayers: 6,
    tags: ['2+ คน', 'Cute'],
    color: 'pink',
    archetype: 'prompt-reveal'
  },
  {
    id: 'future-plans',
    name: 'ภาพฝันในอนาคต',
    icon: 'Compass',
    desc: 'มาดูกันว่าแผนชีวิตในอีก 5 ปีข้างหน้าตรงกันไหม',
    category: 'couple',
    minPlayers: 2,
    maxPlayers: 4,
    tags: ['2+ คน', 'Deep'],
    color: 'pink',
    archetype: 'prompt-reveal'
  },
  {
    id: 'apology-style',
    name: 'วิธีง้อที่โดนใจ',
    icon: 'Smile',
    desc: 'ทายว่าเวลาโกรธกัน อีกฝ่ายอยากให้ง้อด้วยวิธีไหนมากที่สุด',
    category: 'couple',
    minPlayers: 2,
    maxPlayers: 4,
    tags: ['2+ คน', 'Couple'],
    color: 'pink',
    archetype: 'choice'
  },
  {
    id: 'food-compatibility',
    name: 'กินอะไรดีนะ? 🍕',
    icon: 'Utensils',
    desc: 'หมดปัญหาไม่รู้จะกินอะไร! ปัดเลือกเมนูอาหารที่ใจตรงกัน',
    category: 'couple',
    minPlayers: 2,
    maxPlayers: 8,
    tags: ['2+ คน', 'Food'],
    color: 'pink',
    archetype: 'choice'
  },
  {
    id: 'vacation-match',
    name: 'ทริปในฝันของเรา ✈️',
    icon: 'MapPin',
    desc: 'เลือกที่เที่ยวและกิจกรรมวันหยุดที่อยากไปด้วยกัน',
    category: 'couple',
    minPlayers: 2,
    maxPlayers: 6,
    tags: ['2+ คน', 'Travel'],
    color: 'pink',
    archetype: 'choice'
  },

  // ─── หมวดเพื่อนซี้ & สายฮา (Friends & Funny) ───────────────────
  {
    id: 'would-you-rather',
    name: 'Would You Rather',
    icon: 'Scale',
    desc: 'เลือกระหว่างสองตัวเลือกที่ยากเสมอ',
    category: 'friends',
    minPlayers: 2,
    maxPlayers: 10,
    tags: ['2+ คน', 'Friends'],
    color: 'amber',
    archetype: 'custom'
  },
  {
    id: 'truth-or-dare',
    name: 'Truth or Dare',
    icon: 'Flame',
    desc: 'ความจริงหรือคำท้า คุณเลือกได้',
    category: 'friends',
    minPlayers: 2,
    maxPlayers: 10,
    tags: ['2+ คน', 'Friends'],
    color: 'amber',
    archetype: 'custom'
  },
  {
    id: 'two-truths-one-lie',
    name: 'Two Truths One Lie',
    icon: 'Eye',
    desc: 'ใส่ 3 ข้อ หนึ่งข้อโกหก อีกฝ่ายต้องทาย',
    category: 'friends',
    minPlayers: 2,
    maxPlayers: 8,
    tags: ['2+ คน', 'Friends'],
    color: 'amber',
    archetype: 'custom'
  },
  {
    id: 'never-have-i-ever',
    name: 'Never Have I Ever',
    icon: 'HandMetal',
    desc: 'เปิดเผยเรื่องราวที่ไม่เคยบอกใคร',
    category: 'friends',
    minPlayers: 2,
    maxPlayers: 12,
    tags: ['2+ คน', 'Friends'],
    color: 'amber',
    archetype: 'custom'
  },
  {
    id: 'reaction-duel',
    name: 'ประลองความเร็ว ⚡',
    icon: 'Zap',
    desc: 'แข่งความไว! เมื่อสัญญาณเขียวขึ้น ใครแตะก่อนชนะ',
    category: 'friends',
    minPlayers: 2,
    maxPlayers: 8,
    tags: ['2+ คน', 'Speed'],
    color: 'amber',
    archetype: 'custom'
  },
  {
    id: 'confession-booth',
    name: 'ห้องสารภาพบาป 🤫',
    icon: 'Lock',
    desc: 'ตอบเรื่องลับๆ แบบนิรนาม แล้วมาเดากันว่าเรื่องของใคร',
    category: 'friends',
    minPlayers: 3,
    maxPlayers: 10,
    tags: ['3+ คน', 'Secret'],
    color: 'amber',
    archetype: 'prompt-reveal'
  },
  {
    id: 'embarrassing-moments',
    name: 'เรื่องหน้าแตกในตำนาน 🤣',
    icon: 'Laugh',
    desc: 'แชร์เหตุการณ์สุดเปิ่น ใครเล่าได้ฮาที่สุดรับคะแนนโหวต',
    category: 'friends',
    minPlayers: 2,
    maxPlayers: 10,
    tags: ['2+ คน', 'Funny'],
    color: 'amber',
    archetype: 'prompt-reveal'
  },
  {
    id: 'friendship-roast',
    name: 'แซวเพื่อนรัก 🌶️',
    icon: 'Flame',
    desc: 'คำถามหยิกแกมหยอกแซวฉายาและวีรกรรมเพื่อนในกลุ่ม',
    category: 'friends',
    minPlayers: 3,
    maxPlayers: 10,
    tags: ['3+ คน', 'Spicy'],
    color: 'amber',
    archetype: 'voting'
  },
  {
    id: 'hot-takes',
    name: 'ความเห็นขัดใจมหาชน 🔥',
    icon: 'AlertTriangle',
    desc: 'หัวข้อถกเถียงสุดร้อนแรง ดูว่าคุณเป็นเสียงส่วนใหญ่หรือส่วนน้อย',
    category: 'friends',
    minPlayers: 2,
    maxPlayers: 12,
    tags: ['2+ คน', 'Debate'],
    color: 'amber',
    archetype: 'choice'
  },
  {
    id: 'celebrity-match',
    name: 'เพื่อนคนนี้เหมือนดาราคนไหน 🌟',
    icon: 'Sparkles',
    desc: 'โหวตว่าเพื่อนในห้องมีบุคลิกเหมือนดาราหรือตัวละครใด',
    category: 'friends',
    minPlayers: 3,
    maxPlayers: 10,
    tags: ['3+ คน', 'Fun'],
    color: 'amber',
    archetype: 'voting'
  },
  {
    id: 'superpower-trade',
    name: 'แลกเปลี่ยนพลังวิเศษ 🦸',
    icon: 'Shield',
    desc: 'ถ้าต้องเลือกพลังสุดแปลก 1 อย่าง คุณจะเลือกอะไร?',
    category: 'friends',
    minPlayers: 2,
    maxPlayers: 10,
    tags: ['2+ คน', 'Fantasy'],
    color: 'amber',
    archetype: 'choice'
  },
  {
    id: 'zombie-survival',
    name: 'วันสิ้นโลกซอมบี้บุก 🧟',
    icon: 'Skull',
    desc: 'โหวตว่าใครในกลุ่มจะรอดเป็นคนสุดท้าย และใครจะไปคนแรก!',
    category: 'friends',
    minPlayers: 3,
    maxPlayers: 12,
    tags: ['3+ คน', 'Survival'],
    color: 'amber',
    archetype: 'voting'
  },

  // ─── หมวดปาร์ตี้ & กลุ่มใหญ่ (Party & Group) ────────────────────
  {
    id: 'werewolf',
    name: 'เกมล่าหมาป่า (Werewolf) 🐺',
    icon: 'Moon',
    desc: 'เกมบลัฟยอดฮิต! แบ่งฝ่ายชาวบ้าน vs หมาป่า สลับกลางวันกลางคืนและโหวตประหาร',
    category: 'group',
    minPlayers: 3,
    maxPlayers: 16,
    tags: ['3+ คน', 'Social Deduction', 'Hot 🔥'],
    color: 'rose',
    archetype: 'custom'
  },
  {
    id: 'most-likely-to',
    name: 'Most Likely To',
    icon: 'Trophy',
    desc: 'โหวตว่าใครในกลุ่มน่าจะทำสิ่งนั้นมากที่สุด',
    category: 'group',
    minPlayers: 3,
    maxPlayers: 12,
    tags: ['3+ คน', 'Group'],
    color: 'indigo',
    archetype: 'custom'
  },
  {
    id: 'charades',
    name: 'ใบ้คำ',
    icon: 'Hand',
    desc: 'ใบ้ท่าทางให้อีกฝ่ายทาย ไม่ใช้คำพูด',
    category: 'group',
    minPlayers: 2,
    maxPlayers: 12,
    tags: ['2+ คน', 'Group'],
    color: 'indigo',
    archetype: 'custom'
  },
  {
    id: 'draw-and-guess',
    name: 'Draw & Guess',
    icon: 'Pencil',
    desc: 'วาดรูปให้เพื่อนทาย ใช้ Canvas จริง',
    category: 'group',
    minPlayers: 2,
    maxPlayers: 8,
    tags: ['2+ คน', 'Group'],
    color: 'indigo',
    archetype: 'custom'
  },
  {
    id: 'five-second',
    name: '5 Second Challenge',
    icon: 'Timer',
    desc: 'นับถอยหลัง 5 วินาที บอกให้ได้!',
    category: 'group',
    minPlayers: 2,
    maxPlayers: 12,
    tags: ['2+ คน', 'Group'],
    color: 'indigo',
    archetype: 'custom'
  },
  {
    id: 'spin-picker',
    name: 'วงล้อสุ่ม',
    icon: 'RefreshCw',
    desc: 'สุ่มว่าใครต้องทำอะไร ใช้ตัดสินใจ',
    category: 'group',
    minPlayers: 2,
    maxPlayers: 12,
    tags: ['2+ คน', 'Group'],
    color: 'indigo',
    archetype: 'custom'
  },
  {
    id: 'word-chain',
    name: 'ต่อคำศัพท์ 🔤',
    icon: 'FileText',
    desc: 'ต่อคำภาษาไทยให้ทันเวลา ห้ามซ้ำคำเดิม',
    category: 'group',
    minPlayers: 2,
    maxPlayers: 10,
    tags: ['2+ คน', 'Word'],
    color: 'indigo',
    archetype: 'custom'
  },
  {
    id: 'emoji-decode',
    name: 'ทายสำนวนอิโมจิ 🧩',
    icon: 'Smile',
    desc: 'ไขปริศนาสำนวน/หนัง/เพลงจากชุดอิโมจิ',
    category: 'group',
    minPlayers: 2,
    maxPlayers: 12,
    tags: ['2+ คน', 'Quiz'],
    color: 'indigo',
    archetype: 'custom'
  },
  {
    id: 'thai-pop-trivia',
    name: 'แฟนพันธุ์แท้เพลงไทย 🎵',
    icon: 'Music',
    desc: 'ทายท่อนฮิตและชื่อเพลงไทยสุดดัง ยุค 90s ถึงปัจจุบัน',
    category: 'group',
    minPlayers: 2,
    maxPlayers: 12,
    tags: ['2+ คน', 'Music', 'Trivia'],
    color: 'indigo',
    archetype: 'quiz'
  },
  {
    id: 'movie-buff-quiz',
    name: 'คอหนังตัวจริง 🎬',
    icon: 'Film',
    desc: 'ตอบคำถามภาพยนตร์และซีรีส์ดังระดับตำนาน',
    category: 'group',
    minPlayers: 2,
    maxPlayers: 12,
    tags: ['2+ คน', 'Movies', 'Trivia'],
    color: 'indigo',
    archetype: 'quiz'
  },
  {
    id: 'thai-culture-quiz',
    name: 'รอบรู้เมืองไทย 🇹🇭',
    icon: 'Globe',
    desc: 'คำถามของกิน ของฝาก สถานที่ และของดี 77 จังหวัด',
    category: 'group',
    minPlayers: 2,
    maxPlayers: 12,
    tags: ['2+ คน', 'Trivia'],
    color: 'indigo',
    archetype: 'quiz'
  },
  {
    id: 'reverse-words',
    name: 'พูดถอยหลังให้ทัน 🔄',
    icon: 'RotateCw',
    desc: 'อ่านคำกลับหลังให้ถูกต้องภายใน 5 วินาที!',
    category: 'group',
    minPlayers: 2,
    maxPlayers: 10,
    tags: ['2+ คน', 'Fast'],
    color: 'indigo',
    archetype: 'challenge'
  },
  {
    id: 'secret-agent',
    name: 'สปายในหมู่พวกเรา 🕵️',
    icon: 'UserCheck',
    desc: 'ทุกคนได้คำลับเดียวกัน ยกเว้นสปาย 1 คน! ถามตอบเพื่อหาตัวสปาย',
    category: 'group',
    minPlayers: 3,
    maxPlayers: 12,
    tags: ['3+ คน', 'Social Deduction'],
    color: 'indigo',
    archetype: 'challenge'
  },
  {
    id: 'pun-championship',
    name: 'มุกแป้กหรือมุกฮา 🎭',
    icon: 'Sparkle',
    desc: 'ประชันมุกตลกและคำคม ใครเล่นแล้วเพื่อนไม่ขำโดนลงโทษ!',
    category: 'group',
    minPlayers: 2,
    maxPlayers: 10,
    tags: ['2+ คน', 'Laugh'],
    color: 'indigo',
    archetype: 'prompt-reveal'
  },
  {
    id: 'rhyme-battle',
    name: 'ศึกแร็ปต่อกลอน 🎤',
    icon: 'Mic',
    desc: 'ต่อกลอนและสัมผัสคล้องจองให้คล้องกับคำก่อนหน้า',
    category: 'group',
    minPlayers: 2,
    maxPlayers: 8,
    tags: ['2+ คน', 'Creative'],
    color: 'indigo',
    archetype: 'prompt-reveal'
  },
  {
    id: 'riddle-master',
    name: 'ปริศนาอะไรเอ่ย? ❓',
    icon: 'HelpCircle',
    desc: 'ทายปัญหาเชาว์ชวนปวดหัว ปริศนากวนๆ สไตล์ไทยแลนด์',
    category: 'group',
    minPlayers: 2,
    maxPlayers: 12,
    tags: ['2+ คน', 'Riddle'],
    color: 'indigo',
    archetype: 'quiz'
  },
  {
    id: 'taboo-challenge',
    name: 'คำต้องห้าม 🚫',
    icon: 'Slash',
    desc: 'อธิบายคำเป้าหมายโดยห้ามพูดคำต้องห้าม 3 คำ!',
    category: 'group',
    minPlayers: 2,
    maxPlayers: 12,
    tags: ['2+ คน', 'Party'],
    color: 'indigo',
    archetype: 'challenge'
  },

  // ─── หมวดประลองความเร็ว & มินิเกม (Speed & Arcade) ─────────────
  {
    id: 'fast-math',
    name: 'คิดเลขเร็วสายฟ้า ⚡🔢',
    icon: 'Calculator',
    desc: 'บวกลบคูณหารให้ไว ใครตอบถูกคนแรกรับคะแนน',
    category: 'friends',
    minPlayers: 2,
    maxPlayers: 8,
    tags: ['2+ คน', 'Math', 'Speed'],
    color: 'emerald',
    archetype: 'speed'
  },
  {
    id: 'color-clash',
    name: 'จิตวิทยาสีลวงตา 🎨',
    icon: 'Palette',
    desc: 'ทายสีของตัวอักษร ห้ามอ่านคำ! ทดสอบสมองซีกซ้ายขวา',
    category: 'friends',
    minPlayers: 2,
    maxPlayers: 8,
    tags: ['2+ คน', 'Brain', 'Speed'],
    color: 'emerald',
    archetype: 'speed'
  },
  {
    id: 'higher-or-lower',
    name: 'สูงหรือต่ำ (Higher / Lower) 🃏',
    icon: 'ArrowUpDown',
    desc: 'ทายว่าตัวเลขรอบถัดไปจะสูงหรือต่ำกว่าเดิม',
    category: 'friends',
    minPlayers: 2,
    maxPlayers: 8,
    tags: ['2+ คน', 'Card'],
    color: 'emerald',
    archetype: 'choice'
  },
  {
    id: 'rock-paper-scissors-duel',
    name: 'เป่ายิ้งฉุบมหากาฬ ✂️🪨📄',
    icon: 'Scissors',
    desc: 'ประลองเป่ายิ้งฉุบวัดดวงและจิตวิทยาแบบ Real-time',
    category: 'friends',
    minPlayers: 2,
    maxPlayers: 8,
    tags: ['2+ คน', 'Classic'],
    color: 'emerald',
    archetype: 'choice'
  },
  {
    id: 'fast-typing',
    name: 'พิมพ์ไวดั่งลมกรด ⌨️',
    icon: 'Keyboard',
    desc: 'พิมพ์ข้อความตามโจทย์ให้ถูกต้องและเร็วที่สุด',
    category: 'friends',
    minPlayers: 2,
    maxPlayers: 8,
    tags: ['2+ คน', 'Typing', 'Speed'],
    color: 'emerald',
    archetype: 'speed'
  },
  {
    id: 'odd-one-out',
    name: 'จับผิดภาพ/ข้อไหนไม่เข้าพวก 🔍',
    icon: 'Crosshair',
    desc: 'สังเกตและเลือกตัวเลือกที่ไม่เข้าพวกให้ไวที่สุด',
    category: 'friends',
    minPlayers: 2,
    maxPlayers: 10,
    tags: ['2+ คน', 'Observation'],
    color: 'emerald',
    archetype: 'quiz'
  },
  {
    id: 'sound-match',
    name: 'ทายเสียงปริศนา 🔊',
    icon: 'Volume2',
    desc: 'ฟังเสียงสัตว์และเสียงรอบตัว แล้วทายให้ถูกต้อง',
    category: 'group',
    minPlayers: 2,
    maxPlayers: 10,
    tags: ['2+ คน', 'Sound', 'Quiz'],
    color: 'emerald',
    archetype: 'quiz'
  },
  {
    id: 'dice-duel',
    name: 'ทอยเต๋ามหาสนุก 🎲',
    icon: 'Dices',
    desc: 'ทอยลูกเต๋าวัดดวงพร้อมแต้มโบนัสและบทลงโทษ',
    category: 'group',
    minPlayers: 2,
    maxPlayers: 12,
    tags: ['2+ คน', 'Luck'],
    color: 'emerald',
    archetype: 'challenge'
  },
  {
    id: 'russian-roulette-party',
    name: 'เปิดกล่องสุ่มดวง 🎁',
    icon: 'Package',
    desc: 'ผลัดกันเปิดกล่อง ใครเจอกล่องระเบิดโดนทำโทษ!',
    category: 'group',
    minPlayers: 2,
    maxPlayers: 10,
    tags: ['2+ คน', 'Luck', 'Fun'],
    color: 'emerald',
    archetype: 'choice'
  },
  {
    id: 'unpopular-opinion',
    name: 'สารภาพมาซะดีๆ 🗣️',
    icon: 'MessageSquare',
    desc: 'ตอบแบบไม่ระบุชื่อ แล้วมาเปิดดูว่าใครคิดแบบไหนกันแน่',
    category: 'group',
    minPlayers: 3,
    maxPlayers: 12,
    tags: ['3+ คน', 'Social'],
    color: 'indigo',
    archetype: 'prompt-reveal'
  },
  // ─── Phase 24 New Game Expansion ────────────────────────────────
  {
    id: 'fastest-finger',
    name: 'ใครไวกว่ากัน ⚡',
    icon: 'Zap',
    desc: 'ตอบคำถามให้เร็วที่สุด ใครตอบเร็วและถูกต้องจะได้รับคะแนนโบนัสสูงสุด',
    category: 'group',
    minPlayers: 2,
    maxPlayers: 12,
    tags: ['2+ คน', 'Speed', 'Quiz'],
    color: 'amber',
    archetype: 'speed'
  },
  {
    id: 'guess-the-number',
    name: 'ทายตัวเลขปริศนา 🔢',
    icon: 'Hash',
    desc: 'ทายตัวเลขปริศนาพร้อมคำบอกใบ้ สูงกว่า หรือ ต่ำกว่า ในจำนวนครั้งที่จำกัด',
    category: 'group',
    minPlayers: 2,
    maxPlayers: 10,
    tags: ['2+ คน', 'Number', 'Puzzle'],
    color: 'indigo',
    archetype: 'quiz'
  },
  {
    id: 'category-battle',
    name: 'ประลองหมวดหมู่ 📚',
    icon: 'Layers',
    desc: 'สุ่มหมวดหมู่แล้วผลัดกันพิมพ์คำศัพท์ ห้ามตอบซ้ำและต้องตอบให้ทันเวลา',
    category: 'friends',
    minPlayers: 2,
    maxPlayers: 10,
    tags: ['2+ คน', 'Word', 'Party'],
    color: 'emerald',
    archetype: 'challenge'
  },
  {
    id: 'memory-match',
    name: 'จำให้แม่น 🧠',
    icon: 'BrainCircuit',
    desc: 'จดจำลำดับภาพหรืออิโมจิที่ปรากฏชั่วคราว แล้วตอบให้ถูกต้องครบถ้วน',
    category: 'group',
    minPlayers: 2,
    maxPlayers: 10,
    tags: ['2+ คน', 'Memory', 'Challenge'],
    color: 'pink',
    archetype: 'quiz'
  },
  {
    id: 'who-is-faster',
    name: 'ดวลความเร็วสายฟ้า ⏱️',
    icon: 'Timer',
    desc: 'รับโจทย์ท้าทายพร้อมกัน แข่งกันกดคำตอบให้เร็วและแม่นยำที่สุด',
    category: 'friends',
    minPlayers: 2,
    maxPlayers: 12,
    tags: ['2+ คน', 'Speed', 'Duel'],
    color: 'rose',
    archetype: 'speed',
    status: 'PRODUCTION',
    version: '1.0.0',
    genre: 'Speed / Duel',
    duration: '2-5 นาที',
    supportsRealtime: true,
    supportsRecovery: true,
    supportsRematch: true
  },

  // ─── หมวดเกมใหม่ที่ผ่านการ Promote (Promoted Production Wave 1) ───
  {
    id: 'brain-rush',
    name: 'Brain Rush 🧠',
    icon: 'Zap',
    desc: 'ประลองไหวพริบและคิดเลขเร็วแข่งกับเวลา 5 วินาที',
    category: 'group',
    minPlayers: 2,
    maxPlayers: 10,
    tags: ['2-10 คน', 'Group', 'Speed', 'Quiz'],
    color: 'indigo',
    archetype: 'speed',
    status: 'PRODUCTION',
    version: '1.0.0',
    genre: 'Speed / Trivia',
    duration: '3-5 นาที',
    supportsRealtime: true,
    supportsRecovery: true,
    supportsRematch: true
  },
  {
    id: 'who-is-lying',
    name: 'Who Is Lying? 🕵️',
    icon: 'Search',
    desc: 'เกมสายลับจับโกหก จับผิดคนที่ได้โจทย์ไม่เหมือนเพื่อน',
    category: 'group',
    minPlayers: 3,
    maxPlayers: 12,
    tags: ['3-12 คน', 'Group', 'Bluff', 'Voting'],
    color: 'indigo',
    archetype: 'voting',
    status: 'PRODUCTION',
    version: '1.0.0',
    genre: 'Social Deduction',
    duration: '5-10 นาที',
    supportsRealtime: true,
    supportsRecovery: true,
    supportsRematch: true
  },
  {
    id: 'beat-tap',
    name: 'Beat Tap 🎵',
    icon: 'Music',
    desc: 'แตะตามจังหวะดนตรี เก็บแต้มคอมโบสุดมันส์',
    category: 'friends',
    minPlayers: 2,
    maxPlayers: 8,
    tags: ['2-8 คน', 'Friends', 'Rhythm', 'Speed'],
    color: 'amber',
    archetype: 'speed',
    status: 'PRODUCTION',
    version: '1.0.0',
    genre: 'Rhythm / Speed',
    duration: '3-5 นาที',
    supportsRealtime: true,
    supportsRecovery: true,
    supportsRematch: true
  },
  {
    id: 'sketch-and-guess',
    name: 'Sketch & Guess 🎨',
    icon: 'Palette',
    desc: 'วาดภาพผลัดกันทาย สื่อสารด้วยศิลปะสุดฮา',
    category: 'group',
    minPlayers: 2,
    maxPlayers: 10,
    tags: ['2-10 คน', 'Group', 'Creative', 'Drawing'],
    color: 'indigo',
    archetype: 'custom',
    status: 'PRODUCTION',
    version: '1.0.0',
    genre: 'Drawing / Party',
    duration: '5-15 นาที',
    supportsRealtime: true,
    supportsRecovery: true,
    supportsRematch: true
  },
  {
    id: 'reaction-duel-pro',
    name: 'Reaction Duel Pro ⚡',
    icon: 'Flame',
    desc: 'ดวลปฏิกิริยาสะท้อนระดับโปร กดให้ไวเมื่อสัญญาณไฟเปลี่ยน',
    category: 'friends',
    minPlayers: 2,
    maxPlayers: 8,
    tags: ['2-8 คน', 'Friends', 'Reaction', 'Competitive'],
    color: 'amber',
    archetype: 'speed',
    status: 'PRODUCTION',
    version: '1.0.0',
    genre: 'Reflex Duel',
    duration: '2-5 นาที',
    supportsRealtime: true,
    supportsRecovery: true,
    supportsRematch: true
  },
  {
    id: 'wrong-answer-wins',
    name: 'Wrong Answer Wins 😂',
    icon: 'Sparkles',
    desc: 'ห้ามตอบถูก! ใครตอบผิดได้สร้างสรรค์และฮาที่สุดเป็นผู้ชนะ',
    category: 'group',
    minPlayers: 3,
    maxPlayers: 12,
    tags: ['3-12 คน', 'Group', 'Funny', 'Party'],
    color: 'indigo',
    archetype: 'prompt-reveal',
    status: 'PRODUCTION',
    version: '1.0.0',
    genre: 'Comedy / Party',
    duration: '5-10 นาที',
    supportsRealtime: true,
    supportsRecovery: true,
    supportsRematch: true
  },
  {
    id: 'target-rush',
    name: 'Target Rush 🎯',
    icon: 'Target',
    desc: 'ตามล่าเป้าหมายบนหน้าจอ แข่งขันความเร็วสายตา',
    category: 'group',
    minPlayers: 2,
    maxPlayers: 8,
    tags: ['2-8 คน', 'Group', 'Speed', 'Reflex'],
    color: 'indigo',
    archetype: 'speed',
    status: 'PRODUCTION',
    version: '1.0.0',
    genre: 'Speed / Visual',
    duration: '3-5 นาที',
    supportsRealtime: true,
    supportsRecovery: true,
    supportsRematch: true
  },

  // ─── หมวดเกม Canary Staging (คงสถานะสังเกตการณ์) ───────────────
  {
    id: 'puzzle-relay',
    name: 'Puzzle Relay 🧩',
    icon: 'Puzzle',
    desc: 'ร่วมมือกันแก้ปริศนาตรรกะแบบผลัดกันเล่น',
    category: 'friends',
    minPlayers: 2,
    maxPlayers: 8,
    tags: ['2-8 คน', 'Friends', 'Puzzle', 'Coop'],
    color: 'amber',
    archetype: 'challenge',
    status: 'CANARY',
    version: '0.9.0',
    genre: 'Cooperative Puzzle',
    duration: '5-10 นาที',
    supportsRealtime: true,
    supportsRecovery: true,
    supportsRematch: true
  },
  {
    id: 'bluff-master-2',
    name: 'Bluff Master 2.0 🃏',
    icon: 'ShieldAlert',
    desc: 'เดิมพันโทเคนความจริงหรือหลอกลวง',
    category: 'friends',
    minPlayers: 2,
    maxPlayers: 10,
    tags: ['2-10 คน', 'Friends', 'Bluff', 'Card'],
    color: 'amber',
    archetype: 'choice',
    status: 'CANARY',
    version: '0.9.0',
    genre: 'Bluff / Betting',
    duration: '5-12 นาที',
    supportsRealtime: true,
    supportsRecovery: true,
    supportsRematch: true
  },
  {
    id: 'code-breaker',
    name: 'Code Breaker 🔐',
    icon: 'Lock',
    desc: 'ถอดรหัสลับ 4 หลักด้วยคำใบ้จากทีม',
    category: 'friends',
    minPlayers: 2,
    maxPlayers: 8,
    tags: ['2-8 คน', 'Friends', 'Logic', 'Quiz'],
    color: 'amber',
    archetype: 'quiz',
    status: 'CANARY',
    version: '0.9.0',
    genre: 'Deduction / Logic',
    duration: '5-10 นาที',
    supportsRealtime: true,
    supportsRecovery: true,
    supportsRematch: true
  },
  {
    id: 'turbo-race',
    name: 'Turbo Race 🏎️',
    icon: 'Gauge',
    desc: 'แข่งรถ 2D Top-Down แบบ Real-Time เลี้ยว ดริฟต์ แซง และเก็บไนโตรบูสต์',
    category: 'group',
    minPlayers: 2,
    maxPlayers: 8,
    tags: ['2-8 คน', 'Group', 'Racing', 'Realtime', 'Speed'],
    color: 'emerald',
    archetype: 'custom',
    status: 'PRODUCTION',
    version: '1.0.0',
    genre: 'Top-Down Racing / Arcade',
    duration: '2-4 นาที',
    supportsRealtime: true,
    supportsRecovery: true,
    supportsRematch: true
  }
];

import { customGameService } from '../services/customGameService';

export function getProductionGames(): GameDefinitionFull[] {
  const customGames = customGameService.getGames().map((cg): GameDefinitionFull => ({
    id: cg.id,
    name: cg.name,
    icon: cg.icon || 'Sparkles',
    desc: cg.desc || 'เกมที่สร้างขึ้นเอง',
    category: cg.category,
    minPlayers: cg.minPlayers || 2,
    maxPlayers: cg.maxPlayers || 10,
    tags: [`${cg.minPlayers}+ คน`, 'Custom'],
    color: 'indigo',
    archetype: cg.gameMode === 'this-or-that' ? 'choice' : 'prompt-reveal',
    status: 'PRODUCTION'
  }));

  const productionBuiltIn = GAME_DEFINITIONS.filter((g) => (g.status || 'PRODUCTION') === 'PRODUCTION');
  return [...productionBuiltIn, ...customGames];
}

export function getCanaryGames(): GameDefinitionFull[] {
  return GAME_DEFINITIONS.filter((g) => g.status === 'CANARY');
}

export function getAllGames(): GameDefinitionFull[] {
  return getProductionGames();
}

export function getAllGamesIncludingCanary(): GameDefinitionFull[] {
  const customGames = customGameService.getGames().map((cg): GameDefinitionFull => ({
    id: cg.id,
    name: cg.name,
    icon: cg.icon || 'Sparkles',
    desc: cg.desc || 'เกมที่สร้างขึ้นเอง',
    category: cg.category,
    minPlayers: cg.minPlayers || 2,
    maxPlayers: cg.maxPlayers || 10,
    tags: [`${cg.minPlayers}+ คน`, 'Custom'],
    color: 'indigo',
    archetype: cg.gameMode === 'this-or-that' ? 'choice' : 'prompt-reveal',
    status: 'PRODUCTION'
  }));

  return [...GAME_DEFINITIONS, ...customGames];
}

export function getGameDefinition(id: GameType): GameDefinitionFull | undefined {
  const builtIn = GAME_DEFINITIONS.find((g) => g.id === id);
  if (builtIn) return builtIn;

  const custom = customGameService.getGame(id);
  if (custom) {
    return {
      id: custom.id,
      name: custom.name,
      icon: custom.icon || 'Sparkles',
      desc: custom.desc || 'เกมที่สร้างขึ้นเอง',
      category: custom.category,
      minPlayers: custom.minPlayers || 2,
      maxPlayers: custom.maxPlayers || 10,
      tags: [`${custom.minPlayers}+ คน`, 'Custom'],
      color: 'indigo',
      archetype: custom.gameMode === 'this-or-that' ? 'choice' : 'prompt-reveal',
      status: 'PRODUCTION'
    };
  }
  return undefined;
}
