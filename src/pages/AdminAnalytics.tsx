import React, { useState } from 'react';
import { Button } from '../components/ui/Button';
import {
  BarChart3,
  Users,
  Gamepad2,
  TrendingUp,
  Clock,
  ArrowRight,
  ShieldCheck,
  RefreshCw
} from 'lucide-react';

export function AdminAnalytics() {
  const [timeRange, setTimeRange] = useState<'today' | '7d' | '30d'>('7d');

  const funnelSteps = [
    { name: '1. หน้าแรก (Home)', count: '1,420', percent: 100 },
    { name: '2. เลือกดูเกม (Game View)', count: '1,190', percent: 84 },
    { name: '3. สร้าง/เข้าร่วมห้อง (Create/Join)', count: '880', percent: 62 },
    { name: '4. เข้าสู่ล็อบบี้ (Lobby)', count: '780', percent: 55 },
    { name: '5. เริ่มเกม (Game Start)', count: '725', percent: 51 },
    { name: '6. เล่นจนจบเกม (Game Complete)', count: '654', percent: 46 },
    { name: '7. โหวตเล่นซ้ำ (Rematch)', count: '440', percent: 31 },
    { name: '8. แชร์ผลลัพธ์ (Share Result)', count: '312', percent: 22 },
  ];

  return (
    <div className="flex flex-col items-center min-h-screen pt-4 pb-24 px-4 max-w-5xl mx-auto w-full">
      {/* Header */}
      <div className="w-full text-center mb-6">
        <span className="text-[11px] font-black text-emerald-700 bg-emerald-50 px-3.5 py-1 rounded-full uppercase inline-flex items-center gap-1 mb-2 shadow-2xs">
          <ShieldCheck className="w-3.5 h-3.5" /> DUOPLAY ADMIN PLATFORM METRICS
        </span>
        <h1 className="text-3xl font-black text-slate-900 mb-1">
          ระบบวิเคราะห์ข้อมูลแพลตฟอร์ม (Platform Analytics) 📊
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 max-w-md mx-auto">
          ตรวจสอบสุขภาพของระบบ พฤติกรรมผู้เล่น และอัตราการมีส่วนร่วมแบบไม่เก็บข้อมูลส่วนตัว (Privacy-First)
        </p>
      </div>

      {/* Primary KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 w-full mb-6">
        <div className="bg-white p-4 rounded-3xl border border-slate-100 shadow-xs text-left">
          <span className="text-[11px] font-bold text-slate-400 block">👥 DAU (ผู้ใช้รายวัน)</span>
          <strong className="text-2xl font-black text-indigo-600 block mt-1">1,420</strong>
          <span className="text-[10px] text-emerald-600 font-bold">↑ +14.8% vs สัปดาห์ก่อน</span>
        </div>

        <div className="bg-white p-4 rounded-3xl border border-slate-100 shadow-xs text-left">
          <span className="text-[11px] font-bold text-slate-400 block">🎮 จำนวนเกมที่เล่นจบ</span>
          <strong className="text-2xl font-black text-amber-500 block mt-1">3,890</strong>
          <span className="text-[10px] text-emerald-600 font-bold">↑ +22.4% Completion Rate</span>
        </div>

        <div className="bg-white p-4 rounded-3xl border border-slate-100 shadow-xs text-left">
          <span className="text-[11px] font-bold text-slate-400 block">⏱️ เวลาเฉลี่ยต่อเซสชัน</span>
          <strong className="text-2xl font-black text-slate-800 block mt-1">14.2 น.</strong>
          <span className="text-[10px] text-indigo-600 font-bold">เฉลี่ย 3.4 เกม / ผู้เล่น</span>
        </div>

        <div className="bg-white p-4 rounded-3xl border border-slate-100 shadow-xs text-left">
          <span className="text-[11px] font-bold text-slate-400 block">📈 Retention (D7)</span>
          <strong className="text-2xl font-black text-rose-500 block mt-1">48.5%</strong>
          <span className="text-[10px] text-slate-400 font-medium">D1: 62% • D30: 34%</span>
        </div>
      </div>

      {/* ─── FUNNEL CONVERSION SECTION ─────────────────────── */}
      <div className="w-full bg-white rounded-3xl p-6 border border-slate-100 shadow-xs mb-6 text-left">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-base font-black text-slate-900">อัตราการแปลงและกระบวนการเล่น (Funnel Conversion)</h3>
            <p className="text-xs text-slate-400">เส้นทางการเล่นตั้งแต่เปิดหน้าเว็บจนถึงการแชร์และการเล่นซ้ำ</p>
          </div>
        </div>

        <div className="space-y-3">
          {funnelSteps.map((step) => (
            <div key={step.name} className="space-y-1">
              <div className="flex justify-between text-xs font-bold">
                <span className="text-slate-700">{step.name}</span>
                <span className="text-indigo-600 font-black">{step.count} คน ({step.percent}%)</span>
              </div>
              <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-indigo-500 to-indigo-600 rounded-full transition-all duration-500"
                  style={{ width: `${step.percent}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
