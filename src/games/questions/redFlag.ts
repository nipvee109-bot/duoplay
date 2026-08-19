import type { RedFlagQuestion } from '../../types';

export const redFlagQuestions: RedFlagQuestion[] = [
  { id: 'rf1', situation: 'จำวันเกิด วันครบรอบ และสิ่งเล็กๆ น้อยๆ ที่เราเคยพูดได้เสมอ', context: 'dating' },
  { id: 'rf2', situation: 'ยังติดต่อและสนิทสนมกับแฟนเก่าทุกคนเหมือนเพื่อนซี้', context: 'dating' },
  { id: 'rf3', situation: 'ยอมรับผิดและกล่าวขอโทษอย่างจริงใจทุกครั้งที่ทำผิด', context: 'friendship' },
  { id: 'rf4', situation: 'ชอบเช็กโทรศัพท์และรหัสโซเชียลมีเดียของอีกฝ่ายตลอดเวลา', context: 'dating' },
  { id: 'rf5', situation: 'ใจเย็นและพูดจาสุภาพกับพนักงานบริการทุกคนเสมอ', context: 'lifestyle' },
  { id: 'rf6', situation: 'ขอยืมเงินเพื่อนบ่อยๆ แต่ลืมคืนทุกครั้งจนต้องให้ทวง', context: 'friendship' },
  { id: 'rf7', situation: 'สนับสนุนความฝันและเป้าหมายส่วนตัวของเราอย่างเต็มที่', context: 'dating' },
  { id: 'rf8', situation: 'พูดจาให้ร้ายหรือนินทาเพื่อนสนิทลับหลังให้เราฟังบ่อยๆ', context: 'friendship' },
  { id: 'rf9', situation: 'ให้พื้นที่ส่วนตัว (Personal Space) และไม่จู้จี้เกินขอบเขต', context: 'dating' },
  { id: 'rf10', situation: 'โมโหร้าย ขว้างปาสิ่งของ หรือตะคอกใส่เวลาหงุดหงิด', context: 'dating' },
  { id: 'rf11', situation: 'แชร์ค่าอาหารและค่าใช้จ่ายอย่างแฟร์ๆ โดยไม่ต้องรอให้บอก', context: 'lifestyle' },
  { id: 'rf12', situation: 'ชอบเอาเราไปเปรียบเทียบกับแฟนเก่าหรือคนอื่นในโซเชียล', context: 'dating' },
  { id: 'rf13', situation: 'มีความสุขและยินดีด้วยอย่างแท้จริงเวลาที่เราประสบความสำเร็จ', context: 'friendship' },
  { id: 'rf14', situation: 'ชอบเล่นมุกตลกร้ายหรือล้อปมด้อยของคนอื่นต่อหน้าสาธารณะ', context: 'social' },
  { id: 'rf15', situation: 'สื่อสารความรู้สึกตรงไปตรงมา ไม่เงียบหนีปัญหาหรือใช้ Silent Treatment', context: 'dating' },
];

export function getRedFlagQuestions(count: number = 10): RedFlagQuestion[] {
  const shuffled = [...redFlagQuestions].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, count);
}
