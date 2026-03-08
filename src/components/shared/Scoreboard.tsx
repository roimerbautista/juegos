'use client';

import { motion } from 'framer-motion';
import { Trophy, Medal, Award } from 'lucide-react';
import type { Player } from '@/types';

interface ScoreboardProps {
  players: Player[];
  className?: string;
}

export function Scoreboard({ players, className = '' }: ScoreboardProps) {
  const sorted = [...players].sort((a, b) => b.score_total - a.score_total);

  return (
    <motion.div
      className={`glass-panel rounded-2xl p-5 ${className}`}
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
    >
      <div className="flex items-center gap-2 mb-4">
        <div className="p-2 bg-amber-500/20 rounded-lg">
          <Trophy className="w-5 h-5 text-amber-400" />
        </div>
        <h3 className="font-heading font-bold text-text-main uppercase tracking-wider text-sm">Top Jugadores</h3>
      </div>

      <div className="space-y-3">
        {sorted.map((player, index) => {
          let rankIcon = <span className="text-text-muted font-bold w-6">{index + 1}.</span>;
          if (index === 0) rankIcon = <Medal className="w-6 h-6 text-amber-400 drop-shadow-[0_0_8px_rgba(251,191,36,0.5)]" />;
          if (index === 1) rankIcon = <Medal className="w-6 h-6 text-slate-300 drop-shadow-[0_0_8px_rgba(203,213,225,0.5)]" />;
          if (index === 2) rankIcon = <Medal className="w-6 h-6 text-amber-700 drop-shadow-[0_0_8px_rgba(180,83,9,0.5)]" />;

          return (
            <motion.div
              key={player.id}
              className="flex items-center justify-between bg-white/5 px-4 py-2.5 rounded-xl border border-white/5 hover:border-white/10 hover:bg-white/10 transition-colors"
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.05 }}
            >
              <div className="flex items-center gap-3 flex-1">
                <div className="flex items-center justify-center w-6">
                  {rankIcon}
                </div>
                
                <div className="w-10 h-10 rounded-full border border-white/10 overflow-hidden bg-bg-card flex items-center justify-center shrink-0">
                  {player.avatar && player.avatar.startsWith('http') ? (
                    <img src={player.avatar} alt="avatar" className="w-full h-full object-cover" />
                  ) : (
                    <span className="text-xl">{player.avatar || '😁'}</span>
                  )}
                </div>
                
                <div className="flex-1 min-w-0">
                  <p className="text-text-main font-semibold truncate leading-tight">{player.nickname}</p>
                  {index === 0 && <span className="text-[10px] text-amber-400/80 uppercase tracking-widest font-bold">Líder</span>}
                </div>
              </div>

              <motion.div
                className="flex items-center gap-1.5 ml-4"
                animate={index === 0 ? { scale: [1, 1.05, 1] } : {}}
                transition={{ duration: 2, repeat: Infinity }}
              >
                <div className="px-3 py-1 bg-black/40 rounded-lg border border-white/5">
                  <span className="font-bold text-amber-400 whitespace-nowrap">
                    {player.score_total} <span className="text-[10px] text-text-muted">pts</span>
                  </span>
                </div>
              </motion.div>
            </motion.div>
          );
        })}
      </div>
    </motion.div>
  );
}
