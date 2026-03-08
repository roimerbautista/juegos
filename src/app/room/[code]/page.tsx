'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { Users, Play, LogOut, Copy, Check } from 'lucide-react';
import { PlayerCard, Scoreboard, ChatBox } from '@/components/shared';
import { useRoom } from '@/hooks';
import { soundManager } from '@/lib/sounds/soundManager';
import { supabase } from '@/lib/supabase/client';
import type { GameType } from '@/types';

const GAMES: { id: GameType; name: string; emoji: string; description: string }[] = [
  {
    id: 'trivia',
    name: 'Trivia Battle Royale',
    emoji: '🧠',
    description: '10 preguntas de cultura general. El más rápido y exacto gana.',
  },
  {
    id: 'quien-soy',
    name: '¿Quién Soy? (Hot Seat)',
    emoji: '🎭',
    description: 'Adivina el personaje con preguntas de sí/no.',
  },
  {
    id: 'yo-nunca',
    name: 'Yo Nunca... (Digital)',
    emoji: '🍷',
    description: 'Confesiones y puntos por aventuras. Modo suave o picante.',
  },
  {
    id: 'hot-takes',
    name: 'Hot Takes (Controversial)',
    emoji: '🔥',
    description: 'Opiniones polémicas. Gana siendo controversial.',
  },
  {
    id: 'mafia',
    name: 'Mafia (Werewolf)',
    emoji: '🕵️',
    description: 'Juego de rol: Identifica a la mafia. Noches y días.',
  },
  {
    id: 'dibuja',
    name: 'Dibuja y Adivina',
    emoji: '🎨',
    description: 'Un jugador dibuja, otros adivinan. Canvas en tiempo real.',
  },
];

