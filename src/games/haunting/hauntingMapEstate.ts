/**
 * THE HAUNTING 3.8 — Handcrafted Estate Architecture, Room Personality Engine & Interior Props
 *
 * Implements:
 * - Room Personality System (Furniture sets, Secondary Props, Weathering, and 5-Tier Horror Variants)
 * - Explicit 6-Face Room Boundary Model (North, South, East, West, Up, Down) for all 13 Interior Rooms
 * - Complete Victorian Mansion Physical Building Shell (North, South, West, East Facades, Porch, Gables)
 * - 4 Fluted Stone Porch Pillars & Multi-Tier Stone Steps
 * - Room-Specific Environmental Horror Anomalies Catalog (Piano, Clock, Rocking horse, Falling book, etc.)
 * - Finite Playable World Boundary (minX: -30, maxX: 28, minZ: -30, maxZ: 34)
 * - Deterministic Ground Height Engine (getEstateGroundHeight) for stairs, cellar, and upper floor
 * - 4-Tier Lighting Profiles assigned across all 18 Estate Zones
 * - 10 Open Archways for fluid continuous exploration
 * - Complete World Colliders (Outer perimeter fencing, mansion walls, balustrades, major landmarks)
 */

import type { BoxCollider } from './hauntingCollision';

export type LightingTier = 'SAFE_BRIGHT' | 'DIM' | 'DARK' | 'HORROR_EVENT' | 'OUTDOOR_MOONLIGHT';

export const WORLD_BOUNDS = {
  minX: -30,
  maxX: 28,
  minZ: -30,
  maxZ: 34,
};

export type RoomFaceType =
  | 'WALL'
  | 'OPEN_ARCH'
  | 'DOOR'
  | 'STAIR'
  | 'BALCONY'
  | 'WINDOW'
  | 'CEILING'
  | 'FLOOR';

export interface RoomBoundarySpec {
  roomId: string;
  roomName: string;
  category: 'GROUND_FLOOR' | 'UPPER_FLOOR' | 'BASEMENT';
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number; floorH: number; ceilH: number };
  faces: {
    north: { type: RoomFaceType; targetId?: string; description: string };
    south: { type: RoomFaceType; targetId?: string; description: string };
    east: { type: RoomFaceType; targetId?: string; description: string };
    west: { type: RoomFaceType; targetId?: string; description: string };
    up: { type: RoomFaceType; targetId?: string; description: string };
    down: { type: RoomFaceType; targetId?: string; description: string };
  };
}

export interface RoomPersonalityProfile {
  roomId: string;
  roomName: string;
  functionDesc: string;
  weathering: 'LIGHT' | 'AGED' | 'MODERATE' | 'HEAVY' | 'DIRTY';
  primaryFurniture: string[];
  secondaryProps: string[];
  storytellingNotes: string;
  horrorVariants: {
    normal: string;
    uneasy: string;
    strange: string;
    scary: string;
    rare: string;
  };
}

export interface EstateZone {
  id: string;
  name: string;
  category: 'OUTDOOR' | 'GROUND_FLOOR' | 'UPPER_FLOOR' | 'BASEMENT';
  bounds: {
    minX: number;
    minZ: number;
    maxX: number;
    maxZ: number;
    floorLevel: number; // -1: Cellar, 0: Ground/Outdoor, 1: Upper
  };
  floorHeight: number;
  ceilingHeight: number;
  isOutdoor: boolean;
  lightingTier: LightingTier;
  ambientLightColor: number;
  ambientIntensity: number;
  pointLight?: {
    color: number;
    intensity: number;
    distance: number;
    pos: { x: number; y: number; z: number };
  };
  landmarks: string[];
  connectedZones: string[];
  spawnWeight: number;
}

export interface EstateOpenArchway {
  id: string;
  name: string;
  fromZone: string;
  toZone: string;
  center: { x: number; y: number; z: number };
  width: number;
  height: number;
  orientation: 'NORTH_SOUTH' | 'EAST_WEST';
}

export interface EstateDoorDef {
  id: string;
  name: string;
  zoneId: string;
  pos: { x: number; y: number; z: number };
  rotY: number;
  width: number;
  height: number;
  isLocked: boolean;
  keyRequiredId?: string;
  isExitDoor: boolean;
  promptText: string;
}

export interface EstateLandmark {
  id: string;
  name: string;
  zoneId: string;
  pos: { x: number; y: number; z: number };
  rotY: number;
  type: 'CLOCK' | 'CAR' | 'TREE' | 'PIANO' | 'STAIRCASE' | 'MIRROR' | 'GENERATOR' | 'GATE' | 'ALTAR' | 'DESK' | 'PORCH' | 'TOYS' | 'TUB';
  interactive: boolean;
  promptText?: string;
}

export interface RoomEnvironmentalAnomaly {
  id: string;
  zoneId: string;
  name: string;
  description: string;
  soundType: 'PIANO' | 'CLOCK' | 'CREAK' | 'WHISPER' | 'DRIP' | 'TOY' | 'PIPE' | 'KNOCK';
  intensity: number; // 1 to 5
  isSubtle: boolean;
}

export type EstateObjectiveType =
  | 'RESTORE_GENERATOR'
  | 'ESTATE_MASTER_KEY'
  | 'RECOVER_HEIRLOOMS'
  | 'CAR_ESCAPE';

export interface ObjectiveItem {
  id: string;
  name: string;
  zoneId: string;
  pos: { x: number; y: number; z: number };
  icon: string;
  collected: boolean;
  description: string;
}

export interface EstateObjectiveState {
  type: EstateObjectiveType;
  title: string;
  description: string;
  itemsRequired: ObjectiveItem[];
  itemsCollectedCount: number;
  targetLandmarkId: string;
  isCompleted: boolean;
  escapeUnlocked: boolean;
  escapeLocationName: string;
  escapePos: { x: number; z: number };
}

// ─── Room Personality System (All 13 Interior Rooms) ─────────────────────────

