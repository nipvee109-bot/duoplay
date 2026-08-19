import React, { useState, useEffect, useRef, forwardRef, ReactNode, ButtonHTMLAttributes, InputHTMLAttributes, HTMLAttributes } from 'react';
import { AnimatePresence } from 'framer-motion';
import { useToastStore } from '@/store/toastStore';
import { Toast } from './Toast';

export function ToastContainer() {
  const toasts = useToastStore(state => state.toasts);

  return (
    <div className="fixed bottom-20 left-0 right-0 md:bottom-6 md:left-auto md:right-6 md:w-96 p-4 z-50 flex flex-col items-center md:items-end pointer-events-none">
      <AnimatePresence>
        {toasts.map(toast => (
          <Toast key={toast.id} toast={toast} />
        ))}
      </AnimatePresence>
    </div>
  );
}
