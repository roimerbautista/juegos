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

const CHARACTERS = [
  '🧙 Gandalf',
  '🧛 Drácula',
  '👑 Cleopatra',
  '🕵️ Sherlock Holmes',
  '🎭 Chaplin',
  '🦸 Superman',
  '🧛‍♀️ Maleficent',
  '🤴 Simba',
  '👸 Elsa',
  '🧟 Zombie',
  '🎪 Bobo',
  '🐱 Félix el Gato',
];

type Phase = 'voting' | 'playing' | 'reveal' | 'finished';

export default function QuienSoyGame() {
  const router = useRouter();
  const params = useParams();
  const roomCode = params.code as string;

  const { room, players } = useRoom(roomCode);
  const { gameState } = useGameState(room?.id || null);
  const { events } = useGameEvents(room?.id || null);
  const [currentPlayer, setCurrentPlayer] = useState<any>(null);
  const [isHost, setIsHost] = useState(false);
  const [phase, setPhase] = useState<Phase>('voting');
  const [currentPlayerIndex, setCurrentPlayerIndex] = useState(0);
  const [character, setCharacter] = useState<string | null>(null);
  const [questions, setQuestions] = useState<string[]>([]);
  const [questionsAsked, setQuestionsAsked] = useState(0);
  const [maxQuestions] = useState(20);
  const [votes, setVotes] = useState<Record<string, string>>({});
  const [selectedCharacter, setSelectedCharacter] = useState<string | null>(null);
  const [isConfirmed, setIsConfirmed] = useState(false);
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
      setPhase(gameState.data.phase || 'voting');
      // @ts-ignore
      setCharacter(gameState.data.character || null);
      // @ts-ignore
      setCurrentPlayerIndex(gameState.data.current_player_index || 0);
      // @ts-ignore
      setVotes(gameState.data.votes || {});
      // @ts-ignore
      setQuestionsAsked(gameState.data.questions_asked || 0);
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
  const isCurrentPlayerPlaying = currentPlayer?.id === currentPlayingPlayer?.id;

  const handleSelect = (chosenCharacter: string) => {
    if (phase !== 'voting' || isConfirmed) return;
    soundManager.play('button-click');
    setSelectedCharacter(chosenCharacter);
  };

  const handleConfirmVote = async () => {
    if (!room || phase !== 'voting' || !selectedCharacter || isConfirmed) return;
    
    setIsConfirmed(true);
    soundManager.play('chime');

    await insertGameEvent(room.id, currentPlayer.id, 'vote_cast', {
      target_player_index: currentPlayerIndex,
      character: selectedCharacter,
    });
  };

  // Host: Check if everyone voted
  useEffect(() => {
    if (!isHost || phase !== 'voting' || !room || !gameState) return;

    const currentVotes = events.filter(
      (e) => e.event_type === 'vote_cast' && e.payload.target_player_index === currentPlayerIndex
    );

    const activePlayersCount = players.filter(p => p.connected !== false).length;
    const uniqueResponders = new Set(currentVotes.map(e => e.player_id)).size;

    if (uniqueResponders >= activePlayersCount - 1 && activePlayersCount > 1) {
      if (currentVotes.length === 0) return;
      
      const voteCounts: Record<string, number> = {};
      currentVotes.forEach((e) => {
        const char = e.payload.character as string;
        voteCounts[char] = (voteCounts[char] || 0) + 1;
      });

      const mostVoted = Object.entries(voteCounts).sort((a, b) => b[1] - a[1])[0][0];

      // @ts-ignore
      ;(supabase.from('game_state') as any)
        .update({
          data: {
            ...gameState.data,
            phase: 'playing',
            character: mostVoted,
            votes: currentVotes.reduce((acc, e) => ({ ...acc, [e.player_id]: e.payload.character }), {}),
          },
        })
        .eq('room_id', room.id);
    }
  }, [events, phase, isHost, room, currentPlayerIndex, players, gameState]);

  // Host: Fallback timer (15s) for voting phase
  useEffect(() => {
    if (!isHost || phase !== 'voting' || !room) return;

    const timer = setTimeout(() => {
      const latestEvents = eventsRef.current;
      const latestGameState = gameStateRef.current;
      if (!latestGameState || latestGameState.data?.phase !== 'voting') return;

      const currentVotes = latestEvents.filter(
        (e) => e.event_type === 'vote_cast' && e.payload.target_player_index === currentPlayerIndex
      );

      if (currentVotes.length === 0) return; // Need at least 1 vote to proceed
      
      const voteCounts: Record<string, number> = {};
      currentVotes.forEach((e) => {
        const char = e.payload.character as string;
        voteCounts[char] = (voteCounts[char] || 0) + 1;
      });

      const mostVoted = Object.entries(voteCounts).sort((a, b) => b[1] - a[1])[0][0];

      // @ts-ignore
      ;(supabase.from('game_state') as any)
        .update({
          data: {
            ...latestGameState.data,
            phase: 'playing',
            character: mostVoted,
            votes: currentVotes.reduce((acc, e) => ({ ...acc, [e.player_id]: e.payload.character }), {}),
          },
        })
        .eq('room_id', room.id);
    }, 15000);

    return () => clearTimeout(timer);
  }, [phase, isHost, room, currentPlayerIndex]);

  const handleAnswerQuestion = async (answer: 'yes' | 'no' | 'sometimes') => {
    if (!room || !isCurrentPlayerPlaying || !gameState) return;

    soundManager.play('chime');
    
    // UI update inmediata
    setQuestionsAsked((prev) => prev + 1);

    await insertGameEvent(room.id, currentPlayer.id, 'question_answered', {
      question_index: questionsAsked,
      answer,
    });

    const nextQuestionsAsked = questionsAsked + 1;
    const nextPhase = nextQuestionsAsked >= maxQuestions ? 'reveal' : phase;

    // @ts-ignore
    await (supabase.from('game_state') as any)
      .update({
        data: {
          ...gameState.data,
          questions_asked: nextQuestionsAsked,
          phase: nextPhase,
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
        updateGameStats(currentPlayer.id, position === 1, totalScore, 'quien-soy');
        setShowVictory(true);
      }, 500);
    }
  }, [phase, gameFinished, currentPlayer, players]);

  const handleNextPlayer = async () => {
    if (!room || !gameState) return;
    
    // UI Update inmediata
    const nextIndex = (currentPlayerIndex + 1) % players.length;
    setCurrentPlayerIndex(nextIndex);
    setPhase('voting');
    
    // @ts-ignore
    await (supabase.from('game_state') as any)
      .update({
        data: {
          ...gameState.data,
          phase: 'voting',
          current_player_index: nextIndex,
          votes: {},
          questions_asked: 0,
          character: null,
        },
      })
      .eq('room_id', room.id);
  };
  
  // Reset local state when phase or player index changes
  useEffect(() => {
    setSelectedCharacter(null);
    setIsConfirmed(false);
  }, [phase, currentPlayerIndex]);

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
          title="¿Quién Soy?" 
          subtitle={`Jugador: ${currentPlayingPlayer?.nickname}`}
          roomCode={roomCode}
          isHost={isHost}
          roomId={room?.id || ''}
        />

        <motion.div
          className="bg-black/60 border border-cyan-500/30 rounded-2xl p-8"
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
        >
          {phase === 'voting' && (
            <div>
              <h2 className="text-xl font-bold text-cyan-400 text-center mb-6">
                {currentPlayingPlayer?.nickname} asignará un personaje secreto
              </h2>

              {!isCurrentPlayerPlaying ? (
                <div>
                  {!isConfirmed ? (
                    <>
                      <p className="text-gray-300 text-center mb-6">Elige un personaje para {currentPlayingPlayer?.nickname}:</p>
                      <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                        {CHARACTERS.map((char) => (
                          <motion.button
                            key={char}
                            onClick={() => handleSelect(char)}
                            className={`p-3 rounded-lg border-2 font-semibold transition-all ${
                              selectedCharacter === char
                                ? 'border-green-500 bg-green-500/20'
                                : 'border-purple-500/30 hover:border-purple-500'
                            }`}
                            whileHover={{ scale: 1.05 }}
                            whileTap={{ scale: 0.95 }}
                          >
                            {char}
                          </motion.button>
                        ))}
                      </div>
                      <p className="text-center text-sm text-gray-400 mt-4">
                        {events.filter((e) => e.event_type === 'vote_cast' && e.payload.target_player_index === currentPlayerIndex).length} de {Math.max(0, players.filter(p => p.connected !== false).length - 1)} han votado
                      </p>
                      
                      {selectedCharacter && (
                        <motion.button
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          onClick={handleConfirmVote}
                          className="w-full mt-6 px-6 py-3 bg-cyan-500 text-white rounded-lg hover:bg-cyan-600 font-bold"
                        >
                          Confirmar Elección
                        </motion.button>
                      )}
                    </>
                  ) : (
                    <motion.div
                      className="text-center py-8"
                      animate={{ opacity: [0.5, 1, 0.5] }}
                      transition={{ duration: 2, repeat: Infinity }}
                    >
                      <p className="text-cyan-400 text-xl font-bold">✓ Voto registrado</p>
                      <p className="text-gray-400 mt-2">Esperando a los demás jugadores...</p>
                    </motion.div>
                  )}
                </div>
              ) : (
                <motion.div
                  className="text-center py-8"
                  animate={{ scale: [1, 1.1, 1] }}
                  transition={{ duration: 2, repeat: Infinity }}
                >
                  <p className="text-cyan-400 text-2xl font-bold">🎭</p>
                  <p className="text-cyan-300 mt-4">Tu personaje está siendo elegido...</p>
                </motion.div>
              )}
            </div>
          )}

          {phase === 'playing' && (
            <div className="text-center">
              <motion.div
                className="text-7xl mb-6 filter blur-sm opacity-70"
                animate={{ y: [0, -10, 0] }}
                transition={{ duration: 2, repeat: Infinity }}
              >
                🎭
              </motion.div>

              <h3 className="text-2xl font-bold text-cyan-400 mb-4">
                {isCurrentPlayerPlaying ? 'Eres el personaje secreto. ¿Quién eres?' : 'Es tu turno de responder'}
              </h3>

              {isCurrentPlayerPlaying ? (
                <div className="space-y-4">
                  <p className="text-gray-300">Los demás te harán preguntas de sí/no. Responde honestamente.</p>
                  <div className="py-4 px-6 bg-cyan-500/20 border border-cyan-500/50 rounded-lg">
                    <p className="text-sm text-gray-400">Preguntas restantes: {maxQuestions - questionsAsked}</p>
                  </div>

                  <div className="grid grid-cols-3 gap-3">
                    <button
                      className="px-4 py-2 bg-green-600/20 border border-green-500/50 text-green-300 rounded-lg hover:bg-green-600/40"
                      onClick={() => handleAnswerQuestion('yes')}
                    >
                      Sí ✓
                    </button>
                    <button
                      className="px-4 py-2 bg-yellow-600/20 border border-yellow-500/50 text-yellow-300 rounded-lg hover:bg-yellow-600/40"
                      onClick={() => handleAnswerQuestion('sometimes')}
                    >
                      A veces ~
                    </button>
                    <button
                      className="px-4 py-2 bg-red-600/20 border border-red-500/50 text-red-300 rounded-lg hover:bg-red-600/40"
                      onClick={() => handleAnswerQuestion('no')}
                    >
                      No ✗
                    </button>
                  </div>
                </div>
              ) : (
                <p className="text-gray-400">Esperando preguntas...</p>
              )}
            </div>
          )}

          {phase === 'reveal' && (
            <div className="text-center">
              <p className="text-gray-300 mb-4">El personaje era:</p>
              <motion.div
                className="text-6xl mb-6"
                animate={{ rotate: [0, 10, -10, 0], scale: [1, 1.1, 1] }}
                transition={{ duration: 1 }}
              >
                🎭
              </motion.div>
              <h3 className="text-3xl font-bold text-cyan-400 mb-6">{character}</h3>

              {isHost && currentPlayerIndex < players.length - 1 && (
                <motion.button
                  onClick={handleNextPlayer}
                  className="px-6 py-3 bg-cyan-500 text-white rounded-lg hover:bg-cyan-600"
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                >
                  Siguiente Jugaror
                </motion.button>
              )}

              {isHost && currentPlayerIndex === players.length - 1 && (
                <motion.button
                  onClick={handleEndGame}
                  className="px-6 py-3 bg-cyan-500 text-white rounded-lg hover:bg-cyan-600"
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                >
                  Fin del Juego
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