export const ROOM_PERSONALITY_PROFILES: Record<string, RoomPersonalityProfile> = {
  zone_grand_foyer: {
    roomId: 'zone_grand_foyer',
    roomName: 'Grand Foyer (ห้องโถงใหญ่)',
    functionDesc: 'ห้องต้อนรับแขกของคฤหาสน์หรู',
    weathering: 'LIGHT',
    primaryFurniture: ['Grandfather Clock', 'Grand Staircase', 'Chandelier', 'Console Tables', 'Area Rug'],
    secondaryProps: ['Portrait Paintings', 'Brass Candlesticks', 'Umbrella Stand', 'Marble Bust', 'Stair Runner'],
    storytellingNotes: 'ภาพวาดตระกูลวานิช บ่งบอกความมั่งคั่งในอดีต แต่มีฝุ่นเกาะและสีซีดจาง',
    horrorVariants: {
      normal: 'โคมไฟระย้าและนาฬิกาโบราณสงบเงียบ',
      uneasy: 'นาฬิกาโบราณดังขึ้นเอง 3 ครั้งเบาๆ',
      strange: 'เงาของโคมไฟระย้าแกว่งไหวทั้งที่ไม่มีลม',
      scary: 'เสียงฝีเท้าเดินลงบันไดวนใหญ่แต่ไม่มีคน',
      rare: 'เงาร่างดำยืนจ้องลงมาจากระเบียงชั้นบน',
    },
  },
  zone_living_room: {
    roomId: 'zone_living_room',
    roomName: 'Living Room (ห้องนั่งเล่น)',
    functionDesc: 'พื้นที่พักผ่อนและสังสรรค์หลักของครอบครัว',
    weathering: 'AGED',
    primaryFurniture: ['Grand Piano', 'Fireplace', 'Chesterfield Sofa', 'Armchairs', 'Coffee Table'],
    secondaryProps: ['Old Newspapers', 'Candle Sconces', 'Floor Bookshelf', 'Framed Photos', 'Velvet Curtains'],
    storytellingNotes: 'โน้ตเพลงเปียโนถูกกางทิ้งไว้ และเถ้าถ่านในเตาผิงยังคงมีไอร้อนจางๆ',
    horrorVariants: {
      normal: 'เปียโนและเตาผิงสงบเงียบ',
      uneasy: 'มีเสียงดีดคีย์เปียโนเดี่ยว 1 ครั้ง',
      strange: 'เก้าอี้อาร์มแชร์หมุนหันเข้าหาเตาผิงเอง',
      scary: 'ผ้าม่านหน้าต่างสะบัดแรงพร้อมเสียงเปียโนรัว',
      rare: 'เงาคนนั่งเล่นเปียโนปรากฏขึ้นชั่วพริบตา',
    },
  },
  zone_dining_hall: {
    roomId: 'zone_dining_hall',
    roomName: 'Dining Hall (ห้องอาหาร)',
    functionDesc: 'โต๊ะจัดเลี้ยงทางการของตระกูล',
    weathering: 'AGED',
    primaryFurniture: ['Long Dining Table', '8 Carved Dining Chairs', 'Sideboard Credenza', 'Chandelier'],
    secondaryProps: ['Silver Tableware', 'Wine Decanter', 'Candelabra', 'Porcelain Plates', 'Table Runner'],
    storytellingNotes: 'จานอาหารและแก้วไวน์ถูกจัดเตรียมไว้สำหรับงานเลี้ยงที่ไม่เคยเกิดขึ้น',
    horrorVariants: {
      normal: 'โต๊ะอาหารจัดเรียงเรียบร้อย',
      uneasy: 'ช้อนส้อมสั่นสะเทือนเบาๆ บนโต๊ะ',
      strange: 'เก้าอี้ตัวหนึ่งถูกดันเลื่อนออกจากโต๊ะเอง',
      scary: 'แก้วไวน์ตกแตกและไฟโคมระย้ากระพริบ',
      rare: 'เงาร่างนั่งรอบโต๊ะอาหารในความมืด',
    },
  },
  zone_kitchen: {
    roomId: 'zone_kitchen',
    roomName: 'Kitchen (ห้องครัว)',
    functionDesc: 'ครัวปรุงอาหารและทางลงสู่ห้องใต้ดิน',
    weathering: 'MODERATE',
    primaryFurniture: ['Cooking Stove', 'Center Prep Island', 'Sink Counter', 'Pantry Shelves', 'Cellar Trapdoor'],
    secondaryProps: ['Copper Pots & Pans', 'Cutting Board', 'Ceramic Jars', 'Tin Cans', 'Kitchen Towels'],
    storytellingNotes: 'มีดทำครัวและหม้อทองแดงถูกทิ้งไว้กะทันหันราวกับคนทำอาหารวิ่งหนีออกไป',
    horrorVariants: {
      normal: 'อุปกรณ์ครัววางนิ่ง',
      uneasy: 'ก๊อกน้ำอ่างล้างจานหยดเป็นจังหวะ',
      strange: 'ประตูตู้กับข้าวเปิดอ้าออกเอง',
      scary: 'หม้อทองแดงหล่นกระแทกพื้นเสียงดัง',
      rare: 'ประตูกลห้องใต้ดินขยับเปิดขึ้นช้าๆ',
    },
  },
  zone_study: {
    roomId: 'zone_study',
    roomName: 'Study / Library (ห้องทำงาน)',
    functionDesc: 'ห้องทำงานส่วนตัวและบันทึกความลับของเจ้าของบ้าน',
    weathering: 'AGED',
    primaryFurniture: ['Executive Mahogany Desk', 'Leather Desk Chair', 'Bookshelves', 'Reading Armchair'],
    secondaryProps: ['Banker Lamp', 'Open Ledger', 'Inkwell & Quill', 'Magnifying Glass', 'Whiskey Glass'],
    storytellingNotes: 'เอกสารบนโต๊ะระบุถึงหนี้สินและพิธีกรรมโบราณที่เจ้าของบ้านพยายามค้นคว้า',
    horrorVariants: {
      normal: 'หนังสือและโต๊ะทำงานเงียบสงบ',
      uneasy: 'หนังสือเล่มหนึ่งเลื่อนออกจากชั้น',
      strange: 'หนังสือตกลงสู่พื้นพร้อมเสียงกระซิบ',
      scary: 'โคมไฟโต๊ะทำงานดับวูบและมีเสียงขูดกระดาษ',
      rare: 'เงาร่างไร้หัวยืนอ่านหนังสือที่มุมห้อง',
    },
  },
  zone_garage: {
    roomId: 'zone_garage',
    roomName: 'Garage (โรงรถ)',
    functionDesc: 'โรงซ่อมบำรุงและเก็บเครื่องมือช่าง',
    weathering: 'DIRTY',
    primaryFurniture: ['Carpenter Workbench', 'Tool Rack', 'Metal Shelving', 'Tire Stacks'],
    secondaryProps: ['Vise', 'Wrenches & Saws', 'Oil Cans', 'Toolbox', 'Spare Battery'],
    storytellingNotes: 'รถยนต์โบราณจอดอยู่ด้านนอก และเครื่องมือซ่อมถูกวางทิ้งค้างไว้บนโต๊ะ',
    horrorVariants: {
      normal: 'เครื่องมือวางนิ่งบนโต๊ะช่าง',
      uneasy: 'เสียงเครื่องมือเหล็กกระทบกันเบาๆ',
      strange: 'ไฟนีออนกระพริบติดๆ ดับๆ',
      scary: 'ประแจหล่นลงจากแผงแขวนเครื่องมือ',
      rare: 'มีรอยมือคราบน้ำมันสีดำปรากฏบนกำแพง',
    },
  },
  zone_upstairs_gallery: {
    roomId: 'zone_upstairs_gallery',
    roomName: 'Upper Gallery (ระเบียงภาพวาดชั้นบน)',
    functionDesc: 'แกลเลอรีภาพถ่ายบรรพบุรุษและทางเดินเชื่อมห้องนอน',
    weathering: 'LIGHT',
    primaryFurniture: ['Crimson Runner Rug', 'Console Tables', 'Balustrade', 'Parlor Chairs'],
    secondaryProps: ['Vanich Family Portraits', 'Missing Picture Frame', 'Brass Wall Sconces', 'Marble Busts'],
    storytellingNotes: 'แกลเลอรีแสดงภาพถ่ายสมาชิกตระกูลครบทุกคน ยกเว้นกรอบรูปหนึ่งที่ถูกถอดออกอย่างลึกลับ',
    horrorVariants: {
      normal: 'ภาพวาดบนผนังเรียงรายสงบนิ่ง',
      uneasy: 'ดวงตาในภาพวาดดูเหมือนขยับตามผู้เล่น',
      strange: 'กรอบรูปอันหนึ่งเอียงเบี้ยวอย่างกะทันหัน',
      scary: 'ภาพวาดตระกูลเปลี่ยนเป็นใบหน้ากรีดร้อง',
      rare: 'Phantom ลอยผ่านระเบียงไปยังห้องนอนเด็ก',
    },
  },
  zone_master_bedroom: {
    roomId: 'zone_master_bedroom',
    roomName: 'Master Bedroom (ห้องนอนใหญ่)',
    functionDesc: 'ห้องนอนหรูของเจ้าของคฤหาสน์',
    weathering: 'AGED',
    primaryFurniture: ['Four-Poster Canopy Bed', 'Twin Nightstands', 'Vanity Table', 'Carved Wardrobe'],
    secondaryProps: ['Three-Fold Mirror', 'Perfume Bottles', 'Jewelry Box', 'Brass Lamps', 'Floor Rug'],
    storytellingNotes: 'บนโต๊ะเครื่องแป้งมีล็อกเก็ตและจดหมายลาตายที่เขียนไม่จบ',
    horrorVariants: {
      normal: 'เตียงเสาและกระจกโต๊ะเครื่องแป้งนิ่งสงบ',
      uneasy: 'กระจกโต๊ะเครื่องแป้งเกิดฝ้ามัวขึ้นมาเอง',
      strange: 'ประตูตู้เสื้อผ้าเปิดแง้มออกช้าๆ',
      scary: 'ผ้าคลุมเตียงขยับเหมือนมีคนนอนอยู่ข้างใต้',
      rare: 'เงาผู้หญิงในชุดราตรีปรากฏในกระจก',
    },
  },
  zone_child_bedroom: {
    roomId: 'zone_child_bedroom',
    roomName: 'Child Bedroom (ห้องนอนเด็ก)',
    functionDesc: 'ห้องนอนของบุตรสาวตระกูลวานิช',
    weathering: 'AGED',
    primaryFurniture: ['Child Bed', 'Rocking Horse', 'Vintage Toybox', 'Small Study Desk'],
    secondaryProps: ['Alphabet Blocks', 'Rag Doll', 'Child Drawings', 'Toy Train', 'Small Lamp'],
    storytellingNotes: 'ภาพวาดดินสอสีบนโต๊ะแสดงภาพ "เพื่อนตัวดำในตู้เสื้อผ้า" ที่เด็กวาดไว้ก่อนหายตัวไป',
    horrorVariants: {
      normal: 'ของเล่นและม้าโยกวางอยู่นิ่งๆ',
      uneasy: 'ม้าโยกหันหัวตรงมาทางประตูทางเข้า',
      strange: 'กล่องของเล่นเปิดอ้าออกเองพร้อมบล็อกไม้หล่น',
      scary: 'ม้าโยกแกว่งเองไปมาพร้อมเสียงเพลงกล่อมเด็ก',
      rare: 'Crawler คลานออกมาจากใต้เตียงเด็ก',
    },
  },
  zone_guest_bedroom: {
    roomId: 'zone_guest_bedroom',
    roomName: 'Guest Bedroom (ห้องนอนแขก)',
    functionDesc: 'ห้องพักสำหรับแขกคนสำคัญ',
    weathering: 'MODERATE',
    primaryFurniture: ['Wrought-Iron Bed', 'Single Nightstand', 'Old Wardrobe', 'Side Chair'],
    secondaryProps: ['Vintage Leather Suitcase', 'Candleholder', 'Old Tweed Coat', 'Framed Landscape'],
    storytellingNotes: 'กระเป๋าเดินทางถูกจัดเตรียมไว้แต่ไม่เคยถูกหยิบออกไป',
    horrorVariants: {
      normal: 'เตียงนอนเหล็กดัดสงบเงียบ',
      uneasy: 'เสื้อโค้ตบนราวแขวนแกว่งไหวเบาๆ',
      strange: 'กระเป๋าเดินทางสั่นสะเทือนเบาๆ',
      scary: 'ประตูตู้เสื้อผ้ากระแทกปิดเสียงดัง',
      rare: 'Hanging ห้อยหัวลงมาจากมุมเพดานห้อง',
    },
  },
  zone_bathroom: {
    roomId: 'zone_bathroom',
    roomName: 'Bathroom (ห้องน้ำชั้นสอง)',
    functionDesc: 'ห้องน้ำสไตล์วิกตอเรียน',
    weathering: 'MODERATE',
    primaryFurniture: ['Clawfoot Bathtub', 'Pedestal Sink', 'Medicine Cabinet', 'Towel Rack'],
    secondaryProps: ['Tarnished Mirror', 'Brass Faucet', 'Stained Linens', 'Soap Dish', 'Porcelain Jar'],
    storytellingNotes: 'อ่างอาบน้ำขาตั้งมีคราบสนิมสีเลือดและท่อประปาเก่า',
    horrorVariants: {
      normal: 'อ่างอาบน้ำและกระจกสงบเงียบ',
      uneasy: 'เสียงเคาะท่อประปาเป็นจังหวะในผนัง',
      strange: 'ก๊อกน้ำอ่างอาบน้ำไหลเป็นน้ำสีแดงสนิม',
      scary: 'กระจกห้องน้ำแตกร้าวพร้อมเสียงกรีดร้อง',
      rare: 'มือเปื้อนเลือดโผล่ขึ้นมาจากขอบอ่างอาบน้ำ',
    },
  },
  zone_wine_cellar: {
    roomId: 'zone_wine_cellar',
    roomName: 'Wine Cellar (ห้องเก็บไวน์ใต้ดิน)',
    functionDesc: 'ห้องเก็บไวน์และห้องใต้ดินหินโบราณ',
    weathering: 'HEAVY',
    primaryFurniture: ['Floor-to-Ceiling Wine Racks', 'Oak Wine Barrels', 'Stone Arches'],
    secondaryProps: ['Dusty Wine Bottles', 'Iron Wall Lanterns', 'Wooden Storage Crates', 'Cobwebs'],
    storytellingNotes: 'ชั้นวางไวน์มีไวน์ปี 1920 หลงเหลืออยู่ และมีรอยขีดนับวันบนผนังหิน',
    horrorVariants: {
      normal: 'ขวดไวน์และถังไม้สงบนิ่งในความมืด',
      uneasy: 'เสียงไอน้ำและท่อแรงดันรั่วเบาๆ',
      strange: 'ขวดไวน์บนชั้นสั่นกระทบกันกราว',
      scary: 'ขวดไวน์ตกแตกและไฟกระพริบดับสนิท',
      rare: 'Stalker ยืนนิ่งอยู่หลังแถวชั้นวางไวน์',
    },
  },
  zone_generator_room: {
    roomId: 'zone_generator_room',
    roomName: 'Generator Room (ห้องเครื่องกำเนิดไฟฟ้า)',
    functionDesc: 'ห้องเครื่องจักรและระบบไฟฟ้าหลักของคฤหาสน์',
    weathering: 'HEAVY',
    primaryFurniture: ['Diesel Generator Machine', 'Breaker Switchboard', 'Metal Utility Shelving'],
    secondaryProps: ['Dial Gauges', 'Exposed Conduit Pipes', 'Spare Fuel Cans', 'Emergency Cyan Light'],
    storytellingNotes: 'เครื่องกำเนิดไฟฟ้ารอการเติมน้ำมันและหัวเทียนเพื่อคืนระบบไฟให้คฤหาสน์',
    horrorVariants: {
      normal: 'เครื่องกำเนิดไฟฟ้านิ่งสนิท มีไฟฉุกเฉินสีฟ้ากระพริบ',
      uneasy: 'เข็มมิเตอร์ไฟฟ้ากระดิกขึ้นลง',
      strange: 'เสียงประกายไฟช็อตและควันลอยขึ้น',
      scary: 'ไฟฉุกเฉินเปลี่ยนเป็นสีแดงพร้อมเสียงหวอ',
      rare: 'Ambusher พุ่งตัวออกมาจากมุมมืดหลังเครื่องกำเนิดไฟ',
    },
  },
};

