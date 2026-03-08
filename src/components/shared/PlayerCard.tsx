'use client';

import { motion } from 'framer-motion';
import { Check, Loader2, Crown } from 'lucide-react';
import type { Player } from '@/types';

interface PlayerCardProps {
  player: Player;
  isCurrentPlayer?: boolean;
  isHost?: boolean;
}

export function PlayerCard({ player, isCurrentPlayer = false, isHost = false }: PlayerCardProps) {
  return (
    <motion.div
      className={`relative p-4 rounded-xl glass-panel transition-all overflow-hidden ${
        isCurrentPlayer
          ? 'border-primary-500 shadow-[0_0_15px_rgba(14,165,233,0.3)]'
          : 'hover:border-primary-400/50 hover:shadow-[0_0_15px_rgba(14,165,233,0.1)]'
      }`}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -5 }}
    >
      {/* Background glow if current player */}
      {isCurrentPlayer && (
        <div className="absolute inset-0 bg-primary-500/5 opacity-50 blur-xl"></div>
      )}

      {/* Connection indicator */}
      <div className={`absolute top-3 right-3 w-2.5 h-2.5 rounded-full shadow-sm z-10 ${
        player.connected ? 'bg-emerald-400 shadow-emerald-400/50' : 'bg-rose-500 shadow-rose-500/50'
      }`} />

      {/* Avatar Container */}
      <div className="relative mx-auto w-16 h-16 mb-3 rounded-full border-2 border-white/10 overflow-hidden bg-bg-card shadow-inner flex items-center justify-center">
        {player.avatar && player.avatar.startsWith('http') ? (
          <img src={player.avatar} alt={player.nickname} className="w-full h-full object-cover" />
        ) : (
          <span className="text-3xl">{player.avatar || '😁'}</span>
        )}
      </div>

      {/* Name */}
      <p className="text-sm font-bold text-center truncate mb-1 text-text-main group-hover:text-primary-400 transition-colors">
        {player.nickname}
      </p>

      {/* Host and Ready Status */}
      <div className="flex flex-col items-center gap-1.5 mt-2">
        {isHost && (
          <span className="text-[10px] uppercase tracking-wider font-bold bg-secondary-500/20 text-secondary-400 border border-secondary-500/30 px-2 py-0.5 rounded-full flex items-center gap-1">
            <Crown className="w-3 h-3" /> Host
          </span>
        )}

        {player.is_ready ? (
          <motion.div
            className="text-[10px] uppercase font-bold text-emerald-400 flex items-center gap-1"
            animate={{ opacity: [0.7, 1, 0.7] }}
            transition={{ duration: 2, repeat: Infinity }}
          >
            <Check className="w-3 h-3" /> Listo
          </motion.div>
        ) : (
          <motion.div
            className="text-[10px] uppercase font-bold text-amber-400/80 flex items-center gap-1"
          >
            <Loader2 className="w-3 h-3 animate-spin" /> Esperando
          </motion.div>
        )}
      </div>

      {/* Score */}
      <div className="mt-3 pt-3 border-t border-white/5 text-center">
        <p className="text-xs uppercase tracking-wider text-text-muted mb-0.5 font-semibold">Puntos</p>
        <p className="text-lg font-black text-transparent bg-clip-text bg-gradient-to-r from-amber-200 to-amber-500">
          {player.score_total}
        </p>
      </div>
    </motion.div>
  );
}
