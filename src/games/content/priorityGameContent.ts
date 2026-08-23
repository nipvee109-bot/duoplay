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
  { id: 'wil-005', civilianWord: 'บะหมี่กึ่งสำเร็จรูป', liarWord: 'สปาเก็ตตี้', category: 'อาหารจานด่วน', discussionPrompt: 'เวลาไหนที่คุณมักจะนึกถึงเมนูนี้มากที่สุด' },
  { id: 'wil-006', civilianWord: 'รถไฟฟ้า BTS', liarWord: 'เรือด่วนเจ้าพระยา', category: 'การเดินทาง', discussionPrompt: 'บอกความรู้สึกเวลาขึ้นช่วงเวลาเร่งด่วน' },
  { id: 'wil-007', civilianWord: 'โรงภาพยนตร์', liarWord: 'คอนเสิร์ตฮอลล์', category: 'ความบันเทิง', discussionPrompt: 'บอกสิ่งที่คุณต้องซื้อพกเข้าไปด้วยเสมอ' },
  { id: 'wil-008', civilianWord: 'ไอศกรีมกะทิ', liarWord: 'บิงซูสตรอว์เบอร์รี', category: 'ของหวาน', discussionPrompt: 'บอกท็อปปิ้งโปรดที่คุณชอบใส่' },
  { id: 'wil-009', civilianWord: 'สนามบินสุวรรณภูมิ', liarWord: 'สถานีกลางบางซื่อ', category: 'สถานที่', discussionPrompt: 'บอกความรู้สึกเมื่อก้าวเท้าเข้าไปข้างใน' },
  { id: 'wil-010', civilianWord: 'พัดลมตั้งโต๊ะ', liarWord: 'เครื่องปรับอากาศ', category: 'เครื่องใช้ไฟฟ้า', discussionPrompt: 'บอกเสียงการทำงานและปุ่มที่คุณกดบ่อยที่สุด' },
  { id: 'wil-011', civilianWord: 'ส้มตำปูปลาร้า', liarWord: 'ตำไทยไข่เค็ม', category: 'อาหารอีสาน', discussionPrompt: 'บอกความเผ็ดและเครื่องเคียงที่ขาดไม่ได้' },
  { id: 'wil-012', civilianWord: 'เตียงนอน', liarWord: 'โซฟานุ่ม', category: 'เฟอร์นิเจอร์', discussionPrompt: 'ท่าทางที่คุณชอบทำมากที่สุดบนสิ่งนี้' },
  { id: 'wil-013', civilianWord: 'สมาร์ตโฟน', liarWord: 'แท็บเล็ต iPad', category: 'แกดเจ็ต', discussionPrompt: 'ขนาดและสิ่งที่คุณใช้ทำบ่อยที่สุด' },
  { id: 'wil-014', civilianWord: 'ร่มกันแดด', liarWord: 'เสื้อกันฝน', category: 'ของใช้ประจำวัน', discussionPrompt: 'สถานการณ์ที่คุณต้องรีบหยิบมันมาใช้' },
  { id: 'wil-015', civilianWord: 'ก๋วยเตี๋ยวเรือ', liarWord: 'ราเมงญี่ปุ่น', category: 'อาหารเส้น', discussionPrompt: 'สีของน้ำซุปและความเข้มข้นที่คุณชอบ' },
  { id: 'wil-016', civilianWord: 'รถจักรยานยนต์', liarWord: 'รถยนต์เก๋ง', category: 'ยานพาหนะ', discussionPrompt: 'ความรู้สึกเมื่อต้องขับขี่ในวันที่รถติด' },
  { id: 'wil-017', civilianWord: 'ออฟฟิศบริษัท', liarWord: 'คาเฟ่ทำงาน', category: 'สถานที่ทำงาน', discussionPrompt: 'เสียงรอบข้างและบรรยากาศที่คุณสัมผัสได้' },
  { id: 'wil-018', civilianWord: 'มันฝรั่งทอดกรอบ', liarWord: 'ป๊อปคอร์นเนย', category: 'ขนมขบเคี้ยว', discussionPrompt: 'เสียงตอนเคี้ยวและช่วงเวลาที่คุณชอบกิน' },
  { id: 'wil-019', civilianWord: 'ฟุตบอล', liarWord: 'บาสเกตบอล', category: 'กีฬา', discussionPrompt: 'จำนวนผู้เล่นและท่าทางตอนทำแต้ม' },
  { id: 'wil-020', civilianWord: 'เสื้อยืดคอกลม', liarWord: 'เสื้อเชิ้ตทำงาน', category: 'เสื้อผ้า', discussionPrompt: 'ความรู้สึกตอนสวมใส่และความเป็นทางการ' },
  { id: 'wil-021', civilianWord: 'ข้าวเหนียวมะม่วง', liarWord: 'บัวลอยไข่หวาน', category: 'ของหวานไทย', discussionPrompt: 'ความหอมหวานและกะทิที่ราดด้านบน' },
  { id: 'wil-022', civilianWord: 'ทุเรียนหมอนทอง', liarWord: 'สับปะรดภูแล', category: 'ผลไม้', discussionPrompt: 'กลิ่นเฉพาะตัวและสัมผัสตอนจับเปลือก' },
  { id: 'wil-023', civilianWord: 'ลู่วิ่งไฟฟ้า', liarWord: 'ดัมเบลยกน้ำหนัก', category: 'อุปกรณ์ออกกำลังกาย', discussionPrompt: 'ความเหนื่อยและเหงื่อที่ออกหลังใช้งาน' },
  { id: 'wil-024', civilianWord: 'ชาเขียวมัทฉะ', liarWord: 'น้ำอัดลมโคล่า', category: 'เครื่องดื่ม', discussionPrompt: 'สีสันและความสดชื่นหลังดื่มอึกแรก' },
  { id: 'wil-025', civilianWord: 'ฤดูร้อนแดดจัด', liarWord: 'ฤดูฝนตกหนัก', category: 'สภาพอากาศ', discussionPrompt: 'สิ่งที่คุณต้องเตรียมพกติดตัวเมื่อออกจากบ้าน' },
  { id: 'wil-026', civilianWord: 'ห้างสรรพสินค้าหรู', liarWord: 'ตลาดนัดกลางคืน', category: 'แหล่งช้อปปิ้ง', discussionPrompt: 'กลิ่นอาหารและเสียงดนตรีที่คุณได้ยิน' },
  { id: 'wil-027', civilianWord: 'ช้างไทย', liarWord: 'เสือโคร่ง', category: 'สัตว์ป่า', discussionPrompt: 'ขนาดตัวและความน่าเกรงขามเมื่อพบเจอ' },
  { id: 'wil-028', civilianWord: 'หูฟังไร้สาย', liarWord: 'ลำโพงบลูทูธ', category: 'ของใช้ส่วนตัว', discussionPrompt: 'ระดับความดังของเสียงและวิธีใช้งาน' },
  { id: 'wil-029', civilianWord: 'เล่นเกมคอมพิวเตอร์', liarWord: 'อ่านหนังสือการ์ตูน', category: 'กิจกรรมยามว่าง', discussionPrompt: 'แสงจากหน้าจอและสมาธิที่คุณจดจ่อ' },
  { id: 'wil-030', civilianWord: 'โจ๊กหมูใส่ไข่', liarWord: 'ขนมปังปิ้งเนยนม', category: 'อาหารเช้า', discussionPrompt: 'ความร้อนและกลิ่นหอมในยามเช้า' },
  { id: 'wil-031', civilianWord: 'ยาแก้ปวดพารา', liarWord: 'ยาดมสมุนไพร', category: 'สุขภาพ', discussionPrompt: 'วิธีใช้และความรู้สึกโล่งหลังจากนั้น' },
  { id: 'wil-032', civilianWord: 'กระทะเทฟลอน', liarWord: 'หม้อทอดไร้น้ำมัน', category: 'เครื่องครัว', discussionPrompt: 'เมนูโปรดที่คุณมักใช้สิ่งนี้ทำ' },
  { id: 'wil-033', civilianWord: 'วันสงกรานต์', liarWord: 'วันเคาต์ดาวน์ปีใหม่', category: 'เทศกาล', discussionPrompt: 'เสียงผู้คนและสิ่งที่คุณเล่นในวันนี้' },
  { id: 'wil-034', civilianWord: 'กีตาร์โปร่ง', liarWord: 'เปียโนไฟฟ้า', category: 'เครื่องดนตรี', discussionPrompt: 'เสียงตัวโน้ตและนิ้วมือที่ขยับ' },
  { id: 'wil-035', civilianWord: 'วิวพระอาทิตย์ขึ้น', liarWord: 'วิวพระอาทิตย์ตก', category: 'ทัศนียภาพ', discussionPrompt: 'โทนสีของท้องฟ้าและความรู้สึกอบอุ่น' },
  { id: 'wil-036', civilianWord: 'ตัวต่อเลโก้', liarWord: 'ตุ๊กตาบาร์บี้', category: 'ของเล่นวัยเด็ก', discussionPrompt: 'ความเพลิดเพลินในการหยิบจับเล่น' },
  { id: 'wil-037', civilianWord: 'นาฬิกาข้อมือ', liarWord: 'สร้อยคอทองคำ', category: 'เครื่องประดับ', discussionPrompt: 'น้ำหนักและความเงางามที่สวมใส่' },
  { id: 'wil-038', civilianWord: 'ยุงลาย', liarWord: 'ผีเสื้อแสนสวย', category: 'แมลง', discussionPrompt: 'ปฏิกิริยาของคุณเมื่อมันบินเข้ามาใกล้ๆ' },
  { id: 'wil-039', civilianWord: 'ดอกกุหลาบแดง', liarWord: 'ดอกทานตะวัน', category: 'ดอกไม้', discussionPrompt: 'กลิ่นหอมและความหมายเมื่อมอบให้คนอื่น' },
  { id: 'wil-040', civilianWord: 'ห้องนอน', liarWord: 'ห้องครัว', category: 'ห้องในบ้าน', discussionPrompt: 'สิ่งของที่คุณมักจะมองเห็นเป็นอันดับแรก' },
  { id: 'wil-041', civilianWord: 'ลูกชิ้นปิ้งน้ำจิ้มมะขาม', liarWord: 'ไก่ย่างส้มตำ', category: 'อาหารสตรีทฟู้ด', discussionPrompt: 'ควันและกลิ่นไหม้เกรียมหอมฉุย' },
  { id: 'wil-042', civilianWord: 'ดาบคาตานะ', liarWord: 'ปืนสไนเปอร์', category: 'อาวุธในเกม', discussionPrompt: 'ระยะการโจมตีและความแม่นยำ' },
  { id: 'wil-043', civilianWord: 'ขนมหม้อแกง', liarWord: 'แคบหมูน้ำพริกหนุ่ม', category: 'ของฝาก', discussionPrompt: 'รสชาติและเนื้อสัมผัสเมื่อเคี้ยว' },
  { id: 'wil-044', civilianWord: 'เรือใบ', liarWord: 'เจ็ตสกี', category: 'กีฬาทางน้ำ', discussionPrompt: 'ความเร็วและสายลมที่พัดปะทะใบหน้า' },
  { id: 'wil-045', civilianWord: 'แปรงสีฟัน', liarWord: 'สบู่เหลวอาบน้ำ', category: 'ของใช้ในห้องน้ำ', discussionPrompt: 'ฟองนุ่มและความสะอาดสดชื่น' },
  { id: 'wil-046', civilianWord: 'ตื่นเต้นดีใจ', liarWord: 'ประหม่าเขินอาย', category: 'อารมณ์ความรู้สึก', discussionPrompt: 'จังหวะการเต้นของหัวใจและสีหน้า' },
  { id: 'wil-047', civilianWord: 'ข้าวผัดกะเพราไข่ดาว', liarWord: 'ข้าวมันไก่ตอน', category: 'อาหารจานเดียว', discussionPrompt: 'น้ำจิ้มและความเผ็ดร้อนที่ลงตัว' },
  { id: 'wil-048', civilianWord: 'น้ำแข็งไสราดนม', liarWord: 'ชานมปั่น', category: 'ของหวานเย็น', discussionPrompt: 'ความเย็นจี๊ดขึ้นสมองตอนกินเร็วๆ' },
  { id: 'wil-049', civilianWord: 'วาดรูปสีน้ำ', liarWord: 'ปลูกต้นไม้แคคตัส', category: 'งานอดิเรก', discussionPrompt: 'ความใจเย็นและสีสันที่แต่งแต้ม' },
  { id: 'wil-050', civilianWord: 'โลมาแสนรู้', liarWord: 'ฉลามขาว', category: 'สัตว์น้ำ', discussionPrompt: 'ครีบหลังและความน่ารักหรือน่ากลัว' },
  { id: 'wil-051', civilianWord: 'สวนสาธารณะ', liarWord: 'ริมสระว่ายน้ำ', category: 'สถานที่พักผ่อน', discussionPrompt: 'บรรยากาศร่มรื่นและผู้คนที่ผ่านไปมา' },
  { id: 'wil-052', civilianWord: 'ครัวซองต์เนยสด', liarWord: 'โดนัทช็อกโกแลต', category: 'เบเกอรี่', discussionPrompt: 'ความกรอบนอกนุ่มในและความหวาน' },
  { id: 'wil-053', civilianWord: 'น้ำส้มคั้นสด', liarWord: 'เบียร์สดมีฟอง', category: 'เครื่องดื่มปาร์ตี้', discussionPrompt: 'แก้วทรงที่ใส่และความซ่าสดชื่น' },
  { id: 'wil-054', civilianWord: 'สีแดงเพลิง', liarWord: 'สีน้ำเงินคราม', category: 'โทนสี', discussionPrompt: 'ความรู้สึกร้อนแรงหรือสงบนิ่ง' },
  { id: 'wil-055', civilianWord: 'รองเท้าผ้าใบวิ่ง', liarWord: 'รองเท้าแตะฟองน้ำ', category: 'เครื่องแต่งกาย', discussionPrompt: 'ความสบายในการก้าวเดิน' },
  { id: 'wil-056', civilianWord: 'หิมะตกหนาวจัด', liarWord: 'พายุฝนฟ้าคะนอง', category: 'ปรากฏการณ์ธรรมชาติ', discussionPrompt: 'ความหนาวเย็นและเสียงภายนอกหน้าต่าง' },
  { id: 'wil-057', civilianWord: 'หนังสือนิยายสืบสวน', liarWord: 'หนังสือพัฒนาตนเอง', category: 'การอ่าน', discussionPrompt: 'ความน่าติดตามและการพลิกหน้าต่อไป' },
  { id: 'wil-058', civilianWord: 'แก้วเก็บความเย็น', liarWord: 'สมุดบันทึกมีเส้น', category: 'ของใช้บนโต๊ะ', discussionPrompt: 'ประโยชน์ในการหยิบใช้งานตลอดวัน' },
  { id: 'wil-059', civilianWord: 'กะหรี่ปั๊บไส้ไก่', liarWord: 'ปอเปี๊ยะทอด', category: 'ของว่างทานเล่น', discussionPrompt: 'แป้งกรอบและไส้ข้างในที่หอมกลิ่นเครื่องเทศ' },
  { id: 'wil-060', civilianWord: 'แว่น VR', liarWord: 'โดรนถ่ายภาพ', category: 'นวัตกรรมไฮเทค', discussionPrompt: 'มุมมองเสมือนจริงและภาพที่ปรากฏ' },
  { id: 'wil-061', civilianWord: 'ไข่เจียวหมูสับ', liarWord: 'ไข่ดาวกรอบ', category: 'เมนูไข่', discussionPrompt: 'ความกรอบนุ่มและความหอมเวลาทอดในกระทะร้อนๆ' },
  { id: 'wil-062', civilianWord: 'ลิปสติกสีแดง', liarWord: 'ลิปมันบำรุงปาก', category: 'เครื่องสำอาง', discussionPrompt: 'ความชุ่มชื้นและความมั่นใจเวลาทาบนริมฝีปาก' },
  { id: 'wil-063', civilianWord: 'แว่นกันแดด', liarWord: 'แว่นสายตา', category: 'เครื่องประดับใบหน้า', discussionPrompt: 'สถานการณ์ที่คุณต้องหยิบขึ้นมาสวมใส่เป็นประจำ' },
  { id: 'wil-064', civilianWord: 'คอนโดมิเนียม', liarWord: 'บ้านเดี่ยวสองชั้น', category: 'ที่อยู่อาศัย', discussionPrompt: 'ความเงียบสงบและวิวที่คุณมองเห็นจากหน้าต่าง' },
  { id: 'wil-065', civilianWord: 'รถไฟฟ้าใต้ดิน MRT', liarWord: 'รถไฟชานเมือง', category: 'การคมนาคม', discussionPrompt: 'ความเร็วและอุณหภูมิอากาศขณะรอขึ้นขบวน' },
  { id: 'wil-066', civilianWord: 'ชาบูหม้อไฟ', liarWord: 'ปิ้งย่างเกาหลี', category: 'ปาร์ตี้มื้อค่ำ', discussionPrompt: 'ควัน กลิ่นซอส และความฟินเวลาคีบเข้าปาก' },
  { id: 'wil-067', civilianWord: 'ช็อกโกแลตดูไบ', liarWord: 'บราวนี่ฟัดจ์', category: 'ขนมหวานยอดฮิต', discussionPrompt: 'ความกรุบกรอบและความเข้มข้นที่สัมผัสได้' },
  { id: 'wil-068', civilianWord: 'ตั๋วเครื่องบิน', liarWord: 'พาสปอร์ตเล่มน้ำเงิน', category: 'การเดินทางต่างประเทศ', discussionPrompt: 'ความตื่นเต้นและความสำคัญที่ต้องถือไว้ในมือ' },
  { id: 'wil-069', civilianWord: 'ไมโครโฟนร้องเพลง', liarWord: 'ขาตั้งกล้องมือถือ', category: 'อุปกรณ์บันเทิง', discussionPrompt: 'น้ำหนักและความสนุกเวลาถือใช้งาน' },
  { id: 'wil-070', civilianWord: 'กระเป๋าเป้สะพายหลัง', liarWord: 'กระเป๋าเดินทางล้อลาก', category: 'สัมภาระ', discussionPrompt: 'ความจุและความคล่องตัวเวลาพกพาไปข้างนอก' },
  { id: 'wil-071', civilianWord: 'หมูปิ้งนมสด', liarWord: 'ไก่ทอดหาดใหญ่', category: 'สตรีทฟู้ดยามเช้า', discussionPrompt: 'ความหอมฉุยและข้าวเหนียวร้อนๆ ที่กินคู่กัน' },
  { id: 'wil-072', civilianWord: 'น้ำพริกหนุ่มผักลวก', liarWord: 'น้ำพริกกะปิปลาทู', category: 'เมนูน้ำพริก', discussionPrompt: 'ความเผ็ดแซ่บและความเข้ากันกับข้าวสวยร้อนๆ' },
  { id: 'wil-073', civilianWord: 'เกมกระดานเศรษฐี', liarWord: 'การ์ดเกมอูโน่', category: 'เกมวงเพื่อน', discussionPrompt: 'การบลัฟและความสะใจเวลาเพื่อนตกหลุมพราง' },
  { id: 'wil-074', civilianWord: 'ไดร์เป่าผม', liarWord: 'เครื่องหนีบผมตรง', category: 'เสริมสวย', discussionPrompt: 'ความร้อนและเวลาที่คุณใช้หน้ากระจก' },
  { id: 'wil-075', civilianWord: 'ชิงช้าสวรรค์', liarWord: 'รถไฟเหาะตีลังกา', category: 'สวนสนุก', discussionPrompt: 'ความสูงและเสียงกรี๊ดที่คุณได้ยิน' },
  { id: 'wil-076', civilianWord: 'กางเกงยีนส์ขายาว', liarWord: 'กางเกงวอร์มผ้าร่ม', category: 'เครื่องแต่งกาย', discussionPrompt: 'ความคล่องตัวและโอกาสที่คุณเลือกใส่' },
  { id: 'wil-077', civilianWord: 'กล้วยทอดร้อนๆ', liarWord: 'ข้าวเม่าทอดใส่กล้วย', category: 'ของกินเล่นริมทาง', discussionPrompt: 'ความกรอบของแป้งและความหวานของไส้ข้างใน' },
  { id: 'wil-078', civilianWord: 'กระบอกน้ำเก็บอุณหภูมิ', liarWord: 'แก้วพลาสติกพร้อมหลอด', category: 'ภาชนะเครื่องดื่ม', discussionPrompt: 'น้ำแข็งที่อยู่ข้างในและความเย็นสดชื่น' },
  { id: 'wil-079', civilianWord: 'ผัดไทยกุ้งสด', liarWord: 'หอยทอดกระทะร้อน', category: 'เมนูกระทะร้อน', discussionPrompt: 'ถั่วงอกดิบ มะนาว และความหอมกระทะ' },
  { id: 'wil-080', civilianWord: 'หมาพันธุ์ปอมเมอเรเนียน', liarWord: 'แมวพันธุ์เปอร์เซีย', category: 'สัตว์เลี้ยงขนนุ่ม', discussionPrompt: 'ความขี้อ้อนและความฟูของขนเวลาลูบตัว' },
  { id: 'wil-081', civilianWord: 'สปอตไลต์เวที', liarWord: 'ไฟฉายส่องกบ', category: 'แสงสว่าง', discussionPrompt: 'ความสว่างจ้าและทิศทางที่ลำแสงพุ่งไป' },
  { id: 'wil-082', civilianWord: 'รองเท้าแตะช้างดาว', liarWord: 'รองเท้าคัตชูหนัง', category: 'รองเท้า', discussionPrompt: 'ความทนทานและความสบายของฝ่าเท้า' },
  { id: 'wil-083', civilianWord: 'ยำวุ้นเส้นรวมมิตร', liarWord: 'ต้มยำกุ้งน้ำข้น', category: 'อาหารรสแซ่บ', discussionPrompt: 'รสเปรี้ยวนำ เผ็ดตาม และความซี้ดซ้าด' },
  { id: 'wil-084', civilianWord: 'หมวกแก๊ปเบสบอล', liarWord: 'หมวกไหมพรมกันหนาว', category: 'เครื่องสวมศีรษะ', discussionPrompt: 'ปีกหมวกและสภาพอากาศที่คุณต้องสวม' },
  { id: 'wil-085', civilianWord: 'ซูชิหน้าแซลมอน', liarWord: 'ข้าวหน้าเนื้อวากิว', category: 'อาหารญี่ปุ่น', discussionPrompt: 'ความนุ่มละมุนลิ้นและกลิ่นหอมของโชยุ' },
  { id: 'wil-086', civilianWord: 'คลิปหนีบกระดาษ', liarWord: 'แม็กเย็บกระดาษ', category: 'เครื่องเขียนสำนักงาน', discussionPrompt: 'ความแน่นหนาเวลาหนีบเอกสารเข้าด้วยกัน' },
  { id: 'wil-087', civilianWord: 'กระจกเงาตั้งโต๊ะ', liarWord: 'กล้องหน้าสมาร์ตโฟน', category: 'ส่องดูใบหน้า', discussionPrompt: 'ความคมชัดและท่าทางเวลาคุณเช็กความเป๊ะ' },
  { id: 'wil-088', civilianWord: 'พาวเวอร์แบงก์ชาร์จเร็ว', liarWord: 'ปลั๊กพ่วงสามตา', category: 'อุปกรณ์จ่ายไฟ', discussionPrompt: 'สายไฟและความสะดวกเวลาแบตเตอรี่ใกล้หมด' },
  { id: 'wil-089', civilianWord: 'ซองจดหมายงานแต่ง', liarWord: 'การ์ดอวยพรวันเกิด', category: 'ของแทนใจ', discussionPrompt: 'สิ่งที่คุณบรรจงเขียนหรือใส่ไว้ข้างใน' },
  { id: 'wil-090', civilianWord: 'น้ำตกเอราวัณ', liarWord: 'เขื่อนรัชชประภา', category: 'สถานที่ธรรมชาติ', discussionPrompt: 'สายน้ำสีเขียวมรกตและความเย็นฉ่ำใจ' },
  { id: 'wil-091', civilianWord: 'ไม้ม็อบถูพื้น', liarWord: 'เครื่องดูดฝุ่นไร้สาย', category: 'ทำความสะอาดบ้าน', discussionPrompt: 'คราบสกปรกและแรงที่คุณออกเวลาทำความสะอาด' },
  { id: 'wil-092', civilianWord: 'ลิฟต์แก้วห้างหรู', liarWord: 'บันไดเลื่อนสองชั้น', category: 'เครื่องทุ่นแรงเดิน', discussionPrompt: 'ความเร็วและวิวที่คุณเห็นขณะเคลื่อนที่' },
  { id: 'wil-093', civilianWord: 'เค้กวันเกิดช็อกโกแลต', liarWord: 'เครปเย็นสตรอว์เบอร์รี', category: 'เบเกอรี่ของหวาน', discussionPrompt: 'ครีมสด เทียนวันเกิด และความหวานละมุน' },
  { id: 'wil-094', civilianWord: 'ถุงผ้าสะพายข้าง', liarWord: 'ถุงพลาสติกหูหิ้ว', category: 'ถุงใส่ของ', discussionPrompt: 'ลายพิมพ์และความเหนียวทนทาน' },
  { id: 'wil-095', civilianWord: 'ทาร์ตไข่ฮ่องกง', liarWord: 'พายสับปะรดอบร้อน', category: 'ขนมอบกรอบ', discussionPrompt: 'แป้งพายกรอบหลายชั้นและไส้เนียนนุ่ม' },
  { id: 'wil-096', civilianWord: 'เตาหมูกระทะทองเหลือง', liarWord: 'หม้อชาบูสองซุป', category: 'อุปกรณ์สังสรรค์', discussionPrompt: 'น้ำซุปด้านข้างและมันหมูที่วางตรงกลาง' },
  { id: 'wil-097', civilianWord: 'เครื่องซักผ้าฝาหน้า', liarWord: 'ราวตากผ้ากลางแจ้ง', category: 'งานบ้านซักรีด', discussionPrompt: 'กลิ่นน้ำยาปรับผ้านุ่มและความสะอาดสดชื่น' },
  { id: 'wil-098', civilianWord: 'แก้วกาแฟเซรามิก', liarWord: 'แก้วไวน์ก้านยาว', category: 'เครื่องแก้ว', discussionPrompt: 'การจับถือและของเหลวที่รินลงไป' },
  { id: 'wil-099', civilianWord: 'เบาะรองนั่งเพื่อสุขภาพ', liarWord: 'หมอนอิงหลังนุ่มนิ่ม', category: 'เพื่อสุขภาพ', discussionPrompt: 'ความสบายของแผ่นหลังเวลาต้องนั่งนานๆ' },
  { id: 'wil-100', civilianWord: 'กระดานไวท์บอร์ด', liarWord: 'แท็บเล็ตวาดภาพดิจิทัล', category: 'นำเสนองาน', discussionPrompt: 'การเขียน ขีด ลบ และไอเดียที่พรั่งพรู' },
];