// ─── Explicit 6-Face Room Boundary Specifications (All 13 Interior Rooms) ────

export const ROOM_BOUNDARY_SPECS: Record<string, RoomBoundarySpec> = {
  zone_grand_foyer: {
    roomId: 'zone_grand_foyer',
    roomName: 'Grand Foyer (ห้องโถงใหญ่)',
    category: 'GROUND_FLOOR',
    bounds: { minX: -8, maxX: 8, minZ: -6, maxZ: 6, floorH: 0, ceilH: 7.2 },
    faces: {
      north: { type: 'DOOR', targetId: 'door_front_gate', description: 'Double Entrance Door (x = 0, z = -6)' },
      south: { type: 'STAIR', targetId: 'zone_upstairs_gallery', description: 'Grand Staircase to Upper Gallery (z = 6)' },
      east: { type: 'OPEN_ARCH', targetId: 'zone_dining_hall', description: 'Molded Archway to Dining Hall (x = 8, z = 0)' },
      west: { type: 'OPEN_ARCH', targetId: 'zone_living_room', description: 'Molded Archway to Living Room (x = -8, z = 0)' },
      up: { type: 'BALCONY', targetId: 'zone_upstairs_gallery', description: 'Double-Height Void & Upper Gallery Balustrade (y = 3.6m to 7.6m)' },
      down: { type: 'FLOOR', description: 'Polished Oak Parquet Floor (y = 0.0m)' },
    },
  },
  zone_living_room: {
    roomId: 'zone_living_room',
    roomName: 'Living Room (ห้องนั่งเล่น)',
    category: 'GROUND_FLOOR',
    bounds: { minX: -22, maxX: -8, minZ: -6, maxZ: 6, floorH: 0, ceilH: 3.5 },
    faces: {
      north: { type: 'WINDOW', description: 'Victorian Bay Window to Front Yard (z = -6)' },
      south: { type: 'OPEN_ARCH', targetId: 'zone_study', description: 'Molded Archway to Study (z = 6, x = -15)' },
      east: { type: 'OPEN_ARCH', targetId: 'zone_grand_foyer', description: 'Molded Archway to Grand Foyer (x = -8, z = 0)' },
      west: { type: 'OPEN_ARCH', targetId: 'zone_garage', description: 'Passage to Garage (x = -22, z = 6)' },
      up: { type: 'CEILING', description: 'Ground Floor Plaster Ceiling (y = 3.5m)' },
      down: { type: 'FLOOR', description: 'Oak Parquet Floor with Persian Rug (y = 0.0m)' },
    },
  },
  zone_dining_hall: {
    roomId: 'zone_dining_hall',
    roomName: 'Dining Hall (ห้องอาหาร)',
    category: 'GROUND_FLOOR',
    bounds: { minX: 8, maxX: 22, minZ: -6, maxZ: 6, floorH: 0, ceilH: 3.5 },
    faces: {
      north: { type: 'WINDOW', description: 'Victorian Bay Window to Front Lawn (z = -6)' },
      south: { type: 'OPEN_ARCH', targetId: 'zone_kitchen', description: 'Molded Archway to Kitchen (z = 6, x = 15)' },
      east: { type: 'WINDOW', description: 'Side Window to East Garden (x = 22, z = 0)' },
      west: { type: 'OPEN_ARCH', targetId: 'zone_grand_foyer', description: 'Molded Archway to Grand Foyer (x = 8, z = 0)' },
      up: { type: 'CEILING', description: 'Ground Floor Plaster Ceiling (y = 3.5m)' },
      down: { type: 'FLOOR', description: 'Polished Oak Parquet Floor (y = 0.0m)' },
    },
  },
  zone_kitchen: {
    roomId: 'zone_kitchen',
    roomName: 'Kitchen (ห้องครัว)',
    category: 'GROUND_FLOOR',
    bounds: { minX: 8, maxX: 22, minZ: 6, maxZ: 18, floorH: 0, ceilH: 3.5 },
    faces: {
      north: { type: 'OPEN_ARCH', targetId: 'zone_dining_hall', description: 'Molded Archway to Dining Hall (z = 6, x = 15)' },
      south: { type: 'DOOR', targetId: 'zone_backyard', description: 'Rear Exit Door to Backyard (z = 18, x = 15)' },
      east: { type: 'WINDOW', description: 'Kitchen Side Windows to Garden (x = 22)' },
      west: { type: 'DOOR', targetId: 'zone_wine_cellar', description: 'Trapdoor Staircase to Cellar (x = 18, z = 12)' },
      up: { type: 'CEILING', description: 'Ground Floor Plaster Ceiling (y = 3.5m)' },
      down: { type: 'FLOOR', description: 'Victorian Checkered Tile Floor (y = 0.0m)' },
    },
  },
  zone_study: {
    roomId: 'zone_study',
    roomName: 'Study / Library (ห้องทำงาน)',
    category: 'GROUND_FLOOR',
    bounds: { minX: -22, maxX: -8, minZ: 6, maxZ: 18, floorH: 0, ceilH: 3.5 },
    faces: {
      north: { type: 'OPEN_ARCH', targetId: 'zone_living_room', description: 'Molded Archway to Living Room (z = 6, x = -15)' },
      south: { type: 'WINDOW', description: 'Study Windows to Backyard (z = 18)' },
      east: { type: 'OPEN_ARCH', targetId: 'zone_grand_foyer', description: 'Molded Archway to Foyer/Stair Corridor (x = -8, z = 10)' },
      west: { type: 'WALL', description: 'West Solid Exterior Wall to Garage (x = -22)' },
      up: { type: 'CEILING', description: 'Ground Floor Plaster Ceiling (y = 3.5m)' },
      down: { type: 'FLOOR', description: 'Dark Wood Plank Floor (y = 0.0m)' },
    },
  },
  zone_garage: {
    roomId: 'zone_garage',
    roomName: 'Garage (โรงรถ)',
    category: 'GROUND_FLOOR',
    bounds: { minX: -28, maxX: -22, minZ: 0, maxZ: 16, floorH: 0, ceilH: 3.5 },
    faces: {
      north: { type: 'DOOR', targetId: 'zone_driveway', description: 'Garage Wooden Double Doors to Driveway (z = 0)' },
      south: { type: 'WALL', description: 'Garage South Wall to Backyard (z = 16)' },
      east: { type: 'OPEN_ARCH', targetId: 'zone_living_room', description: 'Passage to Living Room (x = -22, z = 6)' },
      west: { type: 'WALL', description: 'Garage West Outer Wall (x = -28)' },
      up: { type: 'CEILING', description: 'Garage Concrete Ceiling (y = 3.5m)' },
      down: { type: 'FLOOR', description: 'Concrete Floor (y = 0.0m)' },
    },
  },
  zone_upstairs_gallery: {
    roomId: 'zone_upstairs_gallery',
    roomName: 'Upper Gallery & Balcony (ระเบียงชั้นบน)',
    category: 'UPPER_FLOOR',
    bounds: { minX: -8, maxX: 8, minZ: -4, maxZ: 8, floorH: 3.6, ceilH: 3.6 },
    faces: {
      north: { type: 'BALCONY', targetId: 'zone_grand_foyer', description: 'Balustrade overlooking Grand Foyer (z = -4)' },
      south: { type: 'STAIR', targetId: 'zone_grand_foyer', description: 'Staircase Top Landing (z = 8)' },
      east: { type: 'DOOR', targetId: 'zone_guest_bedroom', description: 'Door to Guest Bed (x = 8, z = 2) & Arch to Bath (z = 10)' },
      west: { type: 'DOOR', targetId: 'zone_master_bedroom', description: 'Door to Master Bed (x = -8, z = 2) & Arch to Child (z = 10)' },
      up: { type: 'CEILING', description: 'Upper Gallery Coffered Ceiling (y = 7.2m)' },
      down: { type: 'FLOOR', description: 'Upper Floor Slab (y = 3.6m)' },
    },
  },
  zone_master_bedroom: {
    roomId: 'zone_master_bedroom',
    roomName: 'Master Bedroom (ห้องนอนใหญ่)',
    category: 'UPPER_FLOOR',
    bounds: { minX: -22, maxX: -8, minZ: -4, maxZ: 6, floorH: 3.6, ceilH: 3.6 },
    faces: {
      north: { type: 'WINDOW', description: 'Front Facing Upper Window (z = -4)' },
      south: { type: 'WALL', description: 'Partition Wall to Child Bedroom (z = 6)' },
      east: { type: 'DOOR', targetId: 'zone_upstairs_gallery', description: 'Milestone Door to Gallery (x = -8, z = 2)' },
      west: { type: 'WINDOW', description: 'West Facing Side Window (x = -22)' },
      up: { type: 'CEILING', description: 'Upper Bedroom Ceiling (y = 7.2m)' },
      down: { type: 'FLOOR', description: 'Oak Parquet Floor (y = 3.6m)' },
    },
  },
  zone_child_bedroom: {
    roomId: 'zone_child_bedroom',
    roomName: 'Child Bedroom (ห้องนอนเด็ก)',
    category: 'UPPER_FLOOR',
    bounds: { minX: -22, maxX: -8, minZ: 6, maxZ: 18, floorH: 3.6, ceilH: 3.6 },
    faces: {
      north: { type: 'WALL', description: 'Partition Wall to Master Bedroom (z = 6)' },
      south: { type: 'WINDOW', description: 'Rear Upper Window to Backyard (z = 18)' },
      east: { type: 'OPEN_ARCH', targetId: 'zone_upstairs_gallery', description: 'Molded Archway to Upper Gallery (x = -8, z = 10)' },
      west: { type: 'WINDOW', description: 'West Facing Upper Window (x = -22)' },
      up: { type: 'CEILING', description: 'Upper Bedroom Ceiling (y = 7.2m)' },
      down: { type: 'FLOOR', description: 'Oak Parquet Floor (y = 3.6m)' },
    },
  },
  zone_guest_bedroom: {
    roomId: 'zone_guest_bedroom',
    roomName: 'Guest Bedroom (ห้องนอนแขก)',
    category: 'UPPER_FLOOR',
    bounds: { minX: 8, maxX: 22, minZ: -4, maxZ: 6, floorH: 3.6, ceilH: 3.6 },
    faces: {
      north: { type: 'WINDOW', description: 'Front Facing Upper Window (z = -4)' },
      south: { type: 'WALL', description: 'Partition Wall to Bathroom (z = 6)' },
      east: { type: 'WINDOW', description: 'East Facing Side Window (x = 22)' },
      west: { type: 'DOOR', targetId: 'zone_upstairs_gallery', description: 'Milestone Door to Gallery (x = 8, z = 2)' },
      up: { type: 'CEILING', description: 'Upper Bedroom Ceiling (y = 7.2m)' },
      down: { type: 'FLOOR', description: 'Oak Parquet Floor (y = 3.6m)' },
    },
  },
  zone_bathroom: {
    roomId: 'zone_bathroom',
    roomName: 'Bathroom (ห้องน้ำชั้นสอง)',
    category: 'UPPER_FLOOR',
    bounds: { minX: 8, maxX: 22, minZ: 6, maxZ: 18, floorH: 3.6, ceilH: 3.6 },
    faces: {
      north: { type: 'WALL', description: 'Partition Wall to Guest Bedroom (z = 6)' },
      south: { type: 'WINDOW', description: 'Rear Upper Window to Backyard (z = 18)' },
      east: { type: 'WINDOW', description: 'East Facing Upper Window (x = 22)' },
      west: { type: 'OPEN_ARCH', targetId: 'zone_upstairs_gallery', description: 'Molded Archway to Upper Gallery (x = 8, z = 10)' },
      up: { type: 'CEILING', description: 'Bathroom Ceiling (y = 7.2m)' },
      down: { type: 'FLOOR', description: 'Checkered Porcelain Tile Floor (y = 3.6m)' },
    },
  },
  zone_wine_cellar: {
    roomId: 'zone_wine_cellar',
    roomName: 'Wine Cellar (ห้องเก็บไวน์ใต้ดิน)',
    category: 'BASEMENT',
    bounds: { minX: 6, maxX: 20, minZ: 8, maxZ: 20, floorH: -3.5, ceilH: 3.0 },
    faces: {
      north: { type: 'STAIR', targetId: 'zone_kitchen', description: 'Stone Staircase Descent from Kitchen (z = 8)' },
      south: { type: 'WALL', description: 'Cellar Subterranean Stone Wall (z = 20)' },
      east: { type: 'WALL', description: 'Cellar Subterranean Stone Wall (x = 20)' },
      west: { type: 'OPEN_ARCH', targetId: 'zone_generator_room', description: 'Stone Archway to Generator Room (x = 6)' },
      up: { type: 'CEILING', description: 'Subterranean Stone Vault Ceiling (y = -0.5m)' },
      down: { type: 'FLOOR', description: 'Chiseled Stone Slab Floor (y = -3.5m)' },
    },
  },
  zone_generator_room: {
    roomId: 'zone_generator_room',
    roomName: 'Generator Room (ห้องเครื่องกำเนิดไฟฟ้า)',
    category: 'BASEMENT',
    bounds: { minX: -10, maxX: 6, minZ: 8, maxZ: 20, floorH: -3.5, ceilH: 3.0 },
    faces: {
      north: { type: 'WALL', description: 'Subterranean Stone Wall (z = 8)' },
      south: { type: 'WALL', description: 'Subterranean Stone Wall (z = 20)' },
      east: { type: 'OPEN_ARCH', targetId: 'zone_wine_cellar', description: 'Stone Archway to Wine Cellar (x = 6)' },
      west: { type: 'WALL', description: 'Subterranean Stone Wall (x = -10)' },
      up: { type: 'CEILING', description: 'Subterranean Stone Vault Ceiling (y = -0.5m)' },
      down: { type: 'FLOOR', description: 'Chiseled Stone Slab Floor (y = -3.5m)' },
    },
  },
};

