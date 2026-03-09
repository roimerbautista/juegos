// @ts-nocheck
'use client';

import { useEffect, useState, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { Timer, Scoreboard, VictoryAnimation, GameHeader } from '@/components/shared';
import { useRoom, useGameState, useGameEvents } from '@/hooks';
import { soundManager } from '@/lib/sounds/soundManager';
import { supabase } from '@/lib/supabase/client';
import { insertGameEvent } from '@/lib/supabase/client';
import { updateGameStats } from '@/hooks/useAchievements';
import { TRIVIA_QUESTIONS } from '@/utils/triviaQuestions';
import type { GameState, TriviaAnswer } from '@/types';

type Phase = 'waiting' | 'question' | 'countdown' | 'reveal' | 'results' | 'finished';

interface TriviaGameState extends Omit<GameState, 'data'> {
  data: {
    current_question?: number;
    phase?: Phase;
    answers?: Record<string, TriviaAnswer>;
    streak?: Record<string, number>;
  };
}

export default function TriviaGame() {
  const router = useRouter();
  const params = useParams();
  const roomCode = params.code as string;

  const { room, players } = useRoom(roomCode);
  const { gameState } = useGameState(room?.id || null);
  const { events } = useGameEvents(room?.id || null);

  const [currentPlayer, setCurrentPlayer] = useState<any>(null);
  const [isHost, setIsHost] = useState(false);
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);
  const [answered, setAnswered] = useState(false);
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [phase, setPhase] = useState<Phase>('waiting');
  const [answers, setAnswers] = useState<Record<string, TriviaAnswer>>({});
  const [timeUsed, setTimeUsed] = useState(0);
  const [showVictory, setShowVictory] = useState(false);
  const [finalScore, setFinalScore] = useState(0);
  const [gameFinished, setGameFinished] = useState(false);

  const eventsRef = useRef(events);
  const gameStateRef = useRef(gameState);

  // Sync refs to avoid dependency chains inside timeouts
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

  // Sincronizar con gameState desde Supabase
  useEffect(() => {
    if (gameState?.data) {
      setCurrentQuestion(gameState.data.current_question || 0);
      setPhase(gameState.data.phase || 'waiting');
      setAnswers(gameState.data.answers || {});
    }
  }, [gameState]);

  // Auto-advance a la siguiente pregunta después del reveal (Host)
  useEffect(() => {
    if (phase === 'reveal' && isHost && room && currentQuestion < TRIVIA_QUESTIONS.length - 1) {
      const timer = setTimeout(async () => {
        try {
          const nextQuestion = currentQuestion + 1;
          // @ts-ignore
          await supabase
            .from('game_state')
            .update({
              data: {
                current_question: nextQuestion,
                phase: 'question',
                answers: {},
                streak: gameState?.data?.streak || {},
              },
            })
            .eq('room_id', room.id);

          // Reset local state
          setCurrentQuestion(nextQuestion);
          setPhase('question');
          setAnswers({});
          setSelectedAnswer(null);
          setAnswered(false);
          setTimeUsed(0);
        } catch (error) {
          console.error('Error advancing question:', error);
        }
      }, 3000); // Esperar 3 segundos antes de avanzar

      return () => clearTimeout(timer);
    }
  }, [phase, isHost, room, currentQuestion, gameState?.data?.streak]);

  // Reset estados cuando cambia currentQuestion
  useEffect(() => {
    setSelectedAnswer(null);
    setAnswered(false);
    setTimeUsed(0);
  }, [currentQuestion]);

  // Host: Immediate advance if everyone answered
  useEffect(() => {
    if (!isHost || phase !== 'question' || !room || !gameState) return;

    const currentQuestionEvents = events.filter(
      (e) => e.event_type === 'answer_submitted' && e.payload.question_index === currentQuestion
    );

    // Make sure we only check players who are connected and NOT the host (if host is just a spectator, though typically they play too)
    const activePlayersCount = players.filter(p => p.connected !== false).length;

    // Deduplicate events by player_id
    const uniqueResponders = new Set(currentQuestionEvents.map(e => e.player_id)).size;

    if (uniqueResponders >= activePlayersCount && activePlayersCount > 0) {
      const answersMap = currentQuestionEvents.reduce((acc, e) => ({
        ...acc,
        [e.player_id]: {
          player_id: e.player_id,
          answer: e.payload.answer,
          time_ms: e.payload.time_used * 1000,
          correct: e.payload.correct,
          points: e.payload.points,
        },
      }), {});

      supabase
        .from('game_state')
        .update({
          data: {
            ...gameState.data,
            phase: 'reveal',
            answers: answersMap,
          },
        })
        .eq('room_id', room.id);
    }
  }, [events, phase, isHost, room, currentQuestion, players, gameState]);

  // Host: Fallback timer (16s) in case players disconnect without triggering event update
  useEffect(() => {
    if (!isHost || phase !== 'question' || !room) return;

    const timer = setTimeout(() => {
      const latestEvents = eventsRef.current;
      const latestGameState = gameStateRef.current;
      if (!latestGameState || latestGameState.data?.phase !== 'question') return;

      const currentQuestionEvents = latestEvents.filter(
        (e) => e.event_type === 'answer_submitted' && e.payload.question_index === currentQuestion
      );

      const answersMap = currentQuestionEvents.reduce((acc, e) => ({
        ...acc,
        [e.player_id]: {
          player_id: e.player_id,
          answer: e.payload.answer,
          time_ms: e.payload.time_used * 1000,
          correct: e.payload.correct,
          points: e.payload.points,
        },
      }), {});

      supabase
        .from('game_state')
        .update({
          data: {
            ...latestGameState.data,
            phase: 'reveal',
            answers: answersMap,
          },
        })
        .eq('room_id', room.id);
    }, 16000);

    return () => clearTimeout(timer);
  }, [phase, isHost, room, currentQuestion]);

  // Initialize game (solo Host)
  useEffect(() => {
    if (isHost && !gameState) {
      initializeGame();
    }
  }, [isHost, gameState]);

  const initializeGame = async () => {
    if (!room) return;

    try {
      // @ts-ignore
      await supabase.from('game_state').insert([
        {
          room_id: room.id,
          game_type: 'trivia',
          round: 0,
          phase: 'question',
          data: {
            current_question: 0,
            phase: 'question',
            answers: {},
            streak: {},
          },
        },
      ]);
    } catch (error) {
      console.error('Error initializing game:', error);
    }
  };

  // Handle timer completion locally
  const handleTimerComplete = async () => {
    if (phase !== 'question' || !room || !currentPlayer || answered) return;

    soundManager.play('incorrect');
    await submitAnswer(-1);
  };

  // Submit answer
  const submitAnswer = async (optionIndex: number) => {
    if (!room || !currentPlayer || answered) return;

    soundManager.play('button-click');
    setSelectedAnswer(optionIndex);
    setAnswered(true);

    const question = TRIVIA_QUESTIONS[currentQuestion];
    const isCorrect = optionIndex === question.correct_answer;

    if (isCorrect) {
      soundManager.play('correct');
    } else {
      soundManager.play('incorrect');
    }

    // Calculate points
    const timeBasedPoints = Math.max(0, 1000 - timeUsed);
    const points = isCorrect ? timeBasedPoints : 0;

    // Send event to other players
    await insertGameEvent(room.id, currentPlayer.id, 'answer_submitted', {
      question_index: currentQuestion,
      answer: optionIndex,
      correct: isCorrect,
      points,
      time_used: timeUsed,
    });

    // Update answer in game state
    const updatedAnswers = {
      ...answers,
      [currentPlayer.id]: {
        player_id: currentPlayer.id,
        answer: optionIndex,
        time_ms: timeUsed * 1000,
        correct: isCorrect,
        points,
      },
    };

    setAnswers(updatedAnswers);

    // Update player score
    // @ts-ignore
    await supabase
      .from('players')
      .update({ score_total: (players.find((p) => p.id === currentPlayer.id)?.score_total || 0) + points })
      .eq('id', currentPlayer.id);
  };

  const question = TRIVIA_QUESTIONS[currentQuestion];

  // Trigger victory animation when game ends
  useEffect(() => {
    if (!question && !gameFinished && currentPlayer) {
      setGameFinished(true);
      const totalScore = players.find((p) => p.id === currentPlayer.id)?.score_total || 0;
      setFinalScore(totalScore);
      
      // Calcular posición del jugador
      const sortedPlayers = [...players].sort((a, b) => (b.score_total || 0) - (a.score_total || 0));
      const position = sortedPlayers.findIndex((p) => p.id === currentPlayer.id) + 1;
      
      // Actualizar stats y logros (solo después de un pequeño delay)
      setTimeout(() => {
        updateGameStats(currentPlayer.id, position === 1, totalScore, 'trivia');
        setShowVictory(true);
      }, 500);
    }
  }, [question, gameFinished, currentPlayer, players]);

  if (!currentPlayer || !room) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-900 via-black to-cyan-900 flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-cyan-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!question && showVictory && currentPlayer) {
    const totalScore = players.find((p) => p.id === currentPlayer.id)?.score_total || 0;
    const sortedPlayers = [...players].sort((a, b) => (b.score_total || 0) - (a.score_total || 0));
    const position = sortedPlayers.findIndex((p) => p.id === currentPlayer.id) + 1;
    const player = players.find((p) => p.id === currentPlayer.id);

    return (
      <>
        <VictoryAnimation
          playerName={player?.nickname || 'Jugador'}
          playerAvatar={player?.avatar || '😊'}
          score={totalScore}
          position={position}
          onComplete={async () => {
            if (isHost && room) {
              await (supabase.from('rooms') as any)
                .update({ status: 'waiting', current_game: null })
                .eq('id', room.id);
              await supabase.from('game_state').delete().eq('room_id', room.id);
            } else {
              // Non-hosts will be redirected automatically by the realtime listener when the room status changes
            }
          }}
        />
      </>
    );
  }

  if (!question) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-900 via-black to-cyan-900 flex items-center justify-center p-4">
        <motion.div
          className="text-center"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
        >
          <p className="text-cyan-400 text-2xl mb-4">Game Over!</p>
          {isHost ? (
            <motion.button
              onClick={async () => {
                await (supabase.from('rooms') as any)
                  .update({ status: 'waiting', current_game: null })
                  .eq('id', room!.id);
                await supabase.from('game_state').delete().eq('room_id', room!.id);
              }}
              className="px-6 py-3 bg-cyan-500 text-white rounded-lg hover:bg-cyan-600 font-bold"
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
          title="Trivia Battle Royale" 
          subtitle={`Ronda ${currentQuestion + 1}/10`}
          roomCode={roomCode}
          isHost={isHost}
          roomId={room?.id || ''}
        />

        {/* Question Card */}
        <motion.div
          className="bg-black/60 border border-cyan-500/30 rounded-2xl p-8 mb-8"
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          key={currentQuestion}
        >
          {/* Timer */}
          <div className="mb-8 flex justify-center">
            <Timer duration={15} onComplete={handleTimerComplete} onTick={(seconds) => setTimeUsed(15 - seconds)} />
          </div>

          {/* Question */}
          <motion.h2
            className="text-2xl font-bold text-cyan-400 text-center mb-8"
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.2 }}
          >
            {question.question}
          </motion.h2>

          {/* Options */}
          <div className="grid grid-cols-2 gap-4">
            {question.options.map((option, index) => (
              <motion.button
                key={index}
                onClick={() => !answered && submitAnswer(index)}
                disabled={answered}
                className={`p-4 rounded-lg border-2 font-bold transition-all ${
                  selectedAnswer === index
                    ? index === question.correct_answer
                      ? 'border-green-500 bg-green-500/20 text-green-200'
                      : 'border-red-500 bg-red-500/20 text-red-200'
                    : answered
                      ? 'border-gray-600 bg-gray-900/20 text-gray-400 opacity-50'
                      : 'border-purple-500/30 bg-purple-900/20 text-purple-200 hover:border-purple-500/60 hover:bg-purple-900/40'
                }`}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 * (index + 1) }}
                whileHover={!answered ? { scale: 1.05 } : {}}
                whileTap={!answered ? { scale: 0.95 } : {}}
              >
                {option}
              </motion.button>
            ))}
          </div>
        </motion.div>

        {/* Answered message */}
        {answered && (
          <motion.div
            className="text-center py-4 px-6 bg-cyan-500/20 border border-cyan-500/50 rounded-lg"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
          >
            <p className="text-cyan-300 font-bold">✓ Respuesta enviada</p>
          </motion.div>
        )}
      </div>
    </div>
  );
}
