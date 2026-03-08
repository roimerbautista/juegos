# 🏗️ Arquitectura del Proyecto - Friend Zone Games

## Resumen General

Friend Zone Games es una **plataforma de juegos multijugador en tiempo real** construida con:

- **Frontend**: Next.js 16 (App Router) + React 19
- **Estilos**: Tailwind CSS + Framer Motion
- **Backend**: Supabase (PostgreSQL + Realtime)
- **Audio**: Howler.js
- **Animaciones**: Framer Motion

## Flujo de Datos

```
Cliente (Next.js) ←→ Supabase (PostgreSQL + Realtime)
         ↓
   React State (Zustand)
         ↓
   Componentes Animados (Framer Motion)
```

## Estructura de Carpetas

```
src/
├── app/                           # Rutas de Next.js (App Router)
│   ├── page.tsx                   # Página principal (Crear/Unirse)
│   ├── layout.tsx                 # Layout global
│   └── room/
│       └── [code]/               # Dinámica: /room/ABC123
│           ├── page.tsx          # Hub central + Selector de juegos
│           ├── layout.tsx        # Layout de la sala
│           ├── trivia/
│           │   └── page.tsx      # Página de Trivia
│           ├── quien-soy/
│           │   └── page.tsx
│           ├── yo-nunca/
│           │   └── page.tsx
│           ├── mafia/
│           │   └── page.tsx
│           ├── hot-takes/
│           │   └── page.tsx
│           └── dibuja/
│               └── page.tsx
├── components/
│   ├── shared/                    # Componentes reutilizables
│   │   ├── Timer.tsx             # Timer animado para juegos
│   │   ├── Scoreboard.tsx        # Tabla de posiciones
│   │   ├── PlayerCard.tsx        # Tarjeta de jugador
│   │   ├── AvatarSelector.tsx    # Selector de avatares
│   │   └── index.ts              # Exports
│   └── games/                     # Componentes específicos de juegos
│       ├── trivia/
│       │   └── TriviaGame.tsx    # Lógica de Trivia
│       ├── quien-soy/
│       │   └── QuienSoyGame.tsx
│       ├── yo-nunca/
│       │   └── YoNuncaGame.tsx
│       ├── mafia/
│       │   └── MafiaGame.tsx
│       ├── hot-takes/
│       │   └── HotTakesGame.tsx
│       └── dibuja/
│           └── DibujaGame.tsx
├── hooks/                         # React Hooks Personalizados
│   ├── useRoom.ts                # Estado de la sala y jugadores
│   ├── useGameState.ts           # Estado actual del juego
│   ├── useGameEvents.ts          # Escuchar eventos del juego
│   └── index.ts
├── lib/
│   ├── supabase/
│   │   ├── client.ts             # Cliente Supabase + funciones
│   │   └── types.ts              # Tipos de BD
│   ├── sounds/
│   │   └── soundManager.ts       # Gestor centralizado de sonidos
│   └── animations/
│       └── variants.ts            # Variantes de Framer Motion
├── types/
│   └── index.ts                   # Tipos TypeScript globales
├── utils/
│   └── triviaQuestions.ts        # Preguntas de Trivia
└── .env.local                    # Variables de entorno

```

## Flujo de Juego Principal

### 1. Login / Lobby
```
User → page.tsx
  ↓
¿Crear o Unirse?
  ↓
createRoom() / joinRoom() (Supabase)
  ↓
localStorage (player info)
  ↓
router.push(/room/[code])
```

### 2. Hub Central (Room)
```
room/[code]/page.tsx
  ↓
useRoom() → Obtiene room + players (realtime)
  ↓
Es Host?
  ├→ Sí: Muestra selector de juegos
  └→ No: Espera que host seleccione
  ↓
handleStartGame(gameType)
  ↓
router.push(/room/[code]/[game])
```

### 3. Durante un Juego
```
Componente de Juego (ej: TriviaGame)
  ↓
useRoom() + useGameState() + useGameEvents()
  ↓
Suscripciones Realtime a:
  - Players (cambios de jugadores)
  - GameState (cambios de estado)
  - GameEvents (acciones de jugadores)
  ↓
Actualiza estado local (React State)
  ↓
Framer Motion anima la UI
  ↓
Howler.js reproduce efectos de sonido
```

## Sistema de Comunicación en Tiempo Real

### Canales Supabase Realtime

1. **Canal de Sala**: `room:${roomId}`
   - Escucha cambios en `players` y `rooms`
   - Actualiza lista de jugadores
   - Sincroniza estatus de host

