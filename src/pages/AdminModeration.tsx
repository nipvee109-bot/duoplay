import React, { useState } from 'react';
import { moderationService, ModerationRecord, ModerationActionType } from '../services/moderationService';
import { reportService, PlayerReport } from '../services/reportService';
import { Button } from '../components/ui/Button';
import {
  ShieldAlert,
  AlertTriangle,
  UserX,
  VolumeX,
  CheckCircle2,
  Search
} from 'lucide-react';

export function AdminModeration() {
  const [targetName, setTargetName] = useState('');
  const [reason, setReason] = useState('');
  const [action, setAction] = useState<ModerationActionType>('warning');
  const [logs, setLogs] = useState<ModerationRecord[]>(() => moderationService.getLogs());

  const handleApply = (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetName.trim() || !reason.trim()) return;

    moderationService.applyAction(targetName.trim(), action, reason.trim());
    setLogs(moderationService.getLogs());
    setTargetName('');
    setReason('');
  };

  return (
    <div className="flex flex-col items-center min-h-screen pt-4 pb-24 px-4 max-w-4xl mx-auto w-full">
      <div className="w-full text-center mb-6">
        <span className="text-[11px] font-black text-rose-600 bg-rose-50 px-3.5 py-1 rounded-full uppercase inline-flex items-center gap-1.5 mb-2 shadow-2xs">
          <ShieldAlert className="w-3.5 h-3.5" /> DUOPLAY ADMIN MODERATION
        </span>
        <h1 className="text-3xl font-black text-slate-900 mb-1">
          ระบบจัดการความปลอดภัยและผู้เล่น 🛡️
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 max-w-md mx-auto">
          ตรวจสอบรายงานผู้เล่น ตักเตือน ปิดเสียง (Mute) หรือระงับการใช้งานบัญชี (Ban)
        </p>
      </div>

      {/* Action Form */}
      <form onSubmit={handleApply} className="w-full bg-white rounded-3xl p-6 border border-slate-100 shadow-xs mb-6 text-left space-y-4">
        <h3 className="text-xs font-black text-slate-700 uppercase">ดำเนินการกับผู้เล่น</h3>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="text-[10px] font-bold text-slate-400 block mb-1">ชื่อผู้เล่น</label>
            <input
              type="text"
              value={targetName}
              onChange={(e) => setTargetName(e.target.value)}
              placeholder="ระบุชื่อผู้เล่น..."
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium"
            />
          </div>

          <div>
            <label className="text-[10px] font-bold text-slate-400 block mb-1">มาตรการ (Action)</label>
            <select
              value={action}
              onChange={(e) => setAction(e.target.value as any)}
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-700"
            >
              <option value="warning">⚠️ ตักเตือน (Warning)</option>
              <option value="mute">🔇 ปิดเสียงชั่วคราว (Mute 15m)</option>
              <option value="ban">🚫 ระงับการใช้งาน (Ban 24h)</option>
              <option value="unban">🔓 ปลดแบน (Unban)</option>
            </select>
          </div>

          <div>
            <label className="text-[10px] font-bold text-slate-400 block mb-1">เหตุผล</label>
            <input
              type="text"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="เช่น สแปมข้อความ, ก่อกวน..."
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium"
            />
          </div>
        </div>

        <Button type="submit" size="sm" className="rounded-xl px-5 text-xs font-black">
          ยืนยันการดำเนินการ ➔
        </Button>
      </form>

      {/* Logs Table */}
      <div className="w-full bg-white rounded-3xl p-5 border border-slate-100 shadow-xs text-left">
        <h3 className="text-xs font-black text-slate-700 uppercase mb-3">บันทึกการดำเนินการล่าสุด (Moderation Logs)</h3>
        {logs.length === 0 ? (
          <p className="text-xs text-slate-400 text-center py-6">ยังไม่มีประวัติการลงโทษ</p>
        ) : (
          <div className="space-y-2">
            {logs.map((l) => (
              <div key={l.id} className="p-3 rounded-2xl bg-slate-50 border border-slate-100 flex items-center justify-between text-xs font-medium">
                <div>
                  <strong className="text-slate-800">{l.targetPlayerName}</strong>
                  <span className="text-[10px] text-slate-400 block">{l.reason}</span>
                </div>
                <span className="font-bold text-rose-600 bg-rose-50 px-2 py-0.5 rounded-md uppercase text-[10px]">
                  {l.action}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