// ─── 18 Handcrafted Estate Zones with 4-Tier Lighting Profiles ──────────────

export const ESTATE_ZONES: Record<string, EstateZone> = {
  // ── Outdoor Grounds (OUTDOOR_MOONLIGHT: Bright Blue Moonlight Fill) ──
  zone_front_gate: {
    id: 'zone_front_gate',
    name: 'ประตูรั้วคฤหาสน์ ⛩️',
    category: 'OUTDOOR',
    bounds: { minX: -12, minZ: -28, maxX: 12, maxZ: -20, floorLevel: 0 },
    floorHeight: 0,
    ceilingHeight: 14,
    isOutdoor: true,
    lightingTier: 'OUTDOOR_MOONLIGHT',
    ambientLightColor: 0x93c5fd,
    ambientIntensity: 0.68,
    landmarks: ['LANDMARK_FRONT_GATE'],
    connectedZones: ['zone_driveway', 'zone_front_yard'],
    spawnWeight: 1.0,
  },
  zone_driveway: {
    id: 'zone_driveway',
    name: 'ทางรถวิ่งหน้าคฤหาสน์ 🚗',
    category: 'OUTDOOR',
    bounds: { minX: -8, minZ: -20, maxX: 8, maxZ: -6, floorLevel: 0 },
    floorHeight: 0,
    ceilingHeight: 14,
    isOutdoor: true,
    lightingTier: 'OUTDOOR_MOONLIGHT',
    ambientLightColor: 0x93c5fd,
    ambientIntensity: 0.65,
    landmarks: ['LANDMARK_VINTAGE_CAR', 'LANDMARK_FRONT_PORCH'],
    connectedZones: ['zone_front_gate', 'zone_front_yard', 'zone_grand_foyer'],
    spawnWeight: 1.0,
  },
  zone_front_yard: {
    id: 'zone_front_yard',
    name: 'สนามหญ้าหน้าบ้าน & ต้นวิลโลว์ 🌳',
    category: 'OUTDOOR',
    bounds: { minX: -28, minZ: -20, maxX: -8, maxZ: -4, floorLevel: 0 },
    floorHeight: 0,
    ceilingHeight: 14,
    isOutdoor: true,
    lightingTier: 'OUTDOOR_MOONLIGHT',
    ambientLightColor: 0x93c5fd,
    ambientIntensity: 0.62,
    landmarks: ['LANDMARK_WITHERED_TREE'],
    connectedZones: ['zone_front_gate', 'zone_driveway', 'zone_side_garden'],
    spawnWeight: 0.8,
  },
  zone_side_garden: {
    id: 'zone_side_garden',
    name: 'สวนหย่อม & ศาลาหิน ⛲',
    category: 'OUTDOOR',
    bounds: { minX: 22, minZ: -14, maxX: 28, maxZ: 18, floorLevel: 0 },
    floorHeight: 0,
    ceilingHeight: 14,
    isOutdoor: true,
    lightingTier: 'OUTDOOR_MOONLIGHT',
    ambientLightColor: 0x93c5fd,
    ambientIntensity: 0.6,
    landmarks: ['LANDMARK_STONE_GAZEBO'],
    connectedZones: ['zone_driveway', 'zone_dining_hall', 'zone_backyard'],
    spawnWeight: 0.7,
  },
  zone_backyard: {
    id: 'zone_backyard',
    name: 'สวนหลังคฤหาสน์ & ประตูฉุกเฉิน 🚪',
    category: 'OUTDOOR',
    bounds: { minX: -20, minZ: 18, maxX: 20, maxZ: 32, floorLevel: 0 },
    floorHeight: 0,
    ceilingHeight: 14,
    isOutdoor: true,
    lightingTier: 'OUTDOOR_MOONLIGHT',
    ambientLightColor: 0x93c5fd,
    ambientIntensity: 0.58,
    landmarks: ['LANDMARK_ESCAPE_GATE'],
    connectedZones: ['zone_kitchen', 'zone_side_garden', 'zone_study', 'zone_garage'],
    spawnWeight: 0.6,
  },

  // ── Ground Floor Interior (SAFE_BRIGHT & DIM) ──
  zone_grand_foyer: {
    id: 'zone_grand_foyer',
    name: 'ห้องโถงใหญ่ & บันไดวน 🏛️',
    category: 'GROUND_FLOOR',
    bounds: { minX: -8, minZ: -6, maxX: 8, maxZ: 6, floorLevel: 0 },
    floorHeight: 0,
    ceilingHeight: 7.2,
    isOutdoor: false,
    lightingTier: 'SAFE_BRIGHT',
    ambientLightColor: 0xffecd1,
    ambientIntensity: 0.75,
    pointLight: {
      color: 0xffecd1,
      intensity: 3.2,
      distance: 20,
      pos: { x: 0, y: 5.5, z: 0 },
    },
    landmarks: ['LANDMARK_GRANDFATHER_CLOCK', 'LANDMARK_GRAND_STAIRCASE', 'LANDMARK_CHANDELIER'],
    connectedZones: ['zone_driveway', 'zone_living_room', 'zone_dining_hall', 'zone_study', 'zone_upstairs_gallery'],
    spawnWeight: 1.0,
  },
  zone_living_room: {
    id: 'zone_living_room',
    name: 'ห้องนั่งเล่น & เปียโนโบราณ 🎹',
    category: 'GROUND_FLOOR',
    bounds: { minX: -22, minZ: -6, maxX: -8, maxZ: 6, floorLevel: 0 },
    floorHeight: 0,
    ceilingHeight: 3.5,
    isOutdoor: false,
    lightingTier: 'SAFE_BRIGHT',
    ambientLightColor: 0xfde68a,
    ambientIntensity: 0.7,
    pointLight: {
      color: 0xf59e0b,
      intensity: 2.2,
      distance: 15,
      pos: { x: -15, y: 2.2, z: 0 },
    },
    landmarks: ['LANDMARK_ANTIQUE_PIANO', 'LANDMARK_FIREPLACE'],
    connectedZones: ['zone_grand_foyer', 'zone_garage'],
    spawnWeight: 0.8,
  },
  zone_dining_hall: {
    id: 'zone_dining_hall',
    name: 'ห้องรับประทานอาหาร 🍷',
    category: 'GROUND_FLOOR',
    bounds: { minX: 8, minZ: -6, maxX: 22, maxZ: 6, floorLevel: 0 },
    floorHeight: 0,
    ceilingHeight: 3.5,
    isOutdoor: false,
    lightingTier: 'SAFE_BRIGHT',
    ambientLightColor: 0xfef08a,
    ambientIntensity: 0.68,
    pointLight: {
      color: 0xfef08a,
      intensity: 2.0,
      distance: 14,
      pos: { x: 15, y: 2.6, z: 0 },
    },
    landmarks: ['LANDMARK_DINING_TABLE'],
    connectedZones: ['zone_grand_foyer', 'zone_kitchen', 'zone_side_garden'],
    spawnWeight: 0.8,
  },
  zone_kitchen: {
    id: 'zone_kitchen',
    name: 'ห้องครัว & ทางลงห้องใต้ดิน 🔪',
    category: 'GROUND_FLOOR',
    bounds: { minX: 8, minZ: 6, maxX: 22, maxZ: 18, floorLevel: 0 },
    floorHeight: 0,
    ceilingHeight: 3.5,
    isOutdoor: false,
    lightingTier: 'DIM',
    ambientLightColor: 0xe2e8f0,
    ambientIntensity: 0.52,
    landmarks: ['LANDMARK_CELLAR_ENTRANCE'],
    connectedZones: ['zone_dining_hall', 'zone_backyard', 'zone_wine_cellar'],
    spawnWeight: 0.7,
  },
  zone_study: {
    id: 'zone_study',
    name: 'ห้องทำงาน & ชั้นหนังสือลับ 📚',
    category: 'GROUND_FLOOR',
    bounds: { minX: -22, minZ: 6, maxX: -8, maxZ: 18, floorLevel: 0 },
    floorHeight: 0,
    ceilingHeight: 3.5,
    isOutdoor: false,
    lightingTier: 'DIM',
    ambientLightColor: 0xd97706,
    ambientIntensity: 0.55,
    pointLight: {
      color: 0xd97706,
      intensity: 1.5,
      distance: 10,
      pos: { x: -15, y: 1.8, z: 12 },
    },
    landmarks: ['LANDMARK_STUDY_DESK', 'LANDMARK_SECRET_BOOKSHELF'],
    connectedZones: ['zone_grand_foyer', 'zone_garage', 'zone_backyard'],
    spawnWeight: 0.7,
  },
  zone_garage: {
    id: 'zone_garage',
    name: 'โรงรถ & โต๊ะเครื่องมือช่าง 🔧',
    category: 'GROUND_FLOOR',
    bounds: { minX: -28, minZ: 0, maxX: -22, maxZ: 16, floorLevel: 0 },
    floorHeight: 0,
    ceilingHeight: 3.5,
    isOutdoor: false,
    lightingTier: 'DIM',
    ambientLightColor: 0x64748b,
    ambientIntensity: 0.48,
    landmarks: ['LANDMARK_TOOL_BENCH'],
    connectedZones: ['zone_living_room', 'zone_study', 'zone_backyard'],
    spawnWeight: 0.6,
  },

  // ── Upper Floor (DIM: Moonlit Gallery, Bedchambers, Child Room & Bath) ──
  zone_upstairs_gallery: {
    id: 'zone_upstairs_gallery',
    name: 'ระเบียงชั้นบน & แกลเลอรีรูปภาพ 🖼️',
    category: 'UPPER_FLOOR',
    bounds: { minX: -8, minZ: -4, maxX: 8, maxZ: 8, floorLevel: 1 },
    floorHeight: 3.6,
    ceilingHeight: 3.6,
    isOutdoor: false,
    lightingTier: 'DIM',
    ambientLightColor: 0xe0e7ff,
    ambientIntensity: 0.58,
    landmarks: ['LANDMARK_FAMILY_PORTRAIT'],
    connectedZones: ['zone_grand_foyer', 'zone_master_bedroom', 'zone_child_bedroom', 'zone_guest_bedroom', 'zone_bathroom'],
    spawnWeight: 0.8,
  },
  zone_master_bedroom: {
    id: 'zone_master_bedroom',
    name: 'ห้องนอนใหญ่ & โต๊ะเครื่องแป้ง 🛏️',
    category: 'UPPER_FLOOR',
    bounds: { minX: -22, minZ: -4, maxX: -8, maxZ: 6, floorLevel: 1 },
    floorHeight: 3.6,
    ceilingHeight: 3.6,
    isOutdoor: false,
    lightingTier: 'DIM',
    ambientLightColor: 0xc7d2fe,
    ambientIntensity: 0.5,
    landmarks: ['LANDMARK_VANITY_MIRROR', 'LANDMARK_CANOPY_BED'],
    connectedZones: ['zone_upstairs_gallery'],
    spawnWeight: 0.6,
  },
  zone_child_bedroom: {
    id: 'zone_child_bedroom',
    name: 'ห้องนอนเด็ก & ม้าโยกโบราณ 🎠',
    category: 'UPPER_FLOOR',
    bounds: { minX: -22, minZ: 6, maxX: -8, maxZ: 18, floorLevel: 1 },
    floorHeight: 3.6,
    ceilingHeight: 3.6,
    isOutdoor: false,
    lightingTier: 'DIM',
    ambientLightColor: 0xfbcfe8,
    ambientIntensity: 0.48,
    landmarks: ['LANDMARK_ROCKING_HORSE', 'LANDMARK_VINTAGE_TOYBOX'],
    connectedZones: ['zone_upstairs_gallery'],
    spawnWeight: 0.7,
  },
  zone_guest_bedroom: {
    id: 'zone_guest_bedroom',
    name: 'ห้องนอนแขก & ตู้เสื้อผ้าเก่า 🚪',
    category: 'UPPER_FLOOR',
    bounds: { minX: 8, minZ: -4, maxX: 22, maxZ: 6, floorLevel: 1 },
    floorHeight: 3.6,
    ceilingHeight: 3.6,
    isOutdoor: false,
    lightingTier: 'DIM',
    ambientLightColor: 0xc7d2fe,
    ambientIntensity: 0.48,
    landmarks: ['LANDMARK_OLD_WARDROBE'],
    connectedZones: ['zone_upstairs_gallery'],
    spawnWeight: 0.6,
  },
  zone_bathroom: {
    id: 'zone_bathroom',
    name: 'ห้องน้ำชั้นบน & อ่างอาบน้ำขาตั้ง 🛁',
    category: 'UPPER_FLOOR',
    bounds: { minX: 8, minZ: 6, maxX: 22, maxZ: 18, floorLevel: 1 },
    floorHeight: 3.6,
    ceilingHeight: 3.6,
    isOutdoor: false,
    lightingTier: 'DIM',
    ambientLightColor: 0x99f6e4,
    ambientIntensity: 0.46,
    landmarks: ['LANDMARK_CLAWFOOT_TUB'],
    connectedZones: ['zone_upstairs_gallery'],
    spawnWeight: 0.6,
  },

  // ── Cellar / Basement (DARK: High Tension Horror) ──
  zone_wine_cellar: {
    id: 'zone_wine_cellar',
    name: 'ห้องเก็บไวน์ใต้ดิน 🍾',
    category: 'BASEMENT',
    bounds: { minX: 6, minZ: 8, maxX: 20, maxZ: 20, floorLevel: -1 },
    floorHeight: -3.5,
    ceilingHeight: 3.0,
    isOutdoor: false,
    lightingTier: 'DARK',
    ambientLightColor: 0x334155,
    ambientIntensity: 0.35,
    landmarks: ['LANDMARK_WINE_RACKS'],
    connectedZones: ['zone_kitchen', 'zone_generator_room'],
    spawnWeight: 0.5,
  },
  zone_generator_room: {
    id: 'zone_generator_room',
    name: 'ห้องเครื่องกำเนิดไฟฟ้า ⚡',
    category: 'BASEMENT',
    bounds: { minX: -10, minZ: 8, maxX: 6, maxZ: 20, floorLevel: -1 },
    floorHeight: -3.5,
    ceilingHeight: 3.0,
    isOutdoor: false,
    lightingTier: 'DARK',
    ambientLightColor: 0x0ea5e9,
    ambientIntensity: 0.38,
    pointLight: {
      color: 0x0284c7,
      intensity: 1.6,
      distance: 8,
      pos: { x: -2, y: -2.2, z: 14 },
    },
    landmarks: ['LANDMARK_GENERATOR_MACHINE'],
    connectedZones: ['zone_wine_cellar'],
    spawnWeight: 0.5,
  },
};