2. **Canal de Estado del Juego**: `game_state:${roomId}`
   - Escucha cambios en `game_state`
   - Sincroniza fase del juego
   - Actualiza datos específicos del juego

3. **Canal de Eventos**: `game_events:${roomId}`
   - Escucha INSERTs en `game_events`
   - Procesa acciones de jugadores
   - Actualiza puntuaciones

### Ejemplo: Flujo de Trivia

```
Player 1 envía respuesta
  ↓
insertGameEvent(answer_submitted)
  ↓
INSERT en game_events
  ↓
Supabase emite evento realtime
  ↓
Todos los clientes lo reciben (useGameEvents)
  ↓
Actualiza state y re-renderiza
```

## Componentes Principales

### Timer.tsx
```
Props: duration, onComplete, onTick, showWarning
Responsabilidad:
- Countdown animado
- Cambio de color por advertencia
- Emite sonido "tick" cada segundo
```

### Scoreboard.tsx
```
Props: players, className
Responsabilidad:
- Muestra ranking de todos los jugadores
- Anima el primer lugar
- Se actualiza en tiempo real
```

### PlayerCard.tsx
```
Props: player, isCurrentPlayer, isHost
Responsabilidad:
- Muestra avatar, nickname, puntos
- Indicador de conexión (verde/rojo)
- Indica si está listo
```

## Hooks Personalizados

### useRoom(roomCode)
```typescript
const { room, players, loading, error } = useRoom(roomCode)

Responsabilidad:
- Obtiene datos iniciales de room y players
- Suscribe a cambios en tiempo real
- Retorna estado reactivo
```

### useGameState(roomId)
```typescript
const { gameState, loading, error } = useGameState(roomId)

Responsabilidad:
- Obtiene estado actual del juego
- Suscribe a cambios de fase y datos
- Sincroniza con actualización de host
```

### useGameEvents(roomId, onEvent)
```typescript
const { events, loading } = useGameEvents(roomId, onEvent)

Responsabilidad:
- Escucha nuevos eventos en realtime
- Ejecuta callback personalizado al recibir
- Mantiene historial de eventos
```

## Gestor de Sonidos

### soundManager
```
soundManager.play('chime')          // Reproduce efecto
soundManager.stop('sound_name')     // Detiene
soundManager.setVolume('bell', 0.5) // Volumen
soundManager.mute()                 // Silencia todo
soundManager.unmute()               // Habilita audio
```

**Sonidos disponibles**:
- welcome, full-room, correct, incorrect
- buzz, chime, tick, reveal, dramatic
- confetti, flip, wrong-answer, button-click, victory

## Estados de Fase por Juego

### Trivia
- **waiting**: Esperando a jugadores
- **question**: Mostrando pregunta
- **countdown**: Tiempo límite
- **reveal**: Mostrando respuesta correcta
- **results**: Mostrado en el ranking

### Mafia
- **night**: Acciones secretas de roles
- **day**: Debate de ciudadanos
- **vote**: Votación de eliminación
- **reveal**: Revelación de rol eliminado

### ¿Quién Soy?
- **voting**: Otros votan el personaje
- **playing**: El jugador hace preguntas
- **reveal**: Se revela el personaje

## Manejo de Estado Global

Actualmente se usa **React Local State** con:
- `useState` para estado local
- `localStorage` para persistencia básica
- **Supabase Realtime** como fuente de verdad

Opciones futuras:
- **Zustand** (state management)
- **Redux** (state management)
- **React Query** (data fetching)

## Seguridad (Nota)

⚠️ Actualmente:
- Autenticación anónima (sin verificación)
- Confianza en clientes para cálculos
- Sin validación server-side

Para producción:
- ✅ Implementar RLS (Row Level Security)
- ✅ Validar en Supabase Edge Functions
- ✅ Hashear sensitive data
- ✅ Rate limiting

## Performance Optimizations

1. **Lazy Loading**: Páginas se cargan bajo demanda
2. **Memoization**: useCallback/useMemo donde necesario
3. **Image Optimization**: Next.js Image component
4. **Code Splitting**: Por ruta (Next.js automático)

## Testing Recomendado

- **Jest**: Tests unitarios
- **React Testing Library**: Componentes
- **Playwright**: E2E
- **Supabase Local**: Desarrollo sin internet

## Próximas Mejoras

1. Agregar nuevos juegos
2. Sistema de rankings persistente
3. Autenticación real (OAuth, Email)
4. Mobile app (React Native)
5. Grabación de sesiones
6. Chat global entre salas
7. Soporte para +8 jugadores

---

**Nota**: Esta arquitectura está diseñada para ser escalable, mantenible y fácil de entender.
