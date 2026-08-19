# PHASE 62 — DRAWING PROMPT POOL EXPANSION 🎨

## 1. Master Drawing Prompt Bank
`src/games/questions/expandedDrawAndGuess.ts` contains 120+ curated drawing words categorized across 10 diverse themes:

- **Food & Drinks (25)**: ชานมไข่มุก, หมูกระทะ, ส้มตำปูปลาร้า, ข้าวเหนียวมะม่วง, ต้มยำกุ้ง, บิงซู, ฯลฯ
- **Animals & Wildlife (20)**: แมวส้มอ้วนกลม, หมาไซบีเรียน, ช้างไทยชูงวง, ยีราฟคอยาว, เพนกวิน, ฯลฯ
- **Thai Culture & Landmarks (15)**: รถตุ๊กตุ๊ก, พระปรางค์วัดอรุณ, เสาชิงช้า, กระทงใบตอง, กางเกงช้าง, ฯลฯ
- **Objects & Gadgets (15)**: AirPods, แว่นกันแดด, สเก็ตบอร์ด, กล้องโพลารอยด์, กีตาร์โปร่ง, ฯลฯ
- **Funny & Everyday Actions (15)**: สะดุดหินล้ม, เซลฟี่หน้ากระจก, พ่นไฟกินเผ็ด, ร้องเกะอกหัก, ฯลฯ
- **Occupations (10)**: ไรเดอร์ส่งอาหาร, บาริสต้าทำลาเต้อาร์ต, เชฟกระทะเหล็ก, นักบินอวกาศ, ฯลฯ
- **Couple & Romantic Scenes (10)**: จับมือเดินชายหาด, ขอแต่งงาน, กางร่มตากฝน, ดินเนอร์ใต้แสงเทียน, ฯลฯ
- **Places & Nature (10)**: ภูเขาไฟฟูจิ, ปราสาทเจ้าหญิง, ชิงช้าสวรรค์, เกาะร้าง, ฯลฯ

## 2. Drawing Differentiation Integration
- `draw-and-guess`: Uses the prompt bank for competitive fast-guessing canvas rounds.
- `sketch-and-guess`: Uses the prompt bank as initial telephone seed prompts with isolated chain privacy.
