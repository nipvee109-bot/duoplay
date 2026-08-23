// Deterministic Scenario & Clue Engine for Signal Hunt
// 5 Categories: Location, Object, Food, Travel, Everyday

export type ScenarioCategory = 'location' | 'object' | 'food' | 'travel' | 'everyday';

export interface ScenarioDefinition {
  id: string;
  category: ScenarioCategory;
  question: string;
  trueSignal: string;
  publicClue: string;
  directClue: string;
  partialClue: string;
  contextClue: string;
  noiseClue: string;
}

export interface SanitizedPublicRound {
  roundId: string;
  roundNumber: number;
  category: ScenarioCategory;
  question: string;
  publicClue: string;
  signalDurationSec: number;
  discussionDurationSec: number;
  voteDurationSec: number;
  revealDurationSec: number;
}

export interface PlayerSecretAssignment {
  playerId: string;
  clueText: string;
  isNoiseReceiver: boolean;
}

export interface FullRoundState {
  publicState: SanitizedPublicRound;
  trueSignal: string;
  noiseReceiverId: string;
  privateAssignments: Record<string, PlayerSecretAssignment>;
}

// 50 deterministic scenarios
export const SCENARIOS: ScenarioDefinition[] = [
  // 1. Location
  {
    id: 'sc_loc_1',
    category: 'location',
    question: 'สถานที่แห่งนี้คือที่ไหน?',
    trueSignal: 'ทะเล / ชายหาด 🏖️',
    publicClue: 'เป็นสถานที่เปิดโล่ง มีลมพัดตลอดเวลา',
    directClue: 'มีคลื่นซัดเข้าหาฝั่งทราย',
    partialClue: 'ผู้คนมักใส่แว่นกันแดดและชุดว่ายน้ำ',
    contextClue: 'มักมีเปลือกหอยและต้นมะพร้าว',
    noiseClue: 'มีต้นสน ทะเลหมอก และอากาศหนาวเย็นบนยอดดอย',
  },
  {
    id: 'sc_loc_2',
    category: 'location',
    question: 'สถานที่แห่งนี้คือที่ไหน?',
    trueSignal: 'ห้องสมุด 📚',
    publicClue: 'เป็นสถานที่ในร่มที่เน้นความสงบ',
    directClue: 'มีชั้นวางหนังสือเรียงรายและป้ายห้ามส่งเสียงดัง',
    partialClue: 'ผู้คนมานั่งอ่านหนังสือและทำงานวิจัย',
    contextClue: 'มีบรรณารักษ์คอยดูแลการยืมคืน',
    noiseClue: 'มีเวทีคอนเสิร์ตและแสงไฟเลเซอร์กระพริบ',
  },
  {
    id: 'sc_loc_3',
    category: 'location',
    question: 'สถานที่แห่งนี้คือที่ไหน?',
    trueSignal: 'โรงภาพยนตร์ 🍿',
    publicClue: 'ห้องมืดที่มีเก้าอี้นั่งเรียงเป็นขั้นบันได',
    directClue: 'มีจอขนาดใหญ่และเสียงเซอร์ราวด์รอบทิศทาง',
    partialClue: 'มีกลิ่นป๊อปคอร์นเนยหอมอบอวล',
    contextClue: 'ผู้คนต้องปิดเสียงโทรศัพท์ก่อนเริ่ม',
    noiseClue: 'มีสระว่ายน้ำโอลิมปิกและลู่วิ่งรอบสนาม',
  },
  // 2. Object
  {
    id: 'sc_obj_1',
    category: 'object',
    question: 'สิ่งของชิ้นนี้คืออะไร?',
    trueSignal: 'ร่ม ☂️',
    publicClue: 'ของใช้พกพาที่มีโครงสร้างกางและหุบได้',
    directClue: 'ใช้กันฝนและบังแดดเมื่ออยู่กลางแจ้ง',
    partialClue: 'มีด้ามจับและผ้าร่มกันน้ำ',
    contextClue: 'มักพกติดตัวในฤดูมรสุม',
    noiseClue: 'ใช้สำหรับต้มน้ำร้อนและเสียบปลั๊กไฟ',
  },
  {
    id: 'sc_obj_2',
    category: 'object',
    question: 'สิ่งของชิ้นนี้คืออะไร?',
    trueSignal: 'แว่นตา 👓',
    publicClue: 'อุปกรณ์สวมใส่บนใบหน้า',
    directClue: 'มีเลนส์สองข้างช่วยปรับการมองเห็น',
    partialClue: 'มีขาแว่นเกี่ยวเข้ากับใบหู',
    contextClue: 'ช่วยให้คนสายตาสั้นมองเห็นชัดขึ้น',
    noiseClue: 'ใช้สำหรับใส่ที่เท้าเพื่อป้องกันการบาดเจ็บเวลาเดิน',
  },
  // 3. Food
  {
    id: 'sc_food_1',
    category: 'food',
    question: 'อาหารจานนี้คืออะไร?',
    trueSignal: 'ต้มยำกุ้ง 🍲',
    publicClue: 'อาหารไทยรสชาติจัดจ้าน มีสมุนไพรหลายชนิด',
    directClue: 'ซุปสีส้มรสเปรี้ยวเผ็ด มีกุ้งตัวโตและเห็ดฟาง',
    partialClue: 'มีกลิ่นตะไคร้ ใบมะกรูด และข่าหอมชัดเจน',
    contextClue: 'เป็นเมนูประจำชาติที่ชาวต่างชาตินิยมสั่ง',
    noiseClue: 'เป็นของหวานเย็นใส่น้ำเชื่อมและกะทิสด',
  },
  {
    id: 'sc_food_2',
    category: 'food',
    question: 'อาหารจานนี้คืออะไร?',
    trueSignal: 'ส้มตำไทย 🥗',
    publicClue: 'เมนูยำยอดนิยม ปรุงด้วยการตำในครก',
    directClue: 'เส้นมะละกอดิบกรอบ คลุกเคล้าน้ำปลา มะนาว ถั่วลิสง',
    partialClue: 'รสชาติเปรี้ยว หวาน เค็ม เผ็ดครบรส',
    contextClue: 'มักทานคู่กับไก่ย่างและข้าวเหนียว',
    noiseClue: 'เนื้อสเต็กย่างระดับมีเดียมแรร์ราดซอสพริกไทยดำ',
  },
  // 4. Travel
  {
    id: 'sc_trav_1',
    category: 'travel',
    question: 'กิจกรรมท่องเที่ยวนี้คืออะไร?',
    trueSignal: 'ดำน้ำดูปะการัง 🤿',
    publicClue: 'กิจกรรมกลางแจ้งที่ต้องสัมผัสกับธรรมชาติ',
    directClue: 'สวมหน้ากาก ท่อหายใจ และสน็อกเกิลว่ายดูฝูงปลา',
    partialClue: 'ต้องสวมเสื้อชูชีพและลอยตัวเหนือน้ำทะเล',
    contextClue: 'นิยมทำตามเกาะและอุทยานแห่งชาติทางทะเล',
    noiseClue: 'การปีนเขาน้ำแข็งและสกีหิมะในฤดูหนาว',
  },
  // 5. Everyday
  {
    id: 'sc_ev_1',
    category: 'everyday',
    question: 'สถานการณ์ในชีวิตประจำวันนี้คืออะไร?',
    trueSignal: 'การรอขึ้นรถไฟฟ้า 🚆',
    publicClue: 'กิจวัตรการเดินทางของคนเมืองในชั่วโมงเร่งด่วน',
    directClue: 'ยืนรอหลังเส้นเหลืองบนชานชาลาและแตะบัตรโดยสาร',
    partialClue: 'มีเสียงประกาศสถานีถัดไปและประตูเปิดปิด',
    contextClue: 'ผู้โดยสารหนาแน่นช่วงเช้าและเย็น',
    noiseClue: 'การนั่งตกปลาอย่างสงบบนเรือแคนูกลางทะเลสาบ',
  },
];

