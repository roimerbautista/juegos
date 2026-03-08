// @ts-ignore
import { Howl } from 'howler';

type SoundName = 'welcome' | 'full-room' | 'correct' | 'incorrect' | 'buzz' | 'chime' | 'tick' | 'reveal' | 'dramatic' | 'confetti' | 'flip' | 'wrong-answer' | 'button-click' | 'victory';

const SOUNDS: Record<SoundName, string> = {
  welcome: 'data:audio/wav;base64,UklGRiYAAABXQVZFZm10IBAAAAABAAEAQB8AAAB9AAACABAAZGF0YQIAAAAAAA==',
  'full-room': 'data:audio/wav;base64,UklGRiYAAABXQVZFZm10IBAAAAABAAEAQB8AAAB9AAACABAAZGF0YQIAAAAAAA==',
  correct: 'data:audio/wav;base64,UklGRiYAAABXQVZFZm10IBAAAAABAAEAQB8AAAB9AAACABAAZGF0YQIAAAAAAA==',
  incorrect: 'data:audio/wav;base64,UklGRiYAAABXQVZFZm10IBAAAAABAAEAQB8AAAB9AAACABAAZGF0YQIAAAAAAA==',
  buzz: 'data:audio/wav;base64,UklGRiYAAABXQVZFZm10IBAAAAABAAEAQB8AAAB9AAACABAAZGF0YQIAAAAAAA==',
  chime: 'data:audio/wav;base64,UklGRiYAAABXQVZFZm10IBAAAAABAAEAQB8AAAB9AAACABAAZGF0YQIAAAAAAA==',
  tick: 'data:audio/wav;base64,UklGRiYAAABXQVZFZm10IBAAAAABAAEAQB8AAAB9AAACABAAZGF0YQIAAAAAAA==',
  reveal: 'data:audio/wav;base64,UklGRiYAAABXQVZFZm10IBAAAAABAAEAQB8AAAB9AAACABAAZGF0YQIAAAAAAA==',
  dramatic: 'data:audio/wav;base64,UklGRiYAAABXQVZFZm10IBAAAAABAAEAQB8AAAB9AAACABAAZGF0YQIAAAAAAA==',
  confetti: 'data:audio/wav;base64,UklGRiYAAABXQVZFZm10IBAAAAABAAEAQB8AAAB9AAACABAAZGF0YQIAAAAAAA==',
  flip: 'data:audio/wav;base64,UklGRiYAAABXQVZFZm10IBAAAAABAAEAQB8AAAB9AAACABAAZGF0YQIAAAAAAA==',
  'wrong-answer': 'data:audio/wav;base64,UklGRiYAAABXQVZFZm10IBAAAAABAAEAQB8AAAB9AAACABAAZGF0YQIAAAAAAA==',
  'button-click': 'data:audio/wav;base64,UklGRiYAAABXQVZFZm10IBAAAAABAAEAQB8AAAB9AAACABAAZGF0YQIAAAAAAA==',
  victory: 'data:audio/wav;base64,UklGRiYAAABXQVZFZm10IBAAAAABAAEAQB8AAAB9AAACABAAZGF0YQIAAAAAAA==',
};

// Cache for sounds
const soundCache: Record<SoundName, Howl | null> = {
  welcome: null,
  'full-room': null,
  correct: null,
  incorrect: null,
  buzz: null,
  chime: null,
  tick: null,
  reveal: null,
  dramatic: null,
  confetti: null,
  flip: null,
  'wrong-answer': null,
  'button-click': null,
  victory: null,
};

class SoundManager {
  private enabled: boolean = true;

  private getSound(name: SoundName): Howl {
    if (!soundCache[name]) {
      soundCache[name] = new Howl({
        src: [SOUNDS[name]],
        html5: true,
        preload: false,
      });
    }
    return soundCache[name]!;
  }

  play(name: SoundName, volume: number = 0.7): void {
    if (!this.enabled) return;

    try {
      const sound = this.getSound(name);
      sound.volume(volume);
      sound.play();
    } catch (error) {
      console.warn(`Failed to play sound: ${name}`, error);
    }
  }

  stop(name: SoundName): void {
    const sound = soundCache[name];
    if (sound) {
      sound.stop();
    }
  }

  setVolume(name: SoundName, volume: number): void {
    const sound = soundCache[name];
    if (sound) {
      sound.volume(volume);
    }
  }

  mute(): void {
    this.enabled = false;
  }

  unmute(): void {
    this.enabled = true;
  }

  isMuted(): boolean {
    return !this.enabled;
  }
}

export const soundManager = new SoundManager();
