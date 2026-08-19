import type { TelepathyQuestion } from '../../types';

export const telepathyQuestions: TelepathyQuestion[] = [
  { id: 'tel1', topic: 'บอกชื่อผลไม้สีแดง 1 อย่าง', example: 'เช่น แอปเปิ้ล, สตรอว์เบอร์รี, แตงโม', category: 'food' },
  { id: 'tel2', topic: 'บอกชื่อสัตว์ 4 ขาที่น่ารักที่สุด 1 ชนิด', example: 'เช่น แมว, สุนัข, แฮมสเตอร์', category: 'couple' },
  { id: 'tel3', topic: 'สถานที่เดทในฝัน 1 แห่ง', example: 'เช่น ทะเล, ภูเขา, โรงหนัง, ญี่ปุ่น', category: 'couple' },
  { id: 'tel4', topic: 'เมนูอาหารตามสั่งยอดฮิต 1 จาน', example: 'เช่น กะเพราไก่ไข่ดาว, ข้าวผัด, ผัดซีอิ๊ว', category: 'food' },
  { id: 'tel5', topic: 'สีที่ชอบมากที่สุด 1 สี', example: 'เช่น สีฟ้า, สีชมพู, สีดำ, สีขาว', category: 'couple' },
  { id: 'tel6', topic: 'เครื่องดื่มในคาเฟ่ที่สั่งบ่อยที่สุด 1 เมนู', example: 'เช่น ชาเขียว, ลาเต้, อเมริกาโน่, โกโก้', category: 'food' },
  { id: 'tel7', topic: 'ประเทศในเอเชียที่อยากไปเที่ยวด้วยกัน 1 ประเทศ', example: 'เช่น ญี่ปุ่น, เกาหลีใต้, ไต้หวัน, มัลดีฟส์', category: 'couple' },
  { id: 'tel8', topic: 'สัตว์ดุร้ายที่นึกถึงเป็นตัวแรก 1 ชนิด', example: 'เช่น เสือ, สิงโต, จระเข้, หมี', category: 'friends' },
  { id: 'tel9', topic: 'ของขวัญวันเกิดที่อยากได้มากที่สุด 1 อย่าง', example: 'เช่น โทรศัพท์, เสื้อผ้า, เงิน, ทริปท่องเที่ยว', category: 'couple' },
  { id: 'tel10', topic: 'รสชาติไอศกรีมยอดนิยม 1 รส', example: 'เช่น วานิลลา, ช็อกโกแลต, มัทฉะ, มะนาว', category: 'food' },
  { id: 'tel11', topic: 'หนังแนวโปรดที่ชอบดูด้วยกัน 1 แนว', example: 'เช่น โรแมนติก, สยองขวัญ, แอ็กชัน, คอมเมดี้', category: 'couple' },
  { id: 'tel12', topic: 'ของหวานไทยที่อร่อยที่สุด 1 อย่าง', example: 'เช่น ข้าวเหนียวมะม่วง, บัวลอย, ทองหยอด, ทับทิมกรอบ', category: 'food' },
  { id: 'tel13', topic: 'ช่วงเวลาในวันที่ชอบที่สุด 1 ช่วง', example: 'เช่น เช้าตรู่, ตอนเย็นพระอาทิตย์ตก, ดึกสงบ', category: 'couple' },
  { id: 'tel14', topic: 'ชื่อฮีโร่ Marvel ที่เท่ที่สุด 1 คน', example: 'เช่น Iron Man, Spider-Man, Thor, Captain America', category: 'popculture' },
  { id: 'tel15', topic: 'แบรนด์ฟาสต์ฟู้ดที่นึกถึงเป็นอันดับแรก', example: 'เช่น KFC, McDonald\'s, Pizza Hut, Bonchon', category: 'food' },
];

export function getTelepathyQuestions(count: number = 10): TelepathyQuestion[] {
  const shuffled = [...telepathyQuestions].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, count);
}
