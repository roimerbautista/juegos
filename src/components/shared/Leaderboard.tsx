'use client';

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { supabase } from '@/lib/supabase/client';

interface LeaderboardEntry {
  player_id: string;
  games_played: number;
  games_won: number;
  win_rate: number;
  total_score: number;
  best_game_score: number;
  players?: { nickname: string; avatar: string };
}

interface LeaderboardProps {
  roomId?: string;
  isModal?: boolean;
  onClose?: () => void;
}

const container = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1,
    },
  },
};

const item = {
  hidden: { opacity: 0, x: -20 },
  show: { opacity: 1, x: 0 },
};

export default function Leaderboard({ roomId, isModal = false, onClose }: LeaderboardProps) {
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadLeaderboard = async () => {
      try {
        // @ts-ignore
        const { data, error } = await supabase
          .from('player_stats')
          .select('*, players(nickname, avatar)')
          .order('win_rate', { ascending: false })
          .limit(10);

        if (error) throw error;
        setLeaderboard(data || []);
      } catch (error) {
        console.error('Error loading leaderboard:', error);
      } finally {
        setLoading(false);
      }
    };

    loadLeaderboard();

    // Suscribirse a cambios en tiempo real
    const channel = supabase.channel('leaderboard');
    channel
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'player_stats',
        },
        () => {
          loadLeaderboard();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const getMedalEmoji = (position: number) => {
    switch (position) {
      case 0:
        return '🥇';
      case 1:
        return '🥈';
      case 2:
        return '🥉';
      default:
        return `${position + 1}️⃣`;
    }
  };

  if (isModal) {
    return (
      <motion.div
        className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
      >
        <motion.div
          className="bg-gradient-to-b from-gray-900 to-black border border-cyan-500/30 rounded-2xl p-8 max-w-2xl w-full max-h-96 overflow-y-auto"
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
        >
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-4xl font-black text-cyan-400">🏆 Leaderboard Global</h2>
            {onClose && (
              <button
                onClick={onClose}
                className="text-2xl text-gray-400 hover:text-cyan-400 transition-colors"
              >
                ✕
              </button>
            )}
          </div>

          {loading ? (
            <div className="text-center text-gray-400">Cargando...</div>
          ) : leaderboard.length === 0 ? (
            <div className="text-center text-gray-400">No hay datos en el leaderboard</div>
          ) : (
            <motion.div className="space-y-2" variants={container} initial="hidden" animate="show">
              {leaderboard.map((entry, idx) => (
                <motion.div
                  key={entry.player_id}
                  variants={item}
                  className={`flex items-center justify-between p-4 rounded-lg border transition-all ${
                    idx < 3
                      ? 'bg-yellow-500/10 border-yellow-500/30'
                      : 'bg-gray-800/50 border-gray-700/50 hover:bg-gray-800'
                  }`}
                >
                  <div className="flex items-center gap-4">
                    <span className="text-3xl">{getMedalEmoji(idx)}</span>
                    <span className="text-2xl">{entry.players?.avatar || '😊'}</span>
                    <div>
                      <p className="font-bold text-cyan-400">{entry.players?.nickname || 'Unknown'}</p>
                      <p className="text-sm text-gray-400">{entry.win_rate.toFixed(0)}% Win Rate</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-2xl font-black text-pink-400">{entry.total_score}</p>
                    <p className="text-xs text-gray-500">{entry.games_won}W / {entry.games_played}G</p>
                  </div>
                </motion.div>
              ))}
            </motion.div>
          )}
        </motion.div>
      </motion.div>
    );
  }

  return (
    <div className="w-full">
      <div className="bg-black/60 border border-cyan-500/30 rounded-2xl p-6">
        <h2 className="text-2xl font-black text-cyan-400 mb-4 flex items-center gap-2">
          <span>🏆</span> Top 5 Jugadores
        </h2>

        {loading ? (
          <div className="text-center text-gray-400">Cargando...</div>
        ) : leaderboard.length === 0 ? (
          <div className="text-center text-gray-400">No hay datos</div>
        ) : (
          <motion.div className="space-y-2" variants={container} initial="hidden" animate="show">
            {leaderboard.slice(0, 5).map((entry, idx) => (
              <motion.div
                key={entry.player_id}
                variants={item}
                className={`flex items-center justify-between p-3 rounded-lg ${
                  idx < 3 ? 'bg-yellow-500/10 border border-yellow-500/30' : 'bg-gray-800/50'
                }`}
              >
                <div className="flex items-center gap-3">
                  <span className="text-2xl">{getMedalEmoji(idx)}</span>
                  <span className="text-xl">{entry.players?.avatar || '😊'}</span>
                  <div>
                    <p className="font-bold text-cyan-400 text-sm">{entry.players?.nickname || 'Unknown'}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-black text-pink-400">{entry.total_score}</p>
                </div>
              </motion.div>
            ))}
          </motion.div>
        )}
      </div>
    </div>
  );
}
