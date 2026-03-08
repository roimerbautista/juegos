'use client';

import { motion } from 'framer-motion';
import { Check, Loader } from 'lucide-react';
import type { Player } from '@/types';

interface PlayerCardProps {
  player: Player;
  isCurrentPlayer?: boolean;
  isHost?: boolean;
}

export function PlayerCard({ player, isCurrentPlayer = false, isHost = false }: PlayerCardProps) {
  return (
    <motion.div
      className={`relative p-3 rounded-lg border-2 transition-all ${
        isCurrentPlayer
          ? 'border-cyan-400 bg-cyan-500/10'
          : 'border-purple-500/30 bg-purple-900/20 hover:border-purple-500/60 hover:bg-purple-900/40'
      }`}
      initial={{ opacity: 0, scale: 0.8 }}
      animate={{ opacity: 1, scale: 1 }}
      whileHover={{ scale: 1.05 }}
    >
      {/* Connection indicator */}
      <div className={`absolute top-2 right-2 w-2 h-2 rounded-full ${player.connected ? 'bg-green-500' : 'bg-red-500'}`} />

      {/* Avatar */}
      <div className="text-4xl mb-2 text-center">{player.avatar}</div>

      {/* Name */}
      <p className="text-xs font-bold text-cyan-400 text-center truncate mb-1">{player.nickname}</p>

      {/* Status */}
      <div className="flex items-center justify-center gap-1">
        {isHost && <span className="text-xs bg-pink-500/50 text-pink-200 px-2 py-1 rounded">Host</span>}

        {player.is_ready ? (
          <motion.div
            className="text-xs bg-green-500/50 text-green-200 px-2 py-1 rounded flex items-center gap-1"
            animate={{ scale: [1, 1.05, 1] }}
            transition={{ duration: 1, repeat: Infinity }}
          >
            <Check className="w-3 h-3" />
            Listo
          </motion.div>
        ) : (
          <motion.div
            className="text-xs bg-yellow-500/50 text-yellow-200 px-2 py-1 rounded flex items-center gap-1"
            animate={{ opacity: [0.5, 1] }}
            transition={{ duration: 1, repeat: Infinity }}
          >
            <Loader className="w-3 h-3" />
            Esperando
          </motion.div>
        )}
      </div>

      {/* Score */}
      <p className="text-xs text-yellow-400 text-center mt-2 font-semibold">{player.score_total} pts</p>
    </motion.div>
  );
}
