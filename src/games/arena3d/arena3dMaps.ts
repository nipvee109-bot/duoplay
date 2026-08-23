/**
 * DUOPLAY 3D MINI ARENA 🥊
 * Arenas / Maps Definitions
 */

import { Arena3DMap } from './arena3dTypes';

export const ARENA3D_MAPS: Arena3DMap[] = [
  {
    id: 'classic-octagon',
    name: 'Classic Octagon',
    nameTh: 'อารีน่าคลาสสิก 🏟️',
    description: 'ลานประลองทรงแปดเหลี่ยมแบบเปิดโล่ง เหมาะสำหรับการฝึกดันและวัดฝีมือพื้นฐาน',
    shape: 'octagon',
    radius: 10.5,
    height: 1.5,
    floorColor: '#1e293b',
    ringBorderColor: '#38bdf8',
    obstacles: [],
    spawnPositions: [
      { x: -5.5, y: 0, z: 0 },
      { x: 5.5, y: 0, z: 0 },
      { x: 0, y: 0, z: -5.5 },
      { x: 0, y: 0, z: 5.5 },
    ],
  },
  {
    id: 'obstacle-pillars',
    name: 'Obstacle Pillars',
    nameTh: 'ลานเสาหินปริศนา 🏛️',
    description: 'มีเสาหินทรงกระบอก 4 ต้นวางอยู่รอบลาน ใช้กำบังและหลอกล่อให้คู่แข่งพุ่งชนได้',
    shape: 'octagon',
    radius: 11.5,
    height: 1.5,
    floorColor: '#0f172a',
    ringBorderColor: '#f59e0b',
    obstacles: [
      { id: 'col-1', type: 'cylinder', position: { x: 4.2, y: 1.5, z: 4.2 }, radius: 1.1, color: '#334155' },
      { id: 'col-2', type: 'cylinder', position: { x: -4.2, y: 1.5, z: 4.2 }, radius: 1.1, color: '#334155' },
      { id: 'col-3', type: 'cylinder', position: { x: 4.2, y: 1.5, z: -4.2 }, radius: 1.1, color: '#334155' },
      { id: 'col-4', type: 'cylinder', position: { x: -4.2, y: 1.5, z: -4.2 }, radius: 1.1, color: '#334155' },
    ],
    spawnPositions: [
      { x: -6.0, y: 0, z: 0 },
      { x: 6.0, y: 0, z: 0 },
      { x: 0, y: 0, z: -6.0 },
      { x: 0, y: 0, z: 6.0 },
    ],
  },
  {
    id: 'risk-ring',
    name: 'Risk Ring',
    nameTh: 'ริงอันตรายไร้ขอบ ⚡',
    description: 'เวทีขนาดกะทัดรัด ขอบเวทีแคบและลอยสูง มีความเสี่ยงตกเหวสูงมาก เหมาะสำหรับสาย Hardcore',
    shape: 'circle',
    radius: 7.8,
    height: 2.0,
    floorColor: '#18181b',
    ringBorderColor: '#ef4444',
    obstacles: [],
    spawnPositions: [
      { x: -4.2, y: 0, z: 0 },
      { x: 4.2, y: 0, z: 0 },
      { x: 0, y: 0, z: -4.2 },
      { x: 0, y: 0, z: 4.2 },
    ],
  },
];