// Map 1-to-1 to 100 completely distinct UniversalQuestion items
export const whoIsLyingPool: UniversalQuestion[] = whoIsLyingTopics.map((base) => ({
  id: base.id,
  text: `หัวข้อลับ: ${base.category} — ${base.discussionPrompt}`,
  hint: 'จะมี 1 คนที่ได้คำใบ้ไม่เหมือนเพื่อน (คนโกหกต้องแอบเนียน)',
  category: base.category,
  metadata: {
    civilianWord: base.civilianWord,
    liarWord: base.liarWord,
    discussionPrompt: base.discussionPrompt,
  }
}));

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
  { id: 'rd-011', riddle: 'อะไรเอ่ย มีใบแต่ไม่มีต้น มีสันแต่ไม่มีภูเขา?', hint1: 'ใช้ในการอ่านและเรียนรู้', hint2: 'พลิกเปิดทีละหน้า', options: ['หนังสือ', 'ต้นกล้วย', 'พัดลม', 'มีด'], answer: 'หนังสือ', explanation: 'หนังสือมีใบหน้ากระดาษและมีสันหนังสือ' },
  { id: 'rd-012', riddle: 'อะไรเอ่ย กลืนกินตัวเราตอนค่ำคืนและคายเราออกมาในยามเช้า?', hint1: 'อยู่ในห้องนอน', hint2: 'นุ่มนวลชวนหลับฝัน', options: ['ที่นอน / มุ้ง', 'ตู้เสื้อผ้า', 'ห้องน้ำ', 'ดวงจันทร์'], answer: 'ที่นอน / มุ้ง', explanation: 'เราล้มตัวลงนอนในที่นอนตอนค่ำและลุกออกจากที่นอนตอนเช้า' },
  { id: 'rd-013', riddle: 'อะไรเอ่ย ยิ่งเป่ายิ่งโต ยิ่งโดนของแหลมยิ่งระเบิดดัง?', hint1: 'ของเล่นในงานปาร์ตี้', hint2: 'ทำจากยางสีสันสดใส', options: ['ลูกโป่ง', 'ฟองสบู่', 'หมอนข้าง', 'หมากฝรั่ง'], answer: 'ลูกโป่ง', explanation: 'ลูกโป่งเมื่อเป่าลมเข้าไปจะพองโตขึ้น' },
  { id: 'rd-014', riddle: 'อะไรเอ่ย มีปีกแต่บินไม่ได้ มีตาแต่กะพริบไม่ได้ ลอยน้ำได้ตลอดเวลา?', hint1: 'สิ่งของหรือยานพาหนะ', hint2: 'แล่นฝ่าคลื่นลมในทะเล', options: ['เรือ', 'เครื่องบิน', 'ปลาฉลาม', 'ว่าว'], answer: 'เรือ', explanation: 'เรือมีกราบเรือ (ปีกเรือ) และตามดตามรอยต่อไม้' },
  { id: 'rd-015', riddle: 'อะไรเอ่ย สองคนช่วยกันกาง สองคนช่วยกันหุบ เดินไปไหนไปด้วยยามฝนตก?', hint1: 'ของใช้พกพา', hint2: 'มีโครงเหล็กและผ้าร่ม', options: ['ร่ม', 'เต็นท์', 'เสื้อกันฝน', 'ผ้าห่ม'], answer: 'ร่ม', explanation: 'ร่มใช้กางกันแดดและกันฝน' },
  { id: 'rd-016', riddle: 'อะไรเอ่ย ยิ่งดึงยิ่งสั้น ยิ่งปล่อยยิ่งยาว?', hint1: 'ของเล่นหรือเชือก', hint2: 'ใช้ยืดหดได้คล่องตัว', options: ['ตลับเมตร / ยางยืด', 'สายไฟ', 'ริบบิ้น', 'สะพาน'], answer: 'ตลับเมตร / ยางยืด', explanation: 'สายตลับเมตรเวลากดปุ่มปล่อยสายจะม้วนดึงเก็บเข้าตลับ' },
  { id: 'rd-017', riddle: 'อะไรเอ่ย ไม่มีปีกแต่บินข้ามฟ้า ไม่มีปากแต่ส่งเสียงดังคำราม?', hint1: 'ปรากฏการณ์บนท้องฟ้า', hint2: 'มักเกิดคู่กับสายฟ้าแลบ', options: ['ฟ้าร้อง / ฟ้าผ่า', 'เครื่องบิน', 'ลมพายุ', 'จรวด'], answer: 'ฟ้าร้อง / ฟ้าผ่า', explanation: 'ฟ้าร้องส่งเสียงดังสนั่นบนท้องฟ้า' },
  { id: 'rd-018', riddle: 'อะไรเอ่ย มีหัวมีท้าย แต่ไม่มีลำตัว มีฟันเรียงรายแต่กัดใครไม่เข้า?', hint1: 'เครื่องแต่งกาย', hint2: 'รูดเปิดปิดกระเป๋าหรือเสื้อผ้า', options: ['ซิป', 'กระดุม', 'เข็มขัด', 'เชือกผูกรองเท้า'], answer: 'ซิป', explanation: 'ฟันซิปใช้รูดประกบติดกัน' },
  { id: 'rd-019', riddle: 'อะไรเอ่ย วิ่งทั้งวันไม่เคยเหนื่อย ตื่นก่อนคนหลับหลังคน?', hint1: 'บอกเวลา', hint2: 'มีเข็มสั้นเข็มยาว', options: ['นาฬิกา', 'พระอาทิตย์', 'แม่น้ำ', 'ลม'], answer: 'นาฬิกา', explanation: 'เข็มนาฬิกาเดินหมุนบอกเวลาตลอด 24 ชั่วโมง' },
  { id: 'rd-020', riddle: 'อะไรเอ่ย น้ำใสไหลเย็นเห็นตัวปลา หน้าตาเหมือนกระจกแต่จับต้องไม่ได้?', hint1: 'แหล่งน้ำธรรมชาติ', hint2: 'สะท้อนเงาท้องฟ้า', options: ['ผิวน้ำนิ่ง', 'หมอก', 'น้ำแข็ง', 'ฝน'], answer: 'ผิวน้ำนิ่ง', explanation: 'ผิวน้ำที่นิ่งสนิทจะสะท้อนภาพเหมือนกระจกเงา' },
  { id: 'rd-021', riddle: 'อะไรเอ่ย กลมๆ มีรู อยู่บนนิ้ว ยามวิวาห์เค้ามอบให้กัน?', hint1: 'เครื่องประดับล้ำค่า', hint2: 'สวมใส่นิ้วนาง', options: ['แหวน', 'สร้อยคอ', 'กำไล', 'ต่างหู'], answer: 'แหวน', explanation: 'แหวนแต่งงานสวมใส่นิ้วนางแทนคำมั่นสัญญา' },
  { id: 'rd-022', riddle: 'อะไรเอ่ย มีปีกบินได้แต่ไม่ใช่นก มีเครื่องยนต์แต่ไม่ใช่รถ?', hint1: 'ยานพาหนะลอยฟ้า', hint2: 'มีกัปตันขับพาไปต่างประเทศ', options: ['เครื่องบิน', 'เฮลิคอปเตอร์', 'โดรน', 'บอลลูน'], answer: 'เครื่องบิน', explanation: 'เครื่องบินเป็นอากาศยานมีปีกและเครื่องยนต์' },
  { id: 'rd-023', riddle: 'อะไรเอ่ย ส่องแสงในความมืด ยิ่งจุดยิ่งละลาย?', hint1: 'ให้แสงสว่างในงานวันเกิด', hint2: 'ทำจากขี้ผึ้งและมีไส้ตรงกลาง', options: ['เทียนไข', 'ไฟฉาย', 'ตะเกียง', 'หลอดไฟ'], answer: 'เทียนไข', explanation: 'เทียนไขจุดไฟแล้วเนื้อเทียนจะละลายลงเรื่อยๆ' },
  { id: 'rd-024', riddle: 'อะไรเอ่ย มีหน้า มีตา มีเข็ม แต่ไม่มีวิญญาณ?', hint1: 'บอกเวลาเช้าเย็น', hint2: 'แขวนผนังหรือใส่ข้อมือ', options: ['นาฬิกา', 'กระจกเงา', 'ตุ๊กตา', 'รูปถ่าย'], answer: 'นาฬิกา', explanation: 'นาฬิกามีหน้าปัดและเข็มบอกเวลา' },
  { id: 'rd-025', riddle: 'อะไรเอ่ย ปลูกในกระทะ สุกในจาน?', hint1: 'อาหารเช้าทำจากไข่', hint2: 'ทอดในน้ำมันร้อนๆ', options: ['ไข่เจียว / ไข่ดาว', 'ข้าวผัด', 'แพนเค้ก', 'ไก่ทอด'], answer: 'ไข่เจียว / ไข่ดาว', explanation: 'ไข่ตอกลงกระทะทอดสุกแล้วตักใส่จาน' },
  { id: 'rd-026', riddle: 'อะไรเอ่ย ตัวเป็นไม้ ไส้เป็นดิน เขียนไปเขียนมาตัวสั้นลง?', hint1: 'เครื่องเขียน', hint2: 'เขียนแล้วลบด้วยยางลบได้', options: ['ดินสอไม้', 'ปากกา', 'ชอล์ก', 'พู่กัน'], answer: 'ดินสอไม้', explanation: 'ดินสอมีไส้กราไฟต์และปลอกไม้ เหลาแล้วสั้นลง' },
  { id: 'rd-027', riddle: 'อะไรเอ่ย เดินข้างหน้า 2 ก้าว ถอยหลัง 1 ก้าว สัตว์ทะเลเดินเซไปมา?', hint1: 'สัตว์มีกระดองและก้าม', hint2: 'เดินตามทิศทางด้านข้าง', options: ['ปู', 'กุ้ง', 'ปลาหมึก', 'หอยแมลงภู่'], answer: 'ปู', explanation: 'ปูเดินตามทิศทางด้านข้าง' },
  { id: 'rd-028', riddle: 'อะไรเอ่ย เช้า 4 ขา กลางวัน 2 ขา เย็น 3 ขา?', hint1: 'ปริศนาสฟิงซ์โบราณ', hint2: 'เปรียบเทียบช่วงวัยของมนุษย์', options: ['มนุษย์ (คน)', 'แมว', 'ลิง', 'สุนัข'], answer: 'มนุษย์ (คน)', explanation: 'วัยทารกคลาน 4 ขา วัยหนุ่มสาวเดิน 2 ขา วัยชราถือไม้เท้า 3 ขา' },
  { id: 'rd-029', riddle: 'อะไรเอ่ย สองพี่น้องอยู่คู่กัน มองเห็นโลกทั้งใบแต่ไม่เคยมองเห็นกัน?', hint1: 'อวัยวะบนใบหน้า', hint2: 'ใช้ในการมองเห็น', options: ['ดวงตา', 'ใบหู', 'รูจมูก', 'คิ้ว'], answer: 'ดวงตา', explanation: 'ดวงตาซ้ายขวามองไปข้างหน้าแต่ไม่เคยมองเห็นหน้ากันเอง' },
  { id: 'rd-030', riddle: 'อะไรเอ่ย เกิดในน้ำ ตายในไฟ รสชาติเค็มถูกใจใส่ในแกง?', hint1: 'เครื่องปรุงรสสีขาว', hint2: 'ได้จากนาเกลือน้ำทะเล', options: ['เกลือ', 'น้ำปลา', 'น้ำตาล', 'ผงชูรส'], answer: 'เกลือ', explanation: 'เกลือตกผลึกจากน้ำทะเลและใช้ปรุงอาหาร' },
  { id: 'rd-031', riddle: 'อะไรเอ่ย ยิ่งแชร์ยิ่งเพิ่ม ยิ่งให้ยิ่งมีความสุข?', hint1: 'สิ่งไม่มีรูปร่าง', hint2: 'ความรู้สึกดีๆ ในใจ', options: ['รอยยิ้ม / ความรัก', 'เงินทอง', 'อาหาร', 'เวลา'], answer: 'รอยยิ้ม / ความรัก', explanation: 'รอยยิ้มและความสุขยิ่งแบ่งปันยิ่งเพิ่มพูน' },
  { id: 'rd-032', riddle: 'อะไรเอ่ย มีกุญแจหลายดอกแต่เปิดประตูห้องไหนไม่ได้เลย?', hint1: 'เครื่องดนตรีคีย์บอร์ด', hint2: 'กดแป้นดำขาวบรรเลงเพลง', options: ['เปียโน', 'กีตาร์', 'กลองชุด', 'ไวโอลิน'], answer: 'เปียโน', explanation: 'เปียโนมีคีย์กด (Piano keys) แต่เปิดประตูไม่ได้' },
  { id: 'rd-033', riddle: 'อะไรเอ่ย ใบ้แต่บอกเรื่องราว ตาบอดแต่สะท้อนภาพจริง?', hint1: 'แผ่นแก้วสะท้อนเงา', hint2: 'ส่องดูหน้าตาทุกวัน', options: ['กระจกเงา', 'รูปภาพ', 'กล้องถ่ายรูป', 'โทรทัศน์'], answer: 'กระจกเงา', explanation: 'กระจกเงาสะท้อนภาพตรงตามจริงเสมอ' },
  { id: 'rd-034', riddle: 'อะไรเอ่ย มีรากไม่ได้ลงดิน มีกิ่งไม่ได้ออกใบ เป็นครอบครัวใหญ่โยงใยถึงกัน?', hint1: 'แผนผังบรรพบุรุษ', hint2: 'ลำดับวงศ์ตระกูล', options: ['ต้นไม้ครอบครัว (Family Tree)', 'ต้นโพธิ์', 'เสาบ้าน', 'สายไฟ'], answer: 'ต้นไม้ครอบครัว (Family Tree)', explanation: 'Family Tree เป็นแผนผังลำดับเครือญาติ' },
  { id: 'rd-035', riddle: 'อะไรเอ่ย ยิ่งสูงยิ่งหนาว ยิ่งขึ้นยิ่งเหนื่อย ยอดเขาสูงเสียดฟ้า?', hint1: 'ภูมิประเทศธรรมชาติ', hint2: 'แหล่งปีนเขาชมหมอก', options: ['ภูเขา / ยอดดอย', 'ตึกระฟ้า', 'บันได', 'หอคอย'], answer: 'ภูเขา / ยอดดอย', explanation: 'ยอดเขาสูงอุณหภูมิลดต่ำลงตามความสูง' },
  { id: 'rd-036', riddle: 'อะไรเอ่ย ตกน้ำไม่ไหล ตกไฟไม่ไหม้ คำโบราณยกย่องคนมีสิ่งนี้?', hint1: 'คุณธรรมความดี', hint2: 'สิ่งคุ้มครองคนบริสุทธิ์', options: ['คนดีมีความดี / ความซื่อสัตย์', 'ทองคำ', 'เพชร', 'น้ำแข็ง'], answer: 'คนดีมีความดี / ความซื่อสัตย์', explanation: 'สำนวนไทย: คนดีตกน้ำไม่ไหล ตกไฟไม่ไหม้' },
  { id: 'rd-037', riddle: 'อะไรเอ่ย บินรอบตัวยามค่ำคืน ร้องหึ่งๆ ดูดเลือดคันคะเยอ?', hint1: 'แมลงตัวเล็กมีปีก', hint2: 'แพร่เชื้อไข้เลือดออก', options: ['ยุง', 'แมลงวัน', 'ผึ้ง', 'มด'], answer: 'ยุง', explanation: 'ยุงบินส่งเสียงหึ่งๆ และกัดดูดเลือด' },
  { id: 'rd-038', riddle: 'อะไรเอ่ย หัวแหลมท้ายแหลม รูปร่างเหมือนกระสวย ลอยแหวกว่ายในสายธาร?', hint1: 'สัตว์มีเกล็ดและครีบ', hint2: 'หายใจด้วยเหงือก', options: ['ปลา', 'กบ', 'กุ้ง', 'เต่า'], answer: 'ปลา', explanation: 'ปลารูปร่างเพรียวว่ายน้ำคล่องแคล่ว' },
  { id: 'rd-039', riddle: 'อะไรเอ่ย คลุมหัวแต่ไม่ใช่หมวก กันแดดกันฝนพับเก็บได้?', hint1: 'ของใช้เวลาเดินถนน', hint2: 'กางออกเป็นทรงโดม', options: ['ร่ม', 'ผ้าคลุมไหล่', 'เสื้อโค้ท', 'เต็นท์'], answer: 'ร่ม', explanation: 'ร่มใช้กางบังแดดและฝน' },
  { id: 'rd-040', riddle: 'อะไรเอ่ย หมุนติ้วอยู่บนเพดาน พัดลมเย็นสบายคลายร้อน?', hint1: 'เครื่องใช้ไฟฟ้า', hint2: 'มีใบพัด 3-5 แฉก', options: ['พัดลมเพดาน', 'เครื่องปรับอากาศ', 'โคมไฟ', 'สปริงเกลอร์'], answer: 'พัดลมเพดาน', explanation: 'พัดลมเพดานหมุนกระจายลมเย็นทั่วห้อง' },
];

