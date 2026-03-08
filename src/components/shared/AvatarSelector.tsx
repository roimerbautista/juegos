'use client';

import { motion } from 'framer-motion';
import { AVATAR_OPTIONS } from '@/types';

interface AvatarSelectorProps {
  selected: string;
  onSelect: (avatar: string) => void;
}

export function AvatarSelector({ selected, onSelect }: AvatarSelectorProps) {
  return (
    <div className="grid grid-cols-5 gap-2">
      {AVATAR_OPTIONS.map((avatar) => (
        <motion.button
          key={avatar}
          onClick={() => onSelect(avatar)}
          className={`text-4xl p-2 rounded-lg border-2 transition-all ${
            selected === avatar
              ? 'border-cyan-400 bg-cyan-500/20 scale-110'
              : 'border-purple-500/30 bg-purple-900/20 hover:border-purple-500/60'
          }`}
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.95 }}
        >
          {avatar}
        </motion.button>
      ))}
    </div>
  );
}
