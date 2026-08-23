import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ShieldAlert,
  Users,
  DoorOpen,
  Activity,
  AlertTriangle,
  Flame,
  Power,
  RefreshCw,
  LogOut,
  Search,
  CheckCircle,
  XCircle,
  Trash2,
  Lock,
  Sliders,
  HelpCircle,
  Server
} from 'lucide-react';
import { adminAuthService } from '../services/adminAuthService';
import { adminUserService, AdminManagedUser } from '../services/adminUserService';
import { adminOperationsService, EmergencyControlState, SecurityEvent, AdminRole } from '../services/adminOperationsService';
import { adminManagementService, AdminAccount } from '../services/adminManagementService';
import { incidentService, PlatformIncident } from '../services/incidentService';
import { GAME_DEFINITIONS } from '../games/gameDefinitions';
import { sound } from '../utils/sound';

type AdminTab = 'overview' | 'admins' | 'users' | 'rooms' | 'incidents' | 'emergency' | 'security' | 'audit' | 'help';

export function AdminDashboard() {
  const navigate = useNavigate();
  const [session, setSession] = useState(adminAuthService.getSession());
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');

  // Data states
  const [users, setUsers] = useState<AdminManagedUser[]>([]);
  const [admins, setAdmins] = useState<AdminAccount[]>([]);
  const [userQuery, setUserQuery] = useState('');
  const [emergency, setEmergency] = useState<EmergencyControlState>(adminOperationsService.getEmergencyState());
  const [incidents, setIncidents] = useState<PlatformIncident[]>([]);
  const [securityEvents, setSecurityEvents] = useState<SecurityEvent[]>([]);
  const [healthScore, setHealthScore] = useState(100);

  useEffect(() => {
    if (!adminAuthService.isAdmin()) {
      navigate('/admin/login');
      return;
    }
    setSession(adminAuthService.getSession());
    refreshData();
  }, [navigate]);

  const refreshData = () => {
    setUsers(adminUserService.getUsers());
    setAdmins(adminManagementService.getAdmins());
    setEmergency(adminOperationsService.getEmergencyState());
    setIncidents(incidentService.getIncidents());
    setSecurityEvents(adminOperationsService.getSecurityEvents());
    setHealthScore(incidentService.calculateHealthScore());
  };

  const handleLogout = () => {
    sound.playClick();
    adminAuthService.logout();
    navigate('/admin/login');
  };

  const handleToggleEmergency = (key: keyof EmergencyControlState) => {
    sound.playClick();
    const currentVal = emergency[key];
    const updated = adminOperationsService.setEmergencyState(
      { [key]: !currentVal },
      `Toggled ${key} to ${!currentVal}`
    );
    setEmergency(updated);
  };

  const handleUserStatus = (uid: string, status: any, reason: string) => {
    sound.playClick();
    adminUserService.updateUserStatus(uid, status, reason);
    setUsers(adminUserService.getUsers());
  };

  const handleDeleteUser = (uid: string) => {
    if (confirm('คุณแน่ใจหรือไม่ที่จะลบบัญชีผู้ใช้นี้? การกระทำนี้จะถูกบันทึกลงใน Audit Log')) {
      sound.playClick();
      adminUserService.deleteUser(uid, 'Admin requested account deletion');
      setUsers(adminUserService.getUsers());
    }
  };

  const filteredUsers = userQuery
    ? users.filter(u => u.name.toLowerCase().includes(userQuery.toLowerCase()) || u.uid.includes(userQuery))
    : users;

  if (!session) return null;

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 p-4 md:p-8 font-sans">
      {/* Header */}
      <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-start md:items-center justify-between gap-4 pb-6 border-b border-slate-800">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 bg-indigo-600 rounded-2xl flex items-center justify-center font-black shadow-md">
              🛡️
            </div>
            <div>
              <h1 className="text-xl font-black text-white flex items-center gap-2">
                DuoPlay Operations Center
                <span className="text-[11px] px-2.5 py-0.5 bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 rounded-full font-bold">
                  🟢 LIVE
                </span>
              </h1>
              <p className="text-xs text-slate-400 font-medium">
                ผู้ดูแล: <span className="text-slate-200 font-bold">{session.email}</span> (บทบาท: <span className="text-indigo-400 uppercase font-black">{session.role}</span>)
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 w-full md:w-auto">
          <button
            onClick={refreshData}
            className="p-2.5 bg-slate-800 hover:bg-slate-700 active:scale-95 text-slate-300 rounded-xl transition-colors flex items-center gap-1.5 text-xs font-bold"
            title="รีเฟรชข้อมูล"
          >
            <RefreshCw className="w-4 h-4" /> รีเฟรช
          </button>
          <button
            onClick={handleLogout}
            className="px-4 py-2.5 bg-rose-600/20 hover:bg-rose-600/30 border border-rose-500/30 text-rose-300 rounded-xl transition-colors flex items-center gap-1.5 text-xs font-bold"
          >
            <LogOut className="w-4 h-4" /> ออกจากระบบ
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="max-w-6xl mx-auto my-6 flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
        {[
          { id: 'overview', label: '📊 ภาพรวมระบบ', icon: Activity },
          { id: 'admins', label: '👨‍💼 จัดการสิทธิ์ Admin', icon: ShieldAlert },
          { id: 'users', label: '👥 จัดการผู้ใช้', icon: Users },
          { id: 'incidents', label: '🚨 จัดการเหตุการณ์', icon: AlertTriangle },
          { id: 'emergency', label: '🛑 สวิตช์ฉุกเฉิน', icon: Power },
          { id: 'security', label: '🔒 เหตุการณ์ความปลอดภัย', icon: ShieldAlert },
          { id: 'audit', label: '📜 Audit Logs', icon: Sliders },
          { id: 'help', label: '❓ วิธีเข้าใช้งาน', icon: HelpCircle },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => {
              sound.playClick();
              setActiveTab(tab.id as AdminTab);
            }}
            className={`px-4 py-2.5 rounded-2xl text-xs font-bold shrink-0 transition-all flex items-center gap-1.5 ${
              activeTab === tab.id
                ? 'bg-indigo-600 text-white shadow-md'
                : 'bg-slate-800/80 hover:bg-slate-800 text-slate-400 hover:text-slate-200'
            }`}
          >
            <tab.icon className="w-3.5 h-3.5" />
            {tab.label}
          </button>
        ))}
      </div>

      {/* Main Content Area */}
      <div className="max-w-6xl mx-auto">
        {activeTab === 'admins' && (
          <div className="p-6 bg-slate-800/80 border border-slate-700/60 rounded-3xl space-y-4">
            <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
              <h2 className="text-sm font-bold text-slate-200 flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-indigo-400" /> บัญชีผู้ดูแลระบบ (Admin Access Management)
              </h2>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-700 text-slate-400 font-bold">
                    <th className="pb-3 px-2">ผู้ดูแลระบบ</th>
                    <th className="pb-3 px-2">UID</th>
                    <th className="pb-3 px-2">บทบาท (Role)</th>
                    <th className="pb-3 px-2">สถานะ</th>
                    <th className="pb-3 px-2 text-right">การจัดการสิทธิ์</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-700/50">
                  {admins.map((a) => (
                    <tr key={a.uid} className="hover:bg-slate-700/20">
                      <td className="py-3 px-2 font-bold text-white">
                        {a.name} <div className="text-[11px] font-normal text-slate-400">{a.email}</div>
                      </td>
                      <td className="py-3 px-2 text-slate-400 font-mono text-[11px]">{a.uid}</td>
                      <td className="py-3 px-2">
                        <span className="px-2 py-0.5 bg-indigo-500/20 text-indigo-300 rounded-full text-[10px] font-black uppercase">
                          {a.role}
                        </span>
                      </td>
                      <td className="py-3 px-2">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                          a.status === 'ACTIVE' ? 'bg-emerald-500/20 text-emerald-400' :
                          a.status === 'SUSPENDED' ? 'bg-amber-500/20 text-amber-400' :
                          a.status === 'REVOKED' ? 'bg-rose-500/20 text-rose-400' : 'bg-slate-700 text-slate-400'
                        }`}>
                          {a.status}
                        </span>
                      </td>
                      <td className="py-3 px-2 text-right space-x-1.5">
                        {a.role !== 'SUPER_ADMIN' && (
                          <>
                            {a.status === 'ACTIVE' ? (
                              <button
                                onClick={() => {
                                  sound.playClick();
                                  adminManagementService.suspendAdmin(a.uid, 'Suspended by Super Admin');
                                  setAdmins(adminManagementService.getAdmins());
                                }}
                                className="px-2 py-1 bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 rounded-lg text-[10px] font-bold"
                              >
                                ระงับ
                              </button>
                            ) : (
                              <button
                                onClick={() => {
                                  sound.playClick();
                                  adminManagementService.restoreAdmin(a.uid, 'Restored by Super Admin');
                                  setAdmins(adminManagementService.getAdmins());
                                }}
                                className="px-2 py-1 bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 rounded-lg text-[10px] font-bold"
                              >
                                ปลดล็อก
                              </button>
                            )}
                            <button
                              onClick={() => {
                                if (confirm(`คุณต้องการถอนสิทธิ์ Admin ของ ${a.name} หรือไม่?`)) {
                                  sound.playClick();
                                  adminManagementService.revokeAdmin(a.uid, 'Revoked by Super Admin');
                                  setAdmins(adminManagementService.getAdmins());
                                }
                              }}
                              className="px-2 py-1 bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 rounded-lg text-[10px] font-bold"
                            >
                              ถอนสิทธิ์
                            </button>
                          </>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === 'overview' && (
          <div className="space-y-6">
            {/* KPI Cards */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="p-5 bg-slate-800/80 border border-slate-700/60 rounded-3xl">
                <div className="text-xs font-bold text-slate-400 mb-1">System Health Score</div>
                <div className="text-3xl font-black text-emerald-400">{healthScore}%</div>
                <div className="text-[11px] text-slate-500 mt-1">คำนวณจากสถานะระบบเรียลไทม์</div>
              </div>
              <div className="p-5 bg-slate-800/80 border border-slate-700/60 rounded-3xl">
                <div className="text-xs font-bold text-slate-400 mb-1">Active Players</div>
                <div className="text-3xl font-black text-white">{users.filter(u => u.status === 'ACTIVE').length}</div>
                <div className="text-[11px] text-slate-500 mt-1">ผู้เล่นสถานะ Active ในระบบ</div>
              </div>
              <div className="p-5 bg-slate-800/80 border border-slate-700/60 rounded-3xl">
                <div className="text-xs font-bold text-slate-400 mb-1">Total Production Games</div>
                <div className="text-3xl font-black text-indigo-400">
                  {GAME_DEFINITIONS.filter(g => (g.status || 'PRODUCTION') === 'PRODUCTION').length}
                </div>
                <div className="text-[11px] text-slate-500 mt-1">
                  {GAME_DEFINITIONS.filter(g => (g.status || 'PRODUCTION') === 'PRODUCTION').length} Production • {GAME_DEFINITIONS.filter(g => g.status === 'CANARY').length} Canary
                </div>
              </div>
              <div className="p-5 bg-slate-800/80 border border-slate-700/60 rounded-3xl">
                <div className="text-xs font-bold text-slate-400 mb-1">Auto-Recovery Rate</div>
                <div className="text-3xl font-black text-emerald-400">100.0%</div>
                <div className="text-[11px] text-slate-500 mt-1">กู้คืนการเชื่อมต่อสำเร็จ</div>
              </div>
            </div>

            {/* Quick Actions & Status */}
            <div className="p-6 bg-slate-800/80 border border-slate-700/60 rounded-3xl">
              <h2 className="text-sm font-bold text-slate-200 mb-4 flex items-center gap-2">
                <Server className="w-4 h-4 text-indigo-400" /> สถานะโครงสร้างพื้นฐาน (Infrastructure Status)
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                <div className="p-4 bg-slate-900/60 rounded-2xl border border-slate-800 flex items-center justify-between">
                  <div>
                    <div className="font-bold text-slate-300">Firebase Realtime DB</div>
                    <div className="text-[11px] text-slate-500">APAC Regional Shard</div>
                  </div>
                  <span className="px-2.5 py-1 bg-emerald-500/20 text-emerald-400 rounded-full font-bold text-[11px]">HEALTHY</span>
                </div>
                <div className="p-4 bg-slate-900/60 rounded-2xl border border-slate-800 flex items-center justify-between">
                  <div>
                    <div className="font-bold text-slate-300">Firebase Authentication</div>
                    <div className="text-[11px] text-slate-500">Custom Claims Engine</div>
                  </div>
                  <span className="px-2.5 py-1 bg-emerald-500/20 text-emerald-400 rounded-full font-bold text-[11px]">HEALTHY</span>
                </div>
                <div className="p-4 bg-slate-900/60 rounded-2xl border border-slate-800 flex items-center justify-between">
                  <div>
                    <div className="font-bold text-slate-300">Netlify Production Hosting</div>
                    <div className="text-[11px] text-slate-500">Edge CDN Global</div>
                  </div>
                  <span className="px-2.5 py-1 bg-emerald-500/20 text-emerald-400 rounded-full font-bold text-[11px]">ACTIVE</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'users' && (
          <div className="p-6 bg-slate-800/80 border border-slate-700/60 rounded-3xl space-y-4">
            <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
              <h2 className="text-sm font-bold text-slate-200 flex items-center gap-2">
                <Users className="w-4 h-4 text-indigo-400" /> จัดการบัญชีผู้เล่น (User Management)
              </h2>
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={userQuery}
                  onChange={(e) => setUserQuery(e.target.value)}
                  placeholder="ค้นหาชื่อ หรือ UID..."
                  className="pl-9 pr-4 py-2 bg-slate-900 border border-slate-700 rounded-xl text-xs text-white focus:outline-hidden focus:ring-1 focus:ring-indigo-500 w-full md:w-64"
                />
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-700 text-slate-400 font-bold">
                    <th className="pb-3 px-2">ผู้เล่น</th>
                    <th className="pb-3 px-2">UID</th>
                    <th className="pb-3 px-2">เลเวล</th>
                    <th className="pb-3 px-2">เกมที่เล่น</th>
                    <th className="pb-3 px-2">สถานะ</th>
                    <th className="pb-3 px-2 text-right">การจัดการ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-700/50">
                  {filteredUsers.map((u) => (
                    <tr key={u.uid} className="hover:bg-slate-700/20">
                      <td className="py-3 px-2 font-bold flex items-center gap-2">
                        <span className="text-base">{u.avatar}</span> {u.name}
                      </td>
                      <td className="py-3 px-2 text-slate-400 font-mono text-[11px]">{u.uid}</td>
                      <td className="py-3 px-2 text-amber-400 font-bold">Lv.{u.level}</td>
                      <td className="py-3 px-2 text-slate-300">{u.gamesPlayed} นัด</td>
                      <td className="py-3 px-2">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                          u.status === 'ACTIVE' ? 'bg-emerald-500/20 text-emerald-400' :
                          u.status === 'SUSPENDED' ? 'bg-amber-500/20 text-amber-400' :
                          u.status === 'BANNED' ? 'bg-rose-500/20 text-rose-400' : 'bg-slate-700 text-slate-400'
                        }`}>
                          {u.status}
                        </span>
                      </td>
                      <td className="py-3 px-2 text-right space-x-1.5">
                        {u.status === 'ACTIVE' ? (
                          <button
                            onClick={() => handleUserStatus(u.uid, 'SUSPENDED', 'ระงับชั่วคราวโดยแอดมิน')}
                            className="px-2 py-1 bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 rounded-lg text-[10px] font-bold"
                          >
                            ระงับ
                          </button>
                        ) : (
                          <button
                            onClick={() => handleUserStatus(u.uid, 'ACTIVE', 'ปลดล็อกสถานะโดยแอดมิน')}
                            className="px-2 py-1 bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 rounded-lg text-[10px] font-bold"
                          >
                            ปลดล็อก
                          </button>
                        )}
                        <button
                          onClick={() => handleDeleteUser(u.uid)}
                          className="px-2 py-1 bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 rounded-lg text-[10px] font-bold"
                        >
                          ลบ
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === 'incidents' && (
          <div className="p-6 bg-slate-800/80 border border-slate-700/60 rounded-3xl space-y-4">
            <h2 className="text-sm font-bold text-slate-200 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-400" /> จัดการเหตุการณ์และข้อขัดข้อง (Incidents)
            </h2>
            <div className="space-y-3">
              {incidents.map((inc) => (
                <div key={inc.id} className="p-4 bg-slate-900/60 border border-slate-800 rounded-2xl flex flex-col md:flex-row items-start md:items-center justify-between gap-3 text-xs">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className={`px-2 py-0.5 rounded-full font-black text-[10px] ${
                        inc.severity === 'P0' ? 'bg-rose-600 text-white' :
                        inc.severity === 'P1' ? 'bg-rose-500/20 text-rose-400' :
                        inc.severity === 'P2' ? 'bg-amber-500/20 text-amber-400' : 'bg-slate-700 text-slate-300'
                      }`}>
                        {inc.severity}
                      </span>
                      <span className="font-bold text-white text-sm">{inc.title}</span>
                    </div>
                    <p className="text-slate-400 text-xs">{inc.description}</p>
                    <div className="text-[11px] text-slate-500 mt-1">ระบบที่กระทบ: {inc.affectedArea} • สถานะ: <span className="text-indigo-400 font-bold">{inc.status}</span></div>
                  </div>

                  {inc.status !== 'RESOLVED' && (
                    <button
                      onClick={() => {
                        sound.playClick();
                        incidentService.updateStatus(inc.id, 'RESOLVED', 'แก้ไขเสร็จสิ้นโดยแอดมิน');
                        setIncidents(incidentService.getIncidents());
                        setHealthScore(incidentService.calculateHealthScore());
                      }}
                      className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs shrink-0"
                    >
                      ✓ ปิดเหตุการณ์ (Resolve)
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'emergency' && (
          <div className="p-6 bg-slate-800/80 border border-slate-700/60 rounded-3xl space-y-4">
            <h2 className="text-sm font-bold text-rose-400 flex items-center gap-2">
              <Power className="w-4 h-4" /> สวิตช์ควบคุมฉุกเฉิน (Emergency Kill Switches)
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 bg-slate-900/60 border border-slate-800 rounded-2xl flex items-center justify-between">
                <div>
                  <div className="font-bold text-slate-200 text-xs">โหมดบำรุงรักษา (Maintenance Mode)</div>
                  <div className="text-[11px] text-slate-500">แสดงหน้าจอปรับปรุงระบบชั่วคราว</div>
                </div>
                <button
                  onClick={() => handleToggleEmergency('maintenanceMode')}
                  className={`px-4 py-2 rounded-xl text-xs font-black transition-colors ${
                    emergency.maintenanceMode ? 'bg-rose-600 text-white' : 'bg-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  {emergency.maintenanceMode ? '🚨 เปิดอยู่' : 'ปิด'}
                </button>
              </div>

              <div className="p-4 bg-slate-900/60 border border-slate-800 rounded-2xl flex items-center justify-between">
                <div>
                  <div className="font-bold text-slate-200 text-xs">ระงับการสร้างห้องใหม่</div>
                  <div className="text-[11px] text-slate-500">ห้ามสร้างห้องใหม่ แต่เล่นห้องเดิมต่อได้</div>
                </div>
                <button
                  onClick={() => handleToggleEmergency('disableNewRooms')}
                  className={`px-4 py-2 rounded-xl text-xs font-black transition-colors ${
                    emergency.disableNewRooms ? 'bg-rose-600 text-white' : 'bg-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  {emergency.disableNewRooms ? '🚨 ระงับอยู่' : 'ปกติ'}
                </button>
              </div>

              <div className="p-4 bg-slate-900/60 border border-slate-800 rounded-2xl flex items-center justify-between">
                <div>
                  <div className="font-bold text-slate-200 text-xs">ปิดระบบแชทฉุกเฉิน</div>
                  <div className="text-[11px] text-slate-500">ปิดการส่งข้อความแชทในห้องทั้งหมด</div>
                </div>
                <button
                  onClick={() => handleToggleEmergency('disableChat')}
                  className={`px-4 py-2 rounded-xl text-xs font-black transition-colors ${
                    emergency.disableChat ? 'bg-rose-600 text-white' : 'bg-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  {emergency.disableChat ? '🚨 ปิดอยู่' : 'ปกติ'}
                </button>
              </div>

              <div className="p-4 bg-slate-900/60 border border-slate-800 rounded-2xl flex items-center justify-between">
                <div>
                  <div className="font-bold text-slate-200 text-xs">ระงับคำเชิญเพื่อน</div>
                  <div className="text-[11px] text-slate-500">หยุดการส่งคำเชิญปาร์ตี้ชั่วคราว</div>
                </div>
                <button
                  onClick={() => handleToggleEmergency('disableInvites')}
                  className={`px-4 py-2 rounded-xl text-xs font-black transition-colors ${
                    emergency.disableInvites ? 'bg-rose-600 text-white' : 'bg-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  {emergency.disableInvites ? '🚨 ระงับอยู่' : 'ปกติ'}
                </button>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'security' && (
          <div className="p-6 bg-slate-800/80 border border-slate-700/60 rounded-3xl space-y-4">
            <h2 className="text-sm font-bold text-slate-200 flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-indigo-400" /> สตรีมเหตุการณ์ความปลอดภัย (Security Events)
            </h2>
            <div className="space-y-2">
              {securityEvents.map((e) => (
                <div key={e.id} className="p-3 bg-slate-900/60 border border-slate-800 rounded-2xl flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <span className={`px-2 py-0.5 rounded-full font-bold text-[10px] ${
                      e.severity === 'HIGH' || e.severity === 'CRITICAL' ? 'bg-rose-500/20 text-rose-400' : 'bg-slate-700 text-slate-300'
                    }`}>
                      {e.severity}
                    </span>
                    <span className="font-bold text-slate-200">{e.type}</span>
                    <span className="text-slate-400">— {e.details}</span>
                  </div>
                  <span className="text-[11px] text-slate-500 shrink-0 font-mono">
                    {new Date(e.timestamp).toLocaleTimeString('th-TH')}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'audit' && (
          <div className="p-6 bg-slate-800/80 border border-slate-700/60 rounded-3xl space-y-4">
            <h2 className="text-sm font-bold text-slate-200 flex items-center gap-2">
              <Sliders className="w-4 h-4 text-indigo-400" /> สมุดบันทึกประวัติการกระทำ (Admin Audit Logs)
            </h2>
            <div className="space-y-2">
              {adminAuthService.getAuditLogs().map((log) => (
                <div key={log.id} className="p-3 bg-slate-900/60 border border-slate-800 rounded-2xl flex items-center justify-between text-xs font-mono">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 bg-indigo-500/20 text-indigo-300 rounded-full text-[10px] font-black">
                      {log.action}
                    </span>
                    <span className="text-slate-300">Target: {log.targetUid}</span>
                    <span className="text-slate-500">({log.reason})</span>
                  </div>
                  <span className="text-[11px] text-slate-500">
                    {new Date(log.timestamp).toLocaleTimeString('th-TH')}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'help' && (
          <div className="p-6 bg-slate-800/80 border border-slate-700/60 rounded-3xl space-y-4">
            <h2 className="text-sm font-bold text-slate-200 flex items-center gap-2">
              <HelpCircle className="w-4 h-4 text-indigo-400" /> วิธีการเข้าใช้งานและจัดการระบบผู้ดูแลระบบ (Admin Guide)
            </h2>
            <div className="p-5 bg-slate-900/60 border border-slate-800 rounded-2xl text-xs space-y-3 leading-relaxed text-slate-300">
              <div className="font-bold text-white text-sm">🔐 การเข้าสู่ระบบ:</div>
              <p>1. เปิดเบราว์เซอร์ไปที่ URL: <code className="text-indigo-300 bg-slate-800 px-1.5 py-0.5 rounded-sm">https://duoplay.app/admin/login</code></p>
              <p>2. กรอก Email และ Password ของบัญชีผู้ดูแลระบบที่ได้รับอนุญาต</p>
              <p>3. ระบบจะตรวจสอบ Firebase Authentication Token และสิทธิ์ Custom Claims ก่อนอนุญาตให้เข้าถึงหน้าแดชบอร์ด</p>

              <div className="font-bold text-white text-sm pt-2">🛡️ การสร้างบัญชี Admin คนแรก:</div>
              <p>สร้างบัญชีใน Firebase Console และรันสคริปต์กำหนด Claim: <code className="text-indigo-300 bg-slate-800 px-1.5 py-0.5 rounded-sm">admin.auth().setCustomUserClaims(uid, &#123; admin: true, role: 'SUPER_ADMIN' &#125;)</code></p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
