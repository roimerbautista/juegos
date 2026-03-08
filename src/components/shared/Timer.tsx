'use client';

import { useEffect, useState, useRef } from 'react';
import { motion } from 'framer-motion';
import { soundManager } from '@/lib/sounds/soundManager';

interface TimerProps {
  duration: number; // en segundos
  onComplete: () => void;
  onTick?: (secondsLeft: number) => void;
  showWarning?: boolean;
}

export function Timer({ duration, onComplete, onTick, showWarning = true }: TimerProps) {
  const [secondsLeft, setSecondsLeft] = useState(duration);
  const onTickRef = useRef(onTick);
  const onCompleteRef = useRef(onComplete);

  useEffect(() => {
    onTickRef.current = onTick;
    onCompleteRef.current = onComplete;
  }, [onTick, onComplete]);

  useEffect(() => {
    const interval = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 0) return 0;
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (secondsLeft < duration && secondsLeft > 0) {
      onTickRef.current?.(secondsLeft);
      if (secondsLeft <= 3) {
        soundManager.play('tick', 0.5);
      }
    } else if (secondsLeft === 0) {
      onTickRef.current?.(0);
      onCompleteRef.current?.();
    }
  }, [secondsLeft, duration]);

  const percentage = (secondsLeft / duration) * 100;
  const isWarning = secondsLeft <= 5 && showWarning;
  const isCritical = secondsLeft <= 2 && showWarning;

  return (
    <div className="flex flex-col items-center gap-4">
      <motion.div
        className={`relative w-24 h-24 rounded-full flex items-center justify-center font-bold text-3xl ${
          isCritical ? 'bg-red-600 text-white' : isWarning ? 'bg-yellow-500 text-white' : 'bg-cyan-500/20 text-cyan-400'
        }`}
        animate={{
          scale: isCritical ? [1, 1.1, 1] : 1,
        }}
        transition={{ duration: 0.5, repeat: isCritical ? Infinity : 0 }}
      >
        {secondsLeft}
      </motion.div>

      {/* Progress bar */}
      <div className="w-full max-w-xs h-2 bg-gray-700 rounded-full overflow-hidden">
        <motion.div
          className={`h-full ${isCritical ? 'bg-red-500' : isWarning ? 'bg-yellow-500' : 'bg-gradient-to-r from-cyan-500 to-purple-500'}`}
          initial={{ width: '100%' }}
          animate={{ width: `${percentage}%` }}
          transition={{ duration: 1, ease: 'linear' }}
        />
      </div>
    </div>
  );
}
