'use client';

import { motion } from 'framer-motion';
import { LogOut, Home } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase/client';
import { soundManager } from '@/lib/sounds/soundManager';

interface GameHeaderProps {
  title: string;
  subtitle?: string;
  roomCode: string;
  isHost: boolean;
  roomId: string;
}

export function GameHeader({ title, subtitle, roomCode, isHost, roomId }: GameHeaderProps) {
  const router = useRouter();

  const handleEndGame = async () => {
    if (!isHost) return;

    try {
      soundManager.play('chime');

      // Reset room status to waiting and current_game to null
      await (supabase.from('rooms') as any)
        .update({
          status: 'waiting',
          current_game: null
        })
        .eq('id', roomId);

      // Also delete the game state to start fresh next time
      await supabase
        .from('game_state')
        .delete()
        .eq('room_id', roomId);

      // The redirection will be handled by the useEffect in each game component
      // that listens to room status changes.
    } catch (error) {
      console.error('Error ending game:', error);
    }
  };

  return (
    <motion.div
      className="flex justify-between items-center mb-8 glass-panel px-6 py-4 rounded-2xl"
      initial={{ opacity: 0, y: -20 }}
      animate={{ opacity: 1, y: 0 }}
    >
      <div>
        <h1 className="text-3xl font-heading text-gradient tracking-tight">{title}</h1>
        {subtitle && <p className="text-text-muted font-medium mt-1">{subtitle}</p>}
      </div>

      <div className="flex gap-3">
        {isHost && (
          <motion.button
            onClick={handleEndGame}
            className="flex items-center gap-2 px-4 py-2 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 text-rose-400 rounded-xl transition-colors text-sm font-bold shadow-lg shadow-rose-500/5 hover:shadow-rose-500/10"
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
          >
            <LogOut className="w-4 h-4" />
            Terminar Juego
          </motion.button>
        )}

        <button
          onClick={() => router.push(`/room/${roomCode}`)}
          className="p-2.5 glass-button rounded-xl text-primary-400 hover:text-primary-300"
          title="Ir al Lobby"
        >
          <Home className="w-5 h-5" />
        </button>
      </div>
    </motion.div>
  );
}
