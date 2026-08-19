import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useRoomStore } from '../../store/roomStore';
import { WifiOff, RefreshCw } from 'lucide-react';

export function ConnectionBanner() {
  const connectionStatus = useRoomStore((state) => state.connectionStatus);

  if (connectionStatus === 'connected') return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ y: -50, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: -50, opacity: 0 }}
        className={`fixed top-0 left-0 right-0 z-50 py-2 px-4 text-center text-xs font-bold flex items-center justify-center gap-2 shadow-md ${
          connectionStatus === 'connecting'
            ? 'bg-amber-500 text-slate-900'
            : 'bg-rose-600 text-white'
        }`}
      >
        {connectionStatus === 'connecting' ? (
          <>
            <RefreshCw className="w-3.5 h-3.5 animate-spin" />
            <span>🟡 กำลังเชื่อมต่อเครือข่ายใหม่... (Reconnecting)</span>
          </>
        ) : (
          <>
            <WifiOff className="w-3.5 h-3.5" />
            <span>🔴 ออฟไลน์ ไม่มีการเชื่อมต่ออินเทอร์เน็ต (Offline)</span>
          </>
        )}
      </motion.div>
    </AnimatePresence>
  );
}
