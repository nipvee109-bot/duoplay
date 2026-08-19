/**
 * DUOPLAY PHASE 65: TURBO RACE VEHICLE DEFINITIONS
 * 
 * 6 balanced vehicles:
 * - turbo: Balanced all-rounder (Speed: 7.0, Accel: 0.18, Turn: 0.055)
 * - rocket: High top speed, slightly lower handling (Speed: 7.5, Accel: 0.15, Turn: 0.050)
 * - bolt: High acceleration & boost (Speed: 6.8, Accel: 0.22, Turn: 0.058)
 * - drift: Agile cornering & drift handling (Speed: 6.9, Accel: 0.19, Turn: 0.065)
 * - comet: Smooth aerodynamic cruise (Speed: 7.2, Accel: 0.17, Turn: 0.054)
 * - phantom: Stealth nitro charge (Speed: 7.1, Accel: 0.18, Turn: 0.056)
 */

import type { VehicleConfig } from './raceTypes';

export const RACE_VEHICLES: VehicleConfig[] = [
  {
    id: 'turbo',
    name: 'Turbo Crimson',
    nameTh: 'เทอร์โบเรด 🔴',
    emoji: '🏎️',
    color: '#ef4444',
    secondaryColor: '#fca5a5',
    topSpeed: 7.0,
    reverseSpeed: 2.5,
    acceleration: 0.18,
    braking: 0.30,
    friction: 0.04,
    turnSpeed: 0.055,
    handling: 0.85,
    boostMultiplier: 1.45,
    boostDuration: 90,
  },
  {
    id: 'rocket',
    name: 'Rocket Orange',
    nameTh: 'ร็อกเก็ตซัน 🚀',
    emoji: '🚀',
    color: '#f97316',
    secondaryColor: '#fdba74',
    topSpeed: 7.4,
    reverseSpeed: 2.2,
    acceleration: 0.15,
    braking: 0.28,
    friction: 0.038,
    turnSpeed: 0.050,
    handling: 0.80,
    boostMultiplier: 1.50,
    boostDuration: 85,
  },
  {
    id: 'bolt',
    name: 'Bolt Yellow',
    nameTh: 'โบลต์สายฟ้า ⚡',
    emoji: '⚡',
    color: '#eab308',
    secondaryColor: '#fde047',
    topSpeed: 6.8,
    reverseSpeed: 2.6,
    acceleration: 0.22,
    braking: 0.32,
    friction: 0.045,
    turnSpeed: 0.058,
    handling: 0.88,
    boostMultiplier: 1.40,
    boostDuration: 95,
  },
  {
    id: 'drift',
    name: 'Drift Emerald',
    nameTh: 'ดริฟต์เขียว 🌀',
    emoji: '🌀',
    color: '#10b981',
    secondaryColor: '#6ee7b7',
    topSpeed: 6.9,
    reverseSpeed: 2.5,
    acceleration: 0.19,
    braking: 0.35,
    friction: 0.042,
    turnSpeed: 0.065,
    handling: 0.92,
    boostMultiplier: 1.42,
    boostDuration: 90,
  },
  {
    id: 'comet',
    name: 'Comet Azure',
    nameTh: 'โคเม็ตคราม ☄️',
    emoji: '☄️',
    color: '#3b82f6',
    secondaryColor: '#93c5fd',
    topSpeed: 7.2,
    reverseSpeed: 2.4,
    acceleration: 0.17,
    braking: 0.30,
    friction: 0.04,
    turnSpeed: 0.054,
    handling: 0.84,
    boostMultiplier: 1.46,
    boostDuration: 90,
  },
  {
    id: 'phantom',
    name: 'Phantom Violet',
    nameTh: 'แฟนธอมม่วง 🟣',
    emoji: '🟣',
    color: '#a855f7',
    secondaryColor: '#d8b4fe',
    topSpeed: 7.1,
    reverseSpeed: 2.5,
    acceleration: 0.18,
    braking: 0.31,
    friction: 0.041,
    turnSpeed: 0.056,
    handling: 0.86,
    boostMultiplier: 1.44,
    boostDuration: 90,
  },
];

export function getVehicleConfig(vehicleId?: string): VehicleConfig {
  return RACE_VEHICLES.find((v) => v.id === vehicleId) || RACE_VEHICLES[0];
}
