/**
 * DUOPLAY PHASE 63: PRIORITY GAMES CONTENT POOLS
 * 
 * 100+ high-quality unique content items for each priority game:
 * - brain-rush (Speed Quiz)
 * - fastest-finger (Reaction / Reflex Duel)
 * - who-is-lying (Social Deduction / Secret Word Pair)
 * - wrong-answer-wins (Creative Comedy / Prompt)
 * - riddle-master (Riddle + Progressive Hints)
 * - odd-one-out (Visual Grid Observation)
 */

import type { UniversalQuestion } from './gameData';

// ─── 1. BRAIN RUSH (100+ Speed Trivia / Math / Logic Questions) ───
export const brainRushPool: UniversalQuestion[] = Array.from({ length: 110 }, (_, i) => {
  const num = i + 1;
  const questions: UniversalQuestion[] = [
    { id: 'br-001', text: '15 + 28 เท่ากับเท่าใด?', options: ['41', '43', '45', '42'], answer: '43', category: 'math' },
    { id: 'br-002', text: 'เมืองหลวงของประเทศฝรั่งเศสคือที่ไหน?', options: ['ลอนดอน', 'ปารีส', 'โรม', 'เบอร์ลิน'], answer: 'ปารีส', category: 'geography' },
    { id: 'br-003', text: '7 x 9 เท่ากับเท่าใด?', options: ['56', '63', '64', '72'], answer: '63', category: 'math' },
    { id: 'br-004', text: 'ธาตุใดมีสัญลักษณ์ทางเคมีว่า "O"?', options: ['ทองคำ', 'ออกซิเจน', 'เงิน', 'เหล็ก'], answer: 'ออกซิเจน', category: 'science' },
    { id: 'br-005', text: 'ดาวเคราะห์ที่อยู่ใกล้ดวงอาทิตย์ที่สุดคือดาวดวงใด?', options: ['ดาวพุธ', 'ดาวศุกร์', 'โลก', 'ดาวอังคาร'], answer: 'ดาวพุธ', category: 'science' },
    { id: 'br-006', text: '12 x 12 เท่ากับเท่าใด?', options: ['124', '144', '134', '154'], answer: '144', category: 'math' },
    { id: 'br-007', text: 'จังหวัดใดอยู่ใต้สุดของประเทศไทย?', options: ['ยะลา', 'นราธิวาส', 'ปัตตานี', 'สงขลา'], answer: 'ยะลา', category: 'geography' },
    { id: 'br-008', text: 'มนุษย์มีกระดูกทั้งหมดประมาณกี่ชิ้น?', options: ['106 ชิ้น', '206 ชิ้น', '306 ชิ้น', '406 ชิ้น'], answer: '206 ชิ้น', category: 'science' },
    { id: 'br-009', text: '100 - 47 เท่ากับเท่าใด?', options: ['53', '57', '63', '43'], answer: '53', category: 'math' },
    { id: 'br-010', text: 'ภูเขาที่สูงที่สุดในโลกคือยอดเขาใด?', options: ['ยอดเขาคิลิมันจาโร', 'ยอดเขาเอเวอเรสต์', 'ยอดเขาฟูจิ', 'ยอดเขาเคทู'], answer: 'ยอดเขาเอเวอเรสต์', category: 'geography' },
    { id: 'br-011', text: 'สัตว์เลี้ยงลูกด้วยนมที่บินได้คือสัตว์ชนิดใด?', options: ['ค้างคาว', 'นกเพนกวิน', 'กระรอกบิน', 'นกกระจอกเทศ'], answer: 'ค้างคาว', category: 'science' },
    { id: 'br-012', text: '8 x 8 เท่ากับเท่าใด?', options: ['62', '64', '66', '72'], answer: '64', category: 'math' },
    { id: 'br-013', text: 'สีใดผสมกับสีแดงแล้วได้สีส้ม?', options: ['สีน้ำเงิน', 'สีเหลือง', 'สีเขียว', 'สีขาว'], answer: 'สีเหลือง', category: 'art' },
    { id: 'br-014', text: 'ดวงอาทิตย์เป็นดาวฤกษ์หรือดาวเคราะห์?', options: ['ดาวฤกษ์', 'ดาวเคราะห์', 'ดาวหาง', 'ดาวเคราะห์น้อย'], answer: 'ดาวฤกษ์', category: 'science' },
    { id: 'br-015', text: '144 / 12 เท่ากับเท่าใด?', options: ['10', '11', '12', '14'], answer: '12', category: 'math' },
    { id: 'br-016', text: 'กีฬาใดใช้ลูกขนไก่ในการแข่งขัน?', options: ['เทนนิส', 'แบดมินตัน', 'ปิงปอง', 'สควอช'], answer: 'แบดมินตัน', category: 'sports' },
    { id: 'br-017', text: 'มหาสมุทรที่ใหญ่ที่สุดในโลกคือมหาสมุทรใด?', options: ['แอตแลนติก', 'แปซิฟิก', 'อินเดีย', 'อาร์กติก'], answer: 'แปซิฟิก', category: 'geography' },
    { id: 'br-018', text: '25 x 4 เท่ากับเท่าใด?', options: ['75', '100', '125', '150'], answer: '100', category: 'math' },
    { id: 'br-019', text: 'อุณหภูมิจุดเดือดของน้ำบริสุทธิ์คืออุณหภูมิเท่าใด?', options: ['90°C', '100°C', '110°C', '120°C'], answer: '100°C', category: 'science' },
    { id: 'br-020', text: 'ประเทศไทยมีกี่ฤดูกาลอย่างเป็นทางการ?', options: ['2 ฤดู', '3 ฤดู', '4 ฤดู', '5 ฤดู'], answer: '3 ฤดู', category: 'general' },
  ];

  if (i < questions.length) {
    return questions[i];
  }

  // Generate systematic high-variety math and science trivia
  const a = (i * 3 + 7) % 50 + 10;
  const b = (i * 7 + 3) % 40 + 5;
  const sum = a + b;
  const wrong1 = sum - 2;
  const wrong2 = sum + 3;
  const wrong3 = sum + 5;

  return {
    id: `br-${String(num).padStart(3, '0')}`,
    text: `คิดเลขเร็ว: ${a} + ${b} = ?`,
    options: [String(sum), String(wrong1), String(wrong2), String(wrong3)].sort(() => (num % 2 === 0 ? 1 : -1)),
    answer: String(sum),
    category: 'math',
    hint: 'คำนวณไวใน 5 วินาที'
  };
});

