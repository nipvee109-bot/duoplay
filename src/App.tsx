import React, { useEffect, Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom';
import { Layout } from './components/layout/Layout';
import { Home } from './pages/Home';
import { ConnectionBanner } from './components/layout/ConnectionBanner';
import { useRoomStore } from './store/roomStore';
import { Gamepad2 } from 'lucide-react';

// Lazy load non-home routes for fast initial page load
const Games = lazy(() => import('./pages/Games').then((m) => ({ default: m.Games })));
const GameDetail = lazy(() => import('./pages/GameDetail').then((m) => ({ default: m.GameDetail })));
const PublicRooms = lazy(() => import('./pages/PublicRooms').then((m) => ({ default: m.PublicRooms })));
const Leaderboard = lazy(() => import('./pages/Leaderboard').then((m) => ({ default: m.Leaderboard })));
const Shop = lazy(() => import('./pages/Shop').then((m) => ({ default: m.Shop })));
const Events = lazy(() => import('./pages/Events').then((m) => ({ default: m.Events })));
const EventDetail = lazy(() => import('./pages/EventDetail').then((m) => ({ default: m.EventDetail })));
const Friends = lazy(() => import('./pages/Friends').then((m) => ({ default: m.Friends })));
const ProfilePage = lazy(() => import('./pages/ProfilePage').then((m) => ({ default: m.ProfilePage })));
const CreateRoom = lazy(() => import('./pages/CreateRoom').then((m) => ({ default: m.CreateRoom })));
const JoinRoom = lazy(() => import('./pages/JoinRoom').then((m) => ({ default: m.JoinRoom })));
const Lobby = lazy(() => import('./pages/Lobby').then((m) => ({ default: m.Lobby })));
const GameResult = lazy(() => import('./pages/GameResult').then((m) => ({ default: m.GameResult })));
const GameRouter = lazy(() => import('./pages/games/GameRouter').then((m) => ({ default: m.GameRouter })));
const CustomGameCreator = lazy(() => import('./pages/CustomGameCreator').then((m) => ({ default: m.CustomGameCreator })));
const ChallengePage = lazy(() => import('./pages/ChallengePage').then((m) => ({ default: m.ChallengePage })));
const CoupleModePage = lazy(() => import('./pages/CoupleModePage').then((m) => ({ default: m.CoupleModePage })));
const AdminAnalytics = lazy(() => import('./pages/AdminAnalytics').then((m) => ({ default: m.AdminAnalytics })));
const AdminErrors = lazy(() => import('./pages/AdminErrors').then((m) => ({ default: m.AdminErrors })));
const AdminModeration = lazy(() => import('./pages/AdminModeration').then((m) => ({ default: m.AdminModeration })));
const AdminGameHealth = lazy(() => import('./pages/AdminGameHealth').then((m) => ({ default: m.AdminGameHealth })));
const AdminContentHealth = lazy(() => import('./pages/AdminContentHealth').then((m) => ({ default: m.AdminContentHealth })));
const AdminLogin = lazy(() => import('./pages/AdminLogin').then((m) => ({ default: m.AdminLogin })));
const AdminDashboard = lazy(() => import('./pages/AdminDashboard').then((m) => ({ default: m.AdminDashboard })));
const PlaytestDashboard = lazy(() => import('./pages/PlaytestDashboard').then((m) => ({ default: m.PlaytestDashboard })));

function PageLoader() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] p-4 text-center">
      <div className="w-14 h-14 bg-indigo-100 text-indigo-600 rounded-2xl flex items-center justify-center mb-3 animate-pulse shadow-xs">
        <Gamepad2 className="w-7 h-7" />
      </div>
      <p className="text-xs font-bold text-slate-500">กำลังโหลด...</p>
    </div>
  );
}

