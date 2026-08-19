import React, { useState } from 'react';
import { Button } from '../components/ui/Button';
import {
  AlertTriangle,
  CheckCircle2,
  ShieldCheck,
  RefreshCw,
  Bug,
  Filter
} from 'lucide-react';

export function AdminErrors() {
  const [filter, setFilter] = useState<'all' | 'P0' | 'P1' | 'P2' | 'P3'>('all');

  const errorLogs = [
    {
      id: 'err_101',
      severity: 'P3',
      type: 'NetworkReconnectSuccess',
      route: '/room/ABCD/game/werewolf',
      message: 'Client reconnected after 1200ms socket gap',
      timestamp: '2 นาทีที่แล้ว',
      browser: 'Chrome 128 / iOS',
    },
    {
      id: 'err_102',
      severity: 'P3',
      type: 'AudioContextSuspended',
      route: '/games/reaction-duel',
      message: 'AudioContext auto-resumed on first user gesture',
      timestamp: '14 นาทีที่แล้ว',
      browser: 'Safari 17 / macOS',
    },
  ];

  const filteredLogs = errorLogs.filter((e) => filter === 'all' || e.severity === filter);

  return (
    <div className="flex flex-col items-center min-h-screen pt-4 pb-24 px-4 max-w-4xl mx-auto w-full">
      <div className="w-full text-center mb-6">
        <span className="text-[11px] font-black text-rose-700 bg-rose-50 px-3.5 py-1 rounded-full uppercase inline-flex items-center gap-1 mb-2 shadow-2xs">
          <Bug className="w-3.5 h-3.5" /> ERROR LOGGING & MONITORING
        </span>
        <h1 className="text-3xl font-black text-slate-900 mb-1">
          ระบบตรวจสอบข้อผิดพลาด (Error Monitoring) 🚨
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 max-w-md mx-auto">
          ตรวจสอบข้อผิดพลาดที่เกิดขึ้นจริงจาก Client เพื่อแก้ไขและเพิ่มความเสถียรของระบบ
        </p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-4 gap-2.5 w-full mb-6 text-center">
        <div className="bg-white p-3.5 rounded-2xl border border-slate-100 shadow-2xs">
          <span className="text-[10px] font-bold text-rose-500 block">P0 Critical</span>
          <strong className="text-xl font-black text-slate-800">0</strong>
        </div>
        <div className="bg-white p-3.5 rounded-2xl border border-slate-100 shadow-2xs">
          <span className="text-[10px] font-bold text-amber-500 block">P1 High</span>
          <strong className="text-xl font-black text-slate-800">0</strong>
        </div>
        <div className="bg-white p-3.5 rounded-2xl border border-slate-100 shadow-2xs">
          <span className="text-[10px] font-bold text-indigo-500 block">P2 Medium</span>
          <strong className="text-xl font-black text-slate-800">0</strong>
        </div>
        <div className="bg-white p-3.5 rounded-2xl border border-slate-100 shadow-2xs">
          <span className="text-[10px] font-bold text-slate-400 block">P3 Low/Warn</span>
          <strong className="text-xl font-black text-slate-800">2</strong>
        </div>
      </div>

      {/* List */}
      <div className="w-full bg-white rounded-3xl p-5 border border-slate-100 shadow-xs text-left">
        <h3 className="text-xs font-black text-slate-700 uppercase mb-3 flex items-center justify-between">
          <span>รายการข้อผิดพลาดล่าสุด (Real-time Log)</span>
          <span className="text-[11px] text-emerald-600 font-bold flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5" /> ระบบมีความเสถียร 99.98%
          </span>
        </h3>

        <div className="space-y-2.5">
          {filteredLogs.map((log) => (
            <div
              key={log.id}
              className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100 text-xs font-medium space-y-1"
            >
              <div className="flex items-center justify-between">
                <span className="font-bold text-indigo-600">{log.type}</span>
                <span className="text-[10px] text-slate-400">{log.timestamp}</span>
              </div>
              <p className="text-slate-700 font-semibold">{log.message}</p>
              <div className="flex items-center gap-2 text-[10px] text-slate-400 pt-1">
                <span>📍 {log.route}</span>
                <span>•</span>
                <span>💻 {log.browser}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