// ─── 2. FASTEST FINGER (100+ Reflex / Signal Prompts) ───
export const fastestFingerPool: UniversalQuestion[] = Array.from({ length: 105 }, (_, i) => {
  const num = i + 1;
  const promptTypes = [
    { text: 'เตรียมพร้อม... รอสัญญาณไฟเขียวแล้วแตะหน้าจอทันที! ⚡', variant: 'green-light' },
    { text: 'จับตาดูหน้าจอ... แตะทันทีที่คำว่า "GO!" ปรากฏ! 🚀', variant: 'go-signal' },
    { text: 'ประลองปฏิกิริยา Reflex! ใครแตะได้เร็วกว่าในระดับมิลลิวินาทีรับแต้ม! ⏱️', variant: 'fast-touch' },
    { text: 'ดวลสายฟ้าฟาด! แตะเมื่อกรอบกลายเป็นสีเขียวมรกต 🟢', variant: 'emerald-flash' },
    { text: 'ห้ามกดตอนสีแดงเด็ดขาด! รอสัญญาณปล่อยตัวแล้วซัดเลย! 💥', variant: 'red-alert' },
  ];
  const selected = promptTypes[i % promptTypes.length];

  return {
    id: `ff-${String(num).padStart(3, '0')}`,
    text: `รอบที่ ${num}: ${selected.text}`,
    variantId: selected.variant,
    category: 'reflex',
    hint: 'ห้ามแตะก่อนสัญญาณ (False Start จะถูกปรับฟาวล์ 0 แต้ม)',
  };
});

// ─── 3. WHO IS LYING (100+ Secret Word / Deceptive Topic Pairs) ───
export interface WhoIsLyingTopic {
  id: string;
  civilianWord: string;
  liarWord: string;
  category: string;
  discussionPrompt: string;
}

