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
    if (room?.current_game && room.current_game !== selectedGame) {
      setSelectedGame(room.current_game as GameType);
      // Redirigir a todos los jugadores al juego (no solo el host)
      router.push(`/room/${room.code}/${room.current_game}`);
    }
  }, [room?.current_game, room?.code, router, selectedGame]);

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
          className="flex justify-between items-center mb-8"
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <div>
            <h1 className="text-4xl font-black bg-gradient-to-r from-cyan-400 through-purple-400 to-pink-400 bg-clip-text text-transparent mb-2">
              Friend Zone Games
            </h1>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2 bg-black/40 px-4 py-2 rounded-lg border border-cyan-500/30">
                <span className="text-cyan-400 font-bold">Código:</span>
                <span className="text-white font-mono text-lg">{room.code}</span>
                <button
                  onClick={copyRoomCode}
                  className="ml-2 p-1 hover:bg-cyan-500/20 rounded transition-colors"
                >
                  {copied ? <Check className="w-4 h-4 text-green-400" /> : <Copy className="w-4 h-4 text-cyan-400" />}
                </button>
              </div>
            </div>
          </div>

          <motion.button
            onClick={handleLeaveRoom}
            className="flex items-center gap-2 px-6 py-3 bg-red-600/20 border border-red-500/30 hover:bg-red-600/40 text-red-300 rounded-lg transition-colors"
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
            className="lg:col-span-2 bg-black/40 border border-cyan-500/30 rounded-2xl p-6"
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
          >
            <div className="flex items-center gap-2 mb-4">
              <Users className="w-6 h-6 text-purple-400" />
              <h2 className="text-xl font-bold text-cyan-400">Jugadores ({players.length}/8)</h2>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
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
                  className="p-3 rounded-lg border-2 border-dashed border-purple-500/30 flex items-center justify-center bg-purple-900/10"
                  initial={{ opacity: 0.5 }}
                  animate={{ opacity: 1, scale: [1, 1.02, 1] }}
                  transition={{ delay: i * 0.1, duration: 2, repeat: Infinity }}
                >
                  <span className="text-4xl opacity-30">?</span>
                </motion.div>
              ))}
            </div>

            {/* Host info */}
            {isHost && (
              <motion.div
                className="mt-6 p-4 bg-yellow-500/10 border border-yellow-500/30 rounded-lg"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
              >
                <p className="text-yellow-300 font-bold">👑 Eres el Host</p>
                <p className="text-sm text-yellow-300/80">Comparte el código {room.code} con tus amigos para que se unan</p>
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
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
            <h3 className="text-2xl font-bold text-cyan-400 mb-4">Selecciona un juego para comenzar</h3>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {GAMES.map((game) => (
                <motion.button
                  key={game.id}
                  onClick={() => handleStartGame(game.id)}
                  className="p-4 bg-black/40 border border-pink-500/30 hover:border-pink-500/60 rounded-xl transition-all group hover:bg-black/60"
                  whileHover={{ scale: 1.05, y: -5 }}
                  whileTap={{ scale: 0.95 }}
                >
                  <div className="text-5xl mb-3">{game.emoji}</div>
                  <h4 className="font-bold text-cyan-400 mb-2 text-left">{game.name}</h4>
                  <p className="text-sm text-gray-400 text-left group-hover:text-gray-300 transition-colors">{game.description}</p>

                  <div className="mt-4 flex items-center justify-end gap-2 text-pink-400 opacity-0 group-hover:opacity-100 transition-opacity">
                    <Play className="w-4 h-4" />
                    <span className="text-sm">Jugar</span>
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