// ─── Room-Specific Environmental Horror Anomalies ───────────────────────────

export const ESTATE_ENVIRONMENTAL_EVENTS: Record<string, RoomEnvironmentalAnomaly> = {
  foyer_clock_strike: {
    id: 'foyer_clock_strike',
    zoneId: 'zone_grand_foyer',
    name: 'เสียงนาฬิกาลูกตุ้มทองเหลืองตีระฆัง',
    description: 'นาฬิกาโบราณดังขึ้นเอง 3 ครั้ง พร้อมโคมไฟระย้าไหวเบาๆ',
    soundType: 'CLOCK',
    intensity: 1,
    isSubtle: true,
  },
  living_piano_key: {
    id: 'living_piano_key',
    zoneId: 'zone_living_room',
    name: 'เสียงดีดคีย์เปียโนเดี่ยว',
    description: 'คีย์เปียโนหลังใหญ่มีเสียงกดดังขึ้นเบาๆ ในห้องนั่งเล่น',
    soundType: 'PIANO',
    intensity: 2,
    isSubtle: true,
  },
  dining_silverware_vibrate: {
    id: 'dining_silverware_vibrate',
    zoneId: 'zone_dining_hall',
    name: 'เสียงช้อนส้อมสั่นสะเทือนบนโต๊ะอาหาร',
    description: 'จานชามและแก้วไวน์บนโต๊ะสั่นกระทบกันเบาๆ',
    soundType: 'KNOCK',
    intensity: 2,
    isSubtle: true,
  },
  kitchen_faucet_drip: {
    id: 'kitchen_faucet_drip',
    zoneId: 'zone_kitchen',
    name: 'เสียงก๊อกน้ำและตู้กับข้าวเปิดอ้า',
    description: 'ก๊อกน้ำอ่างล้างจานหยดเป็นจังหวะ และประตูตู้ขยับเปิดเอง',
    soundType: 'DRIP',
    intensity: 2,
    isSubtle: true,
  },
  study_falling_book: {
    id: 'study_falling_book',
    zoneId: 'zone_study',
    name: 'หนังสือตกจากชั้นและเสียงกระซิบ',
    description: 'หนังสือเล่มเก่าหล่นลงสู่พื้นพร้อมเสียงลมกระซิบข้างหู',
    soundType: 'WHISPER',
    intensity: 3,
    isSubtle: true,
  },
  child_rocking_horse: {
    id: 'child_rocking_horse',
    zoneId: 'zone_child_bedroom',
    name: 'ม้าโยกแกว่งเองช้าๆ',
    description: 'ม้าโยกไม้ในห้องนอนเด็กแกว่งเองไปมาอย่างช้าๆ ไร้คนจับ',
    soundType: 'TOY',
    intensity: 3,
    isSubtle: true,
  },
  bath_mirror_distortion: {
    id: 'bath_mirror_distortion',
    zoneId: 'zone_bathroom',
    name: 'เสียงเคาะท่อประปาในห้องน้ำ',
    description: 'ท่อน้ำสั่นสะเทือนและมีเสียงเคาะเป็นจังหวะจากผนังห้องน้ำ',
    soundType: 'PIPE',
    intensity: 2,
    isSubtle: true,
  },
  cellar_pipe_hiss: {
    id: 'cellar_pipe_hiss',
    zoneId: 'zone_wine_cellar',
    name: 'เสียงไอน้ำและท่อแรงดันรั่วใต้ดิน',
    description: 'ท่อเหล็กใต้ดินพ่นไอน้ำออกมาพร้อมไฟสถานะสีฟ้ากระพริบ',
    soundType: 'PIPE',
    intensity: 3,
    isSubtle: false,
  },
};