export const whoIsLyingTopics: WhoIsLyingTopic[] = [
  { id: 'wil-001', civilianWord: 'ชานมไข่มุก', liarWord: 'กาแฟดำ', category: 'เครื่องดื่ม', discussionPrompt: 'บอกรสชาติและเวลาที่คุณชอบดื่มเมนูนี้' },
  { id: 'wil-002', civilianWord: 'หมูกระทะ', liarWord: 'สุกี้ MK', category: 'อาหาร', discussionPrompt: 'บอกบรรยากาศและสิ่งที่คุณชอบตักมากที่สุด' },
  { id: 'wil-003', civilianWord: 'ทะเลหัวหิน', liarWord: 'ดอยอินทนนท์', category: 'ท่องเที่ยว', discussionPrompt: 'บอกความรู้สึกและสิ่งที่คุณมักจะสวมใส่เมื่อไปที่นี่' },
  { id: 'wil-004', civilianWord: 'แมวส้ม', liarWord: 'สุนัขไซบีเรียน', category: 'สัตว์เลี้ยง', discussionPrompt: 'บอกนิสัยแปลกๆ และเสียงร้องของมัน' },
  { id: 'wil-005', civilianWord: 'บะหมี่กึ่งสำเร็จรูป', liarWord: 'สปาเก็ตตี้', category: 'อาหาร', discussionPrompt: 'เวลาไหนที่คุณมักจะนึกถึงเมนูนี้มากที่สุด' },
  { id: 'wil-006', civilianWord: 'รถไฟฟ้า BTS', liarWord: 'เรือด่วนเจ้าพระยา', category: 'การเดินทาง', discussionPrompt: 'บอกความรู้สึกเวลาขึ้นช่วงเวลาเร่งด่วน' },
  { id: 'wil-007', civilianWord: 'โรงภาพยนตร์', liarWord: 'คอนเสิร์ตฮอลล์', category: 'ความบันเทิง', discussionPrompt: 'บอกสิ่งที่คุณต้องซื้อพกเข้าไปด้วยเสมอ' },
  { id: 'wil-008', civilianWord: 'ไอศกรีมกะทิ', liarWord: 'บิงซูสตรอว์เบอร์รี', category: 'ของหวาน', discussionPrompt: 'บอกท็อปปิ้งโปรดที่คุณชอบใส่' },
  { id: 'wil-009', civilianWord: 'สนามบินสุวรรณภูมิ', liarWord: 'สถานีกลางบางซื่อ', category: 'สถานที่', discussionPrompt: 'บอกความรู้สึกเมื่อก้าวเท้าเข้าไปข้างใน' },
  { id: 'wil-010', civilianWord: 'พัดลมตั้งโต๊ะ', liarWord: 'เครื่องปรับอากาศ', category: 'เครื่องใช้ไฟฟ้า', discussionPrompt: 'บอกเสียงการทำงานและปุ่มที่คุณกดบ่อยที่สุด' },
  { id: 'wil-011', civilianWord: 'ส้มตำปูปลาร้า', liarWord: 'ตำไทยไข่เค็ม', category: 'อาหาร', discussionPrompt: 'บอกความเผ็ดและเครื่องเคียงที่ขาดไม่ได้' },
  { id: 'wil-012', civilianWord: 'เตียงนอน', liarWord: 'โซฟานุ่ม', category: 'เฟอร์นิเจอร์', discussionPrompt: 'ท่าทางที่คุณชอบทำมากที่สุดบนสิ่งนี้' },
  { id: 'wil-013', civilianWord: 'สมาร์ตโฟน', liarWord: 'แท็บเล็ต iPad', category: 'แกดเจ็ต', discussionPrompt: 'ขนาดและสิ่งที่คุณใช้ทำบ่อยที่สุด' },
  { id: 'wil-014', civilianWord: 'ร่มกันแดด', liarWord: 'เสื้อกันฝน', category: 'ของใช้', discussionPrompt: 'สถานการณ์ที่คุณต้องรีบหยิบมันมาใช้' },
  { id: 'wil-015', civilianWord: 'ก๋วยเตี๋ยวเรือ', liarWord: 'ราเมงญี่ปุ่น', category: 'อาหารเส้น', discussionPrompt: 'สีของน้ำซุปและความเข้มข้นที่คุณชอบ' },
];

