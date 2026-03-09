// @ts-nocheck
'use client';

import { useEffect, useRef, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { Timer, Scoreboard, GameHeader, VictoryAnimation } from '@/components/shared';
import { useRoom, useGameState } from '@/hooks';
import { updateGameStats } from '@/hooks/useAchievements';
import { soundManager } from '@/lib/sounds/soundManager';
import { supabase } from '@/lib/supabase/client';
import { insertGameEvent } from '@/lib/supabase/client';

const DRAW_WORDS = {
  facil: ['gato', 'casa', 'sol', 'árbol', 'manzana', 'pájaro', 'corazón', 'estrella'],
  medio: ['dinosaurio', 'guitarra', 'montaña', 'teléfono', 'astronauta', 'pirámide'],
  dificil: ['relatividad', 'nostalgia', 'justicia', 'caos', 'inspiración', 'infinito'],
};

type Phase = 'select' | 'drawing' | 'guessing' | 'reveal' | 'finished';
type Difficulty = 'facil' | 'medio' | 'dificil';

interface DrawPoint {
  x: number;
  y: number;
}

interface DrawStroke {
  points: DrawPoint[];
  color: string;
  width: number;
}

export default function DibujaGame() {
  const router = useRouter();
  const params = useParams();
  const roomCode = params.code as string;

  const { room, players } = useRoom(roomCode);
  const { gameState } = useGameState(room?.id || null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [currentPlayer, setCurrentPlayer] = useState<any>(null);
  const [isHost, setIsHost] = useState(false);
  const [phase, setPhase] = useState<Phase>('select');
  const [difficulty, setDifficulty] = useState<Difficulty>('facil');
  const [currentWord, setCurrentWord] = useState('');
  const [currentDrawerIndex, setCurrentDrawerIndex] = useState(0);
  const [guesses, setGuesses] = useState<Map<string, string>>(new Map());
  const [currentGuess, setCurrentGuess] = useState('');
  const [gameFinished, setGameFinished] = useState(false);
  const [showVictory, setShowVictory] = useState(false);
  const [strokes, setStrokes] = useState<DrawStroke[]>([]);
  const [isDrawing, setIsDrawing] = useState(false);
  const [color, setColor] = useState('#00ffff');
  const [width, setWidth] = useState(3);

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
      setPhase(gameState.data.phase || 'waiting');
      // @ts-ignore
      setCurrentDrawerIndex(gameState.data.current_drawer_index || 0);
      // @ts-ignore
      setGuesses(gameState.data.guesses || new Map());
      // @ts-ignore
      setCurrentWord(gameState.data.current_word || '');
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

  const currentDrawer = players[currentDrawerIndex];
  const isDrawing_player = currentPlayer?.id === currentDrawer?.id;

  // Realtime Broadcast channel for drawing strokes and guesses
  useEffect(() => {
    if (!room) return;

    const channel = supabase.channel(`dibuja_${room.id}`, {
      config: { broadcast: { self: false } },
    });

    channel
      .on('broadcast', { event: 'stroke' }, (payload) => {
        if (!isDrawing_player) {
          setStrokes((prev) => [...prev, payload.payload as DrawStroke]);
        }
      })
      .on('broadcast', { event: 'clear' }, () => {
        if (!isDrawing_player) {
          setStrokes([]);
        }
      })
      .on('broadcast', { event: 'guess' }, (payload) => {
        setGuesses((prev) => new Map(prev).set(payload.payload.playerId, payload.payload.guess));
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [room, isDrawing_player]);

  // Canvas drawing logic
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Clear canvas
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Draw strokes
    strokes.forEach((stroke) => {
      ctx.strokeStyle = stroke.color;
      ctx.lineWidth = stroke.width;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      if (stroke.points.length > 0) {
        ctx.beginPath();
        ctx.moveTo(stroke.points[0].x, stroke.points[0].y);
        stroke.points.forEach((point) => {
          ctx.lineTo(point.x, point.y);
        });
        ctx.stroke();
      }
    });
  }, [strokes]);

  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDrawing_player || phase !== 'drawing') return;
    setIsDrawing(true);
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDrawing || !isDrawing_player || !canvasRef.current) return;

    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    setStrokes((prev) => {
      const lastStroke = prev[prev.length - 1];
      if (lastStroke && lastStroke.color === color && lastStroke.width === width) {
        return [
          ...prev.slice(0, -1),
          {
            ...lastStroke,
            points: [...lastStroke.points, { x, y }],
          },
        ];
      } else {
        return [...prev, { points: [{ x, y }], color, width }];
      }
    });
  };

  const handleMouseUp = () => {
    setIsDrawing(false);
    
    if (strokes.length > 0 && isDrawing_player && room) {
      const lastStroke = strokes[strokes.length - 1];
      supabase.channel(`dibuja_${room.id}`).send({
        type: 'broadcast',
        event: 'stroke',
        payload: lastStroke,
      });
    }
  };

  const handleClearStrokes = () => {
    setStrokes([]);
    if (isDrawing_player && room) {
      supabase.channel(`dibuja_${room.id}`).send({
        type: 'broadcast',
        event: 'clear',
      });
    }
  };

  const handleListo = async () => {
    if (!room || !gameState) return;
    setPhase('guessing');
    
    // @ts-ignore
    await supabase.from('game_state').update({
      data: {
        ...gameState.data,
        phase: 'guessing',
      }
    }).eq('room_id', room.id);
  };

  // Host: Timer para terminar la fase de guessing si nadie adivina
  useEffect(() => {
    if (!isHost || phase !== 'guessing' || !room || !gameState) return;

    const timer = setTimeout(() => {
      // @ts-ignore
      supabase.from('game_state').update({
        data: {
          ...gameState.data,
          phase: 'reveal',
        }
      }).eq('room_id', room.id);
    }, 60000); // 60 segundos para adivinar

    return () => clearTimeout(timer);
  }, [phase, isHost, room, gameState]);

  const startGame = async (diff: Difficulty) => {
    if (!room || !gameState) return;

    setDifficulty(diff);
    const words = DRAW_WORDS[diff];
    const word = words[Math.floor(Math.random() * words.length)];
    setCurrentWord(word);
    setPhase('drawing');
    soundManager.play('chime');

    // @ts-ignore
    await supabase.from('game_state').update({
      data: {
        ...gameState.data,
        phase: 'drawing',
        current_word: word,
        current_drawer_index: currentDrawerIndex,
      }
    }).eq('room_id', room.id);
  };

  const submitGuess = async () => {
    if (!room || !currentGuess.trim() || isDrawing_player || !gameState) return;

    const guess = currentGuess.toLowerCase().trim();
    const isCorrect = guess === currentWord.toLowerCase();

    setGuesses((prev) => new Map(prev).set(currentPlayer.id, guess));
    
    supabase.channel(`dibuja_${room.id}`).send({
      type: 'broadcast',
      event: 'guess',
      payload: { playerId: currentPlayer.id, guess },
    });

    if (isCorrect) {
      soundManager.play('correct');
      setPhase('reveal');

      // @ts-ignore
      await supabase.from('game_state').update({
        data: {
          ...gameState.data,
          phase: 'reveal',
        }
      }).eq('room_id', room.id);

      // Update scores
      // @ts-ignore
      await supabase
        .from('players')
        .update({
          score_total: (players.find((p) => p.id === currentPlayer.id)?.score_total || 0) + 300,
        })
        .eq('id', currentPlayer.id);

      // @ts-ignore
      await supabase
        .from('players')
        .update({
          score_total: (players.find((p) => p.id === currentDrawer?.id)?.score_total || 0) + 200,
        })
        .eq('id', currentDrawer?.id);
    } else {
      soundManager.play('incorrect');
      setCurrentGuess('');
    }
  };

  const handleNextRound = async () => {
    if (!room || !gameState) return;

    const nextIndex = (currentDrawerIndex + 1) % players.length;

    // Check if we have completed a full round
    if (nextIndex === 0) {
      // @ts-ignore
      await supabase.from('game_state').update({
        data: {
          ...gameState.data,
          phase: 'finished',
        }
      }).eq('room_id', room.id);
      return;
    }

    setCurrentDrawerIndex(nextIndex);
    setPhase('select');
    setGuesses(new Map());
    setStrokes([]);
    setColor('#00ffff');
    setWidth(3);

    // @ts-ignore
    await supabase.from('game_state').update({
      data: {
        ...gameState.data,
        phase: 'select',
        current_drawer_index: nextIndex,
        current_word: '',
      }
    }).eq('room_id', room.id);
  };

  const handleEndGame = async () => {
    if (!room || !gameState) return;

    // @ts-ignore
    await supabase.from('game_state').update({
      data: {
        ...gameState.data,
        phase: 'finished',
      }
    }).eq('room_id', room.id);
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
        updateGameStats(currentPlayer.id, position === 1, totalScore, 'dibuja');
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

      <div className="max-w-6xl mx-auto">
        {/* Show main game only if not showing victory */}
        {!showVictory && (
        <>
        {/* Header */}
        <GameHeader 
          title="🎨 Dibuja y Adivina" 
          subtitle={`Dibujante: ${currentDrawer?.nickname}`}
          roomCode={roomCode}
          isHost={isHost}
          roomId={room?.id || ''}
        />

        {phase === 'select' && isHost && (
          <motion.div
            className="bg-black/60 border border-cyan-500/30 rounded-2xl p-8 text-center"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
          >
            <h2 className="text-2xl font-bold text-cyan-400 mb-6">Selecciona dificultad</h2>

            <div className="grid grid-cols-3 gap-4">
              {(['facil', 'medio', 'dificil'] as Difficulty[]).map((diff) => (
                <motion.button
                  key={diff}
                  onClick={() => startGame(diff)}
                  className="px-6 py-4 bg-purple-600/30 border border-purple-500/50 text-purple-300 rounded-lg hover:bg-purple-600/50 font-bold"
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                >
                  {diff === 'facil' && '😊 Fácil'}
                  {diff === 'medio' && '🤔 Medio'}
                  {diff === 'dificil' && '🤯 Difícil'}
                </motion.button>
              ))}
            </div>
          </motion.div>
        )}

        {(phase === 'drawing' || phase === 'guessing' || phase === 'reveal') && (
          <motion.div
            className="grid grid-cols-1 lg:grid-cols-3 gap-6"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
          >
            {/* Canvas */}
            <div className="lg:col-span-2">
              <motion.div className="bg-black/60 border border-cyan-500/30 rounded-2xl p-4 h-96 flex items-center justify-center overflow-hidden">
                <canvas
                  ref={canvasRef}
                  width={500}
                  height={400}
                  className={`border border-cyan-500/50 rounded cursor-crosshair ${isDrawing_player ? 'cursor-crosshair' : 'cursor-default'}`}
                  onMouseDown={handleMouseDown}
                  onMouseMove={handleMouseMove}
                  onMouseUp={handleMouseUp}
                  onMouseLeave={handleMouseUp}
                />
              </motion.div>

              {isDrawing_player && phase === 'drawing' && (
                <motion.div className="mt-4 bg-black/60 border border-cyan-500/30 rounded-2xl p-4 flex gap-2">
                  <input
                    type="color"
                    value={color}
                    onChange={(e) => setColor(e.target.value)}
                    className="w-12 h-12 rounded cursor-pointer"
                  />

                  <input
                    type="range"
                    min="1"
                    max="20"
                    value={width}
                    onChange={(e) => setWidth(Number(e.target.value))}
                    className="flex-1"
                  />

                  <motion.button
                    onClick={handleClearStrokes}
                    className="px-4 py-2 bg-red-600/30 border border-red-500/50 text-red-300 rounded hover:bg-red-600/50 font-bold"
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                  >
                    Limpiar
                  </motion.button>

                  <motion.button
                    onClick={handleListo}
                    className="px-6 py-2 bg-cyan-500 text-white rounded hover:bg-cyan-600 font-bold"
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                  >
                    Listo
                  </motion.button>
                </motion.div>
              )}
            </div>

            {/* Guesses */}
            <div className="bg-black/60 border border-cyan-500/30 rounded-2xl p-4 h-96 overflow-y-auto flex flex-col relative">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-cyan-400 font-bold">Adivinanzas</h3>
                {phase === 'guessing' && (
                  <Timer duration={60} onComplete={() => {}} size={40} />
                )}
              </div>

              {phase === 'guessing' && !isDrawing_player && (
                <div className="space-y-2 mb-4">
                  <input
                    type="text"
                    value={currentGuess}
                    onChange={(e) => setCurrentGuess(e.target.value)}
                    placeholder="¿Qué es?"
                    className="w-full bg-gray-900/50 border border-cyan-500/30 rounded px-2 py-1 text-white"
                    onKeyPress={(e) => {
                      if (e.key === 'Enter') {
                        submitGuess();
                      }
                    }}
                  />

                  <motion.button
                    onClick={submitGuess}
                    disabled={!currentGuess.trim()}
                    className="w-full px-2 py-1 bg-cyan-500 text-white rounded hover:bg-cyan-600 disabled:opacity-50 text-sm font-bold"
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                  >
                    Enviar
                  </motion.button>
                </div>
              )}

              <div className="flex-1 space-y-2 overflow-y-auto">
                {Array.from(guesses.entries()).map(([playerId, guess]) => (
                  <motion.div
                    key={playerId}
                    className="p-2 bg-purple-500/20 border border-purple-500/50 rounded text-sm"
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                  >
                    <p className="font-bold text-cyan-300">{players.find((p) => p.id === playerId)?.nickname}</p>
                    <p className="text-gray-300">{guess}</p>
                  </motion.div>
                ))}
              </div>
            </div>
          </motion.div>
        )}

        {phase === 'reveal' && (
          <motion.div
            className="bg-black/60 border border-cyan-500/30 rounded-2xl p-8 text-center"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
          >
            <p className="text-gray-300 mb-4">La palabra era:</p>
            <motion.h2
              className="text-4xl font-bold text-cyan-400 mb-6"
              animate={{ scale: [1, 1.2, 1] }}
              transition={{ duration: 1 }}
            >
              {currentWord}
            </motion.h2>

            {isHost && (
              <div className="flex justify-center gap-4">
                <motion.button
                  onClick={handleNextRound}
                  className="px-6 py-3 bg-cyan-500 text-white rounded-lg hover:bg-cyan-600 font-bold"
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                >
                  Siguiente Ronda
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
          </motion.div>
        )}
        </>
        )}
      </div>
    </div>
  );
}
