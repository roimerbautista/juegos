# 📖 Guía: Cómo Integrar Estadísticas en Otros Juegos

## Ejemplo: Agregar Estadísticas a "Yo Nunca"

### Paso 1: Agregar Imports

En `src/components/games/yo-nunca/YoNuncaGame.tsx`:

```typescript
import { updateGameStats } from '@/hooks/useAchievements';
import { VictoryAnimation } from '@/components/shared';
```

### Paso 2: Agregar Estados

```typescript
const [showVictory, setShowVictory] = useState(false);
const [finalScore, setFinalScore] = useState(0);
const [gameFinished, setGameFinished] = useState(false);
```

### Paso 3: Agregar Trigger de Victoria

Cuando el juego termina (ejemplo after 8 rounds):

```typescript
// En el useEffect donde se verifica si el juego terminó:
useEffect(() => {
  if (phase === 'finished' && !gameFinished && currentPlayer) {
    setGameFinished(true);
    const totalScore = players.find((p) => p.id === currentPlayer.id)?.score_total || 0;
    setFinalScore(totalScore);
    
    // Calcular posición
    const sortedPlayers = [...players].sort((a, b) => (b.score_total || 0) - (a.score_total || 0));
    const position = sortedPlayers.findIndex((p) => p.id === currentPlayer.id) + 1;
    
    // Actualizar stats después de 500ms
    setTimeout(() => {
      updateGameStats(currentPlayer.id, position === 1, totalScore, 'yo-nunca');
      setShowVictory(true);
    }, 500);
  }
}, [phase, gameFinished, currentPlayer, players]);
```

### Paso 4: Renderizar Animación de Victoria

En el JSX, en lugar del "Game Over" simple:

```typescript
if (showVictory && currentPlayer && phase === 'finished') {
  const totalScore = players.find((p) => p.id === currentPlayer.id)?.score_total || 0;
  const sortedPlayers = [...players].sort((a, b) => (b.score_total || 0) - (a.score_total || 0));
  const position = sortedPlayers.findIndex((p) => p.id === currentPlayer.id) + 1;
  const player = players.find((p) => p.id === currentPlayer.id);

  return (
    <VictoryAnimation
      playerName={player?.nickname || 'Jugador'}
      playerAvatar={player?.avatar || '😊'}
      score={totalScore}
      position={position}
      onComplete={() => router.push(`/room/${roomCode}`)}
    />
  );
}
```

---

## Función Principal: `updateGameStats()`

### Qué Hace:

1. **Obtiene stats actuales** del jugador
2. **Actualiza 8 métricas**:
   - `games_played` +1
   - `games_won` +1 (si ganó)
   - `total_score` += puntos
   - `best_game_score` = máximo
   - `win_rate` = (won/played)*100
   - `favorite_game` = gameType
   - `streaks_current` = +1 si ganó, 0 si perdió
   - `streaks_best` = máximo histórico

3. **Verifica logros automáticamente**:
   - Primer juego ✅
   - 10 juegos jugados ✅
   - 50 juegos jugados ✅
   - 5 victorias ✅
   - 5 en racha ✅
   - 1000+ score en 1 juego ✅
   - 5000+ total score ✅

4. **Desbloquea logros**:
   - Inserta en tabla `player_achievements`
   - Crea toast de notificación

### Firma:

```typescript
updateGameStats(
  playerId: string,
  gameWon: boolean,
  finalScore: number,
  gameType?: string
) => Promise<void>
```

### Ejemplo Completo:

```typescript
// Al terminar "Yo Nunca"
const handleGameFinish = async () => {
  const playerData = players.find(p => p.id === currentPlayer.id);
  const didWin = playerData.score_total === Math.max(...players.map(p => p.score_total));
  
  await updateGameStats(
    currentPlayer.id,
    didWin,
    playerData.score_total,
    'yo-nunca'  // Tipo de juego
  );
  
  setShowVictory(true);
};
```

---

## Checklist de Integración

Para cada juego (Yo Nunca, ¿Quién Soy?, Mafia, Hot Takes, Dibuja):

- [ ] Importa `updateGameStats` y `VictoryAnimation`
- [ ] Agrega 3 states: `showVictory`, `finalScore`, `gameFinished`
- [ ] Agrega useEffect que detect game finish
- [ ] Llama a `updateGameStats()` cuando termina
- [ ] Renderiza `<VictoryAnimation>` cuando `showVictory=true`
- [ ] Test: Juega 1 partida, verifica que:
  - [ ] Se muestra animación de victoria
  - [ ] En Supabase > player_achievements aparece el registro
  - [ ] Score se actualiza correctamente
  - [ ] Toast de logro aparece (si hay logro nuevo)

