'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { Timer, Scoreboard, GameHeader } from '@/components/shared';
import { useRoom, useGameState } from '@/hooks';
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
  const [currentPlayer, setCurrentPlayer] = useState<any>(null);
  const [isHost, setIsHost] = useState(false);
  const [phase, setPhase] = useState<Phase>('voting');
  const [currentPlayerIndex, setCurrentPlayerIndex] = useState(0);
  const [character, setCharacter] = useState<string | null>(null);
  const [questions, setQuestions] = useState<string[]>([]);
  const [questionsAsked, setQuestionsAsked] = useState(0);
  const [maxQuestions] = useState(20);
  const [votes, setVotes] = useState<Record<string, string>>({});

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

  const handleVote = async (chosenCharacter: string) => {
    if (!room || phase !== 'voting') return;

    setVotes((prev) => ({
      ...prev,
      [currentPlayer.id]: chosenCharacter,
    }));

    soundManager.play('button-click');

    // If all players have voted
    if (Object.keys(votes).length === players.length - 1) {
      // Count votes and get most voted character
      const voteCounts: Record<string, number> = {};
      Object.values(votes).forEach((char) => {
        voteCounts[char] = (voteCounts[char] || 0) + 1;
      });

      const mostVoted = Object.entries(voteCounts).sort((a, b) => b[1] - a[1])[0][0];
      setCharacter(mostVoted);
      setPhase('playing');
    }
  };

  const handleAnswerQuestion = async (answer: 'yes' | 'no' | 'sometimes') => {
    if (!room || !isCurrentPlayerPlaying) return;

    soundManager.play('chime');
    setQuestionsAsked((prev) => prev + 1);

    await insertGameEvent(room.id, currentPlayer.id, 'question_answered', {
      question_index: questionsAsked,
      answer,
    });

    if (questionsAsked >= maxQuestions) {
      setPhase('reveal');
    }
  };

  const handleNextPlayer = () => {
    setCurrentPlayerIndex((prev) => (prev + 1) % players.length);
    setPhase('voting');
    setVotes({});
    setQuestions([]);
    setQuestionsAsked(0);
    setCharacter(null);
  };

  if (!currentPlayer || !room) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-900 via-black to-cyan-900 flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-cyan-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (phase === 'finished') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-900 via-black to-cyan-900 flex items-center justify-center p-4">
        <motion.div className="text-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          <h2 className="text-3xl font-bold text-cyan-400 mb-4">¡Fin del Juego!</h2>
          {isHost ? (
            <motion.button
              onClick={async () => {
                await (supabase.from('rooms') as any)
                  .update({ status: 'waiting', current_game: null })
                  .eq('id', room!.id);
                await supabase.from('game_state').delete().eq('room_id', room!.id);
              }}
              className="px-6 py-3 bg-cyan-500 text-white rounded-lg hover:bg-cyan-600 font-bold mt-4"
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              Terminar y Volver al Lobby
            </motion.button>
          ) : (
            <p className="mt-6 text-gray-400 font-medium animate-pulse">Esperando al anfitrión para volver al lobby...</p>
          )}
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-900 via-black to-cyan-900 p-4">
      <div className="max-w-4xl mx-auto">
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
                  <p className="text-gray-300 text-center mb-6">Elige un personaje para {currentPlayingPlayer?.nickname}:</p>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                    {CHARACTERS.map((char) => (
                      <motion.button
                        key={char}
                        onClick={() => handleVote(char)}
                        disabled={!!votes[currentPlayer.id]}
                        className={`p-3 rounded-lg border-2 font-semibold transition-all ${
                          votes[currentPlayer.id] === char
                            ? 'border-green-500 bg-green-500/20'
                            : votes[currentPlayer.id]
                              ? 'border-gray-600 opacity-50'
                              : 'border-purple-500/30 hover:border-purple-500'
                        }`}
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                      >
                        {char}
                      </motion.button>
                    ))}
                  </div>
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
                  onClick={() => router.push(`/room/${roomCode}`)}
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
      </div>
    </div>
  );
}