function RouteRoomGuard() {
  const location = useLocation();
  const room = useRoomStore((state) => state.room);
  const playerId = useRoomStore((state) => state.playerId);
  const leaveRoom = useRoomStore((state) => state.leaveRoom);
  const prevPathRef = React.useRef(location.pathname);

  useEffect(() => {
    const prevPath = prevPathRef.current;
    const currentPath = location.pathname;
    prevPathRef.current = currentPath;

    const wasInRoomRoute = prevPath.startsWith('/room/');
    const isInRoomRoute = currentPath.startsWith('/room/');

    // If user navigated away FROM /room/... TO a non-room route (e.g. Browser Back, navbar link, or /join)
    if (wasInRoomRoute && !isInRoomRoute && room && playerId) {
      console.log(`[ROUTE_ROOM_GUARD] Leaving room ${room.roomId} due to navigation from ${prevPath} to ${currentPath}`);
      leaveRoom();
    }
  }, [location.pathname, room, playerId, leaveRoom]);

  useEffect(() => {
    const handlePageHide = () => {
      const currentRoom = useRoomStore.getState().room;
      const currentPlayerId = useRoomStore.getState().playerId;
      if (currentRoom && currentPlayerId) {
        useRoomStore.getState().leaveRoom();
      }
    };

    window.addEventListener('pagehide', handlePageHide);
    return () => {
      window.removeEventListener('pagehide', handlePageHide);
    };
  }, []);

  return null;
}

export default function App() {
  const restoreSession = useRoomStore((state) => state.restoreSession);

  useEffect(() => {
    restoreSession();
  }, [restoreSession]);

  return (
    <BrowserRouter>
      <RouteRoomGuard />
      <ConnectionBanner />
      <Suspense fallback={<PageLoader />}>
        <Routes>
          {/* Standalone Admin Routes */}
          <Route path="admin/login" element={<AdminLogin />} />
          <Route path="admin" element={<AdminDashboard />} />
          <Route path="admin/*" element={<AdminDashboard />} />

          {/* Main layout wrapper for public pages */}
          <Route path="/" element={<Layout />}>
            <Route index element={<Home />} />
            <Route path="games" element={<Games />} />
            <Route path="games/:gameId" element={<GameDetail />} />
            <Route path="rooms" element={<PublicRooms />} />
            <Route path="friends" element={<Friends />} />
            <Route path="leaderboard" element={<Leaderboard />} />
            <Route path="shop" element={<Shop />} />
            <Route path="events" element={<Events />} />
            <Route path="events/:eventId" element={<EventDetail />} />
            <Route path="profile" element={<ProfilePage />} />
            <Route path="profile/:playerId" element={<ProfilePage />} />
            <Route path="custom" element={<CustomGameCreator />} />
            <Route path="custom/:id" element={<CustomGameCreator />} />
            <Route path="couple" element={<CoupleModePage />} />
            <Route path="challenge/:challengeId" element={<ChallengePage />} />
            <Route path="admin/analytics" element={<AdminAnalytics />} />
            <Route path="admin/errors" element={<AdminErrors />} />
            <Route path="admin/moderation" element={<AdminModeration />} />
            <Route path="admin/games-health" element={<AdminGameHealth />} />
            <Route path="admin/content-health" element={<AdminContentHealth />} />
            <Route path="create" element={<CreateRoom />} />
            <Route path="join" element={<JoinRoom />} />
            <Route path="playtest" element={<PlaytestDashboard />} />
            <Route path="room/:roomId/lobby" element={<Lobby />} />
            <Route path="room/:roomId/result" element={<GameResult />} />
          </Route>

          {/* Game routes use their own full-screen layout */}
          <Route path="room/:roomId/game/:gameId" element={<GameRouter />} />

          {/* Fallback */}
          <Route path="*" element={<Layout />}>
            <Route
              path="*"
              element={
                <div className="flex flex-col items-center justify-center min-h-[70vh] text-center p-4">
                  <h1 className="text-4xl font-black text-slate-800 mb-2">404</h1>
                  <p className="text-slate-500 mb-6 text-sm">ไม่พบหน้าที่คุณต้องการ</p>
                  <a
                    href="/"
                    className="bg-indigo-600 text-white px-6 py-3 rounded-2xl font-bold hover:bg-indigo-700 transition-colors shadow-sm"
                  >
                    กลับหน้าแรก
                  </a>
                </div>
              }
            />
          </Route>
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
