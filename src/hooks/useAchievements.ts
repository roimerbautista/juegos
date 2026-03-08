import { useEffect } from 'react';
import { supabase, unlockAchievement, updatePlayerStats } from '@/lib/supabase/client';

// Definición de logros disponibles
export const ACHIEVEMENTS = {
  first_game: {
    key: 'first_game',
    name: '🎮 Primer Juego',
    description: 'Completa tu primer juego',
    icon_emoji: '🎮',
    rarity: 'common',
  },
  trivia_master: {
    key: 'trivia_master',
    name: '🧠 Maestro de Trivia',
    description: 'Gana 5 partidas de Trivia',
    icon_emoji: '🧠',
    rarity: 'rare',
  },
  win_streak_5: {
    key: 'win_streak_5',
    name: '🔥 En Racha',
    description: '5 victorias consecutivas',
    icon_emoji: '🔥',
    rarity: 'epic',
  },
  social_butterfly: {
    key: 'social_butterfly',
    name: '🦋 Mariposa Social',
    description: 'Envía 50 mensajes en chat',
    icon_emoji: '🦋',
    rarity: 'epic',
  },
  legendary_score: {
    key: 'legendary_score',
    name: '👑 Legendario',
    description: '5000+ puntos totales',
    icon_emoji: '👑',
    rarity: 'legendary',
  },
  perfect_game: {
    key: 'perfect_game',
    name: '💯 Juego Perfecto',
    description: 'Obtén el máximo puntaje en un juego',
    icon_emoji: '💯',
    rarity: 'legendary',
  },
  games_played_10: {
    key: 'games_played_10',
    name: '🎯 Jugador Dedicado',
    description: 'Juega 10 partidas',
    icon_emoji: '🎯',
    rarity: 'common',
  },
  games_played_50: {
    key: 'games_played_50',
    name: '🏆 Veterano',
    description: 'Juega 50 partidas',
    icon_emoji: '🏆',
    rarity: 'rare',
  },
};

export async function checkAndUnlockAchievements(
  playerId: string,
  stats: {
    games_played?: number;
    games_won?: number;
    total_score?: number;
    best_game_score?: number;
    streaks_current?: number;
  }
) {
  try {
    const achievements = [];

    // Primer juego
    if (stats.games_played === 1) {
      await unlockAchievement(playerId, 'first_game', ACHIEVEMENTS.first_game);
      achievements.push('first_game');
    }

    // Dedicado
    if (stats.games_played === 10) {
      await unlockAchievement(playerId, 'games_played_10', ACHIEVEMENTS.games_played_10);
      achievements.push('games_played_10');
    }

    // Veterano
    if (stats.games_played === 50) {
      await unlockAchievement(playerId, 'games_played_50', ACHIEVEMENTS.games_played_50);
      achievements.push('games_played_50');
    }

    // Trivia Master
    if (stats.games_won === 5) {
      await unlockAchievement(playerId, 'trivia_master', ACHIEVEMENTS.trivia_master);
      achievements.push('trivia_master');
    }

    // En Racha
    if ((stats.streaks_current || 0) >= 5) {
      await unlockAchievement(playerId, 'win_streak_5', ACHIEVEMENTS.win_streak_5);
      achievements.push('win_streak_5');
    }

    // Juego Perfecto (1000+ score en single game)
    if ((stats.best_game_score || 0) >= 1000) {
      await unlockAchievement(playerId, 'perfect_game', ACHIEVEMENTS.perfect_game);
      achievements.push('perfect_game');
    }

    // Legendario
    if ((stats.total_score || 0) >= 5000) {
      await unlockAchievement(playerId, 'legendary_score', ACHIEVEMENTS.legendary_score);
      achievements.push('legendary_score');
    }

    return achievements;
  } catch (error) {
    console.error('Error unlocking achievements:', error);
    return [];
  }
}

export async function updateGameStats(
  playerId: string,
  gameWon: boolean,
  finalScore: number,
  gameType?: string
) {
  try {
    // Primero obtener stats actuales
    // @ts-ignore
    const { data: currentStats } = await supabase
      .from('player_stats')
      .select('*')
      .eq('player_id', playerId)
      .single();

    const stats = currentStats || {
      games_played: 0,
      games_won: 0,
      total_score: 0,
      best_game_score: 0,
      win_rate: 0,
      favorite_game: gameType || 'unknown',
      streaks_current: 0,
      streaks_best: 0,
    };

    const newGamesPlayed = (stats.games_played || 0) + 1;
    const newGamesWon = (stats.games_won || 0) + (gameWon ? 1 : 0);
    const newTotalScore = (stats.total_score || 0) + finalScore;
    const newBestScore = Math.max(stats.best_game_score || 0, finalScore);
    const newWinRate = (newGamesWon / newGamesPlayed) * 100;
    const newStreakCurrent = gameWon ? (stats.streaks_current || 0) + 1 : 0;
    const newStreakBest = Math.max(stats.streaks_best || 0, newStreakCurrent);

    const updatedStats = {
      games_played: newGamesPlayed,
      games_won: newGamesWon,
      total_score: newTotalScore,
      best_game_score: newBestScore,
      win_rate: newWinRate,
      favorite_game: gameType || stats.favorite_game,
      streaks_current: newStreakCurrent,
      streaks_best: newStreakBest,
    };

    // Actualizar stats
    await updatePlayerStats(playerId, updatedStats);

    // Verificar logros
    await checkAndUnlockAchievements(playerId, updatedStats);

    return updatedStats;
  } catch (error) {
    console.error('Error updating game stats:', error);
  }
}