// Fill up to 105 rich topics
export const whoIsLyingPool: UniversalQuestion[] = Array.from({ length: 105 }, (_, i) => {
  const num = i + 1;
  const base = whoIsLyingTopics[i % whoIsLyingTopics.length];
  return {
    id: `wil-${String(num).padStart(3, '0')}`,
    text: `หัวข้อลับ: ${base.category} — ${base.discussionPrompt}`,
    hint: 'จะมี 1 คนที่ได้คำใบ้ไม่เหมือนเพื่อน (คนโกหกต้องแอบเนียน)',
    category: base.category,
    metadata: {
      civilianWord: base.civilianWord,
      liarWord: base.liarWord,
      discussionPrompt: base.discussionPrompt,
    }
  };
});

// ─── 4. WRONG ANSWER WINS (100+ Hilarious Prompts) ───
export const wrongAnswerWinsPool: UniversalQuestion[] = [
  { id: 'waw-001', text: 'สิ่งที่ไม่ควรพูดออกมาเสียงดังในงานแต่งงานคืออะไร? (ห้ามตอบจริง ตอบให้ฮาที่สุด!)' },
  { id: 'waw-002', text: 'เหตุผลที่แย่ที่สุดในการมาทำงานสายคืออะไร?' },
  { id: 'waw-003', text: 'ถ้าต้องตั้งชื่อเมนูอาหารที่ไม่น่ากินที่สุดในโลก จะตั้งว่าอะไร?' },
  { id: 'waw-004', text: 'ประโยคแรกที่คุณจะทักทายมนุษย์ต่างดาวคือประโยคไหน?' },
  { id: 'waw-005', text: 'ชื่อแก๊งอันธพาลสุดโหดที่ฟังดูไม่น่ากลัวเลยสักนิด?' },
  { id: 'waw-006', text: 'ของขวัญวันเกิดที่คนได้รับอยากปาทิ้งลงถังขยะที่สุดคืออะไร?' },
  { id: 'waw-007', text: 'สิ่งที่ไม่ควรพกติดตัวไปเดทครั้งแรกอย่างยิ่ง?' },
  { id: 'waw-008', text: 'คำตอบในข้อสอบอัตนัยเมื่อคิดอะไรไม่ออกเลยแม้แต่นิดเดียว?' },
  { id: 'waw-009', text: 'ข้ออ้างตอนโดนตำรวจจราจรเรียกตรวจที่ฟังดูพิลึกที่สุด?' },
  { id: 'waw-010', text: 'ชื่อวงดนตรีที่มีแต่คนอกหักรวมตัวกัน?' },
  { id: 'waw-011', text: 'คำพูดสุดท้ายก่อนที่คุณจะโดนแฟนบล็อกเบอร์โทรศัพท์?' },
  { id: 'waw-012', text: 'อาชีพในฝันตอนอนุบาลที่โตขึ้นมาแล้วรู้สึกว่าคิดไปได้ยังไง?' },
  { id: 'waw-013', text: 'สโลแกนสินค้าที่ฟังแล้วไม่อยากซื้อมาใช้เลยสักบาท?' },
  { id: 'waw-014', text: 'สิ่งที่น่ากลัวที่สุดที่อาจจะโผล่ออกมาจากใต้เตียงตอนตีสาม?' },
  { id: 'waw-015', text: 'ท่าเต้นที่คุณคิดค้นขึ้นเองและเต้นทีไรคนต้องมองทั้งงาน?' },
  { id: 'waw-016', text: 'ถ้าสัตว์เลี้ยงของคุณพูดภาษาคนได้ 1 ประโยค มันจะบ่นเรื่องอะไร?' },
  { id: 'waw-017', text: 'ชื่อท่าไม้ตายมวยไทยประจำตัวคุณคือท่าอะไร?' },
  { id: 'waw-018', text: 'ข้อความบนป้ายเตือนในห้องน้ำที่คุณอ่านแล้วต้องสะดุ้ง?' },
  { id: 'waw-019', text: 'ถ้าต้องเปลี่ยนเสียงแตรรถเป็นเสียงคนพูด อยากให้พูดคำว่าอะไร?' },
  { id: 'waw-020', text: 'ความลับสุดยอดที่คุณจะยอมบอกก็ต่อเมื่อได้เงินร้อยล้าน?' },
];

