'use client';

import { useEffect, useState, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { Timer, Scoreboard, GameHeader, VictoryAnimation } from '@/components/shared';
import { useRoom, useGameState, useGameEvents } from '@/hooks';
import { updateGameStats } from '@/hooks/useAchievements';
import { soundManager } from '@/lib/sounds/soundManager';
import { supabase } from '@/lib/supabase/client';
import { insertGameEvent } from '@/lib/supabase/client';

const STATEMENTS = {
  suave: [
    'Yo nunca he saltado de un acantilado',
    'Yo nunca he ido a un concierto',
    'Yo nunca he bailado en la lluvia',
    'Yo nunca he cocinado para alguien especial',
    'Yo nunca he viajado fuera del país',
    'Yo nunca he buceado',
    'Yo nunca he acampado bajo las estrellas',
    'Yo nunca he cantado karaoke',
    'Yo nunca he corrido un maratón',
    'Yo nunca he aprendido un idioma nuevo',
  ],
  picante: [
    'Yo nunca he mentido en una cita',
    'Yo nunca me he emborrachado',
    'Yo nunca he besado a un desconocido',
    'Yo nunca he hablado de mis ex',
    'Yo nunca he hecho algo impulsivo',
    'Yo nunca he flirteado descaradamente',
    'Yo nunca he sido infiel',
    'Yo nunca he tenido un crush vergonzoso',
    'Yo nunca he hablado mal de un amigo',
    'Yo nunca me he arrepentido de algo que hice',
  ],
};

type Phase = 'input' | 'voting' | 'reveal' | 'stats' | 'finished';
type Mode = 'suave' | 'picante';

export default function YoNuncaGame() {
  const router = useRouter();
  const params = useParams();
  const roomCode = params.code as string;

  const { room, players } = useRoom(roomCode);
  const { gameState } = useGameState(room?.id || null);
  const { events } = useGameEvents(room?.id || null);
  const [currentPlayer, setCurrentPlayer] = useState<any>(null);
  const [isHost, setIsHost] = useState(false);
  const [phase, setPhase] = useState<Phase>('input');
  const [mode, setMode] = useState<Mode>('suave');
  const [currentPlayerIndex, setCurrentPlayerIndex] = useState(0);
  const [statement, setStatement] = useState('');
  const [votes, setVotes] = useState<Record<string, boolean>>({});
  const [stats, setStats] = useState<Record<string, number>>({});
  const [gameFinished, setGameFinished] = useState(false);
  const [showVictory, setShowVictory] = useState(false);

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
      setPhase(gameState.data.phase || 'input');
      // @ts-ignore
      setMode(gameState.data.mode || 'suave');
      // @ts-ignore
      setStatement(gameState.data.current_statement || '');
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

  const currentPlayingPlayer = players[currentPlayerIndex];
  const isCurrentPlayerTurn = currentPlayer?.id === currentPlayingPlayer?.id;

  const handleInputStatement = (text: string) => {
    setStatement(text);
  };

  const submitStatement = async () => {
    if (!room || !statement.trim() || !isCurrentPlayerTurn) return;

    soundManager.play('button-click');
    setPhase('voting');

    await insertGameEvent(room.id, currentPlayer.id, 'statement_submitted', {
      statement,
      mode,
    });
    
    // Update game state immediately since statement is single-player
    // @ts-ignore
    await (supabase.from('game_state') as any)
      .update({
        data: {
          ...gameState?.data,
          phase: 'voting',
          current_statement: statement,
          mode,
          votes: {},
        },
      })
      .eq('room_id', room.id);
  };

  const handleVote = async (vote: boolean) => {
    if (!room || phase !== 'voting') return;

    soundManager.play('button-click');
    setVotes((prev) => ({
      ...prev,
      [currentPlayer.id]: vote,
    }));

    await insertGameEvent(room.id, currentPlayer.id, 'yo_nunca_vote', {
      vote,
      statement,
    });
  };

  // Host: Check if everyone voted
  useEffect(() => {
    if (!isHost || phase !== 'voting' || !room || !gameState) return;

    const currentVotes = events.filter(
      (e) => e.event_type === 'yo_nunca_vote' && e.payload.statement === statement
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
            votes: currentVotes.reduce((acc, e) => ({ ...acc, [e.player_id]: e.payload.vote }), {}),
          },
        })
        .eq('room_id', room.id);
    }
  }, [events, phase, isHost, room, statement, players, gameState]);

  // Host: Fallback timer (15s) for voting phase
  useEffect(() => {
    if (!isHost || phase !== 'voting' || !room) return;

    const timer = setTimeout(() => {
      const latestEvents = eventsRef.current;
      const latestGameState = gameStateRef.current;
      if (!latestGameState || latestGameState.data?.phase !== 'voting') return;

      const currentVotes = latestEvents.filter(
        (e) => e.event_type === 'yo_nunca_vote' && e.payload.statement === statement
      );

      if (currentVotes.length === 0) return;
      // @ts-ignore
      ;(supabase.from('game_state') as any)
        .update({
          data: {
            ...latestGameState.data,
            phase: 'reveal',
            votes: currentVotes.reduce((acc, e) => ({ ...acc, [e.player_id]: e.payload.vote }), {}),
          },
        })
        .eq('room_id', room.id);
    }, 15000);

    return () => clearTimeout(timer);
  }, [phase, isHost, room, statement]);

  const handleNextPlayer = async () => {
    if (!room || !gameState) return;
    
    const nextIndex = (currentPlayerIndex + 1) % players.length;

    // Check if we have completed a full round (everyone played once)
    // For now we will end the game if nextIndex === 0
    if (nextIndex === 0) {
      // @ts-ignore
      await (supabase.from('game_state') as any)
        .update({
          data: {
            ...gameState.data,
            phase: 'finished',
          },
        })
        .eq('room_id', room.id);
      return;
    }

    setCurrentPlayerIndex(nextIndex);
    setPhase('input');
    setStatement('');
    setVotes({});

    // @ts-ignore
    await (supabase.from('game_state') as any)
      .update({
        data: {
          ...gameState.data,
          phase: 'input',
          current_player_index: nextIndex,
          current_statement: '',
          votes: {},
        },
      })
      .eq('room_id', room.id);
  };

  const handleEndGame = async () => {
    if (!room || !gameState) return;

    // @ts-ignore
    await (supabase.from('game_state') as any)
      .update({
        data: {
          ...gameState.data,
          phase: 'finished',
        },
      })
      .eq('room_id', room.id);
  };

  // Check for game finished
  useEffect(() => {
    if (phase === 'finished' && !gameFinished && currentPlayer) {
      setGameFinished(true);
      const totalScore = players.find((p) => p.id === currentPlayer.id)?.score_total || 0;

      // Calcular posición del jugador
      const sortedPlayers = [...players].sort((a, b) => (b.score_total || 0) - (a.score_total || 0));
      const position = sortedPlayers.findIndex((p) => p.id === currentPlayer.id) + 1;

      // Actualizar stats y logros
      setTimeout(() => {
        updateGameStats(currentPlayer.id, position === 1, totalScore, 'yo-nunca');
        setShowVictory(true);
      }, 500);
    }
  }, [phase, gameFinished, currentPlayer, players]);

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
          title="Yo Nunca..." 
          subtitle={`Modo: ${mode === 'suave' ? '😇 Suave' : '🔥 Picante'}`}
          roomCode={roomCode}
          isHost={isHost}
          roomId={room?.id || ''}
        />

        <motion.div
          className="bg-black/60 border border-cyan-500/30 rounded-2xl p-8"
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
        >
          {phase === 'input' && (
            <div>
              <h2 className="text-xl font-bold text-cyan-400 text-center mb-6">
                {isCurrentPlayerTurn ? 'Tu turno: Escribe un "Yo nunca..."' : `Turno de ${currentPlayingPlayer?.nickname}`}
              </h2>

              {isCurrentPlayerTurn ? (
                <div className="space-y-4">
                  <div className="flex gap-2 mb-4">
                    <button
                      onClick={() => setMode('suave')}
                      className={`flex-1 py-2 px-4 rounded-lg font-bold transition-all ${
                        mode === 'suave' ? 'bg-cyan-500 text-white' : 'bg-gray-700 text-gray-300'
                      }`}
                    >
                      😇 Suave
                    </button>
                    <button
                      onClick={() => setMode('picante')}
                      className={`flex-1 py-2 px-4 rounded-lg font-bold transition-all ${
                        mode === 'picante' ? 'bg-pink-500 text-white' : 'bg-gray-700 text-gray-300'
                      }`}
                    >
                      🔥 Picante
                    </button>
                  </div>

                  <textarea
                    value={statement}
                    onChange={(e) => handleInputStatement(e.target.value)}
                    placeholder="Yo nunca..."
                    className="w-full h-24 bg-gray-900/50 border border-cyan-500/30 rounded-lg px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-cyan-500"
                  />

                  <motion.button
                    onClick={submitStatement}
                    disabled={!statement.trim()}
                    className="w-full px-6 py-3 bg-cyan-500 text-white rounded-lg hover:bg-cyan-600 disabled:opacity-50 disabled:cursor-not-allowed font-bold"
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                  >
                    Enviar
                  </motion.button>

                  <p className="text-sm text-gray-400 text-center">O bien, elige una al azar:</p>
                  <motion.button
                    onClick={() => {
                      setStatement(STATEMENTS[mode][Math.floor(Math.random() * STATEMENTS[mode].length)]);
                    }}
                    className="w-full px-6 py-2 bg-purple-600/30 border border-purple-500/50 text-purple-300 rounded-lg hover:bg-purple-600/50"
                  >
                    Generar al azar
                  </motion.button>
                </div>
              ) : (
                <motion.div
                  className="text-center py-8"
                  animate={{ scale: [1, 1.1, 1] }}
                  transition={{ duration: 2, repeat: Infinity }}
                >
                  <p className="text-cyan-400 text-2xl font-bold">🤐</p>
                  <p className="text-cyan-300 mt-4">Esperando a {currentPlayingPlayer?.nickname}...</p>
                </motion.div>
              )}
            </div>
          )}

          {phase === 'voting' && (
            <div className="text-center">
              <h3 className="text-xl font-bold text-cyan-400 mb-8">{statement}</h3>

              <p className="text-gray-300 mb-6">¿Lo has hecho?</p>

              <div className="grid grid-cols-2 gap-4">
                <motion.button
                  onClick={() => handleVote(true)}
                  disabled={votes[currentPlayer.id] !== undefined}
                  className="px-6 py-4 bg-green-600/20 border-2 border-green-500/50 text-green-300 rounded-lg hover:bg-green-600/40 font-bold disabled:opacity-50"
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                >
                  🙋 Lo he hecho
                </motion.button>

                <motion.button
                  onClick={() => handleVote(false)}
                  disabled={votes[currentPlayer.id] !== undefined}
                  className="px-6 py-4 bg-red-600/20 border-2 border-red-500/50 text-red-300 rounded-lg hover:bg-red-600/40 font-bold disabled:opacity-50"
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                >
                  🙅 Nunca
                </motion.button>
              </div>

              <p className="text-sm text-gray-400 mt-6">{events.filter((e) => e.event_type === 'yo_nunca_vote' && e.payload.statement === statement).length} de {players.filter(p => p.connected !== false).length} han votado</p>
            </div>
          )}

          {phase === 'reveal' && (
            <div className="text-center">
              <h3 className="text-lg font-bold text-cyan-400 mb-6 max-h-20 overflow-y-auto">{statement}</h3>

              <div className="py-6 px-4 bg-purple-500/20 border border-purple-500/50 rounded-lg mb-6">
                <p className="text-sm text-gray-400 mb-3">Resultados</p>
                <div className="text-3xl font-bold text-cyan-300">
                  ✅ {Object.values(votes).filter((v) => v).length} | ❌ {Object.values(votes).filter((v) => !v).length}
                </div>
              </div>

              {isHost && (
                <div className="flex justify-center gap-4">
                  <motion.button
                    onClick={handleNextPlayer}
                    className="px-6 py-3 bg-cyan-500 text-white rounded-lg hover:bg-cyan-600 font-bold"
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                  >
                    Siguiente Jugador
                  </motion.button>
                  <motion.button
                    onClick={handleEndGame}
                    className="px-6 py-3 bg-red-500/80 text-white rounded-lg hover:bg-red-600 font-bold"
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                  >
                    Terminar Juego
                  </motion.button>
                </div>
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
