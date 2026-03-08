// Player Types
export interface Player {
  id: string;
  room_id: string;
  nickname: string;
  avatar: string;
  score_total: number;
  is_host: boolean;
  is_ready: boolean;
  connected: boolean;
  created_at: string;
}

// Room Types
export interface Room {
  id: string;
  code: string;
  host_id: string;
  current_game: GameType | null;
  status: 'waiting' | 'playing' | 'finished';
  settings: Record<string, unknown>;
  created_at: string;
}

// Game Types
export type GameType = 'trivia' | 'quien-soy' | 'yo-nunca' | 'mafia' | 'hot-takes' | 'dibuja';

export interface GameState {
  id: string;
  room_id: string;
  game_type: GameType;
  round: number;
  phase: string;
  data: Record<string, unknown>;
  updated_at: string;
}

export interface GameEvent {
  id: string;
  room_id: string;
  player_id: string;
  event_type: string;
  payload: Record<string, unknown>;
  created_at: string;
}

// Trivia Game Types
export interface TriviaQuestion {
  id: string;
  question: string;
  options: string[];
  correct_answer: number;
  category: 'cultura' | 'ciencia' | 'entretenimiento' | 'historia' | 'deportes';
}

export interface TriviaAnswer {
  player_id: string;
  answer: number;
  time_ms: number;
  correct: boolean;
  points: number;
}

// Mafia Game Types
export type MafiaRole = 'mafia' | 'detective' | 'doctor' | 'citizen';

export interface MafiaGameData {
  roles: Record<string, MafiaRole>;
  eliminated: string[];
  phase: 'night' | 'day';
  current_round: number;
  night_actions: {
    mafia_target?: string;
    detective_investigation?: string;
    doctor_protection?: string;
  };
}

// Hot Seat Game Types
export interface HotSeatData {
  current_player: string;
  character: string;
  questions_asked: string[];
  answerCounts: {
    yes: number;
    no: number;
    sometimes: number;
  };
}

// Yo Nunca Game Types
export interface YoNuncaData {
  current_player: string;
  statement: string;
  votes: Record<string, boolean>; // player_id => 'lo_he_hecho' | 'nunca'
  mode: 'suave' | 'picante';
}

// Hot Takes Game Types
export interface HotTakesData {
  current_statement: string;
  author_id: string;
  votes: Record<string, 'acuerdo' | 'desacuerdo'>;
  revealed: boolean;
}

// Draw Game Types
export interface DrawDrawing {
  points: Point[];
  color: string;
  width: number;
}

export interface Point {
  x: number;
  y: number;
}

export interface DrawGameData {
  current_drawer: string;
  current_word: string;
  difficulty: 'facil' | 'medio' | 'dificil';
  drawing: DrawDrawing[];
  guesses: {
    player_id: string;
    message: string;
    timestamp: number;
    correct: boolean;
  }[];
  revealed_letters: string[];
}

// Who Am I Game Types
export interface QuienSoyData {
  current_player: string;
  character: string;
  questions_count: number;
  max_questions: number;
}

// Session Context Types
export interface GameSession {
  room: Room | null;
  players: Player[];
  currentPlayer: Player | null;
  gameState: GameState | null;
  loading: boolean;
  error: string | null;
}

// Avatar Emojis
export const AVATAR_OPTIONS = ['😀', '😎', '🤩', '😍', '🥳', '😂', '🤔', '😴', '🤜', '👽', '🐶', '🐱', '🦁', '🐯', '🐼', '🦄', '🎮', '🎭', '🎪', '🎨'];
