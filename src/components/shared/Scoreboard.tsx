'use client';

import { motion } from 'framer-motion';
import { Trophy } from 'lucide-react';
import type { Player } from '@/types';

interface ScoreboardProps {
  players: Player[];
  className?: string;
}

export function Scoreboard({ players, className = '' }: ScoreboardProps) {
  const sorted = [...players].sort((a, b) => b.score_total - a.score_total);

  return (
    <motion.div
      className={`bg-gradient-to-b from-purple-900/40 to-cyan-900/40 border border-pink-500/30 rounded-lg p-4 ${className}`}
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
    >
      <div className="flex items-center gap-2 mb-3">
        <Trophy className="w-5 h-5 text-yellow-400" />
        <h3 className="font-bold text-cyan-400 uppercase text-sm">Ranking</h3>
      </div>

      <div className="space-y-2">
        {sorted.map((player, index) => (
          <motion.div
            key={player.id}
            className="flex items-center justify-between bg-black/40 px-3 py-2 rounded border border-cyan-500/20 hover:border-cyan-500/50 transition-colors"
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: index * 0.05 }}
          >
            <div className="flex items-center gap-2 flex-1">
              <span className="text-pink-500 font-bold w-6">{index + 1}.</span>
              <span className="text-2xl">{player.avatar}</span>
              <div className="flex-1 min-w-0">
                <p className="text-cyan-400 text-sm truncate">{player.nickname}</p>
              </div>
            </div>

            <motion.span
              className="font-bold text-yellow-400 whitespace-nowrap"
              animate={index === 0 ? { scale: [1, 1.1, 1] } : {}}
              transition={{ duration: 2, repeat: Infinity }}
            >
              {player.score_total}
            </motion.span>
          </motion.div>
        ))}
      </div>
    </motion.div>
  );
}
