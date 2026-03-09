'use client';

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { soundManager } from '@/lib/sounds/soundManager';

interface VictoryAnimationProps {
  playerName: string;
  playerAvatar: string;
  score: number;
  position: number; // 1st, 2nd, 3rd, etc
  onComplete?: () => void;
}

const Confetti = ({ delay, index }: { delay: number, index: number }) => {
  // Use pseudo-random deterministic values based on index to avoid hydration/render mismatches
  // We use a fixed width/height fallback so it works purely on server side and doesn't mismatch on first render
  const xStart = (Math.sin(index * 10) * 0.5 + 0.5) * 1000;
  const duration = (Math.cos(index * 5) * 0.5 + 0.5) * 2 + 2;
  const initialRotate = (Math.sin(index * 20) * 0.5 + 0.5) * 360;
  const targetRotate = (Math.cos(index * 15) * 0.5 + 0.5) * 720;
  const emojis = ['🎉', '🎊', '⭐', '🏆', '🔥', '💯', '👑'];
  const emoji = emojis[index % emojis.length];

  return (
    <motion.div
      className="fixed pointer-events-none"
      initial={{
        opacity: 1,
        x: xStart,
        y: -10,
        rotate: initialRotate,
      }}
      animate={{
        opacity: 0,
        y: 800, // Fixed height to avoid SSR mismatch, CSS will handle actual offscreen rendering smoothly
        rotate: targetRotate,
      }}
      transition={{
        duration: duration,
        delay: delay,
      }}
    >
      {emoji}
    </motion.div>
  );
};

export default function VictoryAnimation({
  playerName,
  playerAvatar,
  score,
  position,
  onComplete,
}: VictoryAnimationProps) {
  const [showConfetti, setShowConfetti] = useState(true);

  useEffect(() => {
    // Play victory sound
    try {
      // soundManager.play('victory');
    } catch {
      console.log('Sound effect unavailable');
    }

    const timer = setTimeout(() => {
      setShowConfetti(false);
      onComplete?.();
    }, 5000);

    return () => clearTimeout(timer);
  }, [onComplete]);

  const getMedalEmoji = () => {
    switch (position) {
      case 1:
        return '🥇';
      case 2:
        return '🥈';
      case 3:
        return '🥉';
      default:
        return '🎖️';
    }
  };

  const getPositionText = () => {
    switch (position) {
      case 1:
        return '¡CAMPEÓN! ¡ERES EL MEJOR!';
      case 2:
        return '¡SUBCAMPEÓN!';
      case 3:
        return '¡EN EL PODIO!';
      default:
        return `¡Posición ${position}!`;
    }
  };

  return (
    <motion.div
      className="fixed inset-0 bg-gradient-to-b from-black/80 via-purple-900/60 to-black/80 backdrop-blur-sm z-40 flex items-center justify-center"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      {/* Confetti */}
      {showConfetti &&
        Array.from({ length: 50 }).map((_, i) => <Confetti key={i} delay={i * 0.05} index={i} />)}

      {/* Main Victory Container */}
      <motion.div
        className="text-center"
        initial={{ scale: 0, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{
          type: 'spring',
          stiffness: 100,
          damping: 20,
          delay: 0.2,
        }}
      >
        {/* Medal */}
        <motion.div
          className="text-9xl mb-6"
          animate={{
            scale: [1, 1.2, 1],
            rotate: [0, 10, -10, 0],
          }}
          transition={{
            duration: 2,
            repeat: Infinity,
          }}
        >
          {getMedalEmoji()}
        </motion.div>

        {/* Victory Text */}
        <motion.h1
          className="text-6xl font-black text-transparent bg-clip-text bg-gradient-to-r from-yellow-300 via-pink-500 to-purple-600 mb-4"
          animate={{
            scale: [1, 1.1, 1],
            y: [0, -10, 0],
          }}
          transition={{
            duration: 1.5,
            repeat: Infinity,
          }}
        >
          {getPositionText()}
        </motion.h1>

        {/* Player Info */}
        <motion.div
          className="flex items-center justify-center gap-4 mb-8"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
        >
          <span className="text-7xl">{playerAvatar}</span>
          <div className="text-left">
            <p className="text-3xl font-black text-cyan-400">{playerName}</p>
            <p className="text-2xl text-purple-300 font-bold">+{score} puntos</p>
          </div>
        </motion.div>

        {/* Star Animation */}
        <div className="flex justify-center gap-2 mb-8">
          {[0, 1, 2].map((i) => (
            <motion.span
              key={i}
              className="text-4xl"
              animate={{
                scale: [1, 1.3, 1],
                rotate: [0, 360],
              }}
              transition={{
                duration: 1,
                delay: i * 0.2,
                repeat: Infinity,
              }}
            >
              ⭐
            </motion.span>
          ))}
        </div>

        {/* Score Display */}
        <motion.div
          className="bg-gradient-to-r from-purple-900/80 to-pink-900/80 border-2 border-cyan-400 rounded-2xl px-8 py-6 mb-6"
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: 'spring', delay: 0.7 }}
        >
          <p className="text-gray-300 text-lg mb-2">Puntuación Final</p>
          <motion.p
            className="text-6xl font-black text-yellow-300"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5, delay: 1 }}
          >
            {score}
          </motion.p>
        </motion.div>

        {/* Glowing border effect */}
        <motion.div
          className="absolute inset-0 rounded-3xl border-2 border-cyan-400/30"
          animate={{
            boxShadow: [
              '0 0 20px rgba(34, 211, 238, 0.3)',
              '0 0 40px rgba(34, 211, 238, 0.6)',
              '0 0 20px rgba(34, 211, 238, 0.3)',
            ],
          }}
          transition={{ duration: 2, repeat: Infinity }}
        />
      </motion.div>
    </motion.div>
  );
}