// ─── 10 Open Archways for Fluid Open-Plan Exploration ────────────────────────

export const ESTATE_OPEN_ARCHWAYS: EstateOpenArchway[] = [
  {
    id: 'arch_foyer_living',
    name: 'ซุ้มประตูห้องโถงสู่ห้องนั่งเล่น',
    fromZone: 'zone_grand_foyer',
    toZone: 'zone_living_room',
    center: { x: -8, y: 0, z: 0 },
    width: 2.8,
    height: 3.2,
    orientation: 'NORTH_SOUTH',
  },
  {
    id: 'arch_foyer_dining',
    name: 'ซุ้มประตูห้องโถงสู่ห้องรับประทานอาหาร',
    fromZone: 'zone_grand_foyer',
    toZone: 'zone_dining_hall',
    center: { x: 8, y: 0, z: 0 },
    width: 2.8,
    height: 3.2,
    orientation: 'NORTH_SOUTH',
  },
  {
    id: 'arch_dining_kitchen',
    name: 'ซุ้มประตูห้องอาหารสู่ห้องครัว',
    fromZone: 'zone_dining_hall',
    toZone: 'zone_kitchen',
    center: { x: 15, y: 0, z: 6 },
    width: 2.4,
    height: 3.0,
    orientation: 'EAST_WEST',
  },
  {
    id: 'arch_foyer_stair',
    name: 'ทางขึ้นบันไดวนใหญ่',
    fromZone: 'zone_grand_foyer',
    toZone: 'zone_grand_foyer',
    center: { x: 0, y: 0, z: 6 },
    width: 4.0,
    height: 4.0,
    orientation: 'EAST_WEST',
  },
  {
    id: 'arch_foyer_study',
    name: 'ซุ้มประตูห้องโถงสู่ห้องทำงาน',
    fromZone: 'zone_grand_foyer',
    toZone: 'zone_study',
    center: { x: -8, y: 0, z: 10 },
    width: 2.2,
    height: 3.0,
    orientation: 'NORTH_SOUTH',
  },
  {
    id: 'arch_living_garage',
    name: 'ซุ้มประตูห้องนั่งเล่นสู่โรงรถ',
    fromZone: 'zone_living_room',
    toZone: 'zone_garage',
    center: { x: -22, y: 0, z: 6 },
    width: 2.2,
    height: 3.0,
    orientation: 'NORTH_SOUTH',
  },
  {
    id: 'arch_kitchen_backyard',
    name: 'ประตูเปิดสู่สวนหลังบ้าน',
    fromZone: 'zone_kitchen',
    toZone: 'zone_backyard',
    center: { x: 15, y: 0, z: 18 },
    width: 2.4,
    height: 3.0,
    orientation: 'EAST_WEST',
  },
  {
    id: 'arch_garden_backyard',
    name: 'ทางเดินหินจากสวนสู่หลังบ้าน',
    fromZone: 'zone_side_garden',
    toZone: 'zone_backyard',
    center: { x: 18, y: 0, z: 8 },
    width: 3.5,
    height: 4.0,
    orientation: 'NORTH_SOUTH',
  },
  {
    id: 'arch_gallery_child',
    name: 'ซุ้มประตูแกลเลอรีสู่ห้องนอนเด็ก',
    fromZone: 'zone_upstairs_gallery',
    toZone: 'zone_child_bedroom',
    center: { x: -8, y: 3.6, z: 10 },
    width: 2.2,
    height: 3.0,
    orientation: 'NORTH_SOUTH',
  },
  {
    id: 'arch_gallery_bathroom',
    name: 'ซุ้มประตูแกลเลอรีสู่ห้องน้ำชั้นบน',
    fromZone: 'zone_upstairs_gallery',
    toZone: 'zone_bathroom',
    center: { x: 8, y: 3.6, z: 10 },
    width: 2.2,
    height: 3.0,
    orientation: 'NORTH_SOUTH',
  },
];

// ─── Exactly 5 Important Doors ───────────────────────────────────────────────

export const ESTATE_DOORS: Record<string, EstateDoorDef> = {
  door_front_gate: {
    id: 'door_front_gate',
    name: 'ประตูรั้วเหล็กดัดหน้าบ้าน',
    zoneId: 'zone_front_gate',
    pos: { x: 0, y: 0, z: -24 },
    rotY: 0,
    width: 2.6,
    height: 3.2,
    isLocked: true,
    keyRequiredId: 'item_master_key',
    isExitDoor: false,
    promptText: '[E] ประตูรั้วเหล็กดัดหน้าบ้านถูกล็อกไว้',
  },
  door_master_bedroom: {
    id: 'door_master_bedroom',
    name: 'ประตูห้องนอนใหญ่',
    zoneId: 'zone_upstairs_gallery',
    pos: { x: -8, y: 3.6, z: 2 },
    rotY: Math.PI / 2,
    width: 1.85,
    height: 2.4,
    isLocked: false,
    isExitDoor: false,
    promptText: '[E] เปิดประตูห้องนอนใหญ่',
  },
  door_guest_bedroom: {
    id: 'door_guest_bedroom',
    name: 'ประตูห้องนอนแขก',
    zoneId: 'zone_upstairs_gallery',
    pos: { x: 8, y: 3.6, z: 2 },
    rotY: -Math.PI / 2,
    width: 1.85,
    height: 2.4,
    isLocked: false,
    isExitDoor: false,
    promptText: '[E] เปิดประตูห้องนอนแขก',
  },
  door_cellar: {
    id: 'door_cellar',
    name: 'ประตูไม้สักลงห้องใต้ดิน',
    zoneId: 'zone_kitchen',
    pos: { x: 18, y: 0, z: 12 },
    rotY: 0,
    width: 1.85,
    height: 2.4,
    isLocked: false,
    isExitDoor: false,
    promptText: '[E] เปิดประตูกลลงสู่ห้องใต้ดิน',
  },
  door_escape_gate: {
    id: 'door_escape_gate',
    name: 'ประตูทางออกฉุกเฉินหลังสวน',
    zoneId: 'zone_backyard',
    pos: { x: 0, y: 0, z: 28 },
    rotY: Math.PI,
    width: 2.6,
    height: 3.2,
    isLocked: true,
    isExitDoor: true,
    promptText: '[E] ประตูหนีรอดฉุกเฉินสู่ป่าหลังคฤหาสน์',
  },
};

// ─── Handcrafted Estate Landmarks ────────────────────────────────────────────

export const ESTATE_LANDMARKS: Record<string, EstateLandmark> = {
  LANDMARK_FRONT_GATE: {
    id: 'LANDMARK_FRONT_GATE',
    name: 'ประตูรั้วเหล็กดัดโบราณ',
    zoneId: 'zone_front_gate',
    pos: { x: 0, y: 0, z: -24 },
    rotY: 0,
    type: 'GATE',
    interactive: true,
    promptText: 'รั้วเหล็กดัดถูกล็อกไว้แน่นหนา',
  },
  LANDMARK_FRONT_PORCH: {
    id: 'LANDMARK_FRONT_PORCH',
    name: 'เฉลียงหน้าคฤหาสน์ & เสาหินโรมัน',
    zoneId: 'zone_driveway',
    pos: { x: 0, y: 0, z: -7.5 },
    rotY: 0,
    type: 'PORCH',
    interactive: false,
  },
  LANDMARK_VINTAGE_CAR: {
    id: 'LANDMARK_VINTAGE_CAR',
    name: 'รถยนต์โบราณคันเก่า',
    zoneId: 'zone_driveway',
    pos: { x: 3.5, y: 0, z: -13 },
    rotY: Math.PI * 0.15,
    type: 'CAR',
    interactive: true,
    promptText: 'รถยนต์คลาสสิกปี 1950 แบตเตอรี่หมด',
  },
  LANDMARK_WITHERED_TREE: {
    id: 'LANDMARK_WITHERED_TREE',
    name: 'ต้นวิลโลว์เหี่ยวแห้งยักษ์',
    zoneId: 'zone_front_yard',
    pos: { x: -16, y: 0, z: -12 },
    rotY: 0,
    type: 'TREE',
    interactive: false,
  },
  LANDMARK_STONE_GAZEBO: {
    id: 'LANDMARK_STONE_GAZEBO',
    name: 'ศาลาหินแปดเหลี่ยม',
    zoneId: 'zone_side_garden',
    pos: { x: 18, y: 0, z: -3 },
    rotY: Math.PI * 0.25,
    type: 'ALTAR',
    interactive: true,
    promptText: 'ศาลาหินสลักคำจารึกตระกูลวานิช',
  },
  LANDMARK_ESCAPE_GATE: {
    id: 'LANDMARK_ESCAPE_GATE',
    name: 'ประตูทางออกฉุกเฉินหลังสวน',
    zoneId: 'zone_backyard',
    pos: { x: 0, y: 0, z: 28 },
    rotY: Math.PI,
    type: 'GATE',
    interactive: true,
    promptText: 'ประตูหนีรอดสู่ป่าหลังคฤหาสน์',
  },
  LANDMARK_GRANDFATHER_CLOCK: {
    id: 'LANDMARK_GRANDFATHER_CLOCK',
    name: 'นาฬิกาโบราณตั้งพื้น',
    zoneId: 'zone_grand_foyer',
    pos: { x: -6.5, y: 0, z: -4 },
    rotY: Math.PI / 2,
    type: 'CLOCK',
    interactive: true,
    promptText: 'นาฬิกาลูกตุ้มทองเหลืองตายเวลา 03:17 น.',
  },
  LANDMARK_GRAND_STAIRCASE: {
    id: 'LANDMARK_GRAND_STAIRCASE',
    name: 'บันไดวนไม้โอ๊คสู่ชั้นบน',
    zoneId: 'zone_grand_foyer',
    pos: { x: 0, y: 0, z: 4.5 },
    rotY: 0,
    type: 'STAIRCASE',
    interactive: false,
  },
  LANDMARK_ANTIQUE_PIANO: {
    id: 'LANDMARK_ANTIQUE_PIANO',
    name: 'เปียโนหลังใหญ่',
    zoneId: 'zone_living_room',
    pos: { x: -15, y: 0, z: -2 },
    rotY: -Math.PI * 0.25,
    type: 'PIANO',
    interactive: true,
    promptText: 'กดเพื่อลองดีดคีย์เปียโน',
  },
  LANDMARK_STUDY_DESK: {
    id: 'LANDMARK_STUDY_DESK',
    name: 'โต๊ะทำงานของเจ้าของคฤหาสน์',
    zoneId: 'zone_study',
    pos: { x: -15, y: 0, z: 12 },
    rotY: Math.PI,
    type: 'DESK',
    interactive: true,
    promptText: 'โต๊ะไม้สักมีลิ้นชักที่ถูกล็อก',
  },
  LANDMARK_VANITY_MIRROR: {
    id: 'LANDMARK_VANITY_MIRROR',
    name: 'กระจกโต๊ะเครื่องแป้งโบราณ',
    zoneId: 'zone_master_bedroom',
    pos: { x: -15, y: 3.6, z: 2 },
    rotY: 0,
    type: 'MIRROR',
    interactive: true,
    promptText: 'มองเข้าไปในกระจกที่มัวหมอง',
  },
  LANDMARK_ROCKING_HORSE: {
    id: 'LANDMARK_ROCKING_HORSE',
    name: 'ม้าโยกไม้โบราณ',
    zoneId: 'zone_child_bedroom',
    pos: { x: -15, y: 3.6, z: 12 },
    rotY: Math.PI * 0.2,
    type: 'TOYS',
    interactive: true,
    promptText: 'ม้าโยกที่โยกเองอย่างช้าๆ...',
  },
  LANDMARK_CLAWFOOT_TUB: {
    id: 'LANDMARK_CLAWFOOT_TUB',
    name: 'อ่างอาบน้ำขาตั้งโบราณ',
    zoneId: 'zone_bathroom',
    pos: { x: 15, y: 3.6, z: 12 },
    rotY: 0,
    type: 'TUB',
    interactive: true,
    promptText: 'อ่างอาบน้ำมีคราบน้ำสนิมเกาะกรัง',
  },
  LANDMARK_GENERATOR_MACHINE: {
    id: 'LANDMARK_GENERATOR_MACHINE',
    name: 'เครื่องกำเนิดไฟฟ้าหลัก',
    zoneId: 'zone_generator_room',
    pos: { x: -2, y: -3.5, z: 14 },
    rotY: 0,
    type: 'GENERATOR',
    interactive: true,
    promptText: 'เครื่องยนต์ต้องการน้ำมันเชื้อเพลิงและหัวเทียน',
  },
};

