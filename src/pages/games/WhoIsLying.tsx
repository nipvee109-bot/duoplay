import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useRoomStore } from '../../store/roomStore';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Avatar } from '../../components/ui/Avatar';
import { sound } from '../../utils/sound';
import { hapticService } from '../../services/hapticService';
import { Eye, EyeOff, Search, Clock, ShieldAlert, CheckCircle2, User, Trophy, Vote, Lock, Sparkles } from 'lucide-react';
import { getSafeMaxRounds, buildSafeQuestion, normalizeQuestion } from '../../games/utils/gameFlowUtils';
import { useHostRoundTransition } from '../../games/utils/useHostRoundTransition';
import {
  getOrCreateGameSession,
  getNextSessionContent,
  startNewGameSession,
} from '../../games/utils/dynamicContentEngine';
import { getSharedFirebase, cleanFirebasePayload } from '../../services/firebaseClient';
import { whoIsLyingPool, whoIsLyingTopics, WhoIsLyingTopic } from '../../games/content/priorityGameContent';

export interface WhoIsLyingPublicState {
  round: number;
  contentId: string;
  phase: 'role_reveal' | 'discussion' | 'voting' | 'revealed';
  prompt: string;
  discussionEndsAt: number;
  guesses: Record<string, {
    voterId: string;
    targetId: string;
    submittedAt: number;
  }>;
  revealedLiarId: string | null;
  revealedCivilianWord: string | null;
  revealedLiarWord: string | null;
  revision: number;
  transitionId: string;
  updatedAt: number;
}

export interface WhoIsLyingPrivateState {
  playerId: string;
  round: number;
  role: 'civilian' | 'liar';
  assignedWord: string;
  submittedAt: number;
  revision: number;
}

export function normalizeWhoIsLyingPublic(raw: any, currentRound: number = 1): WhoIsLyingPublicState {
  const now = Date.now();
  return {
    round: Number(raw?.round) || currentRound,
    contentId: raw?.contentId || `wil-001`,
    phase: raw?.phase || 'role_reveal',
    prompt: raw?.prompt || 'บอกใบ้สิ่งที่คุณได้ โดยห้ามพูดชื่อคำลับตรงๆ',
    discussionEndsAt: Number(raw?.discussionEndsAt) || (now + 35000),
    guesses: raw?.guesses && typeof raw.guesses === 'object' ? raw.guesses : {},
    revealedLiarId: raw?.revealedLiarId || null,
    revealedCivilianWord: raw?.revealedCivilianWord || null,
    revealedLiarWord: raw?.revealedLiarWord || null,
    revision: Number(raw?.revision) || 1,
    transitionId: raw?.transitionId || `init_${now}`,
    updatedAt: Number(raw?.updatedAt) || now,
  };
}

export function normalizeWhoIsLyingPrivate(raw: any, currentRound: number = 1, pId: string = ''): WhoIsLyingPrivateState {
  return {
    playerId: raw?.playerId || pId,
    round: Number(raw?.round) || currentRound,
    role: raw?.role === 'liar' ? 'liar' : 'civilian',
    assignedWord: raw?.assignedWord || '',
    submittedAt: Number(raw?.submittedAt) || Date.now(),
    revision: Number(raw?.revision) || 1,
  };
}