---

## Función Auxiliar: `getLeaderboard()`

### Uso:

```typescript
// En un componente
const { data: leaderboard } = await supabase.rpc('get_leaderboard');

// O usar la función helper:
import { getLeaderboard } from '@/lib/supabase/client';

const top10 = await getLeaderboard(undefined, 10);
```

### Retorna:

```typescript
Array<{
  player_id: string;
  games_played: number;
  games_won: number;
  win_rate: number;
  total_score: number;
  best_game_score: number;
  players?: {
    nickname: string;
    avatar: string;
  };
}>
```

---

## Archivos Helper Principales

### `src/lib/supabase/client.ts`

12 nuevas funciones disponibles:

**Chat:**
- `sendChatMessage(roomId, playerId, message)`
- `getChatMessages(roomId, limit)`

**Achievements:**
- `unlockAchievement(playerId, key, achievementData)`
- `getPlayerAchievements(playerId)`

**Stats:**
- `updatePlayerStats(playerId, updates)`
- `getPlayerStats(playerId)`
- `getLeaderboard(gameType?, limit)`

**Reactions:**
- `sendReaction(fromId, toId, roomId, emoji)`

**Notifications:**
- `createNotification(playerId, data)`
- `getNotifications(playerId)`
- `markNotificationAsRead(notifId)`

---

## Constantes de Logros

En `src/hooks/useAchievements.ts`:

```typescript
export const ACHIEVEMENTS = {
  first_game: { key, name, description, icon_emoji, rarity: 'common' },
  trivia_master: { ... rarity: 'rare' },
  win_streak_5: { ... rarity: 'epic' },
  social_butterfly: { ... rarity: 'epic' },
  legendary_score: { ... rarity: 'legendary' },
  perfect_game: { ... rarity: 'legendary' },
  games_played_10: { ... rarity: 'common' },
  games_played_50: { ... rarity: 'rare' },
};
```

---

## Queries SQL Útiles

### Ver stats de un jugador:

```sql
SELECT * FROM player_stats 
WHERE player_id = 'xxx-xxx-xxx'
ORDER BY updated_at DESC;
```

### Ver logros según rareza:

```sql
SELECT * FROM player_achievements 
WHERE rarity = 'legendary'
ORDER BY unlocked_at DESC;
```

### Ver mensajes de chat por sala:

```sql
SELECT * FROM chat_messages 
WHERE room_id = 'xxx-xxx-xxx'
ORDER BY created_at DESC
LIMIT 50;
```

### Top 10 jugadores globales:

```sql
SELECT 
  p.id, p.nickname, p.avatar,
  ps.win_rate, ps.games_won, ps.total_score
FROM player_stats ps
JOIN players p ON p.id = ps.player_id
ORDER BY ps.win_rate DESC
LIMIT 10;
```

---

## Tips & Tricks

### 1. Auto-actualizar después de una acción:

```typescript
// Después de submitAnswer en Trivia
const handleSubmitAnswer = async (answer) => {
  // ... lógica del juego
  
  // Actualizar stats en tiempo real
  const newStats = await updateGameStats(currentPlayer.id, correct, points);
  console.log('Updated stats:', newStats);
};
```

### 2. Mostrar toast personalizado:

```typescript
// En lugar de VictoryAnimation, solo para logros:
useEffect(() => {
  if (unlockedAchievement) {
    // Toast automático aparecerá
    // (implementado en Achievements.tsx)
  }
}, [unlockedAchievement]);
```

### 3. Filtrar leaderboard por juego:

```typescript
// Próxima mejora: agregar gameType param
const trviaLeaderboard = await getLeaderboard('trivia', 10);
```

---

## Debugging

### Ver si Realtime está conectado:

```typescript
// En console del browser
const { data: { subscription } } = supabase
  .from('chat_messages')
  .on('*', (payload) => {
    console.log('Realtime Update:', payload);
  })
  .subscribe();
```

### Log de updateGameStats:

```typescript
// En useAchievements.ts, agrega logs:
console.log('Before update:', stats);
console.log('After update:', updatedStats);
console.log('Unlocked achievements:', achievements);
```

---

**Una vez integrado en todos los 5 juegos, la plataforma estará 100% lista para competencias serias.** 🏆