// ─── Multi-Floor Zone Lookup Engine ──────────────────────────────────────────

export function findEstateZone(
  px: number,
  pz: number,
  currentPosY: number = 0
): EstateZone {
  const allZones = Object.values(ESTATE_ZONES);

  // Target floor level based on player's current elevation
  const targetFloor = currentPosY >= 1.8 ? 1 : currentPosY <= -1.5 ? -1 : 0;

  // 1. Primary Search in target floor level
  for (const zone of allZones) {
    if (zone.bounds.floorLevel === targetFloor) {
      const b = zone.bounds;
      if (px >= b.minX && px <= b.maxX && pz >= b.minZ && pz <= b.maxZ) {
        return zone;
      }
    }
  }

  // 2. Fallback Search in any matching zone
  for (const zone of allZones) {
    const b = zone.bounds;
    if (px >= b.minX && px <= b.maxX && pz >= b.minZ && pz <= b.maxZ) {
      return zone;
    }
  }

  return ESTATE_ZONES.zone_grand_foyer;
}

// ─── Deterministic Multi-Floor Ground Height Engine ──────────────────────────

export function getEstateGroundHeight(
  x: number,
  z: number,
  floorLevelHint?: number,
  currentY?: number
): number {
  // 1. Upper Floor (Balcony, Landing & Bedchambers: y = 3.6m)
  if (floorLevelHint === 1 || (currentY !== undefined && currentY >= 1.8)) {
    // Grand Staircase transition in Foyer (x: [-1.8, 1.8], z: [2.5, 6.0])
    if (x >= -1.8 && x <= 1.8 && z >= 2.5 && z <= 6.0) {
      const progress = Math.max(0, Math.min(1, (z - 2.5) / 3.5));
      return progress * 3.6;
    }
    return 3.6;
  }

  // 2. Cellar / Subterranean Level (Wine Cellar & Generator Room: y = -3.5m)
  if (floorLevelHint === -1 || (currentY !== undefined && currentY <= -1.5)) {
    // Kitchen Cellar stairs (x: [15, 21], z: [8, 13])
    if (x >= 15 && x <= 21 && z >= 8 && z <= 13) {
      const progress = Math.max(0, Math.min(1, (z - 8) / 5.0));
      return -progress * 3.5;
    }
    return -3.5;
  }

  // 3. Ground Floor / Grand Staircase ascending towards Upper Floor
  if (x >= -1.8 && x <= 1.8 && z >= 2.5 && z <= 6.0) {
    const progress = Math.max(0, Math.min(1, (z - 2.5) / 3.5));
    return progress * 3.6;
  }

  // 4. Kitchen Cellar stairs descending towards Basement
  if (x >= 15 && x <= 21 && z >= 8 && z <= 13) {
    const progress = Math.max(0, Math.min(1, (z - 8) / 5.0));
    return -progress * 3.5;
  }

  // Default Ground & Outdoors
  return 0.0;
}

// ─── Build Complete World Colliders (Perimeter, Walls, Balustrades) ──────────

export function buildEstateWorldColliders(): BoxCollider[] {
  const colliders: BoxCollider[] = [];

  // 1. Hard Outer Perimeter Fences (North, South, West, East)
  // North boundary wall (z = -30)
  colliders.push({
    id: 'perim_north',
    type: 'wall',
    minX: WORLD_BOUNDS.minX,
    maxX: WORLD_BOUNDS.maxX,
    minZ: WORLD_BOUNDS.minZ - 1,
    maxZ: WORLD_BOUNDS.minZ,
    isOpen: false,
  });
  // South boundary wall (z = 34)
  colliders.push({
    id: 'perim_south',
    type: 'wall',
    minX: WORLD_BOUNDS.minX,
    maxX: WORLD_BOUNDS.maxX,
    minZ: WORLD_BOUNDS.maxZ,
    maxZ: WORLD_BOUNDS.maxZ + 1,
    isOpen: false,
  });
  // West boundary wall (x = -30)
  colliders.push({
    id: 'perim_west',
    type: 'wall',
    minX: WORLD_BOUNDS.minX - 1,
    maxX: WORLD_BOUNDS.minX,
    minZ: WORLD_BOUNDS.minZ,
    maxZ: WORLD_BOUNDS.maxZ,
    isOpen: false,
  });
  // East boundary wall (x = 28)
  colliders.push({
    id: 'perim_east',
    type: 'wall',
    minX: WORLD_BOUNDS.maxX,
    maxX: WORLD_BOUNDS.maxX + 1,
    minZ: WORLD_BOUNDS.minZ,
    maxZ: WORLD_BOUNDS.maxZ,
    isOpen: false,
  });

  // 2. Mansion Continuous Physical Exterior Shell Walls
  // North Facade Wall (Z = -6.0) with Main Entrance Cutout (x = [-1.3, 1.3])
  colliders.push({ id: 'mansion_north_l', type: 'wall', minX: -22.5, maxX: -1.3, minZ: -6.25, maxZ: -5.75, isOpen: false });
  colliders.push({ id: 'mansion_north_r', type: 'wall', minX: 1.3, maxX: 22.5, minZ: -6.25, maxZ: -5.75, isOpen: false });

  // South Rear Wall (Z = 18.0) with Kitchen Rear Door Cutout (x = [13.8, 16.2])
  colliders.push({ id: 'mansion_south_l', type: 'wall', minX: -22.5, maxX: 13.8, minZ: 17.75, maxZ: 18.25, isOpen: false });
  colliders.push({ id: 'mansion_south_r', type: 'wall', minX: 16.2, maxX: 22.5, minZ: 17.75, maxZ: 18.25, isOpen: false });

  // West Exterior Wall (X = -22.0)
  colliders.push({ id: 'mansion_west', type: 'wall', minX: -22.25, maxX: -21.75, minZ: -6, maxZ: 18, isOpen: false });

  // East Exterior Wall (X = 22.0)
  colliders.push({ id: 'mansion_east', type: 'wall', minX: 21.75, maxX: 22.25, minZ: -6, maxZ: 18, isOpen: false });

  // 3. Interior Partition Walls (With cutouts for Archways)
  // Foyer-Living Partition (x = -8, cutout at z = [-1.4, 1.4])
  colliders.push({ id: 'part_foyer_living_n', type: 'wall', minX: -8.2, maxX: -7.8, minZ: -6, maxZ: -1.4, isOpen: false });
  colliders.push({ id: 'part_foyer_living_s', type: 'wall', minX: -8.2, maxX: -7.8, minZ: 1.4, maxZ: 6, isOpen: false });

  // Foyer-Dining Partition (x = 8, cutout at z = [-1.4, 1.4])
  colliders.push({ id: 'part_foyer_dining_n', type: 'wall', minX: 7.8, maxX: 8.2, minZ: -6, maxZ: -1.4, isOpen: false });
  colliders.push({ id: 'part_foyer_dining_s', type: 'wall', minX: 7.8, maxX: 8.2, minZ: 1.4, maxZ: 6, isOpen: false });

  // Dining-Kitchen Partition (z = 6, cutout at x = [13.8, 16.2])
  colliders.push({ id: 'part_dining_kitchen_w', type: 'wall', minX: 8, maxX: 13.8, minZ: 5.8, maxZ: 6.2, isOpen: false });
  colliders.push({ id: 'part_dining_kitchen_e', type: 'wall', minX: 16.2, maxX: 22, minZ: 5.8, maxZ: 6.2, isOpen: false });

  // Living-Study Partition (z = 6, cutout at x = [-16.2, -13.8])
  colliders.push({ id: 'part_living_study_w', type: 'wall', minX: -22, maxX: -16.2, minZ: 5.8, maxZ: 6.2, isOpen: false });
  colliders.push({ id: 'part_living_study_e', type: 'wall', minX: -13.8, maxX: -8, minZ: 5.8, maxZ: 6.2, isOpen: false });

  // Upper Gallery Balustrades (Overlooking Foyer Void, open at Stair landing x: [-1.8, 1.8])
  colliders.push({ id: 'balustrade_gallery_w', type: 'obstacle', minX: -8.0, maxX: -1.8, minZ: 1.0, maxZ: 1.4, isOpen: false });
  colliders.push({ id: 'balustrade_gallery_e', type: 'obstacle', minX: 1.8, maxX: 8.0, minZ: 1.0, maxZ: 1.4, isOpen: false });

  // Grand Staircase Left & Right Protective Banister Rails
  colliders.push({ id: 'stair_banister_left', type: 'obstacle', minX: -2.1, maxX: -1.75, minZ: 2.4, maxZ: 6.0, isOpen: false });
  colliders.push({ id: 'stair_banister_right', type: 'obstacle', minX: 1.75, maxX: 2.1, minZ: 2.4, maxZ: 6.0, isOpen: false });

  // 4 Front Porch Fluted Classical Pillars
  colliders.push({ id: 'porch_pillar_1', type: 'obstacle', minX: -3.9, maxX: -3.3, minZ: -8.8, maxZ: -8.2, isOpen: false });
  colliders.push({ id: 'porch_pillar_2', type: 'obstacle', minX: -1.6, maxX: -1.0, minZ: -8.8, maxZ: -8.2, isOpen: false });
  colliders.push({ id: 'porch_pillar_3', type: 'obstacle', minX: 1.0, maxX: 1.6, minZ: -8.8, maxZ: -8.2, isOpen: false });
  colliders.push({ id: 'porch_pillar_4', type: 'obstacle', minX: 3.3, maxX: 3.9, minZ: -8.8, maxZ: -8.2, isOpen: false });

  // 4. Major Landmarks Colliders
  // Vintage Car
  colliders.push({ id: 'lm_car', type: 'obstacle', minX: 2.2, maxX: 4.8, minZ: -15.5, maxZ: -10.5, isOpen: false });
  // Withered Willow Tree
  colliders.push({ id: 'lm_tree', type: 'obstacle', minX: -17.2, maxX: -14.8, minZ: -13.2, maxZ: -10.8, isOpen: false });
  // Grandfather Clock
  colliders.push({ id: 'lm_clock', type: 'obstacle', minX: -7.0, maxX: -6.0, minZ: -4.5, maxZ: -3.5, isOpen: false });
  // Antique Piano
  colliders.push({ id: 'lm_piano', type: 'obstacle', minX: -16.2, maxX: -13.8, minZ: -3.2, maxZ: -0.8, isOpen: false });
  // Stone Gazebo
  colliders.push({ id: 'lm_gazebo', type: 'obstacle', minX: 16.5, maxX: 19.5, minZ: -4.5, maxZ: -1.5, isOpen: false });
  // Generator Machine
  colliders.push({ id: 'lm_generator', type: 'obstacle', minX: -3.0, maxX: -1.0, minZ: 13.0, maxZ: 15.0, isOpen: false });
  // Rocking Horse
  colliders.push({ id: 'lm_rocking_horse', type: 'obstacle', minX: -15.8, maxX: -14.2, minZ: 11.2, maxZ: 12.8, isOpen: false });
  // Clawfoot Tub
  colliders.push({ id: 'lm_tub', type: 'obstacle', minX: 13.8, maxX: 16.2, minZ: 11.0, maxZ: 13.0, isOpen: false });

  return colliders;
}