// Fill up to 50 scenario definitions deterministically
for (let i = SCENARIOS.length; i < 50; i++) {
  const cat: ScenarioCategory = ['location', 'object', 'food', 'travel', 'everyday'][i % 5] as ScenarioCategory;
  SCENARIOS.push({
    id: `sc_gen_${i}`,
    category: cat,
    question: `ปริศนาหมวด ${cat.toUpperCase()} ข้อที่ ${i + 1}`,
    trueSignal: `คำตอบปริศนาหมายเลข ${i + 1} 🎯`,
    publicClue: `คำใบ้สาธารณะประจำหมวด ${cat}`,
    directClue: `คำใบ้ตรงเฉพาะตัวสำหรับโจทย์ที่ ${i + 1}`,
    partialClue: `คำใบ้เสริมคุณลักษณะสำหรับโจทย์ที่ ${i + 1}`,
    contextClue: `คำใบ้บริบทแวดล้อมสำหรับโจทย์ที่ ${i + 1}`,
    noiseClue: `คำใบ้หลอก/บิดเบือนที่ไม่ตรงกับโจทย์ที่ ${i + 1}`,
  });
}

function stringToSeed(str: string): number {
  let hash = 2166136261;
  for (let i = 0; i < str.length; i++) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

// SplitMix32 deterministic PRNG
function splitMix32(state: { s: number }): number {
  state.s |= 0;
  state.s = (state.s + 0x9e3779b9) | 0;
  let t = state.s ^ (state.s >>> 16);
  t = Math.imul(t, 0x21f0aaad);
  t = t ^ (t >>> 15);
  t = Math.imul(t, 0x735a2d97);
  return ((t = t ^ (t >>> 15)) >>> 0) / 4294967296;
}

export function generateSignalHuntRound(
  seed: string | number,
  roundNumber: number,
  playerIds: string[]
): FullRoundState {
  const numericSeed = typeof seed === 'number' ? seed : stringToSeed(seed);
  const prngState = { s: (numericSeed ^ (roundNumber * 0x4f1bbcdc)) >>> 0 };

  // 1. Pick Scenario deterministically
  const scenarioIndex = Math.floor(splitMix32(prngState) * SCENARIOS.length);
  const scenario = SCENARIOS[scenarioIndex];

  // 2. Pick 1 Noise Receiver deterministically from canonical sorted players
  const sortedPlayers = [...playerIds].sort();
  const noiseIndex = Math.floor(splitMix32(prngState) * sortedPlayers.length);
  const noiseReceiverId = sortedPlayers[noiseIndex];

  // 3. Assign Private Clues
  const privateAssignments: Record<string, PlayerSecretAssignment> = {};
  const cluePool = [scenario.directClue, scenario.partialClue, scenario.contextClue];

  sortedPlayers.forEach((pid, idx) => {
    if (pid === noiseReceiverId) {
      privateAssignments[pid] = {
        playerId: pid,
        clueText: scenario.noiseClue,
        isNoiseReceiver: true,
      };
    } else {
      const clueText = cluePool[idx % cluePool.length];
      privateAssignments[pid] = {
        playerId: pid,
        clueText,
        isNoiseReceiver: false,
      };
    }
  });

  const publicState: SanitizedPublicRound = {
    roundId: `sh_r${roundNumber}_${numericSeed.toString(36)}`,
    roundNumber,
    category: scenario.category,
    question: scenario.question,
    publicClue: scenario.publicClue,
    signalDurationSec: 8,
    discussionDurationSec: 35,
    voteDurationSec: 10,
    revealDurationSec: 6,
  };

  return {
    publicState,
    trueSignal: scenario.trueSignal,
    noiseReceiverId,
    privateAssignments,
  };
}
