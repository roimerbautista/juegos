'use client';

import { useEffect, useState, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { Scoreboard, VictoryAnimation, GameHeader } from '@/components/shared';
import { useRoom, useGameState, useGameEvents } from '@/hooks';
import { updateGameStats } from '@/hooks/useAchievements';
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
  const { events } = useGameEvents(room?.id || null);
  const [currentPlayer, setCurrentPlayer] = useState<any>(null);
  const [isHost, setIsHost] = useState(false);
  const [phase, setPhase] = useState<Phase>('voting');
  const [statementIndex, setStatementIndex] = useState(0);
  const [votes, setVotes] = useState<Record<string, boolean>>({});
  const [round, setRound] = useState(0);
  const [showVictory, setShowVictory] = useState(false);
  const [gameFinished, setGameFinished] = useState(false);

  const eventsRef = useRef(events);
  const gameStateRef = useRef(gameState);

  useEffect(() => {
    eventsRef.current = events;
    gameStateRef.current = gameState;
  }, [events, gameState]);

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

  // Redirigir al lobby si el estado de la sala cambia a 'waiting' (juego terminado)
  useEffect(() => {
    if (room?.status === 'waiting' && room?.current_game === null) {
      router.push(`/room/${roomCode}`);
    }
  }, [room?.status, room?.current_game, roomCode, router]);

  const currentStatement = HOT_STATEMENTS[statementIndex];
  const agreeCount = Object.values(votes).filter((v) => v).length;
  const disagreeCount = Object.values(votes).filter((v) => !v).length;
  const total = agreeCount + disagreeCount;
  const agreePercent = total > 0 ? (agreeCount / total) * 100 : 50;

  const handleVote = async (agree: boolean) => {
    if (phase !== 'voting' || !room) return;
    soundManager.play('button-click');

    // Optimistically update local UI
    setVotes((prev) => ({
      ...prev,
      [currentPlayer.id]: agree,
    }));

    await insertGameEvent(room.id, currentPlayer.id, 'hot_takes_vote', {
      round,
      agree,
    });
  };

  // Host: Check if everyone voted
  useEffect(() => {
    if (!isHost || phase !== 'voting' || !room || !gameState) return;

    const currentVotes = events.filter(
      (e) => e.event_type === 'hot_takes_vote' && e.payload.round === round
    );

    const activePlayersCount = players.filter(p => p.connected !== false).length;
    const uniqueResponders = new Set(currentVotes.map(e => e.player_id)).size;

    if (uniqueResponders >= activePlayersCount && activePlayersCount > 0) {
      if (currentVotes.length === 0) return;
      // @ts-ignore
      ;(supabase.from('game_state') as any)
        .update({
          data: {
            ...gameState.data,
            phase: 'reveal',
            votes: currentVotes.reduce((acc, e) => ({ ...acc, [e.player_id]: e.payload.agree }), {}),
          },
        })
        .eq('room_id', room.id);
    }
  }, [events, phase, isHost, room, round, players, gameState]);

  // Host: Fallback timer (15s) for voting phase
  useEffect(() => {
    if (!isHost || phase !== 'voting' || !room) return;

    const timer = setTimeout(() => {
      const latestEvents = eventsRef.current;
      const latestGameState = gameStateRef.current;
      if (!latestGameState || latestGameState.data?.phase !== 'voting') return;

      const currentVotes = latestEvents.filter(
        (e) => e.event_type === 'hot_takes_vote' && e.payload.round === round
      );

      if (currentVotes.length === 0) return;
      // @ts-ignore
      ;(supabase.from('game_state') as any)
        .update({
          data: {
            ...latestGameState.data,
            phase: 'reveal',
            votes: currentVotes.reduce((acc, e) => ({ ...acc, [e.player_id]: e.payload.agree }), {}),
          },
        })
        .eq('room_id', room.id);
    }, 15000);

    return () => clearTimeout(timer);
  }, [phase, isHost, room, round]);

  const handleNextStatement = async () => {
    if (!room || !gameState) return;
    
    if (round < HOT_STATEMENTS.length - 1) {
      // Next round
      const nextRound = round + 1;
      
      // Update UI optimistically
      setRound(nextRound);
      setStatementIndex((prev) => (prev + 1) % HOT_STATEMENTS.length);
      setVotes({});
      setPhase('voting');

      // @ts-ignore
      await (supabase.from('game_state') as any)
        .update({
          data: {
            ...gameState.data,
            round: nextRound,
            phase: 'voting',
            votes: {},
          },
        })
        .eq('room_id', room.id);

    } else {
      // Juego terminado - actualizar estadísticas y mostrar victoria
      if (!gameFinished && currentPlayer) {
        setGameFinished(true);
        const totalScore = players.find((p) => p.id === currentPlayer.id)?.score_total || 0;
        
        // Calcular posición del jugador
        const sortedPlayers = [...players].sort((a, b) => (b.score_total || 0) - (a.score_total || 0));
        const position = sortedPlayers.findIndex((p) => p.id === currentPlayer.id) + 1;
        
        // Actualizar stats y logros
        setTimeout(() => {
          updateGameStats(currentPlayer.id, position === 1, totalScore, 'hot-takes');
          setShowVictory(true);
        }, 500);
      }
    }
  };

  if (!currentPlayer || !room) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-900 via-black to-cyan-900 flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-cyan-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-900 via-black to-cyan-900 p-4">
      {/* Victory Animation */}
      {showVictory && gameFinished && currentPlayer && (
        <VictoryAnimation
          playerName={players.find((p) => p.id === currentPlayer.id)?.nickname || 'Jugador'}
          playerAvatar={players.find((p) => p.id === currentPlayer.id)?.avatar || '😊'}
          score={players.find((p) => p.id === currentPlayer.id)?.score_total || 0}
          position={
            [...players]
              .sort((a, b) => (b.score_total || 0) - (a.score_total || 0))
              .findIndex((p) => p.id === currentPlayer.id) + 1
          }
          onComplete={async () => {
            if (isHost && room) {
              await (supabase.from('rooms') as any)
                .update({ status: 'waiting', current_game: null })
                .eq('id', room.id);
              await supabase.from('game_state').delete().eq('room_id', room.id);
            }
          }}
        />
      )}
      <div className="max-w-4xl mx-auto">
        {/* Show main game only if not showing victory */}
        {!showVictory && (
        <>
        {/* Header */}
        <GameHeader 
          title="Hot Takes" 
          subtitle={`Ronda ${round + 1}/8`}
          roomCode={roomCode}
          isHost={isHost}
          roomId={room?.id || ''}
        />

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

              <p className="text-center text-sm text-gray-400">{events.filter((e) => e.event_type === 'hot_takes_vote' && e.payload.round === round).length}/{players.filter(p => p.connected !== false).length} votaron</p>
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
        </>
        )}
      </div>
    </div>
  );
}
