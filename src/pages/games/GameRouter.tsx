import React, { Component, ErrorInfo, ReactNode, useState } from 'react';
import { Navigate, useParams, useNavigate } from 'react-router-dom';
import { useRoomStore } from '../../store/roomStore';
import { Button } from '../../components/ui/Button';
import { LogOut, AlertTriangle, RefreshCw, Volume2, VolumeX, HelpCircle, Gamepad2 } from 'lucide-react';
import { sound } from '../../utils/sound';
import { FloatingReactions } from '../../components/game/FloatingReactions';
import { GameRecoveryBanner } from '../../components/game/GameRecoveryBanner';
import { HowToPlayModal } from '../../components/game/HowToPlayModal';
import { MiniScoreboard } from '../../components/game/MiniScoreboard';
import { trackEvent } from '../../services/analyticsService';

import { GuessMyAnswer } from './GuessMyAnswer';
import { ThisOrThat } from './ThisOrThat';
import { WouldYouRather } from './WouldYouRather';
import { TruthOrDare } from './TruthOrDare';
import { MostLikelyTo } from './MostLikelyTo';
import { TwoTruthsOneLie } from './TwoTruthsOneLie';
import { WhoKnowsBetter } from './WhoKnowsBetter';
import { NeverHaveIEver } from './NeverHaveIEver';
import { Charades } from './Charades';
import { DrawAndGuess } from './DrawAndGuess';
import { SketchAndGuess } from './SketchAndGuess';
import { FiveSecond } from './FiveSecond';
import { SpinPicker } from './SpinPicker';
import { ReactionDuel } from './ReactionDuel';
import { WordChain } from './WordChain';
import { EmojiDecode } from './EmojiDecode';
import { Telepathy } from './Telepathy';
import { RedFlagGreenFlag } from './RedFlagGreenFlag';
import { CompatibilityQuiz } from './CompatibilityQuiz';
import { Werewolf } from './Werewolf';
import { TargetRush } from './TargetRush';
import { BeatTap } from './BeatTap';
import { RockPaperScissors } from './RockPaperScissors';
import { DiceDuel } from './DiceDuel';
import { HigherOrLower } from './HigherOrLower';
import { FastMath } from './FastMath';
import { ColorClash } from './ColorClash';
import { MemoryMatch } from './MemoryMatch';
import { SpeedQuiz } from './SpeedQuiz';
import { FastestFinger } from './FastestFinger';
import { WhoIsLying } from './WhoIsLying';
import { WrongAnswerWins } from './WrongAnswerWins';
import { RiddleMaster } from './RiddleMaster';
import { OddOneOut } from './OddOneOut';
import { TurboRace } from './TurboRace';
import { BattleArena } from './BattleArena';
import { MiniGolf } from './MiniGolf';
import { BluffMaster } from './BluffMaster';
import { CodeBreaker } from './CodeBreaker';
import { PuzzleRelay } from './PuzzleRelay';
import { MiniArena3D } from './MiniArena3D';
import { SkyfallDodge } from './SkyfallDodge';
import { ColorCollapse } from './ColorCollapse';
import { PowerGrid } from './PowerGrid';
import { EnergyClash } from './EnergyClash';
import { SignalHunt } from './SignalHunt';
import { PulseSync } from './PulseSync';
import { MemoryGrid } from './MemoryGrid';
import { SignalSketch } from './SignalSketch';
import { Linked } from './Linked';
import { ChaosRush } from './ChaosRush';
import { TheHaunting } from './TheHaunting';
import { UniversalGame } from './UniversalGame';

interface ErrorBoundaryProps {
  children: ReactNode;
  fallbackCode?: string;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error?: Error;
}

class GameErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Game rendered with error:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex-1 flex flex-col items-center justify-center p-6 text-center max-w-md mx-auto">
          <div className="w-16 h-16 bg-rose-100 text-rose-600 rounded-3xl flex items-center justify-center mb-4">
            <AlertTriangle className="w-8 h-8" />
          </div>
          <h2 className="text-2xl font-bold text-slate-800 mb-2">เกิดข้อผิดพลาดในการแสดงผลเกม</h2>
          <p className="text-sm text-slate-500 mb-6">
            {this.state.error?.message || 'ไม่สามารถโหลดหน้าเกมได้ กรุณาลองใหม่อีกครั้ง'}
          </p>
          <div className="flex gap-3 w-full">
            <Button
              className="flex-1"
              onClick={() => this.setState({ hasError: false })}
            >
              <RefreshCw className="w-4 h-4 mr-2" /> ลองใหม่
            </Button>
            <Button
              variant="secondary"
              className="flex-1"
              onClick={() => (window.location.href = '/')}
            >
              กลับหน้าแรก
            </Button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export function GameRouter() {
  const room = useRoomStore((state) => state.room);
  const isRestoring = useRoomStore((state) => state.isRestoring);
  const loading = useRoomStore((state) => state.loading);
  const leaveRoom = useRoomStore((state) => state.leaveRoom);
  const { roomId, gameId } = useParams<{ roomId: string; gameId: string }>();
  const navigate = useNavigate();

  const [soundEnabled, setSoundEnabled] = useState(sound.enabled);
  const [showHowToPlay, setShowHowToPlay] = useState(false);

  if (isRestoring || loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[70vh] p-4 text-center">
        <div className="w-14 h-14 bg-indigo-100 text-indigo-600 rounded-2xl flex items-center justify-center mb-3 animate-pulse shadow-xs">
          <Gamepad2 className="w-7 h-7" />
        </div>
        <p className="text-xs font-bold text-slate-500">กำลังเชื่อมต่อเกม...</p>
      </div>
    );
  }

  if (!room) {
    return <Navigate to="/" />;
  }

  if (room.status === 'finished') {
    return <Navigate to={`/room/${roomId || room.roomCode}/result`} />;
  }

  const handleToggleSound = () => {
    const nextState = sound.toggle();
    setSoundEnabled(nextState);
    trackEvent('SOUND_TOGGLED', { roomId: room.roomId, gameId: room.gameType, action: nextState ? 'on' : 'off' });
  };

  const handleOpenHelp = () => {
    sound.playClick();
    setShowHowToPlay(true);
    trackEvent('GAME_HELP_OPENED', { roomId: room.roomId, gameId: room.gameType });
    trackEvent('GAME_INSTRUCTIONS_VIEW', { roomId: room.roomId, gameId: room.gameType });
  };

  const gameMap: Record<string, React.ReactNode> = {
    'guess-my-answer': <GuessMyAnswer />,
    'this-or-that': <ThisOrThat />,
    'would-you-rather': <WouldYouRather />,
    'truth-or-dare': <TruthOrDare />,
    'most-likely-to': <MostLikelyTo />,
    'two-truths-one-lie': <TwoTruthsOneLie />,
    'who-knows-better': <WhoKnowsBetter />,
    'never-have-i-ever': <NeverHaveIEver />,
    'charades': <Charades />,
    'draw-and-guess': <DrawAndGuess />,
    'sketch-and-guess': <SketchAndGuess />,
    'five-second': <FiveSecond />,
    'spin-picker': <SpinPicker />,
    'reaction-duel': <ReactionDuel />,
    'reaction-duel-pro': <ReactionDuel />,
    'who-is-faster': <ReactionDuel />,
    'word-chain': <WordChain />,
    'emoji-decode': <EmojiDecode />,
    'telepathy': <Telepathy />,
    'red-flag-green-flag': <RedFlagGreenFlag />,
    'compatibility-quiz': <CompatibilityQuiz />,
    'werewolf': <Werewolf />,
    'target-rush': <TargetRush />,
    'beat-tap': <BeatTap />,
    'rock-paper-scissors-duel': <RockPaperScissors />,
    'dice-duel': <DiceDuel />,
    'higher-or-lower': <HigherOrLower />,
    'fast-math': <FastMath />,
    'color-clash': <ColorClash />,
    'memory-match': <MemoryMatch />,
    'brain-rush': <SpeedQuiz gameId="brain-rush" />,
    'fastest-finger': <FastestFinger />,
    'who-is-lying': <WhoIsLying />,
    'wrong-answer-wins': <WrongAnswerWins />,
    'riddle-master': <RiddleMaster />,
    'odd-one-out': <OddOneOut />,
    'turbo-race': <TurboRace />,
    'battle-arena': <BattleArena />,
    'mini-golf': <MiniGolf />,
    'bluff-master-2': <BluffMaster />,
    'code-breaker': <CodeBreaker />,
    'puzzle-relay': <PuzzleRelay />,
    '3d-mini-arena': <MiniArena3D />,
    'skyfall-dodge': <SkyfallDodge />,
    'color-collapse': <ColorCollapse />,
    'power-grid': <PowerGrid />,
    'energy-clash': <EnergyClash />,
    'signal-hunt': <SignalHunt />,
    'pulse-sync': <PulseSync />,
    'memory-grid': <MemoryGrid />,
    'signal-sketch': <SignalSketch />,
    'linked': <Linked />,
    'chaos-rush': <ChaosRush />,
    'the-haunting': <TheHaunting />,
  };

  const activeGameId = gameId || room.gameType;
  const GameComponent = gameMap[activeGameId] || <UniversalGame gameId={activeGameId} />;

  const isFullViewport3DGame = activeGameId === '3d-mini-arena' || activeGameId === 'the-haunting';

  const handleLeave = async () => {
    if (window.confirm('คุณต้องการออกจากเกมใช่หรือไม่?')) {
      await leaveRoom();
      navigate('/');
    }
  };

  return (
    <div className={`flex flex-col ${isFullViewport3DGame ? 'h-[100dvh] w-screen overflow-hidden bg-black' : 'min-h-screen bg-slate-50'} relative`}>
      {!isFullViewport3DGame && (
        <header className="bg-white border-b border-slate-200 px-3 sm:px-4 py-2.5 sm:py-3 flex items-center justify-between shadow-xs sticky top-0 z-30">
          <div className="flex items-center gap-2 sm:gap-3">
            <Button variant="ghost" size="sm" onClick={handleLeave} className="text-slate-500 p-2">
              <LogOut size={18} />
            </Button>
            <div>
              <h1 className="font-bold text-slate-800 leading-tight text-base sm:text-lg">DuoPlay</h1>
              <p className="text-[11px] font-medium text-indigo-500">ห้อง: {room.roomCode}</p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            {/* How to Play button */}
            <button
              type="button"
              onClick={handleOpenHelp}
              aria-label="ดูวิธีเล่นเกม"
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 transition-colors text-xs font-bold cursor-pointer"
            >
              <HelpCircle size={15} />
              <span className="hidden sm:inline">วิธีเล่น</span>
            </button>

            {/* Mini Scoreboard */}
            <MiniScoreboard />

            {/* Sound Toggle */}
            <button
              type="button"
              onClick={handleToggleSound}
              aria-label={soundEnabled ? 'ปิดเสียง' : 'เปิดเสียง'}
              className={`p-2 rounded-xl border transition-colors cursor-pointer ${
                soundEnabled
                  ? 'bg-indigo-50 text-indigo-600 border-indigo-200 hover:bg-indigo-100'
                  : 'bg-slate-100 text-slate-400 border-slate-200 hover:bg-slate-200'
              }`}
              title={soundEnabled ? 'ปิดเสียง' : 'เปิดเสียง'}
            >
              {soundEnabled ? <Volume2 size={18} /> : <VolumeX size={18} />}
            </button>
          </div>
        </header>
      )}

      <HowToPlayModal
        isOpen={showHowToPlay}
        onClose={() => setShowHowToPlay(false)}
        gameId={activeGameId}
      />

      <main className={`flex-1 flex flex-col w-full ${isFullViewport3DGame ? 'h-full overflow-hidden' : 'pb-16'}`}>
        {!isFullViewport3DGame && <GameRecoveryBanner />}
        <GameErrorBoundary key={`${room.roomId}_${activeGameId}_${room.gameSessionId || room.currentRound || 1}`} fallbackCode={room.roomCode}>
          {GameComponent}
        </GameErrorBoundary>
      </main>

      {/* Floating Reactions Layer (Trigger hidden in full-viewport 3D games to prevent covering HUD/Controls) */}
      <FloatingReactions hideTrigger={isFullViewport3DGame} />
    </div>
  );
}
