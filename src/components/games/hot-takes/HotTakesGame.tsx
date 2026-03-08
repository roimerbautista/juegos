'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { Scoreboard } from '@/components/shared';
import { useRoom, useGameState } from '@/hooks';
import { soundManager } from '@/lib/sounds/soundManager';
import { supabase } from '@/lib/supabase/client';
import { insertGameEvent } from '@/lib/supabase/client';

const HOT_STATEMENTS = [
  'La pizza hawaiana es deliciosa',
  'Los gatos son mejores que los perros',
  'El café es mejor que el té',
  'Las películas antiguas son mejores que las nuevas',
  'El verano es mejor que el invierno',
  'La música clásica es aburrida',
  'Las redes sociales son útiles',
  'Los videojuegos son arte',
];

type Phase = 'voting' | 'reveal' | 'finished';

export default function HotTakesGame() {
  const router = useRouter();
  const params = useParams();
  const roomCode = params.code as string;

  const { room, players } = useRoom(roomCode);
  const { gameState } = useGameState(room?.id || null);
  const [currentPlayer, setCurrentPlayer] = useState<any>(null);
  const [isHost, setIsHost] = useState(false);
  const [phase, setPhase] = useState<Phase>('voting');
  const [statementIndex, setStatementIndex] = useState(0);
  const [votes, setVotes] = useState<Record<string, boolean>>({});
  const [round, setRound] = useState(0);

  useEffect(() => {
    const player = localStorage.getItem('currentPlayer');
    if (player) {
      setCurrentPlayer(JSON.parse(player));
    }
  }, []);

  // Sincronizar con gameState desde Supabase (tiempo real)
  useEffect(() => {
    if (gameState?.data) {
      // @ts-ignore
      setPhase(gameState.data.phase || 'voting');
      // @ts-ignore
      setRound(gameState.data.round || 0);
      // @ts-ignore
      setVotes(gameState.data.votes || {});
    }
  }, [gameState]);

  useEffect(() => {
    if (room && currentPlayer) {
      setIsHost(currentPlayer.id === room.host_id);
    }
  }, [room, currentPlayer]);

  const currentStatement = HOT_STATEMENTS[statementIndex];
  const agreeCount = Object.values(votes).filter((v) => v).length;
  const disagreeCount = Object.values(votes).filter((v) => !v).length;
  const total = agreeCount + disagreeCount;
  const agreePercent = total > 0 ? (agreeCount / total) * 100 : 50;

  const handleVote = (agree: boolean) => {
    if (phase !== 'voting') return;
    soundManager.play('button-click');

    setVotes((prev) => ({
      ...prev,
      [currentPlayer.id]: agree,
    }));

    if (Object.keys(votes).length === players.length - 1) {
      setPhase('reveal');
    }
  };

  const handleNextStatement = () => {
    if (round < HOT_STATEMENTS.length - 1) {
      setRound((prev) => prev + 1);
      setStatementIndex((prev) => (prev + 1) % HOT_STATEMENTS.length);
      setVotes({});
      setPhase('voting');
    } else {
      router.push(`/room/${roomCode}`);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-900 via-black to-cyan-900 p-4">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <motion.div
          className="flex justify-between items-center mb-8"
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <div>
            <h1 className="text-3xl font-black text-cyan-400">Hot Takes</h1>
            <p className="text-gray-400">Ronda {round + 1}/8</p>
          </div>
          <Scoreboard players={players} />
        </motion.div>

        <motion.div
          className="bg-black/60 border border-cyan-500/30 rounded-2xl p-8"
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
        >
          <h2 className="text-2xl font-bold text-cyan-400 text-center mb-8">{currentStatement}</h2>

          {phase === 'voting' && (
            <div className="space-y-6">
              <p className="text-center text-gray-300">¿Estás de acuerdo?</p>

              <div className="grid grid-cols-2 gap-4">
                <motion.button
                  onClick={() => handleVote(true)}
                  disabled={votes[currentPlayer.id] !== undefined}
                  className={`px-6 py-6 rounded-lg border-2 font-bold transition-all text-lg ${
                    votes[currentPlayer.id] === true
                      ? 'bg-red-600/30 border-red-500'
                      : votes[currentPlayer.id] === false
                        ? 'bg-gray-700 border-gray-600 opacity-50'
                        : 'bg-red-600/10 border-red-500/30 hover:border-red-500'
                  }`}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                >
                  🔥 De acuerdo
                </motion.button>

                <motion.button
                  onClick={() => handleVote(false)}
                  disabled={votes[currentPlayer.id] !== undefined}
                  className={`px-6 py-6 rounded-lg border-2 font-bold transition-all text-lg ${
                    votes[currentPlayer.id] === false
                      ? 'bg-blue-600/30 border-blue-500'
                      : votes[currentPlayer.id] === true
                        ? 'bg-gray-700 border-gray-600 opacity-50'
                        : 'bg-blue-600/10 border-blue-500/30 hover:border-blue-500'
                  }`}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                >
                  ❄️ En desacuerdo
                </motion.button>
              </div>

              <p className="text-center text-sm text-gray-400">{Object.keys(votes).length}/{players.length} votaron</p>
            </div>
          )}

          {phase === 'reveal' && (
            <div className="space-y-6 text-center">
              <div className="py-8">
                <div className="flex items-end justify-center gap-4 h-40 mb-4">
                  {/* Agree bar */}
                  <motion.div
                    className="flex flex-col items-center"
                    initial={{ height: 0 }}
                    animate={{ height: `${(agreePercent / 100) * 160}px` }}
                    transition={{ duration: 1 }}
                  >
                    <div className="w-20 bg-gradient-to-t from-red-600 to-red-400 rounded-t-lg h-full flex items-start justify-center pt-2">
                      <span className="text-2xl font-bold text-white">{agreePercent.toFixed(0)}%</span>
                    </div>
                    <p className="mt-2 font-bold text-red-400">🔥 Acuerdo</p>
                  </motion.div>

                  {/* Disagree bar */}
                  <motion.div
                    className="flex flex-col items-center"
                    initial={{ height: 0 }}
                    animate={{ height: `${((100 - agreePercent) / 100) * 160}px` }}
                    transition={{ duration: 1 }}
                  >
                    <div className="w-20 bg-gradient-to-t from-blue-600 to-blue-400 rounded-t-lg h-full flex items-start justify-center pt-2">
                      <span className="text-2xl font-bold text-white">{(100 - agreePercent).toFixed(0)}%</span>
                    </div>
                    <p className="mt-2 font-bold text-blue-400">❄️ Desacuerdo</p>
                  </motion.div>
                </div>

                {/* Bonus notification */}
                {Math.abs(agreePercent - 50) < 5 && (
                  <motion.div
                    className="p-4 bg-yellow-500/20 border border-yellow-500/50 rounded-lg"
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                  >
                    <p className="text-yellow-300 font-bold">🏆 ¡50/50! ¡Controversial perfecto!</p>
                  </motion.div>
                )}
              </div>

              {isHost && (
                <motion.button
                  onClick={handleNextStatement}
                  className="px-6 py-3 bg-cyan-500 text-white rounded-lg hover:bg-cyan-600 font-bold"
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                >
                  {round < HOT_STATEMENTS.length - 1 ? 'Siguiente Hot Take' : 'Fin del Juego'}
                </motion.button>
              )}
            </div>
          )}
        </motion.div>
      </div>
    </div>
  );
}
