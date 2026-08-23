/**
 * LINKED 2.1 — Thai Language & UX Localization Dictionary
 * Complete 15 Core Mini-Game Mechanics
 */

export const linkedText = {
  th: {
    // Role terms
    roles: {
      navigator: '🧭 ผู้นำทาง',
      navigatorGuide: 'ผู้นำทาง (ผู้ชี้แนะ)',
      operator: '🎮 ผู้ควบคุม',
      operatorConsole: 'ผู้ควบคุม (แผงควบคุม)',
      partner: 'คู่หูของคุณ',
      host: 'เจ้าของห้อง',
      guest: 'ผู้เข้าร่วม',
    },

    // Role Screen Descriptions
    roleDescriptions: {
      navigatorTitle: '🧭 ข้อมูลสำหรับผู้นำทาง',
      navigatorDesc: 'คุณมองเห็นข้อมูลสำคัญทั้งหมด บอกคำสั่งให้อีกคนลงมือ!',
      navigatorRestricted: '[ข้อมูลเฉพาะผู้นำทาง] ฟังคำสั่งจากผู้นำทางของคุณ!',
      operatorTitle: '🎮 แผงควบคุมสำหรับผู้ควบคุม',
      operatorDesc: 'คุณมองเห็นแผงควบคุม ทำตามคำบอกของผู้นำทางอย่างแม่นยำ!',
      operatorLocked: '[แผงควบคุมถูกล็อก] ผู้ควบคุมกำลังทำตามคำสั่งของคุณ!',
    },

    // Missions
    missions: {
      MISSION_01: {
        title: 'หนีออกจากสถานี 🏃',
        briefing: 'พาทั้งคู่หนีออกจากสถานีก่อนเวลาหมด',
      },
      MISSION_02: {
        title: 'หยุดเตาปฏิกรณ์ ☢️',
        briefing: 'ปิดระบบก่อนพลังงานจะถึงจุดวิกฤต',
      },
      MISSION_03: {
        title: 'ซ่อมระบบเครือข่าย 📡',
        briefing: 'เชื่อมต่อระบบที่เสียให้กลับมาใช้งาน',
      },
      MISSION_04: {
        title: 'กู้คืนระบบไฟ ⚡',
        briefing: 'เปิดระบบไฟฟ้ากลับมาให้สำเร็จ',
      },
      MISSION_05: {
        title: 'ควบคุมโดรน 🛸',
        briefing: 'นำโดรนไปยังจุดหมายโดยไม่ชนกับดัก',
      },
      MISSION_06: {
        title: 'เปิดห้องนิรภัย 🔐',
        briefing: 'แกะรหัสและเปิดประตูให้สำเร็จ',
      },
      MISSION_07: {
        title: 'หยุดระบบรักษาความปลอดภัย 🚨',
        briefing: 'ปิดระบบป้องกันก่อนถูกล็อกถาวร',
      },
      MISSION_08: {
        title: 'ช่วยแกนพลังงาน 💎',
        briefing: 'นำแกนพลังงานออกจากพื้นที่อันตราย',
      },
    },

    // 15 Core Mini-Games
    miniGames: {
      SIGNAL_CODE: {
        name: 'ถอดรหัสสัญญาณ 🔐',
        category: 'Memory + Communication',
        guide: 'ดูรหัสสัญลักษณ์บนหน้าจอ แล้วบอกลำดับสี/สัญลักษณ์ให้ผู้ควบคุมกดตาม',
        operator: 'กดปุ่มสัญลักษณ์ตามลำดับที่ผู้นำทางบอก',
      },
      CIRCUIT_BUILDER: {
        name: 'ต่อวงจรไฟฟ้า 🔌',
        category: 'Spatial Manipulation',
        guide: 'บอกทิศทางขั้วบวก-ลบ เพื่อสร้างเส้นทางกระแสไฟให้ครบวงจร',
        operator: 'หมุนและเชื่อมต่อชิ้นส่วนวงจรให้กระแสไฟไหลผ่านได้',
      },
      BLIND_MAZE: {
        name: 'เขาวงกตตาบอด 🌀',
        category: 'Real-time Navigation',
        guide: 'คุณเห็นแผนที่เต็มและกับดัก นำทางผู้ควบคุมจากจุดเริ่มไปยังทางออก',
        operator: 'เดินตามทิศทาง (ขึ้น/ลง/ซ้าย/ขวา) ที่ผู้นำทางสั่ง ห้ามเดินชนกับดัก',
      },
      DRONE_PILOT: {
        name: 'ควบคุมโดรน 🛸',
        category: 'Real-time Control',
        guide: 'ตรวจจับสนามพลังและแจ้งพิกัดหลบหลีกให้ผู้ควบคุม',
        operator: 'บังคับโดรนหลบสิ่งกีดขวางแล้วลงจอดที่จุดเป้าหมาย',
      },
      TARGET_CALL: {
        name: 'เล็งเป้าเรดาร์ 🎯',
        category: 'Aim + Communication',
        guide: 'ระบุพิกัดเป้าหมายที่แท้จริงให้ผู้ควบคุมยิงทำลาย',
        operator: 'เล็งและกดยิงเป้าหมายตามตำแหน่งที่ผู้นำทางแจ้ง',
      },
      MEMORY_GRID: {
        name: 'ตารางความจำ 🧠',
        category: 'Memory + Spatial Recall',
        guide: 'จดจำตำแหน่งดวงดาวที่ปรากฏชั่วคราวก่อนภาพจะดับ แล้วบอกพิกัด',
        operator: 'กดช่องตารางตามพิกัดที่ผู้นำทางจำได้',
      },
      RHYTHM_SYNC: {
        name: 'จังหวะพลังงาน 🎵',
        category: 'Timing + Rhythm',
        guide: 'นับจังหวะสัญญาณเสียงและแสง (เช่น 1.. 2.. 3.. กด!) เพื่อให้กดตรงกัน',
        operator: 'กดปุ่มจังหวะพลังงานให้ตรงกับเสียงนับของผู้นำทาง',
      },
      CHEMISTRY_MIX: {
        name: 'ผสมสูตรเคมี 🧪',
        category: 'Sequential Procedure',
        guide: 'อ่านสูตรเคมีและสัดส่วนการผสม แล้วบอกขั้นตอนทีละอย่าง',
        operator: 'หยดสารเคมีและปรับหลอดทดลองตามขั้นตอนที่กำหนด',
      },
      SECURITY_SCAN: {
        name: 'สแกนความผิดปกติ 🚨',
        category: 'Search + Communication',
        guide: 'ระบุโซนและรหัสพิกัดความปลอดภัยที่เกิดความผิดปกติ',
        operator: 'เลื่อนเครื่องสแกนไปยังโซนที่ถูกต้องแล้วกดตรวจจับ',
      },
      TILE_ASSEMBLY: {
        name: 'ต่อภาพจิ๊กซอว์ 🧩',
        category: 'Visual Puzzle',
        guide: 'ดูภาพต้นแบบที่สมบูรณ์ แล้วบอกตำแหน่งชิ้นส่วนที่ถูกต้อง',
        operator: 'สลับชิ้นส่วนภาพให้ตรงกับต้นแบบของผู้นำทาง',
      },
      BRIDGE_BUILDER: {
        name: 'สร้างสะพานพลังงาน 🌉',
        category: 'Strategy + Resource',
        guide: 'วิเคราะห์โครงสร้างน้ำหนัก แล้วเลือกวัสดุที่เหมาะสม (ไม้/เหล็ก/เชือก)',
        operator: 'ประกอบชิ้นส่วนสะพานตามแบบโครงสร้างที่ได้รับ',
      },
      LOCKPICK_LOGIC: {
        name: 'สะเดาะกลอนรหัส 🔒',
        category: 'Logic + Timing',
        guide: 'ถอดรหัสทิศทางการหมุน (หมุนซ้าย/ขวา และหยุดที่เลขเป้าหมาย)',
        operator: 'หมุนวงแหวนกลอนตามทิศทางและจับจังหวะให้ล็อกเข้าที่',
      },
      LOST_OBJECT: {
        name: 'ค้นหาของลับ 🔎',
        category: 'Observation + Communication',
        guide: 'สังเกตจุดซ่อนของสิ่งของสำคัญ แล้วอธิบายจุดอ้างอิงให้ผู้ควบคุมหา',
        operator: 'ค้นหาและคลิกเลือกสิ่งของตามคำใบ้ของผู้นำทาง',
      },
      RISK_ROUTE: {
        name: 'เลือกทางเสี่ยง 🎲',
        category: 'Decision + Risk/Reward',
        guide: 'เปรียบเทียบทางปลอดภัย (ช้าแต่ชัวร์) กับทางลัดเสี่ยง (เร็วแต่ต้องระวัง)',
        operator: 'ร่วมตัดสินใจเลือกเส้นทางและควบคุมการผ่านด่าน',
      },
      SYSTEM_OVERRIDE: {
        name: 'ควบคุมระบบฉุกเฉิน ⚡',
        category: 'Multitasking + Pressure',
        guide: 'คอยเฝ้าระวังเกจความร้อน ความดัน และพลังงาน แล้วสั่งปรับทันที',
        operator: 'เลื่อนสไลเดอร์และสลับวาล์วเพื่อรักษาระดับสมดุลก่อนโอเวอร์โหลด',
      },
    },

    // Modifiers
    modifiers: {
      NONE: '',
      LOW_VISIBILITY: 'มองเห็นได้น้อย',
      TIME_PRESSURE: 'เวลากดดัน',
      MOVING_DATA: 'ข้อมูลกำลังเปลี่ยน',
      REVERSED_CONTROLS: 'ปุ่มกลับด้าน',
      HIDDEN_SYMBOLS: 'สัญลักษณ์ถูกซ่อน',
      LIMITED_HINTS: 'คำใบ้มีจำกัด',
      DOUBLE_OBJECTIVE: 'มีเป้าหมาย 2 อย่าง',
      FAKE_SIGNAL: 'มีสัญญาณหลอก',
      ROLE_INTERRUPTION: 'บทบาทถูกรบกวน',
      RAPID_CHANGE: 'ข้อมูลเปลี่ยนเร็ว',
    },

    // Chaos Events
    chaosEvents: {
      NONE: '',
      BLACKOUT: '⚫ ระบบไฟดับ',
      SIGNAL_FLIP: '🔄 สัญญาณกลับด้าน',
      SYSTEM_GLITCH: '⚠️ ระบบขัดข้อง',
      TIME_SPIKE: '⏱️ เวลาลดลงอย่างรวดเร็ว',
      ROLE_LOCK: '🔒 บทบาทถูกล็อกชั่วคราว',
      FALSE_SIGNAL: '❗ สัญญาณหลอก',
      warning: '⚠️ ระวัง! ระบบกำลังเปลี่ยนแปลง',
    },

    // Feedback
    feedback: {
      correct: '✅ ถูกต้อง!',
      wrong: '❌ ผิด! ลองใหม่อีกครั้ง',
      perfect: '⭐ ยอดเยี่ยม!',
      nearMiss: '😮 เกือบแล้ว!',
      timeout: '⏰ หมดเวลา!',
      syncSuccess: '⚡ ทำพร้อมกันสำเร็จ!',
      combo: '🔥 คอมโบ!',
      missionComplete: '🏆 ภารกิจสำเร็จ!',
      missionFailed: '💥 ภารกิจล้มเหลว',
      streak: '🔥 ต่อเนื่อง',
      wireWrong: '❌ ต่อสายผิด! ลองใหม่อีกครั้ง',
      wireSuccess: '✅ ต่อสายถูกต้อง!',
      trapHit: '💥 ชนกับดัก! เริ่มใหม่จากจุดเริ่มต้น',
      mixSuccess: '🧪 ผสมสารเคมีสำเร็จ!',
      scanSuccess: '🚨 สแกนเป้าหมายถูกต้อง!',
      lockSuccess: '🔓 ปลดล็อกสำเร็จ!',
      targetHit: '🎯 ยิงโดนเป้าหมาย!',
    },

    // HUD & Controls
    hud: {
      miniGameProgress: '🎮 เกมย่อยที่',
      timer: '⏱️ เหลือเวลา',
      urgentTimer: '⚠️ เหลือเวลาไม่มากแล้ว!',
      exit: 'ออกจากเกม',
      step: 'ขั้นตอนที่',
      position: 'ตำแหน่งปัจจุบัน',
      up: 'ขึ้น',
      down: 'ลง',
      left: 'ซ้าย',
      right: 'ขวา',
      fire: '🎯 ยิง!',
      scan: '🚨 สแกน!',
      mix: '🧪 ผสม!',
      rotate: '🔄 หมุน',
      pulseTap: 'กดจังหวะพลังงาน',
      switchOn: 'เปิด (ON)',
      switchOff: 'ปิด (OFF)',
      quickPromptsTitle: 'ส่งคำพูดด่วน:',
      target: 'เป้าหมาย:',
      safeOption: '🛡️ ทางปลอดภัย (มั่นคง)',
      riskOption: '⚡ ทางลัดเสี่ยง (โบนัสคะแนน)',
    },

    // Results & Rating
    results: {
      victoryTitle: '🏆 ภารกิจสำเร็จ!',
      victorySubtitle: 'เก่งมาก! สื่อสารและประสานงานกันได้อย่างยอดเยี่ยม',
      defeatTitle: '💥 ภารกิจล้มเหลว',
      defeatSubtitle: 'เวลาหมดหรือระบบขัดข้อง ลองวางแผนกันใหม่แล้วเริ่มอีกครั้ง!',
      teamScore: 'คะแนนรวม',
      coopRating: 'ระดับความเข้าขา',
      ratings: {
        S: '🏆 S — ยอดเยี่ยม',
        A: '🥇 A — เก่งมาก',
        B: '🥈 B — ดี',
        C: '🥉 C — ลองอีกครั้ง',
      },
      nextMission: '🔄 สลับบทบาท & สุ่มชุดมินิเกมใหม่',
      playAgain: '🔄 เล่นอีกครั้ง',
      endlessMode: '♾️ เล่นโหมดไม่สิ้นสุด (Endless)',
      returnToRoom: '🚪 กลับห้องหลัก',
    },

    // Quick Prompts
    quickPrompts: [
      '↑ ขึ้น',
      '↓ ลง',
      '← ซ้าย',
      '→ ขวา',
      '🔴 แดง',
      '🔵 น้ำเงิน',
      '🟢 เขียว',
      '⚡ ตอนนี้!',
      '✋ รอก่อน!',
      '✅ ถูกแล้ว!',
      '⚠️ ระวัง!',
      '🔄 สลับ!',
    ],
  },
};