export default function RoomPage() {
  const router = useRouter();
  const params = useParams();
  const roomCode = params.code as string;

  const { room, players, loading, error } = useRoom(roomCode);
  const [selectedGame, setSelectedGame] = useState<GameType | null>(null);
  const [currentPlayer, setCurrentPlayer] = useState<any>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const player = localStorage.getItem('currentPlayer');
    if (player) {
      setCurrentPlayer(JSON.parse(player));
    } else {
      router.push('/');
    }
  }, [router]);

  // Escuchar cambios en el juego actual y redirigir a todos los jugadores
  useEffect(() => {
    // Cuando el anfitrión inicia un juego, el status cambia a 'playing'
    if (room?.status === 'playing' && room?.current_game) {
      if (room.current_game !== selectedGame) {
        setSelectedGame(room.current_game as GameType);
        router.push(`/room/${room.code}/${room.current_game}`);
      }
    } else if (room?.status === 'waiting' && selectedGame !== null) {
      // Reset selected game when returning to lobby
      setSelectedGame(null);
    }
  }, [room?.status, room?.current_game, room?.code, router, selectedGame]);

  const isHost = currentPlayer && room && currentPlayer.id === room.host_id;

  const copyRoomCode = async () => {
    if (room?.code) {
      await navigator.clipboard.writeText(room.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleStartGame = async (gameType: GameType) => {
    if (!room || !isHost) return;

    try {
      soundManager.play('chime');

      // Update room with selected game
      // @ts-ignore
      await supabase.from('rooms').update({ current_game: gameType, status: 'playing' }).eq('id', room.id);

      // Redirect to game
      router.push(`/room/${room.code}/${gameType}`);
    } catch (err) {
      console.error('Error starting game:', err);
    }
  };

  const handleLeaveRoom = async () => {
    if (!currentPlayer) return;

    try {
      // Remove player from room
      await supabase
        .from('players')
        .delete()
        .eq('id', currentPlayer.id);

      localStorage.removeItem('currentPlayer');
      router.push('/');
    } catch (err) {
      console.error('Error leaving room:', err);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-900 via-black to-cyan-900 flex items-center justify-center">
        <motion.div className="flex flex-col items-center gap-4">
          <motion.div
            className="w-12 h-12 border-4 border-cyan-500 border-t-transparent rounded-full"
            animate={{ rotate: 360 }}
            transition={{ duration: 1, repeat: Infinity }}
          />
          <p className="text-cyan-400">Cargando sala...</p>
        </motion.div>
      </div>
    );
  }

  if (error || !room) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-900 via-black to-cyan-900 flex items-center justify-center p-4">
        <motion.div
          className="bg-black/60 border border-red-500/30 rounded-2xl p-8 text-center max-w-md"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
        >
          <p className="text-red-400 mb-4">{error || 'Sala no encontrada'}</p>
          <button
            onClick={() => router.push('/')}
            className="px-6 py-2 bg-cyan-500 text-white rounded-lg hover:bg-cyan-600 transition-colors"
          >
            Volver al inicio
          </button>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-900 via-black to-cyan-900 p-4 overflow-y-auto">
      {/* Animated background */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none -z-10">
        <motion.div
          className="absolute top-0 left-0 w-96 h-96 bg-purple-600 rounded-full blur-3xl opacity-10"
          animate={{ x: [0, 50, 0], y: [0, 30, 0] }}
          transition={{ duration: 20, repeat: Infinity }}
        />
        <motion.div
          className="absolute bottom-0 right-0 w-96 h-96 bg-cyan-600 rounded-full blur-3xl opacity-10"
          animate={{ x: [0, -50, 0], y: [0, -30, 0] }}
          transition={{ duration: 25, repeat: Infinity }}
        />
      </div>

      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <motion.div
          className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4"
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <div>
            <h1 className="text-4xl font-heading font-black text-gradient mb-2 tracking-tight">
              Friend Zone Games
            </h1>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2 glass-panel px-4 py-2 rounded-xl border border-white/10">
                <span className="text-primary-400 font-semibold text-sm uppercase tracking-wider">Sala:</span>
                <span className="text-white font-mono font-bold text-lg tracking-wider bg-white/10 px-2 py-0.5 rounded">{room.code}</span>
                <button
                  onClick={copyRoomCode}
                  className="ml-2 p-1.5 hover:bg-white/10 rounded-lg transition-colors"
                >
                  {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4 text-primary-400" />}
                </button>
              </div>
            </div>
          </div>

          <motion.button
            onClick={handleLeaveRoom}
            className="flex items-center gap-2 px-5 py-2.5 bg-rose-500/10 border border-rose-500/20 hover:bg-rose-500/20 text-rose-400 hover:text-rose-300 rounded-xl transition-all font-bold shadow-lg shadow-rose-500/5 text-sm uppercase tracking-wider"
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
          >
            <LogOut className="w-5 h-5" />
            Salir
          </motion.button>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
          {/* Players Section */}
          <motion.div
            className="lg:col-span-2 glass-panel rounded-2xl p-6 md:p-8"
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
          >
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-primary-500/20 rounded-lg">
                  <Users className="w-6 h-6 text-primary-400" />
                </div>
                <h2 className="text-2xl font-heading font-bold text-text-main">Jugadores</h2>
              </div>
              <div className="px-3 py-1 bg-white/5 border border-white/10 rounded-full">
                <span className="text-sm font-bold text-primary-400">{players.length}/8</span>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
              {players.map((player) => (
                <PlayerCard
                  key={player.id}
                  player={player}
                  isCurrentPlayer={currentPlayer?.id === player.id}
                  isHost={player.is_host}
                />
              ))}

              {/* Empty slots */}
              {Array.from({ length: 8 - players.length }).map((_, i) => (
                <motion.div
                  key={`empty-${i}`}
                  className="p-3 rounded-xl border-2 border-dashed border-white/10 flex items-center justify-center bg-white/5 h-full min-h-[140px]"
                  initial={{ opacity: 0.5 }}
                  animate={{ opacity: 1 }}
                  whileHover={{ scale: 1.02, backgroundColor: 'rgba(255,255,255,0.1)' }}
                >
                  <span className="text-4xl opacity-20 text-text-muted">¿?</span>
                </motion.div>
              ))}
            </div>

            {/* Host info */}
            {isHost && (
              <motion.div
                className="mt-8 p-5 bg-gradient-to-r from-secondary-500/10 to-primary-500/10 border border-secondary-500/20 rounded-xl flex items-center gap-4"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
              >
                <div className="p-3 bg-secondary-500/20 rounded-full shrink-0">
                  <span className="text-2xl">👑</span>
                </div>
                <div>
                  <p className="text-text-main font-bold text-lg leading-tight">Eres el Anfitrión</p>
                  <p className="text-sm text-text-muted mt-1">Comparte el código <span className="text-white font-mono font-bold bg-white/10 px-1.5 py-0.5 rounded">{room.code}</span> con tus amigos para que se unan a la partida.</p>
                </div>
              </motion.div>
            )}
          </motion.div>

          {/* Scoreboard */}
          <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }}>
            <Scoreboard players={players} />
          </motion.div>
        </div>

        {/* Game Selection */}
        {isHost && players.length >= 2 && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mb-12">
            <h3 className="text-2xl font-heading font-bold text-text-main mb-6 flex items-center gap-3">
              <span className="w-8 h-1 bg-primary-500 rounded-full"></span>
              Selecciona un juego
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {GAMES.map((game) => (
                <motion.button
                  key={game.id}
                  onClick={() => handleStartGame(game.id)}
                  className="p-6 glass-panel rounded-2xl transition-all group hover:border-primary-500/50 hover:shadow-[0_8px_32px_rgba(14,165,233,0.15)] hover:bg-white/10 flex flex-col items-start h-full text-left relative overflow-hidden"
                  whileHover={{ scale: 1.02, y: -4 }}
                  whileTap={{ scale: 0.98 }}
                >
                  <div className="absolute -right-6 -top-6 text-9xl opacity-[0.03] group-hover:opacity-10 group-hover:rotate-12 transition-all duration-500">
                    {game.emoji}
                  </div>
                  
                  <div className="text-4xl mb-4 bg-white/5 w-16 h-16 rounded-2xl flex items-center justify-center border border-white/10 group-hover:scale-110 group-hover:rotate-6 transition-all shadow-inner">
                    {game.emoji}
                  </div>
                  <h4 className="font-heading font-bold text-xl text-text-main mb-2 group-hover:text-primary-400 transition-colors">{game.name}</h4>
                  <p className="text-sm text-text-muted group-hover:text-gray-300 transition-colors flex-1">{game.description}</p>

                  <div className="mt-6 flex items-center justify-between w-full">
                    <span className="text-xs uppercase tracking-widest font-bold text-transparent bg-clip-text bg-gradient-to-r from-primary-400 to-secondary-400 opacity-0 group-hover:opacity-100 transition-opacity -translate-x-4 group-hover:translate-x-0 duration-300">
                      Iniciar Partida
                    </span>
                    <div className="w-10 h-10 rounded-full bg-primary-500 text-white flex items-center justify-center ml-auto opacity-0 group-hover:opacity-100 transition-all scale-50 group-hover:scale-100 shadow-lg shadow-primary-500/30">
                      <Play className="w-4 h-4 ml-1" />
                    </div>
                  </div>
                </motion.button>
              ))}
            </div>
          </motion.div>
        )}

        {!isHost && (
          <motion.div
            className="text-center py-8"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
          >
            <p className="text-cyan-400 text-lg">Esperando que el host seleccione un juego...</p>
            <motion.div
              className="inline-block mt-4"
              animate={{ scale: [1, 1.2, 1] }}
              transition={{ duration: 2, repeat: Infinity }}
            >
              <span className="text-4xl">⏳</span>
            </motion.div>
          </motion.div>
        )}
      </div>

      {/* Chat Widget */}
      {room && currentPlayer && (
        <ChatBox 
          roomId={room.id} 
          playerId={currentPlayer.id} 
          playerNickname={currentPlayer.nickname}
          isMinimized={true}
        />
      )}
    </div>
  );
}