// ─── Procedural Objective Pool Generator ─────────────────────────────────────

export function createRandomEstateObjective(seed: number): EstateObjectiveState {
  const objectiveTypes: EstateObjectiveType[] = [
    'RESTORE_GENERATOR',
    'ESTATE_MASTER_KEY',
    'RECOVER_HEIRLOOMS',
    'CAR_ESCAPE',
  ];

  const selectedType = objectiveTypes[Math.abs(seed) % objectiveTypes.length];

  switch (selectedType) {
    case 'RESTORE_GENERATOR':
      return {
        type: 'RESTORE_GENERATOR',
        title: 'ฟื้นฟูระบบไฟฟ้าคฤหาสน์ ⚡',
        description: 'ตามหา [ถังน้ำมัน 2 ถัง] และ [หัวเทียน 1 ตัว] เพื่อเปิดเครื่องกำเนิดไฟฟ้าใต้ดินและปลดล็อกประตูหนีรอด',
        itemsRequired: [
          {
            id: 'item_fuel_1',
            name: 'ถังน้ำมันสำรอง #1',
            zoneId: 'zone_garage',
            pos: { x: -25, y: 0.3, z: 8 },
            icon: '⛽',
            collected: false,
            description: 'น้ำมันเบนซินสำหรับเครื่องกำเนิดไฟฟ้า',
          },
          {
            id: 'item_fuel_2',
            name: 'ถังน้ำมันสำรอง #2',
            zoneId: 'zone_backyard',
            pos: { x: 12, y: 0.3, z: 24 },
            icon: '⛽',
            collected: false,
            description: 'น้ำมันเชื้อเพลิงวางอยู่ข้างเพิงหลังบ้าน',
          },
          {
            id: 'item_spark_plug',
            name: 'หัวเทียนเครื่องยนต์',
            zoneId: 'zone_study',
            pos: { x: -14, y: 0.8, z: 14 },
            icon: '⚡',
            collected: false,
            description: 'หัวเทียนอะไหล่ในลิ้นชักห้องทำงาน',
          },
        ],
        itemsCollectedCount: 0,
        targetLandmarkId: 'LANDMARK_GENERATOR_MACHINE',
        isCompleted: false,
        escapeUnlocked: false,
        escapeLocationName: 'ประตูทางออกหลังคฤหาสน์ 🚪',
        escapePos: { x: 0, z: 28 },
      };

    case 'ESTATE_MASTER_KEY':
      return {
        type: 'ESTATE_MASTER_KEY',
        title: 'ตามหากุญแจใหญ่เจ้าของคฤหาสน์ 🔑',
        description: 'หากุญแจห้องทำงานจาก [ห้องนอนใหญ่] แล้วไปไขโต๊ะทำงานเพื่อนำ [กุญแจรั้วใหญ่] มาเปิดประตูรั้วหน้าบ้าน',
        itemsRequired: [
          {
            id: 'item_study_key',
            name: 'กุญแจห้องทำงาน',
            zoneId: 'zone_master_bedroom',
            pos: { x: -14, y: 3.9, z: 2 },
            icon: '🗝️',
            collected: false,
            description: 'กุญแจทองเหลืองบนโต๊ะเครื่องแป้ง',
          },
          {
            id: 'item_master_key',
            name: 'กุญแจรั้วเหล็กดัดหน้าบ้าน',
            zoneId: 'zone_study',
            pos: { x: -15, y: 0.8, z: 12 },
            icon: '🔑',
            collected: false,
            description: 'กุญแจดอกใหญ่สำหรับรั้วเหล็กดัดหน้าบ้าน',
          },
        ],
        itemsCollectedCount: 0,
        targetLandmarkId: 'LANDMARK_FRONT_GATE',
        isCompleted: false,
        escapeUnlocked: false,
        escapeLocationName: 'ประตูรั้วหน้าคฤหาสน์ ⛩️',
        escapePos: { x: 0, z: -24 },
      };

    case 'CAR_ESCAPE':
      return {
        type: 'CAR_ESCAPE',
        title: 'ซ่อมรถยนต์โบราณเพื่อขับหนี 🚗💨',
        description: 'ตามหา [แบตเตอรี่รถยนต์] ในโรงรถ และ [กุญแจรถ] ในห้องครัว เพื่อสตาร์ทรถยนต์โบราณขับพังประตูหนีออกไป',
        itemsRequired: [
          {
            id: 'item_car_battery',
            name: 'แบตเตอรี่รถยนต์',
            zoneId: 'zone_garage',
            pos: { x: -26, y: 0.4, z: 6 },
            icon: '🔋',
            collected: false,
            description: 'แบตเตอรี่ 12V สภาพพร้อมใช้งาน',
          },
          {
            id: 'item_car_keys',
            name: 'พวงกุญแจรถยนต์โบราณ',
            zoneId: 'zone_kitchen',
            pos: { x: 16, y: 0.8, z: 12 },
            icon: '🔑',
            collected: false,
            description: 'พวงกุญแจห้อยอยู่ข้างตู้กับข้าวในครัว',
          },
        ],
        itemsCollectedCount: 0,
        targetLandmarkId: 'LANDMARK_VINTAGE_CAR',
        isCompleted: false,
        escapeUnlocked: false,
        escapeLocationName: 'รถยนต์โบราณหน้าบ้าน 🚗',
        escapePos: { x: 3.5, z: -13 },
      };

    case 'RECOVER_HEIRLOOMS':
    default:
      return {
        type: 'RECOVER_HEIRLOOMS',
        title: 'รวบรวม 3 ของขลังตระกูลวานิช 🏺',
        description: 'รวบรวม [ล็อกเก็ตเงิน], [นาฬิกาพกโบราณ], และ [กล่องดนตรี] ไปวางที่ศาลาหินเพื่อสลายมนตร์ดำและเปิดทางหนี',
        itemsRequired: [
          {
            id: 'item_locket',
            name: 'ล็อกเก็ตเงินโบราณ',
            zoneId: 'zone_child_bedroom',
            pos: { x: -16, y: 3.9, z: 12 },
            icon: '📿',
            collected: false,
            description: 'ล็อกเก็ตใส่รูปสตรีในชุดโบราณวางข้างม้าโยก',
          },
          {
            id: 'item_pocket_watch',
            name: 'นาฬิกาพกโบราณ',
            zoneId: 'zone_study',
            pos: { x: -16, y: 0.8, z: 8 },
            icon: '🕰️',
            collected: false,
            description: 'นาฬิกาพกสลักตราประจำตระกูล',
          },
          {
            id: 'item_music_box',
            name: 'กล่องดนตรีไม้สัก',
            zoneId: 'zone_dining_hall',
            pos: { x: 15, y: 0.8, z: 0 },
            icon: '🎵',
            collected: false,
            description: 'กล่องดนตรีที่ยังคงมีเสียงเพลงกล่อมเด็กแผ่วเบา',
          },
        ],
        itemsCollectedCount: 0,
        targetLandmarkId: 'LANDMARK_STONE_GAZEBO',
        isCompleted: false,
        escapeUnlocked: false,
        escapeLocationName: 'ศาลาหินในสวน ⛲',
        escapePos: { x: 18, z: -3 },
      };
  }
}