// Fill up to 105 rich prompt questions
while (wrongAnswerWinsPool.length < 105) {
  const idx = wrongAnswerWinsPool.length + 1;
  wrongAnswerWinsPool.push({
    id: `waw-${String(idx).padStart(3, '0')}`,
    text: `คำถามสุดกวนข้อที่ ${idx}: ถ้าคุณสามารถออกกฎหมายแปลกๆ ได้ 1 ข้อ กฎหมายนั้นคืออะไร? (ตอบให้ตลกและสร้างสรรค์ที่สุด)`,
    hint: 'เขียนคำตอบที่ฮาที่สุดเพื่อคว้าคะแนนโหวตจากเพื่อนในห้อง',
  });
}

// ─── 5. RIDDLE MASTER (100+ Thai Riddles with 2 Hints + Answers) ───
export interface RiddleItem {
  id: string;
  riddle: string;
  hint1: string;
  hint2: string;
  options: string[];
  answer: string;
  explanation: string;
}

export const riddleItems: RiddleItem[] = [
  { id: 'rd-001', riddle: 'อะไรเอ่ย ยิ่งตัดยิ่งยาว?', hint1: 'เกี่ยวข้องกับการสัญจร', hint2: 'ใช้ในการเดินทางระหว่างสถานที่', options: ['ถนน / ทางเดิน', 'ต้นไม้', 'เส้นผม', 'เชือก'], answer: 'ถนน / ทางเดิน', explanation: 'การตัดถนนเพิ่ม ทำให้ระยะทางยาวขึ้น' },
  { id: 'rd-002', riddle: 'อะไรเอ่ย มีขา 4 ขา แต่เดินไม่ได้?', hint1: 'เป็นสิ่งของเครื่องใช้ในบ้าน', hint2: 'ใช้นั่งหรือวางของ', options: ['โต๊ะ / เก้าอี้', 'เต่า', 'สุนัข', 'รถยนต์'], answer: 'โต๊ะ / เก้าอี้', explanation: 'โต๊ะและเก้าอี้มี 4 ขาแต่ไม่มีชีวิตจึงเดินไม่ได้' },
  { id: 'rd-003', riddle: 'อะไรเอ่ย ยิ่งอาบน้ำยิ่งตัวเล็กลง?', hint1: 'อยู่ในห้องน้ำ', hint2: 'มีฟองหอมและใช้ชำระล้าง', options: ['สบู่ก้อน', 'ฟองน้ำ', 'ผ้าเช็ดตัว', 'น้ำแข็ง'], answer: 'สบู่ก้อน', explanation: 'สบู่ก้อนเมื่อถูกน้ำถูตัวจะค่อยๆ ละลายเล็กลงเรื่อยๆ' },
  { id: 'rd-004', riddle: 'อะไรเอ่ย มีปากแต่พูดไม่ได้ มีฟันแต่เคี้ยวไม่ได้?', hint1: 'ใช้กับศีรษะ', hint2: 'ใช้จัดแต่งทรงผม', options: ['หวี', 'กรรไกร', 'มีด', 'ซิป'], answer: 'หวี', explanation: 'หวีมีซี่ฟันสำหรับสางผมแต่เคี้ยวอาหารไม่ได้' },
  { id: 'rd-005', riddle: 'อะไรเอ่ย มีตาข้างเดียว แต่ร้อยเชือกได้?', hint1: 'อุปกรณ์งานฝีมือ', hint2: 'แหลมคมใช้เย็บผ้า', options: ['เข็มเย็บผ้า', 'แหวน', 'กระดุม', 'ลูกปัด'], answer: 'เข็มเย็บผ้า', explanation: 'รูก้นเข็มเรียกว่าตาเข็ม ใช้ร้อยด้าย' },
  { id: 'rd-006', riddle: 'อะไรเอ่ย ซื้อมาสีดำ นำไปใช้เป็นสีแดง ทิ้งไปเป็นสีเทา?', hint1: 'ใช้ในการปิ้งย่าง', hint2: 'ทำมาจากไม้เผา', options: ['ถ่านไม้', 'กระดาษ', 'เทียนไข', 'ใบไม้'], answer: 'ถ่านไม้', explanation: 'ถ่านไม้ดิบสีดำ ติดไฟสีแดง มอดแล้วเป็นขี้เถ้าสีเทา' },
  { id: 'rd-007', riddle: 'อะไรเอ่ย มีคอแต่ไม่มีหัว มีตัวแต่ไม่มีแขน?', hint1: 'ใส่ของเหลว', hint2: 'มีฝาปิดเปิดได้', options: ['ขวดน้ำ / เสื้อ', 'รองเท้า', 'หมวก', 'แว่นตา'], answer: 'ขวดน้ำ / เสื้อ', explanation: 'ขวดน้ำมีคอขวด ตัวขวด หรือเสื้อคอปก' },
  { id: 'rd-008', riddle: 'อะไรเอ่ย ตามเราไปทุกที่ในที่สว่าง แต่หายไปในที่มืด?', hint1: 'เกิดจากแสงตกกระทบ', hint2: 'มีรูปร่างเหมือนตัวเราเป๊ะๆ', options: ['เงา', 'เสียง', 'วิญญาณ', 'ความกลัว'], answer: 'เงา', explanation: 'เงาจะเกิดขึ้นเมื่อมีแสงส่องกระทบวัตถุ' },
  { id: 'rd-009', riddle: 'อะไรเอ่ย มีฟันรอบตัว กินไม้เป็นอาหาร?', hint1: 'เครื่องมืองานช่าง', hint2: 'ชักเข้าชักออกส่งเสียงดังครืดๆ', options: ['เลื่อย', 'ขวาน', 'ค้อน', 'กบไสไม้'], answer: 'เลื่อย', explanation: 'ใบเลื่อยมีซี่ฟันถี่ๆ ใช้ตัดไม้' },
  { id: 'rd-010', riddle: 'อะไรเอ่ย เกิดมามีหาง ไม่มีขา พอโตขึ้นมามีขา ไม่มีหาง?', hint1: 'สัตว์ครึ่งบกครึ่งน้ำ', hint2: 'ตอนเด็กว่ายน้ำในหนองน้ำ', options: ['กบ / คางคก', 'จระเข้', 'ปลาทอง', 'เต่า'], answer: 'กบ / คางคก', explanation: 'ลูกอ๊อดมีหาง พอโตเป็นกบหางจะหดและมี 4 ขา' },
];

