'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { Gamepad2, Users, Plus, LogIn } from 'lucide-react';
import { AvatarSelector } from '@/components/shared';
import { soundManager } from '@/lib/sounds/soundManager';
import { createRoom, joinRoom } from '@/lib/supabase/client';

type TabType = 'create' | 'join';

export default function LobbyPage() {
  const router = useRouter();
  const [tab, setTab] = useState<TabType>('create');
  const [nickname, setNickname] = useState('');
  const [avatar, setAvatar] = useState('');
  const [roomCode, setRoomCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const generatePlayerId = () => `player_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

  const handleCreateRoom = async () => {
    if (!nickname.trim()) {
      setError('Por favor ingresa un nickname');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const playerId = generatePlayerId();
      const finalAvatar = avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${nickname}`;

      // Store player info in localStorage for this session
      localStorage.setItem(
        'currentPlayer',
        JSON.stringify({
          id: playerId,
          nickname,
          avatar: finalAvatar,
        })
      );

      // Create room
      const room = await createRoom(playerId);
      soundManager.play('welcome');

      // Add player to room
      await joinRoom(room.code, playerId, nickname, finalAvatar);

      router.push(`/room/${room.code}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error creating room');
      setLoading(false);
    }
  };

  const handleJoinRoom = async () => {
    if (!nickname.trim()) {
      setError('Por favor ingresa un nickname');
      return;
    }

    if (!roomCode.trim() || roomCode.length !== 6) {
      setError('Por favor ingresa un código válido (6 dígitos)');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const playerId = generatePlayerId();
      const finalAvatar = avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${nickname}`;

      // Store player info in localStorage
      localStorage.setItem(
        'currentPlayer',
        JSON.stringify({
          id: playerId,
          nickname,
          avatar: finalAvatar,
        })
      );

      // Join room
      const { room } = await joinRoom(roomCode.toUpperCase(), playerId, nickname, finalAvatar);
      soundManager.play('welcome');

      router.push(`/room/${room.code}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error joining room');
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-900 via-black to-cyan-900 flex items-center justify-center p-4 overflow-hidden">
      {/* Animated background elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <motion.div
          className="absolute top-0 left-0 w-96 h-96 bg-purple-600 rounded-full blur-3xl opacity-20"
          animate={{ x: [0, 50, 0], y: [0, 30, 0] }}
          transition={{ duration: 20, repeat: Infinity }}
        />
        <motion.div
          className="absolute bottom-0 right-0 w-96 h-96 bg-cyan-600 rounded-full blur-3xl opacity-20"
          animate={{ x: [0, -50, 0], y: [0, -30, 0] }}
          transition={{ duration: 25, repeat: Infinity }}
        />
      </div>

      <motion.div
        className="relative z-10 w-full max-w-md"
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
      >
        {/* Header */}
        <div className="text-center mb-8">
          <motion.div
            className="flex justify-center mb-4"
            animate={{ rotate: [0, 10, -10, 0] }}
            transition={{ duration: 4, repeat: Infinity }}
          >
            <Gamepad2 className="w-12 h-12 text-pink-500" />
          </motion.div>

          <h1 className="text-4xl font-black mb-2 bg-gradient-to-r from-cyan-400 through-purple-400 to-pink-400 bg-clip-text text-transparent">
            Friend Zone Games
          </h1>
          <p className="text-cyan-300/80">Juegos multijugador en tiempo real</p>
        </div>

        {/* Main Card */}
        <motion.div
          className="bg-black/60 border border-pink-500/30 rounded-2xl p-8 backdrop-blur-md"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
        >
          {/* Tabs */}
          <div className="flex gap-4 mb-8">
            <motion.button
              onClick={() => { setTab('create'); setError(''); }}
              className={`flex-1 py-3 px-4 rounded-lg font-bold transition-all flex items-center justify-center gap-2 ${
                tab === 'create'
                  ? 'bg-gradient-to-r from-cyan-500 to-purple-500 text-white'
                  : 'bg-gray-800/50 text-cyan-300 hover:bg-gray-700/50'
              }`}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              <Plus className="w-5 h-5" />
              Crear Sala
            </motion.button>

            <motion.button
              onClick={() => { setTab('join'); setError(''); }}
              className={`flex-1 py-3 px-4 rounded-lg font-bold transition-all flex items-center justify-center gap-2 ${
                tab === 'join'
                  ? 'bg-gradient-to-r from-cyan-500 to-purple-500 text-white'
                  : 'bg-gray-800/50 text-cyan-300 hover:bg-gray-700/50'
              }`}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              <LogIn className="w-5 h-5" />
              Unirse
            </motion.button>
          </div>

          {/* Content */}
          <motion.div
            key={tab}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="space-y-6"
          >
            {/* Nickname input */}
            <div>
              <label className="block text-sm font-bold text-cyan-400 mb-2">Nickname</label>
              <input
                type="text"
                value={nickname}
                onChange={(e) => setNickname(e.target.value.slice(0, 15))}
                placeholder="Tu nombre..."
                className="w-full bg-gray-900/50 border border-cyan-500/30 rounded-lg px-4 py-2 text-white placeholder-gray-500 focus:outline-none focus:border-cyan-500"
                onKeyPress={(e) => {
                  if (e.key === 'Enter') {
                    tab === 'create' ? handleCreateRoom() : handleJoinRoom();
                  }
                }}
              />
            </div>

            {/* Avatar selector */}
            <div>
              <label className="block text-sm font-bold text-cyan-400 mb-3">Tu Avatar</label>
              <AvatarSelector selected={avatar} onSelect={setAvatar} />
            </div>

            {/* Room code input (only for join tab) */}
            {tab === 'join' && (
              <div>
                <label className="block text-sm font-bold text-cyan-400 mb-2">Código de Sala</label>
                <input
                  type="text"
                  value={roomCode}
                  onChange={(e) => setRoomCode(e.target.value.toUpperCase().slice(0, 6))}
                  placeholder="ABC123"
                  className="w-full bg-gray-900/50 border border-cyan-500/30 rounded-lg px-4 py-2 text-white placeholder-gray-500 focus:outline-none focus:border-cyan-500"
                  maxLength={6}
                  onKeyPress={(e) => {
                    if (e.key === 'Enter') {
                      handleJoinRoom();
                    }
                  }}
                />
              </div>
            )}

            {/* Error message */}
            {error && (
              <motion.div
                className="p-3 bg-red-600/30 border border-red-500/50 rounded-lg text-red-200 text-sm"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
              >
                {error}
              </motion.div>
            )}

            {/* Submit button */}
            <motion.button
              onClick={tab === 'create' ? handleCreateRoom : handleJoinRoom}
              disabled={loading || !nickname.trim()}
              className={`w-full py-3 px-4 rounded-lg font-bold text-white transition-all flex items-center justify-center gap-2 ${
                loading || !nickname.trim()
                  ? 'bg-gray-600/50 cursor-not-allowed opacity-50'
                  : 'bg-gradient-to-r from-cyan-500 to-purple-500 hover:from-cyan-600 hover:to-purple-600'
              }`}
              whileHover={!loading && nickname.trim() ? { scale: 1.05 } : {}}
              whileTap={!loading && nickname.trim() ? { scale: 0.95 } : {}}
            >
              {loading ? (
                <>
                  <motion.div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full" animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity }} />
                  Conectando...
                </>
              ) : tab === 'create' ? (
                <>
                  <Users className="w-5 h-5" />
                  Crear Sala
                </>
              ) : (
                <>
                  <LogIn className="w-5 h-5" />
                  Unirse a Sala
                </>
              )}
            </motion.button>
          </motion.div>
        </motion.div>

        {/* Footer */}
        <motion.p className="text-center text-gray-500 text-sm mt-6" animate={{ opacity: [0.5, 1] }} transition={{ duration: 2, repeat: Infinity }}>
          Soporta 2-8 jugadores • Sin email requerido
        </motion.p>
      </motion.div>
    </div>
  );
}