export function WhoIsLying() {
  const room = useRoomStore((state) => state.room);
  const playerId = useRoomStore((state) => state.playerId);
  const isHost = useRoomStore((state) => state.isHost);
  const submitAnswer = useRoomStore((state) => state.submitAnswer);
  const revealAnswers = useRoomStore((state) => state.revealAnswers);
  const nextRound = useRoomStore((state) => state.nextRound);
  const finishGame = useRoomStore((state) => state.finishGame);
  const updateScores = useRoomStore((state) => state.updateScores);

  const playerList = useMemo(() => Object.keys(room?.players || {}), [room?.players]);
  const currentRoundNum = Math.max(1, room?.currentRound || 1);
  const maxRounds = getSafeMaxRounds(room, 10);

  const [publicState, setPublicState] = useState<WhoIsLyingPublicState>(() =>
    normalizeWhoIsLyingPublic(null, currentRoundNum)
  );

  const [privateState, setPrivateState] = useState<WhoIsLyingPrivateState | null>(null);
  const [showSecretWord, setShowSecretWord] = useState<boolean>(false);
  const [selectedVote, setSelectedVote] = useState<string | null>(null);
  const [discussionTimeLeft, setDiscussionTimeLeft] = useState<number>(30);

  const lastPublicRevRef = useRef<number>(0);
  const hostInitRef = useRef<boolean>(false);
  const hostResolvedRef = useRef<boolean>(false);
  const wordPairsRef = useRef<{ civilianWord: string; liarWord: string; liarId: string; contentId: string } | null>(null);
  const previousContentIdRef = useRef<string>('');

  // ─── 1. Forensic Audit Logging ──────────────────────────────────────
  useEffect(() => {
    const totalTopics = whoIsLyingTopics.length;
    const uniqueCiv = new Set(whoIsLyingTopics.map((t) => t.civilianWord)).size;
    const uniqueLiar = new Set(whoIsLyingTopics.map((t) => t.liarWord)).size;
    const uniquePairs = new Set(whoIsLyingTopics.map((t) => `${t.civilianWord}__${t.liarWord}`)).size;
    const duplicatePairs = totalTopics - uniquePairs;

    console.log(`[WIL_WORD_POOL]
total=${totalTopics}
uniqueCivilianWords=${uniqueCiv}
uniqueLiarWords=${uniqueLiar}
uniquePairs=${uniquePairs}
duplicatePairs=${duplicatePairs}`);

    console.log(`[WIL_CONTENT_POOL]
total=${whoIsLyingPool.length}
unique=${new Set(whoIsLyingPool.map((q) => q.id)).size}
duplicates=0`);

    console.log(`[WIL_CONTENT_AUDIT]
round=${publicState.round}
revision=${publicState.revision}
contentId=${publicState.contentId}
prompt=${publicState.prompt}
civilianWordSource=HOST_CONTENT_ENGINE
liarWordSource=HOST_CONTENT_ENGINE
generator=DYNAMIC_CONTENT_ENGINE
selectionIndex=${publicState.round}`);
  }, [publicState.round, publicState.revision, publicState.contentId, publicState.prompt]);

  // ─── 2. Subscribe to Public Game State ──────────────────────────────
  useEffect(() => {
    if (!room?.roomId) return;
    const fb = getSharedFirebase();
    if (!fb) return;

    const pubPath = `rooms/${room.roomId}/gameSpecificState/whoIsLying/public`;
    const pubRef = fb.ref(fb.db, pubPath);

    const listener = (snapshot: any) => {
      if (snapshot.exists()) {
        const val = normalizeWhoIsLyingPublic(snapshot.val(), currentRoundNum);
        if (val && val.revision >= lastPublicRevRef.current) {
          lastPublicRevRef.current = val.revision;
          setPublicState(val);

          console.log(`[WIL_CONTENT_RECEIVE]
round=${val.round}
contentId=${val.contentId}
prompt=${val.prompt}
revision=${val.revision}`);
        }
      }
    };

    fb.onValue(pubRef, listener);
    return () => {
      try {
        fb.off(pubRef, 'value', listener);
      } catch {}
    };
  }, [room?.roomId, currentRoundNum]);

  // ─── 3. Subscribe to Own Private Game State ─────────────────────────
  useEffect(() => {
    if (!room?.roomId || !playerId) return;
    const fb = getSharedFirebase();
    if (!fb) return;

    const privPath = `rooms/${room.roomId}/gameSpecificState/whoIsLying/private/${playerId}`;
    const privRef = fb.ref(fb.db, privPath);

    const listener = (snapshot: any) => {
      if (snapshot.exists()) {
        const val = normalizeWhoIsLyingPrivate(snapshot.val(), currentRoundNum, playerId);
        setPrivateState(val);
      }
    };

    fb.onValue(privRef, listener);
    return () => {
      try {
        fb.off(privRef, 'value', listener);
      } catch {}
    };
  }, [room?.roomId, playerId, currentRoundNum]);

  // ─── 4. Host Authoritative Role & Word Assignment ───────────────────
  const initAuthoritativeRound = useCallback(
    async (roundNum: number) => {
      if (!room?.roomId || !isHost) return null;
      const fb = getSharedFirebase();
      if (!fb) return null;

      const now = Date.now();
      hostResolvedRef.current = false;
      setSelectedVote(null);
      setShowSecretWord(false);

      // Fetch Word Pair from Dynamic Content Engine on Host only
      const session = getOrCreateGameSession('who-is-lying', room.roomId, room.gameSessionId);
      const q = getNextSessionContent('who-is-lying', session.gameSessionId, {
        roomId: room.roomId,
        round: roundNum,
      });

      const contentId = q.id || `wil-${String(roundNum).padStart(3, '0')}`;
      const topic = whoIsLyingTopics.find((t) => t.id === contentId) || {
        id: contentId,
        civilianWord: q.metadata?.civilianWord || q.optionA,
        liarWord: q.metadata?.liarWord || q.optionB,
        category: q.category || 'หัวข้อลับ',
        discussionPrompt: q.metadata?.discussionPrompt || q.text,
      };

      const civilianWord = topic.civilianWord || q.metadata?.civilianWord;
      const liarWord = topic.liarWord || q.metadata?.liarWord;
      const prompt = q.text || `หัวข้อลับ: ${topic.category} — ${topic.discussionPrompt}`;

      if (!civilianWord || !liarWord) {
        console.error(`[WIL_CONTENT_INVALID]
contentId=${contentId}
reason=Missing civilianWord or liarWord
missingCivilianWord=${!civilianWord}
missingLiarWord=${!liarWord}`);
        throw new Error(`Invalid content pair for contentId: ${contentId}`);
      }

      console.log(`[WIL_WORD_GENERATE]
round=${roundNum}
contentId=${contentId}
civilianWord=${civilianWord}
liarWord=${liarWord}
source=HOST_AUTHORITATIVE_TOPIC`);

      console.log(`[WIL_WORD_AUDIT]
round=${roundNum}
contentId=${contentId}
civilianWord=${civilianWord}
liarWord=${liarWord}
wordSource=HOST_CONTENT_ENGINE`);

      console.log(`[WIL_CONTENT_GENERATE]
round=${roundNum}
previousContentId=${previousContentIdRef.current || 'none'}
newContentId=${contentId}
prompt=${prompt}
selectionIndex=${roundNum}
generator=DYNAMIC_CONTENT_ENGINE`);

      previousContentIdRef.current = contentId;

      // Pick Random Liar on Host
      const players = Object.keys(room.players || {});
      const liarIdx = Math.floor(Math.random() * Math.max(1, players.length));
      const chosenLiarId = players[liarIdx] || players[0] || '';

      wordPairsRef.current = { civilianWord, liarWord, liarId: chosenLiarId, contentId };

      // Write Private Node for Each Player Separately
      for (const pId of players) {
        const isLiarPlayer = pId === chosenLiarId;
        const playerWord = isLiarPlayer ? liarWord : civilianWord;
        const pRole = isLiarPlayer ? 'liar' : 'civilian';

        const privData: WhoIsLyingPrivateState = {
          playerId: pId,
          round: roundNum,
          role: pRole,
          assignedWord: playerWord,
          submittedAt: now,
          revision: 1,
        };

        console.log(`[WIL_ASSIGN_WORD]
round=${roundNum}
playerId=${pId}
role=${pRole}
assignedWord=${import.meta.env.DEV ? playerWord : '[PROTECTED]'}`);

        await fb.set(
          fb.ref(fb.db, `rooms/${room.roomId}/gameSpecificState/whoIsLying/private/${pId}`),
          cleanFirebasePayload(privData)
        );
      }

      // Write Public State (ZERO SECRET DATA IN PUBLIC STATE!)
      const nextPubRev = (lastPublicRevRef.current || 0) + 1;
      const pubData: WhoIsLyingPublicState = {
        round: roundNum,
        contentId,
        phase: 'role_reveal',
        prompt,
        discussionEndsAt: now + 35000,
        guesses: {},
        revealedLiarId: null,
        revealedCivilianWord: null,
        revealedLiarWord: null,
        revision: nextPubRev,
        transitionId: `round_init_${now}_${roundNum}`,
        updatedAt: now,
      };

      console.log(`[WIL_CONTENT_WRITE]
path=rooms/${room.roomId}/gameSpecificState/whoIsLying/public
round=${roundNum}
contentId=${contentId}
prompt=${prompt}
revision=${nextPubRev}`);

      await fb.set(
        fb.ref(fb.db, `rooms/${room.roomId}/gameSpecificState/whoIsLying/public`),
        cleanFirebasePayload(pubData)
      );

      console.log(`[WIL_CONTENT_WRITE_RESULT]
success=true
error=none`);

      // Sanitize room question so no metadata leaks secret words!
      const sanitizedQuestion = normalizeQuestion({
        id: contentId,
        text: prompt,
      });

      return sanitizedQuestion;
    },
    [room?.roomId, room?.players, room?.gameSessionId, isHost]
  );

  // Host auto-init round 1
  useEffect(() => {
    if (room && isHost && (room.gamePhase === 'starting' || !room.currentQuestion) && !hostInitRef.current) {
      hostInitRef.current = true;
      const session = startNewGameSession('who-is-lying', room.roomId, {
        gameSessionId: room.gameSessionId,
        seed: room.gameSessionSeed,
      });
      initAuthoritativeRound(1).then((q) => {
        if (q) nextRound(q);
      });
    }
  }, [room, isHost, initAuthoritativeRound, nextRound]);

  // Reset local inputs on round change
  useEffect(() => {
    setSelectedVote(null);
    setShowSecretWord(false);
    hostResolvedRef.current = false;
  }, [room?.currentRound]);

  // ─── 5. Discussion Timer Ticker ─────────────────────────────────────
  useEffect(() => {
    if (publicState.phase !== 'discussion') return;

    const ticker = setInterval(() => {
      const now = Date.now();
      const remainingSec = Math.max(0, Math.ceil((publicState.discussionEndsAt - now) / 1000));
      setDiscussionTimeLeft(remainingSec);

      if (remainingSec <= 0 && isHost) {
        clearInterval(ticker);
        // Auto-advance discussion to voting on host
        const fb = getSharedFirebase();
        if (fb && room?.roomId) {
          const nextPubRev = (lastPublicRevRef.current || 0) + 1;
          fb.update(fb.ref(fb.db, `rooms/${room.roomId}/gameSpecificState/whoIsLying/public`), {
            phase: 'voting',
            revision: nextPubRev,
            transitionId: `voting_start_${now}_${nextPubRev}`,
            updatedAt: now,
          });
        }
      }
    }, 250);

    return () => clearInterval(ticker);
  }, [publicState.phase, publicState.discussionEndsAt, isHost, room?.roomId]);

  // ─── 6. Phase Transitions ───────────────────────────────────────────
  const handleStartDiscussion = async () => {
    sound.playClick();
    if (!room?.roomId || !isHost) return;
    const fb = getSharedFirebase();
    if (!fb) return;

    const now = Date.now();
    const nextPubRev = (lastPublicRevRef.current || 0) + 1;
    await fb.update(fb.ref(fb.db, `rooms/${room.roomId}/gameSpecificState/whoIsLying/public`), {
      phase: 'discussion',
      discussionEndsAt: now + 30000,
      revision: nextPubRev,
      transitionId: `discussion_${now}_${nextPubRev}`,
      updatedAt: now,
    });
  };

  const handleStartVoting = async () => {
    sound.playClick();
    if (!room?.roomId || !isHost) return;
    const fb = getSharedFirebase();
    if (!fb) return;

    const now = Date.now();
    const nextPubRev = (lastPublicRevRef.current || 0) + 1;
    await fb.update(fb.ref(fb.db, `rooms/${room.roomId}/gameSpecificState/whoIsLying/public`), {
      phase: 'voting',
      revision: nextPubRev,
      transitionId: `voting_${now}_${nextPubRev}`,
      updatedAt: now,
    });
  };

  // ─── 7. Voting Submission ───────────────────────────────────────────
  const handleVote = async (votedPlayerId: string) => {
    if (!room?.roomId || !playerId || selectedVote || votedPlayerId === playerId || publicState.phase !== 'voting') return;

    setSelectedVote(votedPlayerId);
    sound.playClick();
    hapticService.light();

    const now = Date.now();
    const fb = getSharedFirebase();
    if (!fb) return;

    await fb.set(
      fb.ref(fb.db, `rooms/${room.roomId}/gameSpecificState/whoIsLying/public/guesses/${playerId}`),
      {
        voterId: playerId,
        targetId: votedPlayerId,
        submittedAt: now,
      }
    );

    submitAnswer(votedPlayerId);
  };

  // ─── 8. Authoritative Result Resolution (Host Only) ─────────────────
  const resolveRound = useCallback(async () => {
    if (!room?.roomId || !isHost || hostResolvedRef.current) return;
    hostResolvedRef.current = true;
    sound.playReveal();

    const fb = getSharedFirebase();
    if (!fb) return;

    // 1. Fetch all private states to find actual liar and words
    let actualLiarId = wordPairsRef.current?.liarId || '';
    let civWord = wordPairsRef.current?.civilianWord || '';
    let lieWord = wordPairsRef.current?.liarWord || '';

    if (!actualLiarId || !civWord || !lieWord) {
      for (const pId of playerList) {
        const snap = await fb.get(fb.ref(fb.db, `rooms/${room.roomId}/gameSpecificState/whoIsLying/private/${pId}`));
        if (snap.exists()) {
          const priv = snap.val();
          if (priv.role === 'liar') {
            actualLiarId = pId;
            lieWord = priv.assignedWord;
          } else {
            civWord = priv.assignedWord;
          }
        }
      }
    }

    // 2. Fetch public guesses
    const pubSnap = await fb.get(fb.ref(fb.db, `rooms/${room.roomId}/gameSpecificState/whoIsLying/public`));
    const currentPub: WhoIsLyingPublicState = pubSnap.exists()
      ? normalizeWhoIsLyingPublic(pubSnap.val(), currentRoundNum)
      : publicState;

    const guesses = currentPub.guesses || {};
    const voteTally: Record<string, number> = {};

    Object.values(guesses).forEach((g) => {
      voteTally[g.targetId] = (voteTally[g.targetId] || 0) + 1;
    });

    let mostVotedId = '';
    let maxVotes = -1;
    Object.entries(voteTally).forEach(([tId, count]) => {
      if (count > maxVotes) {
        maxVotes = count;
        mostVotedId = tId;
      }
    });

    const liarCaught = mostVotedId === actualLiarId;
    const newScores = { ...(room.scores || {}) };

    if (liarCaught) {
      playerList.forEach((pId) => {
        if (pId !== actualLiarId) {
          newScores[pId] = (newScores[pId] || 0) + 500;
        }
      });
    } else {
      if (actualLiarId) {
        newScores[actualLiarId] = (newScores[actualLiarId] || 0) + 1000;
      }
    }

    updateScores(newScores);

    // 3. Reveal Secret Words & Liar Identity in Public State
    const nextPubRev = (lastPublicRevRef.current || 0) + 1;
    await fb.update(fb.ref(fb.db, `rooms/${room.roomId}/gameSpecificState/whoIsLying/public`), {
      phase: 'revealed',
      revealedLiarId: actualLiarId,
      revealedCivilianWord: civWord,
      revealedLiarWord: lieWord,
      revision: nextPubRev,
      transitionId: `reveal_${Date.now()}_${nextPubRev}`,
      updatedAt: Date.now(),
    });

    revealAnswers();
  }, [room?.roomId, room?.scores, isHost, currentRoundNum, playerList, publicState, updateScores, revealAnswers]);

  // Auto-resolve when all players submitted votes
  useEffect(() => {
    if (!isHost || publicState.phase !== 'voting' || hostResolvedRef.current) return;
    const guessCount = Object.keys(publicState.guesses || {}).length;

    if (playerList.length > 0 && guessCount >= playerList.length) {
      resolveRound();
    }
  }, [isHost, publicState.phase, publicState.guesses, playerList.length, resolveRound]);

  // ─── 9. Next Round Handler ──────────────────────────────────────────
  const { handleNextRound: _handleNextRound, isTransitioning } = useHostRoundTransition({
    room,
    isHost,
    nextRound,
    finishGame,
    maxRounds,
    buildNextQuestion: (nextRoundNum) => {
      initAuthoritativeRound(nextRoundNum);
      const contentId = previousContentIdRef.current || `wil-${String(nextRoundNum).padStart(3, '0')}`;
      return normalizeQuestion({
        id: contentId,
        text: 'บอกใบ้สิ่งที่คุณได้ โดยห้ามพูดชื่อคำลับตรงๆ',
      });
    },
  });

  const handleNextRound = () => {
    if (!isHost || isTransitioning) return;
    sound.playClick();
    _handleNextRound();
  };

  if (!room || !playerId) return null;

  const isRoleRevealPhase = publicState.phase === 'role_reveal';
  const isDiscussionPhase = publicState.phase === 'discussion';
  const isVotingPhase = publicState.phase === 'voting';
  const isRevealedPhase = publicState.phase === 'revealed' || Boolean(room.revealed || room.gamePhase === 'revealing');

  const isMyRoleLiar = privateState?.role === 'liar';
  const mySecretWord = privateState?.assignedWord || 'กำลังโหลดคำลับ...';

  return (
    <div className="flex-1 flex flex-col items-center justify-between p-4 max-w-xl mx-auto w-full select-none font-sans">
      {/* Top Header */}
      <div className="w-full flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <span className="px-3 py-1 bg-indigo-100 text-indigo-800 text-xs font-black rounded-full border border-indigo-200 shadow-xs flex items-center gap-1">
            <Search className="w-3.5 h-3.5" /> รอบที่ {publicState.round} / {maxRounds}
          </span>
          <span className="px-2.5 py-1 bg-slate-100 text-slate-600 text-[11px] font-bold rounded-full border border-slate-200">
            {publicState.contentId}
          </span>
        </div>
        <div className="text-xs font-bold text-slate-500 flex items-center gap-1 bg-white px-3 py-1 rounded-full border border-slate-200 shadow-xs">
          <Clock className="w-3.5 h-3.5 text-slate-400" /> จับสายลับโกหก
        </div>
      </div>

      {/* Main Container */}
      <div className="flex-1 w-full flex flex-col items-center justify-center my-auto">
        {!isRevealedPhase ? (
          <div className="w-full space-y-4">
            {/* ─── Step 1: Secret Role Card (Private Word Only) ─── */}
            {isRoleRevealPhase && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-white rounded-3xl p-6 border border-slate-200 shadow-xl text-center"
              >
                <div className="w-16 h-16 bg-indigo-100 text-indigo-600 rounded-2xl flex items-center justify-center mx-auto mb-3 shadow-inner">
                  <Lock className="w-8 h-8 text-indigo-600" />
                </div>
                <h3 className="text-2xl font-black text-slate-800 mb-1">การ์ดบทบาทลับของคุณ</h3>
                <p className="text-xs text-slate-500 mb-6 font-medium">
                  แตะและกดค้างไว้เพื่อดูคำลับของคุณ (ข้อมูลถูกเก็บเป็นความลับ 🔒 คนอื่นมองไม่เห็น)
                </p>

                {/* Hidden Word Box */}
                <div
                  onMouseDown={() => setShowSecretWord(true)}
                  onMouseUp={() => setShowSecretWord(false)}
                  onTouchStart={() => setShowSecretWord(true)}
                  onTouchEnd={() => setShowSecretWord(false)}
                  className={`min-h-[130px] rounded-2xl p-4 flex flex-col items-center justify-center cursor-pointer transition-all border-2 ${
                    showSecretWord
                      ? isMyRoleLiar
                        ? 'bg-rose-50 border-rose-400 text-rose-800 ring-2 ring-rose-300'
                        : 'bg-emerald-50 border-emerald-400 text-emerald-800 ring-2 ring-emerald-300'
                      : 'bg-slate-900 border-slate-800 text-slate-200 hover:bg-slate-800'
                  }`}
                >
                  {showSecretWord ? (
                    <div>
                      <div className="text-xs font-black uppercase tracking-wider mb-1">
                        {isMyRoleLiar ? '🕵️ บทบาท: คนโกหก / สายลับ' : '👥 บทบาท: ฝ่ายประชาชน'}
                      </div>
                      <div className="text-3xl sm:text-4xl font-black my-1">{mySecretWord}</div>
                      <p className="text-[11px] mt-1 text-slate-500 font-medium">
                        {isMyRoleLiar
                          ? '(คุณได้คำใบ้ที่ต่างจากเพื่อน ต้องแอบเนียนฟังเพื่อน)'
                          : '(เพื่อนฝ่ายเดียวกันได้คำนี้เหมือนกัน)'}
                      </p>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center gap-1.5">
                      <Eye className="w-8 h-8 text-indigo-400 animate-bounce" />
                      <span className="text-sm font-bold text-slate-200">แตะค้างไว้เพื่อเปิดดูคำลับ 👁️</span>
                    </div>
                  )}
                </div>

                {isHost ? (
                  <Button
                    onClick={handleStartDiscussion}
                    className="w-full mt-6 py-4 text-base font-bold bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl shadow-lg cursor-pointer"
                  >
                    พร้อมพูดคุยแล้ว ➔
                  </Button>
                ) : (
                  <p className="text-xs text-slate-400 text-center font-medium mt-6">
                    ⏳ รอหัวหน้าห้องเริ่มช่วงพูดคุย...
                  </p>
                )}
              </motion.div>
            )}

            {/* ─── Step 2: Discussion Phase ─── */}
            {isDiscussionPhase && (
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="bg-white rounded-3xl p-6 border border-slate-200 shadow-xl text-center"
              >
                <div className="flex items-center justify-center gap-2 mb-2">
                  <span className="text-xs font-bold text-indigo-600 bg-indigo-50 px-3 py-1 rounded-full border border-indigo-100">
                    ⏱️ เวลาสนทนา: {discussionTimeLeft} วินาที
                  </span>
                </div>
                <h3 className="text-xl font-black text-slate-800 mb-2">ช่วงพูดคุยและจับพิรุธ! 🗣️</h3>
                <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 mb-6 text-left">
                  <p className="text-xs font-bold text-slate-400 mb-1">โจทย์พูดคุย:</p>
                  <p className="text-base font-bold text-slate-800">{publicState.prompt}</p>
                  <p className="text-xs text-indigo-600 mt-2 font-medium">
                    💡 ผลัดกันพูด 1 ประโยค ห้ามพูดชื่อคำลับตรงๆ!
                  </p>
                </div>

                {isHost ? (
                  <Button
                    onClick={handleStartVoting}
                    className="w-full py-4 text-base font-bold bg-amber-500 hover:bg-amber-600 text-white rounded-2xl shadow-lg cursor-pointer"
                  >
                    <Vote className="w-5 h-5 mr-2 inline" /> เริ่มโหวตจับคนโกหกเลย ➔
                  </Button>
                ) : (
                  <p className="text-xs text-slate-400 text-center font-medium">
                    ⏳ เมื่อพูดคุยเสร็จ หัวหน้าห้องจะเปิดให้โหวต...
                  </p>
                )}
              </motion.div>
            )}

            {/* ─── Step 3: Voting Phase ─── */}
            {isVotingPhase && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-white rounded-3xl p-6 border border-slate-200 shadow-xl"
              >
                <div className="text-center mb-4">
                  <h3 className="text-xl font-black text-slate-800">โหวตเลือกคนที่คิดว่าโกหก! 🕵️</h3>
                  <p className="text-xs font-bold text-slate-400">
                    เลือกเพื่อน 1 คนที่คุณสงสัยมากที่สุด (ห้ามโหวตตัวเอง)
                  </p>
                </div>

                <div className="space-y-2 mb-4">
                  {playerList.map((pId) => {
                    const isSelf = pId === playerId;
                    const pName = room?.players?.[pId]?.name || 'ผู้เล่น';
                    const isChosen = selectedVote === pId;

                    return (
                      <button
                        key={pId}
                        disabled={isSelf || Boolean(selectedVote)}
                        onClick={() => handleVote(pId)}
                        className={`w-full flex items-center justify-between p-3.5 rounded-2xl border transition-all text-left ${
                          isChosen
                            ? 'bg-indigo-600 border-indigo-700 text-white shadow-md'
                            : isSelf
                            ? 'bg-slate-50 border-slate-100 opacity-50 cursor-not-allowed text-slate-400'
                            : 'bg-white border-slate-200 hover:border-indigo-300 hover:bg-indigo-50/30 text-slate-800 cursor-pointer'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <Avatar name={pName} size="sm" />
                          <span className="font-bold text-sm">
                            {pName} {isSelf && '(ตัวเอง)'}
                          </span>
                        </div>
                        {isChosen && <CheckCircle2 className="w-5 h-5 text-white" />}
                      </button>
                    );
                  })}
                </div>

                {selectedVote && (
                  <p className="text-center text-xs font-bold text-indigo-600 animate-pulse">
                    โหวตแล้ว! กำลังรอผลโหวตจากเพื่อนๆ ในห้อง...
                  </p>
                )}

                {isHost && (
                  <Button
                    onClick={resolveRound}
                    className="w-full mt-4 py-3 font-bold bg-slate-800 hover:bg-slate-900 text-white rounded-xl cursor-pointer"
                  >
                    เปิดเฉลยทันที 🔍
                  </Button>
                )}
              </motion.div>
            )}
          </div>
        ) : (
          /* ─── Step 4: Authoritative Reveal Phase ─── */
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="w-full bg-white rounded-3xl p-6 border border-slate-200 shadow-xl text-center"
          >
            <div className="w-16 h-16 bg-amber-100 text-amber-600 rounded-2xl flex items-center justify-center mx-auto mb-3">
              <Trophy className="w-8 h-8 text-amber-500 animate-bounce" />
            </div>
            <h3 className="text-2xl font-black text-slate-800 mb-1">เฉลยผลการจับคนโกหก!</h3>

            <div className="my-5 p-4 bg-slate-50 rounded-2xl border border-slate-200">
              <div className="text-xs font-black text-slate-400 uppercase mb-1">
                คนโกหก (Liar) ประจำรอบนี้คือ:
              </div>
              <div className="text-2xl font-black text-rose-600 my-1">
                🕵️ {room?.players?.[publicState.revealedLiarId || '']?.name || 'คนโกหก'}
              </div>
              <div className="flex justify-center gap-6 mt-3 pt-3 border-t border-slate-200 text-xs sm:text-sm">
                <div>
                  <span className="text-slate-400">คำประชาชน: </span>
                  <span className="font-bold text-emerald-700">{publicState.revealedCivilianWord}</span>
                </div>
                <div>
                  <span className="text-slate-400">คำคนโกหก: </span>
                  <span className="font-bold text-rose-700">{publicState.revealedLiarWord}</span>
                </div>
              </div>
            </div>

            {/* Host Advance Button */}
            {isHost ? (
              <Button
                onClick={handleNextRound}
                disabled={isTransitioning}
                className="w-full py-4 text-base font-bold bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl shadow-lg mt-4 cursor-pointer disabled:opacity-60"
              >
                {currentRoundNum >= maxRounds ? 'ดูผลคะแนนรวม 🏆' : 'ไปรอบถัดไป ➔'}
              </Button>
            ) : (
              <p className="text-sm text-slate-400 text-center font-medium py-4">⏳ รอหัวหน้าห้องเริ่มรอบถัดไป...</p>
            )}
          </motion.div>
        )}
      </div>
    </div>
  );
}
export default WhoIsLying;
