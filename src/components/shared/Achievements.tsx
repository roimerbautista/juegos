'use client';

import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { supabase } from '@/lib/supabase/client';

interface Achievement {
  id: string;
  achievement_key: string;
  name: string;
  description: string;
  icon_emoji: string;
  rarity: string;
  unlocked_at: string;
}

interface AchievementsProps {
  playerId: string;
}

const rarityColors: Record<string, string> = {
  common: 'from-gray-400 to-gray-600',
  rare: 'from-blue-400 to-blue-600',
  epic: 'from-purple-400 to-purple-600',
  legendary: 'from-yellow-400 to-yellow-600',
};

export default function Achievements({ playerId }: AchievementsProps) {
  const [achievements, setAchievements] = useState<Achievement[]>([]);
  const [loading, setLoading] = useState(true);
  const [showNewAchievement, setShowNewAchievement] = useState<Achievement | null>(null);

  useEffect(() => {
    if (!playerId) return;

    const loadAchievements = async () => {
      try {
        // @ts-ignore
        const { data, error } = await supabase
          .from('player_achievements')
          .select('*')
          .eq('player_id', playerId)
          .order('unlocked_at', { ascending: false });

        if (error) throw error;
        setAchievements(data || []);
      } catch (error) {
        console.error('Error loading achievements:', error);
      } finally {
        setLoading(false);
      }
    };

    loadAchievements();

    // Suscribirse a nuevos logros
    const channel = supabase.channel(`achievements:${playerId}`);
    channel
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'player_achievements',
          filter: `player_id=eq.${playerId}`,
        },
        (payload: any) => {
          const newAchievement = payload.new;
          setAchievements((prev) => [newAchievement, ...prev]);
          setShowNewAchievement(newAchievement);
          setTimeout(() => setShowNewAchievement(null), 4000);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [playerId]);

  return (
    <div className="w-full">
      {/* Toast para nuevo logro */}
      <AnimatePresence>
        {showNewAchievement && (
          <motion.div
            initial={{ opacity: 0, scale: 0, y: -100 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0 }}
            className={`fixed top-4 right-4 p-6 rounded-2xl border-2 bg-gradient-to-r ${rarityColors[showNewAchievement.rarity]} text-white shadow-2xl z-50`}
          >
            <div className="flex items-center gap-4">
              <span className="text-5xl">{showNewAchievement.icon_emoji}</span>
              <div>
                <p className="text-sm font-bold opacity-80">🎉 LOGRO DESBLOQUEADO 🎉</p>
                <p className="text-lg font-black">{showNewAchievement.name}</p>
                <p className="text-sm opacity-90">{showNewAchievement.description}</p>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Achievements Grid */}
      <div className="bg-black/60 border border-cyan-500/30 rounded-2xl p-6">
        <h2 className="text-2xl font-black text-cyan-400 mb-4 flex items-center gap-2">
          <span>⭐</span> Tus Logros
        </h2>

        {loading ? (
          <div className="text-center text-gray-400">Cargando...</div>
        ) : achievements.length === 0 ? (
          <div className="text-center text-gray-400 py-8">
            <p className="text-6xl mb-2">🎯</p>
            <p>Gana juegos para desbloquear logros</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
            {achievements.map((achievement) => (
              <motion.div
                key={achievement.id}
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                className={`p-4 rounded-lg border-2 bg-gradient-to-br ${rarityColors[achievement.rarity]} text-white cursor-pointer hover:scale-110 transition-transform group relative overflow-hidden`}
              >
                {/* Background glow */}
                <motion.div
                  className="absolute inset-0 bg-white/10 opacity-0 group-hover:opacity-100"
                  animate={{ rotate: 360 }}
                  transition={{ duration: 3, repeat: Infinity }}
                />

                <div className="relative text-center">
                  <p className="text-4xl mb-2">{achievement.icon_emoji}</p>
                  <p className="text-xs font-bold leading-tight">{achievement.name}</p>
                </div>

                {/* Tooltip */}
                <motion.div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 bg-black px-2 py-1 rounded text-xs whitespace-nowrap pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity">
                  {achievement.description}
                </motion.div>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