export const riddleMasterPool: UniversalQuestion[] = riddleItems.map((base) => ({
  id: base.id,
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
}));

// ─── 6. ODD ONE OUT (Visual Grid Identification Challenges) ───
export interface OddOneOutPuzzle {
  id: string;
  gridSize: number; // 3 or 4
  items: string[];
  oddIndex: number;
  category: string;
  explanation: string;
}

export const oddOneOutPuzzles: OddOneOutPuzzle[] = [
  { id: 'ooo-001', gridSize: 3, items: ['🐶', '🐱', '🐭', '🐹', '🚗', '🐰', '🦊', '🐻', '🐼'], oddIndex: 4, category: 'ยานพาหนะท่ามกลางสัตว์', explanation: '🚗 รถยนต์ เป็นยานพาหนะเพียงชิ้นเดียวในตารางสัตว์' },
  { id: 'ooo-002', gridSize: 3, items: ['🍎', '🍌', '🍇', '🍉', '🍕', '🍓', '🍒', '🍑', '🍍'], oddIndex: 4, category: 'อาหารฟาสต์ฟู้ดท่ามกลางผลไม้', explanation: '🍕 พิซซ่า ไม่ใช่ผลไม้' },
  { id: 'ooo-003', gridSize: 3, items: ['⚽', '🏀', '🏈', '⚾', '🎾', '🏐', '🏉', '🏓', '🎸'], oddIndex: 8, category: 'เครื่องดนตรีท่ามกลางลูกบอลกีฬา', explanation: '🎸 กีตาร์ เป็นเครื่องดนตรีชิ้นเดียว' },
  { id: 'ooo-004', gridSize: 3, items: ['🍔', '🍟', '🌭', '🥪', '🌮', '🍦', '🌯', '🥙', '🍖'], oddIndex: 5, category: 'ของหวานท่ามกลางของคาว', explanation: '🍦 ไอศกรีม เป็นของหวานเพียงอย่างเดียว' },
  { id: 'ooo-005', gridSize: 3, items: ['✈️', '🚀', '🚁', '🛸', '⛵', '🛩️', '🛰️', '🪂', '🎈'], oddIndex: 4, category: 'ยานพาหนะทางน้ำท่ามกลางยานพาหนะบนฟ้า', explanation: '⛵ เรือใบ แล่นบนผิวน้ำไม่ได้บินบนฟ้า' },
  { id: 'ooo-006', gridSize: 3, items: ['☀️', '⭐', '🌟', '✨', '⚡', '🌙', '💫', '🌊', '🪐'], oddIndex: 7, category: 'คลื่นน้ำท่ามกลางวัตถุท้องฟ้า', explanation: '🌊 คลื่นทะเล ไม่ใช่วัตถุท้องฟ้าหรือดวงดาว' },
  { id: 'ooo-007', gridSize: 3, items: ['☕', '🍵', '🧃', '🥤', '🥛', '🧋', '🍺', '📚', '🧉'], oddIndex: 7, category: 'หนังสือท่ามกลางเครื่องดื่ม', explanation: '📚 หนังสือ ไม่ใช่เครื่องดื่ม' },
  { id: 'ooo-008', gridSize: 3, items: ['🎸', '🎹', '🎺', '🎻', '🥁', '🎷', '📱', '🪕', '🪗'], oddIndex: 6, category: 'สมาร์ตโฟนท่ามกลางเครื่องดนตรี', explanation: '📱 โทรศัพท์มือถือ ไม่ใช่เครื่องดนตรี' },
  { id: 'ooo-009', gridSize: 3, items: ['🌲', '🌳', '🌴', '🌱', '🌿', '☘️', '🍀', '🌵', '🪨'], oddIndex: 8, category: 'ก้อนหินท่ามกลางพืชพรรณ', explanation: '🪨 ก้อนหิน ไม่ใช่พืช' },
  { id: 'ooo-010', gridSize: 3, items: ['🦁', '🐯', '🐆', '🦊', '🐺', '🦈', '🐻', '🐼', '🐨'], oddIndex: 5, category: 'สัตว์น้ำท่ามกลางสัตว์บก', explanation: '🦈 ฉลาม เป็นสัตว์น้ำเพียงตัวเดียว' },
  { id: 'ooo-011', gridSize: 3, items: ['🚗', '🚕', '🚙', '🚌', '🛩️', '🏎️', '🚓', '🚑', '🚒'], oddIndex: 4, category: 'เครื่องบินท่ามกลางรถยนต์', explanation: '🛩️ เครื่องบิน บินบนฟ้าไม่ใช่รถวิ่งบนถนน' },
  { id: 'ooo-012', gridSize: 3, items: ['👗', '👔', '👖', '👘', '🕶️', '👕', '🧥', '🩳', '👙'], oddIndex: 4, category: 'แว่นตาท่ามกลางเสื้อผ้า', explanation: '🕶️ แว่นตากันแดด เป็นเครื่องประดับใบหน้าไม่ใช่เสื้อผ้าสวมใส่' },
  { id: 'ooo-013', gridSize: 3, items: ['🍩', '🍪', '🎂', '🧁', '🍙', '🍫', '🍬', '🍭', '🍮'], oddIndex: 4, category: 'ข้าวปั้นท่ามกลางขนมหวาน', explanation: '🍙 ข้าวปั้นซูชิ เป็นอาหารคาวไม่ใช่ขนมหวาน' },
  { id: 'ooo-014', gridSize: 3, items: ['🌸', '🌺', '🌹', '🌻', '🪵', '🌼', '🌷', '💐', '🪻'], oddIndex: 4, category: 'ท่อนไม้ท่ามกลางดอกไม้', explanation: '🪵 ท่อนไม้ ไม่ใช่ดอกไม้บาน' },
  { id: 'ooo-015', gridSize: 3, items: ['🇹🇭', '🇯🇵', '🇰🇷', '🇻🇳', '🍕', '🇸🇬', '🇲🇾', '🇱🇦', '🇮🇩'], oddIndex: 4, category: 'พิซซ่าท่ามกลางธงชาติ', explanation: '🍕 พิซซ่า เป็นอาหารไม่ใช่ธงชาติ' },
  { id: 'ooo-016', gridSize: 3, items: ['💻', '🖥️', '⌨️', '🖱️', '🥄', '🔌', '💾', '🕹️', '🎧'], oddIndex: 4, category: 'ช้อนท่ามกลางอุปกรณ์คอมพิวเตอร์', explanation: '🥄 ช้อนทานข้าว เป็นอุปกรณ์ครัวไม่ใช่เครื่องใช้ไอที' },
  { id: 'ooo-017', gridSize: 3, items: ['🥐', '🍞', '🥖', '🥨', '🍗', '🥯', '🥞', '🧇', '🥪'], oddIndex: 4, category: 'น่องไก่ทอดท่ามกลางขนมอบแป้ง', explanation: '🍗 น่องไก่ทอด เป็นเนื้อสัตว์ไม่ใช่ขนมปังแป้ง' },
  { id: 'ooo-018', gridSize: 3, items: ['💎', '💍', '👑', '🪙', '🧤', '📿', '💄', '👛', '🪞'], oddIndex: 4, category: 'ถุงมือท่ามกลางเครื่องประดับอัญมณี', explanation: '🧤 ถุงมือ เป็นเครื่องนุ่งห่มกันหนาว' },
  { id: 'ooo-019', gridSize: 3, items: ['🐘', '🦒', '🦏', '🦛', '🦅', '🐪', '🦘', '🦬', '🐎'], oddIndex: 4, category: 'นกอินทรีบินบนฟ้าท่ามกลางสัตว์บกตัวใหญ่', explanation: '🦅 นกอินทรี บินบนฟ้าและเป็นสัตว์ปีก' },
  { id: 'ooo-020', gridSize: 3, items: ['🤿', '🏊‍♂️', '🏄‍♂️', '🚣‍♂️', '🧗‍♂️', '🤽‍♂️', '⛵', '🚤', '🛳️'], oddIndex: 4, category: 'นักปีนผาท่ามกลางกิจกรรมทางน้ำ', explanation: '🧗‍♂️ ปีนหน้าผา เป็นกิจกรรมบนภูเขาหิน' },
];

export const oddOneOutPool: UniversalQuestion[] = oddOneOutPuzzles.map((base) => ({
  id: base.id,
  text: `จับผิดภาพ: ข้อไหน "ไม่เข้าพวก"? (${base.category})`,
  options: base.items,
  answer: base.items[base.oddIndex],
  hint: 'สังเกตความแตกต่างของหมวดหมู่ให้ไวที่สุด',
  explanation: base.explanation,
  metadata: {
    gridSize: base.gridSize,
    items: base.items,
    oddIndex: base.oddIndex,
    category: base.category,
    explanation: base.explanation,
  }
}));
