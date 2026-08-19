import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  customGameService,
  CustomGame,
  CustomQuestion
} from '../services/customGameService';
import { useRoomStore } from '../store/roomStore';
import { profileService } from '../services/profileService';
import { Button } from '../components/ui/Button';
import { sound } from '../utils/sound';
import {
  Plus,
  Trash2,
  Share2,
  Download,
  Upload,
  Play,
  ArrowLeft,
  Sparkles,
  CheckCircle2,
  FileQuestion,
  HelpCircle,
  Copy,
  Layers
} from 'lucide-react';
import toast from 'react-hot-toast';

const EMOJI_ICONS = ['✨', '🔥', '🤫', '🎉', '🧠', '❤️', '😂', '🍻', '🎭', '🍕', '🎮', '💡'];

export function CustomGameCreator() {
  const navigate = useNavigate();
  const { id } = useParams();
  const createRoom = useRoomStore((state) => state.createRoom);
  const loading = useRoomStore((state) => state.loading);

  const [activeTab, setActiveTab] = useState<'create' | 'list'>('create');
  const [games, setGames] = useState<CustomGame[]>(() => customGameService.getGames());

  // Form State
  const [name, setName] = useState('');
  const [desc, setDesc] = useState('');
  const [category, setCategory] = useState<'couple' | 'friends' | 'group'>('friends');
  const [icon, setIcon] = useState('✨');
  const [gameMode, setGameMode] = useState<'prompt-reveal' | 'this-or-that'>('prompt-reveal');
  const [questions, setQuestions] = useState<CustomQuestion[]>([
    { id: 'q1', text: '' },
    { id: 'q2', text: '' },
    { id: 'q3', text: '' },
  ]);

  // Import modal state
  const [importCode, setImportCode] = useState('');
  const [showImportModal, setShowImportModal] = useState(false);

  useEffect(() => {
    if (id) {
      const existing = customGameService.getGame(id);
      if (existing) {
        setName(existing.name);
        setDesc(existing.desc);
        setCategory(existing.category);
        setIcon(existing.icon || '✨');
        setGameMode(existing.gameMode === 'this-or-that' ? 'this-or-that' : 'prompt-reveal');
        setQuestions(existing.questions);
        setActiveTab('create');
      }
    }
  }, [id]);

  const handleAddQuestion = () => {
    sound.playClick();
    setQuestions([
      ...questions,
      {
        id: `q-${Date.now()}`,
        text: '',
        optionA: gameMode === 'this-or-that' ? '' : undefined,
        optionB: gameMode === 'this-or-that' ? '' : undefined,
      },
    ]);
  };

  const handleRemoveQuestion = (index: number) => {
    sound.playClick();
    if (questions.length <= 1) {
      toast.error('เกมต้องมีอย่างน้อย 1 คำถาม');
      return;
    }
    setQuestions(questions.filter((_, i) => i !== index));
  };

  const handleQuestionTextChange = (index: number, text: string) => {
    const updated = [...questions];
    updated[index].text = text;
    setQuestions(updated);
  };

  const handleOptionChange = (index: number, option: 'optionA' | 'optionB', val: string) => {
    const updated = [...questions];
    updated[index][option] = val;
    setQuestions(updated);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    if (!cleanName) {
      toast.error('กรุณาระบุชื่อเกม');
      return;
    }

    const validQuestions = questions.filter((q) => q.text.trim().length > 0);
    if (validQuestions.length === 0) {
      toast.error('กรุณากรอกคำถามอย่างน้อย 1 ข้อ');
      return;
    }

    const profile = profileService.getProfile();
    const newGame: CustomGame = {
      id: id || `custom-${Date.now()}`,
      name: cleanName,
      desc: desc.trim() || 'เกมคำถามที่สร้างเองโดยผู้เล่น',
      category,
      icon,
      color: 'indigo',
      minPlayers: 2,
      maxPlayers: 10,
      gameMode,
      questions: validQuestions,
      author: profile.name || 'ผู้เล่น',
      createdAt: Date.now(),
    };

    sound.playSuccess();
    customGameService.saveGame(newGame);
    setGames(customGameService.getGames());
    toast.success('บันทึก Custom Game สำเร็จแล้ว!');
    setActiveTab('list');
  };

  const handlePlayNow = async (game: CustomGame) => {
    sound.playClick();
    const profile = profileService.getProfile();
    try {
      const result = await createRoom(profile.name || 'ผู้เล่น', game.id as any);
      if (result?.room) {
        navigate(`/room/${result.room.roomCode}/lobby`);
      }
    } catch (err: any) {
      toast.error(err.message || 'ไม่สามารถสร้างห้องได้');
    }
  };

  const handleExport = (game: CustomGame) => {
    sound.playClick();
    const code = customGameService.exportGameCode(game);
    navigator.clipboard.writeText(code);
    toast.success('คัดลอกรหัสเกมสำหรับแชร์ให้เพื่อนแล้ว! 📋');
  };

  const handleImport = () => {
    if (!importCode.trim()) return;
    const imported = customGameService.importGameCode(importCode);
    if (imported) {
      sound.playSuccess();
      toast.success(`นำเข้าเกม "${imported.name}" สำเร็จ!`);
      setGames(customGameService.getGames());
      setShowImportModal(false);
      setImportCode('');
      setActiveTab('list');
    } else {
      toast.error('รหัสเกมไม่ถูกต้อง กรุณาตรวจสอบอีกครั้ง');
    }
  };

  return (
    <div className="flex flex-col items-center min-h-[90vh] p-4 pb-24 max-w-3xl mx-auto w-full">
      {/* Header Bar */}
      <div className="w-full flex items-center justify-between mb-6">
        <button
          onClick={() => navigate('/')}
          className="inline-flex items-center text-xs font-bold text-slate-500 hover:text-slate-800 transition-colors"
        >
          <ArrowLeft className="w-4 h-4 mr-1" /> กลับหน้าแรก
        </button>

        <div className="flex bg-slate-100 p-1 rounded-2xl">
          <button
            onClick={() => {
              sound.playClick();
              setActiveTab('create');
            }}
            className={`px-4 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer ${
              activeTab === 'create' ? 'bg-white text-indigo-600 shadow-xs' : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            🛠️ สร้างเกมใหม่
          </button>
          <button
            onClick={() => {
              sound.playClick();
              setActiveTab('list');
            }}
            className={`px-4 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer ${
              activeTab === 'list' ? 'bg-white text-indigo-600 shadow-xs' : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            📂 เกมของฉัน ({games.length})
          </button>
        </div>
      </div>

      {/* ─── TAB 1: CREATE / EDIT GAME ────────────────────────── */}
      {activeTab === 'create' && (
        <div className="w-full bg-white rounded-3xl p-6 sm:p-8 shadow-xl border border-slate-100">
          <div className="text-center mb-8">
            <span className="text-xs font-black text-indigo-600 bg-indigo-50 px-3 py-1 rounded-full uppercase inline-flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5" /> DIY Party Pack
            </span>
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 mt-1.5">
              🛠️ เครื่องมือสร้าง Custom Game
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              แต่งชุดคำถาม มินิเกม หรือเกมทายใจของคุณเอง เล่นสนุกกับแก๊งเพื่อนได้ทันที!
            </p>
          </div>

          <form onSubmit={handleSave} className="space-y-6">
            {/* Basic Info */}
            <div className="space-y-4 bg-slate-50 p-4 sm:p-5 rounded-2xl border border-slate-200">
              <h3 className="text-xs font-black text-slate-700 uppercase tracking-wider">
                1. ข้อมูลพื้นฐานของเกม
              </h3>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">ชื่อเกม (Game Title)</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="เช่น คำถามลับเฉพาะสายเมา, ควิซคู่รัก 100 ข้อ..."
                  required
                  maxLength={40}
                  className="w-full p-3 bg-white border border-slate-200 rounded-xl font-bold text-slate-800 focus:border-indigo-500 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">คำอธิบายเกมสั้นๆ</label>
                <input
                  type="text"
                  value={desc}
                  onChange={(e) => setDesc(e.target.value)}
                  placeholder="เช่น เล่นกันในกลุ่มเพื่อน ตอบคำถามสุดฮาแล้วเปิดคำตอบพร้อมกัน"
                  maxLength={80}
                  className="w-full p-3 bg-white border border-slate-200 rounded-xl text-xs font-medium text-slate-700 focus:border-indigo-500 outline-none"
                />
              </div>

              {/* Category & Mode */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">หมวดหมู่</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as any)}
                    className="w-full p-3 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-700 focus:border-indigo-500 outline-none"
                  >
                    <option value="friends">😂 เพื่อนสนิท (Friends)</option>
                    <option value="couple">💕 คู่รัก (Couple)</option>
                    <option value="group">👥 ปาร์ตี้กลุ่มใหญ่ (Party)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">รูปแบบการเล่น</label>
                  <select
                    value={gameMode}
                    onChange={(e) => setGameMode(e.target.value as any)}
                    className="w-full p-3 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-700 focus:border-indigo-500 outline-none"
                  >
                    <option value="prompt-reveal">💭 ตอบคำถาม & เปิดคำตอบพร้อมกัน</option>
                    <option value="this-or-that">⚖️ เลือกข้าง A vs B (This or That)</option>
                  </select>
                </div>
              </div>

              {/* Emoji Icon */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">ไอคอนเกม</label>
                <div className="flex gap-2 flex-wrap">
                  {EMOJI_ICONS.map((emoji) => (
                    <button
                      key={emoji}
                      type="button"
                      onClick={() => setIcon(emoji)}
                      className={`w-9 h-9 rounded-xl flex items-center justify-center text-lg transition-all cursor-pointer ${
                        icon === emoji
                          ? 'bg-indigo-600 text-white ring-2 ring-indigo-400'
                          : 'bg-white border border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Questions Editor */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-xs font-black text-slate-700 uppercase tracking-wider">
                    2. รายการการ์ดคำถาม ({questions.length} ข้อ)
                  </h3>
                  <p className="text-[11px] text-slate-400">ใส่คำถามที่ต้องการให้ผู้เล่นตอบในแต่ละรอบ</p>
                </div>
                <Button type="button" size="sm" variant="outline" onClick={handleAddQuestion} className="rounded-xl text-xs">
                  <Plus className="w-3.5 h-3.5 mr-1" /> เพิ่มคำถาม
                </Button>
              </div>

              <div className="space-y-3">
                {questions.map((q, idx) => (
                  <div
                    key={q.id || idx}
                    className="p-4 bg-slate-50 border border-slate-200 rounded-2xl flex items-start gap-3 relative group"
                  >
                    <span className="w-7 h-7 rounded-lg bg-indigo-100 text-indigo-700 flex items-center justify-center text-xs font-black shrink-0 mt-0.5">
                      {idx + 1}
                    </span>

                    <div className="flex-1 space-y-2">
                      <input
                        type="text"
                        value={q.text}
                        onChange={(e) => handleQuestionTextChange(idx, e.target.value)}
                        placeholder={`โจทย์ / คำถามข้อที่ ${idx + 1}...`}
                        required
                        className="w-full p-2.5 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:border-indigo-500 outline-none"
                      />

                      {/* Option A & B for This or That */}
                      {gameMode === 'this-or-that' && (
                        <div className="grid grid-cols-2 gap-2">
                          <input
                            type="text"
                            value={q.optionA || ''}
                            onChange={(e) => handleOptionChange(idx, 'optionA', e.target.value)}
                            placeholder="ตัวเลือก A..."
                            className="w-full p-2 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-700 outline-none"
                          />
                          <input
                            type="text"
                            value={q.optionB || ''}
                            onChange={(e) => handleOptionChange(idx, 'optionB', e.target.value)}
                            placeholder="ตัวเลือก B..."
                            className="w-full p-2 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-700 outline-none"
                          />
                        </div>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => handleRemoveQuestion(idx)}
                      className="text-slate-300 hover:text-rose-500 p-1.5 rounded-lg hover:bg-rose-50 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Save Button */}
            <div className="pt-4 border-t border-slate-100">
              <Button type="submit" size="lg" className="w-full py-5 text-base font-black shadow-lg">
                <CheckCircle2 className="w-4 h-4 mr-2" /> บันทึกชุดเกม Custom
              </Button>
            </div>
          </form>
        </div>
      )}

      {/* ─── TAB 2: SAVED GAMES LIST ────────────────────────── */}
      {activeTab === 'list' && (
        <div className="w-full space-y-4">
          <div className="flex items-center justify-between mb-2">
            <div>
              <h2 className="text-xl font-black text-slate-900">คลังเกมของคุณ ({games.length} เกม)</h2>
              <p className="text-xs text-slate-500">เกมที่สร้างเองจะสามารถนำไปสร้างห้องเล่นกับเพื่อนได้ทันที</p>
            </div>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowImportModal(true)}
                className="text-xs font-bold rounded-xl"
              >
                <Download className="w-3.5 h-3.5 mr-1" /> นำเข้ารหัสเกม
              </Button>
              <Button
                size="sm"
                onClick={() => {
                  setName('');
                  setDesc('');
                  setQuestions([
                    { id: 'q1', text: '' },
                    { id: 'q2', text: '' },
                    { id: 'q3', text: '' },
                  ]);
                  setActiveTab('create');
                }}
                className="text-xs font-bold rounded-xl"
              >
                <Plus className="w-3.5 h-3.5 mr-1" /> สร้างเกมใหม่
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {games.map((g) => (
              <div
                key={g.id}
                className="p-5 bg-white border border-slate-100 rounded-3xl shadow-sm hover:shadow-md transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-2xl">{g.icon || '✨'}</span>
                    <span className="text-[10px] font-black uppercase text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-full">
                      {g.questions.length} คำถาม
                    </span>
                  </div>

                  <h3 className="font-black text-base text-slate-900">{g.name}</h3>
                  <p className="text-xs text-slate-500 line-clamp-2 mt-1">{g.desc}</p>
                </div>

                <div className="mt-5 pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                  <div className="flex gap-1.5">
                    <button
                      onClick={() => handleExport(g)}
                      className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-xl transition-colors cursor-pointer"
                      title="คัดลอกรหัสเกมแชร์ให้เพื่อน"
                    >
                      <Share2 className="w-4 h-4" />
                    </button>
                    {g.id !== 'custom-starter-party' && (
                      <button
                        onClick={() => {
                          if (confirm('คุณต้องการลบเกมนี้ใช่หรือไม่?')) {
                            customGameService.deleteGame(g.id);
                            setGames(customGameService.getGames());
                            toast.success('ลบเกมสำเร็จแล้ว');
                          }
                        }}
                        className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-colors cursor-pointer"
                        title="ลบเกม"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>

                  <Button
                    size="sm"
                    onClick={() => handlePlayNow(g)}
                    isLoading={loading}
                    className="rounded-xl text-xs font-bold px-4 py-2"
                  >
                    <Play className="w-3.5 h-3.5 mr-1 fill-current" /> สร้างห้องเล่น
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ─── IMPORT GAME MODAL ───────────────────────────────── */}
      {showImportModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-3xl shadow-2xl p-6 w-full max-w-md">
            <h3 className="font-black text-lg text-slate-900 mb-1">📥 นำเข้าชุดเกมของเพื่อน</h3>
            <p className="text-xs text-slate-500 mb-4">วางรหัสเกม (Share Code) ที่เพื่อนส่งให้ด้านล่างนี้</p>

            <textarea
              value={importCode}
              onChange={(e) => setImportCode(e.target.value)}
              placeholder="วางรหัส เช่น DP_eyJhbGci..."
              rows={4}
              className="w-full p-3 bg-slate-50 border border-slate-200 rounded-2xl font-mono text-xs text-slate-800 outline-none focus:border-indigo-500 mb-4"
            />

            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setShowImportModal(false)} className="w-1/2">
                ยกเลิก
              </Button>
              <Button onClick={handleImport} className="w-1/2 font-bold" disabled={!importCode.trim()}>
                นำเข้าเกม
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
