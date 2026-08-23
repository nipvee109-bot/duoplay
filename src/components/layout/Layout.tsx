import React, { useState, useEffect, useRef, forwardRef, ReactNode, ButtonHTMLAttributes, InputHTMLAttributes, HTMLAttributes } from 'react';

import { Outlet } from 'react-router-dom';
import { Navbar } from './Navbar';
import { BottomNav } from './BottomNav';
import { PWAInstallPrompt } from './PWAInstallPrompt';
import { ToastContainer } from '../ui/ToastContainer';
import { GlobalInviteNotification } from './GlobalInviteNotification';
import { RoomDebugHUD } from '../debug/RoomDebugHUD';

export function Layout() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50 font-sans">
      <GlobalInviteNotification />
      <Navbar />
      <main className="flex-1 w-full max-w-5xl mx-auto pb-16 md:pb-8 relative">
        <Outlet />
      </main>
      <PWAInstallPrompt />
      <BottomNav />
      <ToastContainer />
      <RoomDebugHUD />
    </div>
  );
}