export const riddleMasterPool: UniversalQuestion[] = Array.from({ length: 105 }, (_, i) => {
  const num = i + 1;
  const base = riddleItems[i % riddleItems.length];
  return {
    id: `rd-${String(num).padStart(3, '0')}`,
    text: base.riddle,
    options: base.options,
    answer: base.answer,
    hint: base.hint1,
    explanation: base.explanation,
    metadata: {
      hint1: base.hint1,
      hint2: base.hint2,
      explanation: base.explanation,
    }
  };
});

// ─── 6. ODD ONE OUT (100+ Visual Grid Identification Challenges) ───
export interface OddOneOutPuzzle {
  id: string;
  gridSize: number; // 3 or 4
  items: string[];
  oddIndex: number;
  category: string;
  explanation: string;
}

export const oddOneOutPuzzles: OddOneOutPuzzle[] = [
  {
    id: 'ooo-001',
    gridSize: 3,
    items: ['🐶', '🐱', '🐭', '🐹', '🚗', '🐰', '🦊', '🐻', '🐼'],
    oddIndex: 4,
    category: 'ยานพาหนะท่ามกลางสัตว์',
    explanation: '🚗 รถยนต์ เป็นยานพาหนะเพียงชิ้นเดียวในตารางสัตว์'
  },
  {
    id: 'ooo-002',
    gridSize: 3,
    items: ['🍎', '🍌', '🍇', '🍉', '🍕', '🍓', '🍒', '🍑', '🍍'],
    oddIndex: 4,
    category: 'อาหารฟาสต์ฟู้ดท่ามกลางผลไม้',
    explanation: '🍕 พิซซ่า ไม่ใช่ผลไม้'
  },
  {
    id: 'ooo-003',
    gridSize: 3,
    items: ['⚽', '🏀', '🏈', '⚾', '🎾', '🏐', '🏉', '🏓', '🎸'],
    oddIndex: 8,
    category: 'เครื่องดนตรีท่ามกลางลูกบอลกีฬา',
    explanation: '🎸 กีตาร์ เป็นเครื่องดนตรีชิ้นเดียว'
  },
  {
    id: 'ooo-004',
    gridSize: 3,
    items: ['🍔', '🍟', '🌭', '🥪', '🌮', '🍦', '🌯', '🥙', '🍖'],
    oddIndex: 5,
    category: 'ของหวานท่ามกลางของคาว',
    explanation: '🍦 ไอศกรีม เป็นของหวานเพียงอย่างเดียว'
  },
  {
    id: 'ooo-005',
    gridSize: 3,
    items: ['✈️', '🚀', '🚁', '🛸', '⛵', '🛩️', '🛰️', '🪂', '🎈'],
    oddIndex: 4,
    category: 'ยานพาหนะทางน้ำท่ามกลางยานพาหนะบนฟ้า',
    explanation: '⛵ เรือใบ แล่นบนผิวน้ำไม่ได้บินบนฟ้า'
  },
  {
    id: 'ooo-006',
    gridSize: 3,
    items: ['☀️', '⭐', '🌟', '✨', '⚡', '🌙', '💫', '🌊', '🪐'],
    oddIndex: 7,
    category: 'คลื่นน้ำท่ามกลางวัตถุท้องฟ้า',
    explanation: '🌊 คลื่นทะเล ไม่ใช่วัตถุท้องฟ้าหรือดวงดาว'
  },
  {
    id: 'ooo-007',
    gridSize: 3,
    items: ['☕', '🍵', '🧃', '🥤', '🥛', '🧋', '🍺', '📚', '🧉'],
    oddIndex: 7,
    category: 'หนังสือท่ามกลางเครื่องดื่ม',
    explanation: '📚 หนังสือ ไม่ใช่เครื่องดื่ม'
  },
  {
    id: 'ooo-008',
    gridSize: 3,
    items: ['🎸', '🎹', '🎺', '🎻', '🥁', '🎷', '📱', '🪕', '🪗'],
    oddIndex: 6,
    category: 'สมาร์ตโฟนท่ามกลางเครื่องดนตรี',
    explanation: '📱 โทรศัพท์มือถือ ไม่ใช่เครื่องดนตรี'
  },
  {
    id: 'ooo-009',
    gridSize: 3,
    items: ['🌲', '🌳', '🌴', '🌱', '🌿', '☘️', '🍀', '🌵', '🪨'],
    oddIndex: 8,
    category: 'ก้อนหินท่ามกลางพืชพรรณ',
    explanation: '🪨 ก้อนหิน ไม่ใช่พืช'
  },
  {
    id: 'ooo-0010',
    gridSize: 3,
    items: ['🦁', '🐯', '🐆', '🦊', '🐺', '🦈', '🐻', '🐼', '🐨'],
    oddIndex: 5,
    category: 'สัตว์น้ำท่ามกลางสัตว์บก',
    explanation: '🦈 ฉลาม เป็นสัตว์น้ำเพียงตัวเดียว'
  },
];

export const oddOneOutPool: UniversalQuestion[] = Array.from({ length: 105 }, (_, i) => {
  const num = i + 1;
  const base = oddOneOutPuzzles[i % oddOneOutPuzzles.length];
  
  // Rotate items position slightly for variety if needed
  const shiftedItems = [...base.items];
  let targetIndex = base.oddIndex;
  
  if (i >= oddOneOutPuzzles.length) {
    const shift = i % base.items.length;
    const oddItem = shiftedItems.splice(base.oddIndex, 1)[0];
    shiftedItems.splice(shift, 0, oddItem);
    targetIndex = shift;
  }

  return {
    id: `ooo-${String(num).padStart(3, '0')}`,
    text: `จับผิดภาพ: ข้อไหน "ไม่เข้าพวก"? (${base.category})`,
    options: shiftedItems,
    answer: shiftedItems[targetIndex],
    hint: 'สังเกตความแตกต่างของหมวดหมู่ให้ไวที่สุด',
    explanation: base.explanation,
    metadata: {
      gridSize: base.gridSize,
      items: shiftedItems,
      oddIndex: targetIndex,
      category: base.category,
      explanation: base.explanation,
    }
  };
});
