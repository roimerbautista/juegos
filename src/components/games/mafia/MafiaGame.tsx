'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { Scoreboard, GameHeader, VictoryAnimation } from '@/components/shared';
import { useRoom, useGameState, useGameEvents } from '@/hooks';
import { updateGameStats } from '@/hooks/useAchievements';
import { soundManager } from '@/lib/sounds/soundManager';
import { supabase } from '@/lib/supabase/client';
import { insertGameEvent } from '@/lib/supabase/client';

type MafiaRole = 'mafia' | 'detective' | 'doctor' | 'citizen';
type Phase = 'assignment' | 'night' | 'day' | 'vote' | 'reveal' | 'finished';

export default function MafiaGame() {
  const router = useRouter();
  const params = useParams();
  const roomCode = params.code as string;

  const { room, players } = useRoom(roomCode);
  const { gameState } = useGameState(room?.id || null);
  const { events } = useGameEvents(room?.id || null);
  const [currentPlayer, setCurrentPlayer] = useState<any>(null);
  const [isHost, setIsHost] = useState(false);
  const [myRole, setMyRole] = useState<MafiaRole | null>(null);
  const [phase, setPhase] = useState<Phase>('assignment');
  const [round, setRound] = useState(0);
  const [eliminated, setEliminated] = useState<string[]>([]);
  const [roles, setRoles] = useState<Record<string, MafiaRole>>({});
  const [votes, setVotes] = useState<Record<string, string>>({});
  const [nightActions, setNightActions] = useState<string | null>(null);
  const [gameFinished, setGameFinished] = useState(false);
  const [showVictory, setShowVictory] = useState(false);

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
      setPhase(gameState.data.phase || 'assignment');
      // @ts-ignore
      setRound(gameState.data.round || 0);
      // @ts-ignore
      setRoles(gameState.data.roles || {});
      // @ts-ignore
      setEliminated(gameState.data.eliminated || []);
      // @ts-ignore
      setVotes(gameState.data.votes || {});
    }
  }, [gameState]);

  useEffect(() => {
    if (room && currentPlayer) {
      setIsHost(currentPlayer.id === room.host_id);
      if (isHost && phase === 'assignment') {
        assignRoles();
      }
    }
  }, [room, currentPlayer, isHost]);

  // Redirigir al lobby si el estado de la sala cambia a 'waiting' (juego terminado)
  useEffect(() => {
    if (room?.status === 'waiting' && room?.current_game === null) {
      router.push(`/room/${roomCode}`);
    }
  }, [room?.status, room?.current_game, roomCode, router]);

  const assignRoles = async () => {
    if (!room) return;

    const rolesList: MafiaRole[] = [];
    const playerCount = players.length;

    // Asignar roles según número de jugadores
    rolesList.push('mafia', 'mafia');
    if (playerCount >= 5) rolesList.push('detective');
    if (playerCount >= 6) rolesList.push('doctor');
    while (rolesList.length < playerCount) {
      rolesList.push('citizen');
    }

    // Mezclar
    const shuffled = rolesList.sort(() => Math.random() - 0.5);
    const rolesMap: Record<string, MafiaRole> = {};

    players.forEach((player, index) => {
      rolesMap[player.id] = shuffled[index];
    });

    setRoles(rolesMap);
    setMyRole(rolesMap[currentPlayer.id]);
    setPhase('night');

    // Send roles to players (should be done server-side with RLS)
    await insertGameEvent(room.id, room.host_id, 'roles_assigned', { roles: rolesMap });
  };

  const handleNightAction = (targetId: string) => {
    if (phase !== 'night' || !myRole) return;

    if ((myRole === 'mafia' || myRole === 'detective' || myRole === 'doctor') && targetId !== currentPlayer.id) {
      setNightActions(targetId);
      soundManager.play('button-click');
    }
  };

  const handleDayVote = async (targetId: string) => {
    if (phase !== 'vote') return;

    const newVotes = {
      ...votes,
      [currentPlayer.id]: targetId,
    };

    setVotes(newVotes);
    soundManager.play('button-click');

    // Sync vote with game state
    await insertGameEvent(room?.id || '', currentPlayer.id, 'mafia_vote', {
      targetId,
      round
    });

    // Si todos han votado
    if (Object.keys(newVotes).length === players.length - eliminated.length) {
      // Contar votos y eliminar al más votado
      const voteCounts: Record<string, number> = {};
      Object.values(newVotes).forEach((vote) => {
        voteCounts[vote] = (voteCounts[vote] || 0) + 1;
      });

      const maxVotes = Math.max(...Object.values(voteCounts));
      const mostVoted = Object.entries(voteCounts).find(([_, count]) => count === maxVotes)?.[0];

      if (mostVoted) {
        setEliminated((prev) => [...prev, mostVoted]);
        setPhase('reveal');
      }
    }
  };

  const handleNextPhase = async () => {
    if (!room || !gameState) return;

    let nextPhase = phase;
    let nextRound = round;
    let nextVotes = votes;
    let nextNightActions = nightActions;

    if (phase === 'night') {
      nextPhase = 'day';
    } else if (phase === 'day') {
      nextPhase = 'vote';
    } else if (phase === 'reveal') {
      nextRound = round + 1;
      nextVotes = {};
      nextNightActions = null;
      nextPhase = 'night';
    }

    setPhase(nextPhase);
    setRound(nextRound);
    setVotes(nextVotes);
    setNightActions(nextNightActions);

    // Sync phase change with game state
    // @ts-ignore
    await supabase.from('game_state').update({
      data: {
        ...gameState.data,
        phase: nextPhase,
        round: nextRound,
        votes: nextVotes,
      }
    }).eq('room_id', room.id);
  };

  // Host: Check if everyone voted
  useEffect(() => {
    if (!isHost || phase !== 'vote' || !room || !gameState) return;

    const currentVotes = events.filter(
      (e) => e.event_type === 'mafia_vote' && e.payload.round === round
    );

    const aliveCount = players.length - eliminated.length;
    const uniqueResponders = new Set(currentVotes.map(e => e.player_id)).size;

    if (uniqueResponders >= aliveCount && aliveCount > 0) {
      if (currentVotes.length === 0) return;

      const voteCounts: Record<string, number> = {};
      currentVotes.forEach((e) => {
        const targetId = e.payload.targetId as string;
        voteCounts[targetId] = (voteCounts[targetId] || 0) + 1;
      });

      const maxVotes = Math.max(...Object.values(voteCounts));
      const mostVoted = Object.entries(voteCounts).find(([_, count]) => count === maxVotes)?.[0];

      if (mostVoted && !eliminated.includes(mostVoted)) {
        const nextEliminated = [...eliminated, mostVoted];
        setEliminated(nextEliminated);
        setPhase('reveal');

        // @ts-ignore
        supabase.from('game_state').update({
          data: {
            ...gameState.data,
            phase: 'reveal',
            eliminated: nextEliminated,
            votes: currentVotes.reduce((acc, e) => ({ ...acc, [e.player_id]: e.payload.targetId }), {}),
          },
        }).eq('room_id', room.id);
      }
    }
  }, [events, phase, isHost, room, round, players, eliminated, gameState]);

  if (!currentPlayer || !room) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-900 via-black to-cyan-900 flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-cyan-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  const aliveCount = players.length - eliminated.length;
  const mafiaEliminated = eliminated.filter((id) => roles[id] === 'mafia').length;
  const allMafiaEliminated = mafiaEliminated === 2;
  const isGameStarted = Object.keys(roles).length > 0;
  const allCitizensEliminated = isGameStarted && Object.entries(roles).filter(([id, role]) => role !== 'mafia' && !eliminated.includes(id)).length === 0;
  const isGameOver = isGameStarted && (allMafiaEliminated || allCitizensEliminated);

  useEffect(() => {
    if (isGameOver && !gameFinished && currentPlayer) {
      setGameFinished(true);

      const didWin = allMafiaEliminated ? roles[currentPlayer.id] !== 'mafia' : roles[currentPlayer.id] === 'mafia';
      const totalScore = (players.find((p) => p.id === currentPlayer.id)?.score_total || 0) + (didWin ? 500 : 0);

      // Update stats and show victory
      setTimeout(() => {
        updateGameStats(currentPlayer.id, didWin, totalScore, 'mafia');
        setShowVictory(true);
      }, 500);
    }
  }, [isGameOver, gameFinished, currentPlayer, players, roles, allMafiaEliminated]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-900 via-black to-cyan-900 p-4">
      {/* Victory Animation */}
      {showVictory && gameFinished && currentPlayer && (
        <VictoryAnimation
          playerName={players.find((p) => p.id === currentPlayer.id)?.nickname || 'Jugador'}
          playerAvatar={players.find((p) => p.id === currentPlayer.id)?.avatar || '😊'}
          score={players.find((p) => p.id === currentPlayer.id)?.score_total || 0}
          position={allMafiaEliminated && roles[currentPlayer.id] !== 'mafia' || !allMafiaEliminated && roles[currentPlayer.id] === 'mafia' ? 1 : 2}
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
          title="🕵️ Mafia" 
          subtitle={`${phase === 'night' ? '🌙 Noche' : '☀️ Día'} - Ronda ${round + 1}`}
          roomCode={roomCode}
          isHost={isHost}
          roomId={room?.id || ''}
        />

        <motion.div
          className={`bg-black/60 border rounded-2xl p-8 ${phase === 'night' ? 'border-purple-500/50' : 'border-yellow-500/30'}`}
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
        >
          {/* Tu rol */}
          {myRole && (
            <motion.div
              className="text-center mb-8 p-4 bg-purple-500/20 border border-purple-500/50 rounded-lg"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
            >
              <p className="text-sm text-gray-400">Tu rol:</p>
              <p className="text-2xl font-bold text-cyan-400">
                {myRole === 'mafia' && '🕵️ Mafia'}
                {myRole === 'detective' && '🔍 Detective'}
                {myRole === 'doctor' && '⚕️ Doctor'}
                {myRole === 'citizen' && '👤 Ciudadano'}
              </p>
            </motion.div>
          )}

          {phase === 'night' && (
            <div>
              <h2 className="text-xl font-bold text-purple-300 text-center mb-6">🌙 Noche - Acciones secretas</h2>

              {/* Night actions for special roles */}
              {myRole === 'mafia' && (
                <div>
                  <p className="text-center text-purple-300 mb-4">Elige a quién eliminar</p>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                    {players
                      .filter((p) => !eliminated.includes(p.id) && p.id !== currentPlayer.id)
                      .map((player) => (
                        <motion.button
                          key={player.id}
                          onClick={() => handleNightAction(player.id)}
                          className={`p-3 rounded-lg border-2 transition-all ${
                            nightActions === player.id
                              ? 'border-red-500 bg-red-500/20'
                              : 'border-purple-500/30 hover:border-purple-500'
                          }`}
                          whileHover={{ scale: 1.05 }}
                          whileTap={{ scale: 0.95 }}
                        >
                          {player.avatar}
                          <p className="text-xs mt-1">{player.nickname}</p>
                        </motion.button>
                      ))}
                  </div>
                </div>
              )}

              {myRole === 'detective' && (
                <div>
                  <p className="text-center text-blue-300 mb-4">Elige a quién investigar</p>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                    {players
                      .filter((p) => !eliminated.includes(p.id) && p.id !== currentPlayer.id)
                      .map((player) => (
                        <motion.button
                          key={player.id}
                          onClick={() => handleNightAction(player.id)}
                          className={`p-3 rounded-lg border-2 transition-all ${
                            nightActions === player.id
                              ? 'border-blue-500 bg-blue-500/20'
                              : 'border-purple-500/30 hover:border-purple-500'
                          }`}
                          whileHover={{ scale: 1.05 }}
                          whileTap={{ scale: 0.95 }}
                        >
                          {player.avatar}
                          <p className="text-xs mt-1">{player.nickname}</p>
                        </motion.button>
                      ))}
                  </div>
                </div>
              )}

              {myRole === 'doctor' && (
                <div>
                  <p className="text-center text-green-300 mb-4">Elige a quién proteger</p>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                    {players
                      .filter((p) => !eliminated.includes(p.id) && p.id !== currentPlayer.id)
                      .map((player) => (
                        <motion.button
                          key={player.id}
                          onClick={() => handleNightAction(player.id)}
                          className={`p-3 rounded-lg border-2 transition-all ${
                            nightActions === player.id
                              ? 'border-green-500 bg-green-500/20'
                              : 'border-purple-500/30 hover:border-purple-500'
                          }`}
                          whileHover={{ scale: 1.05 }}
                          whileTap={{ scale: 0.95 }}
                        >
                          {player.avatar}
                          <p className="text-xs mt-1">{player.nickname}</p>
                        </motion.button>
                      ))}
                  </div>
                </div>
              )}

              {myRole === 'citizen' && (
                <div className="text-center py-8">
                  <p className="text-purple-300 mb-4">Espera a que termine la noche...</p>
                  <motion.div animate={{ scale: [1, 1.1, 1] }} transition={{ duration: 2, repeat: Infinity }}>
                    <span className="text-4xl">😴</span>
                  </motion.div>
                </div>
              )}

              {isHost && (
                <motion.button
                  onClick={handleNextPhase}
                  className="w-full mt-6 px-6 py-3 bg-cyan-500 text-white rounded-lg hover:bg-cyan-600 font-bold"
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                >
                  Terminar Noche
                </motion.button>
              )}
            </div>
          )}

          {phase === 'day' && (
            <div className="text-center">
              <h2 className="text-2xl font-bold text-yellow-300 mb-6">☀️ ¡Despierten!</h2>
              <p className="text-gray-300 mb-6">Debatan sobre quién es la mafia...</p>

              <motion.div
                animate={{ scale: [1, 1.2, 1] }}
                transition={{ duration: 3, repeat: Infinity }}
              >
                <span className="text-6xl">☀️</span>
              </motion.div>

              {isHost && (
                <motion.button
                  onClick={handleNextPhase}
                  className="w-full mt-6 px-6 py-3 bg-cyan-500 text-white rounded-lg hover:bg-cyan-600 font-bold"
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                >
                  Empezar Votación
                </motion.button>
              )}
            </div>
          )}

          {phase === 'vote' && (
            <div>
              <h2 className="text-xl font-bold text-yellow-300 text-center mb-6">🗳️ Votación: ¿Quién es mafia?</h2>

              <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                {players
                  .filter((p) => !eliminated.includes(p.id))
                  .map((player) => (
                    <motion.button
                      key={player.id}
                      onClick={() => handleDayVote(player.id)}
                      disabled={votes[currentPlayer.id] !== undefined}
                      className={`p-3 rounded-lg border-2 transition-all ${
                        votes[currentPlayer.id] === player.id
                          ? 'border-yellow-500 bg-yellow-500/20'
                          : votes[currentPlayer.id]
                            ? 'border-gray-600 opacity-50'
                            : 'border-yellow-500/30 hover:border-yellow-500'
                      }`}
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                    >
                      {player.avatar}
                      <p className="text-xs mt-1">{player.nickname}</p>
                    </motion.button>
                  ))}
              </div>
            </div>
          )}

          {phase === 'reveal' && eliminated.length > 0 && (
            <div className="text-center">
              <p className="text-gray-300 mb-4">Fue eliminado:</p>
              <motion.div
                className="text-6xl mb-4"
                animate={{ rotate: [0, 360], scale: [1, 1.2, 1] }}
                transition={{ duration: 1 }}
              >
                {players.find((p) => p.id === eliminated[eliminated.length - 1])?.avatar}
              </motion.div>
              <p className="text-xl font-bold text-cyan-400 mb-6">
                {players.find((p) => p.id === eliminated[eliminated.length - 1])?.nickname}
              </p>
              <p className="text-lg font-bold text-yellow-300">
                {roles[eliminated[eliminated.length - 1]] === 'mafia' ? '🕵️ ¡Era mafia!' : '👤 ¡Era ciudadano!'}
              </p>

              {isHost && (
                <motion.button
                  onClick={handleNextPhase}
                  className="w-full mt-6 px-6 py-3 bg-cyan-500 text-white rounded-lg hover:bg-cyan-600 font-bold"
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                >
                  Siguiente Ronda
                </motion.button>
              )}
            </div>
          )}
        </motion.div>

        {/* Eliminated players */}
        {eliminated.length > 0 && (
          <motion.div className="mt-8 p-4 bg-red-600/10 border border-red-500/30 rounded-lg" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <p className="text-red-400 font-bold mb-2">Eliminados:</p>
            <div className="flex flex-wrap gap-2">
              {eliminated.map((id) => (
                <div key={id} className="px-3 py-1 bg-red-600/20 border border-red-500/50 rounded-full text-sm line-through text-gray-400">
                  {players.find((p) => p.id === id)?.nickname}
                </div>
              ))}
            </div>
          </motion.div>
        )}
        </>
        )}
      </div>
    </div>
  );
}
