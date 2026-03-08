'use client';

import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { supabase, sendChatMessage, getChatMessages, sendReaction } from '@/lib/supabase/client';

const QUICK_EMOJIS = ['😂', '🔥', '💯', '🎉', '👏', '😱', '🤯', '💪', '❤️', '😎'];

interface ChatMessage {
  id: string;
  message: string;
  player: { nickname: string; avatar: string };
  created_at: string;
}

interface ChatBoxProps {
  roomId: string;
  playerId: string;
  playerNickname: string;
  isMinimized?: boolean;
}

export default function ChatBox({ roomId, playerId, playerNickname, isMinimized = false }: ChatBoxProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [isOpen, setIsOpen] = useState(!isMinimized);
  const [showReactions, setShowReactions] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    if (!roomId) return;

    // Cargar mensajes iniciales
    getChatMessages(roomId, 50).then(setMessages);

    // Suscribirse a nuevos mensajes
    const channel = supabase.channel(`chat:${roomId}`);
    channel
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'chat_messages',
          filter: `room_id=eq.${roomId}`,
        },
        (payload: any) => {
          setMessages((prev) => [...prev, payload.new]);
          if (!isOpen) setUnreadCount((c) => c + 1);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [roomId, isOpen]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputValue.trim()) return;

    try {
      await sendChatMessage(roomId, playerId, inputValue);
      setInputValue('');
      setShowReactions(false);
    } catch (error) {
      console.error('Error sending message:', error);
    }
  };

  const handleQuickReaction = async (emoji: string) => {
    try {
      await sendChatMessage(roomId, playerId, emoji);
      setShowReactions(false);
    } catch (error) {
      console.error('Error sending reaction:', error);
    }
  };

  if (isMinimized && !isOpen) {
    return (
      <motion.button
        onClick={() => {
          setIsOpen(true);
          setUnreadCount(0);
        }}
        className="fixed bottom-4 right-4 w-14 h-14 bg-gradient-to-br from-pink-500 to-purple-600 rounded-full shadow-lg flex items-center justify-center text-white text-xl hover:scale-110 transition-transform relative"
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.95 }}
      >
        💬
        {unreadCount > 0 && (
          <motion.div
            className="absolute -top-2 -right-2 bg-red-500 text-white text-xs rounded-full w-6 h-6 flex items-center justify-center font-bold"
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
          >
            {unreadCount}
          </motion.div>
        )}
      </motion.button>
    );
  }

  return (
    <motion.div
      className="fixed bottom-4 right-4 w-80 h-96 bg-gradient-to-b from-gray-900 to-black border border-purple-500/30 rounded-2xl shadow-2xl flex flex-col overflow-hidden"
      initial={{ opacity: 0, scale: 0.8, y: 20 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.8, y: 20 }}
    >
      {/* Header */}
      <div className="bg-gradient-to-r from-purple-600 to-pink-600 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-xl">💬</span>
          <h3 className="font-bold text-white">Chat de Sala</h3>
        </div>
        {isMinimized && (
          <button
            onClick={() => setIsOpen(false)}
            className="text-white hover:bg-white/20 rounded p-1"
          >
            ✕
          </button>
        )}
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-black/50">
        <AnimatePresence mode="popLayout">
          {messages.map((msg, idx) => (
            <motion.div
              key={`${msg.id}-${idx}`}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className={`flex gap-2 ${msg.player.nickname === playerNickname ? 'justify-end' : ''}`}
            >
              {msg.player.nickname !== playerNickname && (
                <div className="text-2xl">{msg.player.avatar}</div>
              )}
              <div
                className={`max-w-xs px-3 py-2 rounded-lg text-sm ${
                  msg.player.nickname === playerNickname
                    ? 'bg-purple-600 text-white'
                    : 'bg-gray-700 text-gray-100'
                }`}
              >
                {msg.player.nickname !== playerNickname && (
                  <p className="text-xs font-bold text-gray-300 mb-1">{msg.player.nickname}</p>
                )}
                <p className="break-words">{msg.message}</p>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
        <div ref={messagesEndRef} />
      </div>

      {/* Quick Reactions */}
      <AnimatePresence>
        {showReactions && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="flex flex-wrap gap-2 p-3 bg-gray-800/50 overflow-x-auto"
          >
            {QUICK_EMOJIS.map((emoji) => (
              <motion.button
                key={emoji}
                onClick={() => handleQuickReaction(emoji)}
                className="text-xl hover:scale-125 transition-transform"
                whileHover={{ scale: 1.3 }}
                whileTap={{ scale: 0.9 }}
              >
                {emoji}
              </motion.button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Input */}
      <form onSubmit={handleSendMessage} className="p-3 border-t border-purple-500/30 bg-gray-900 flex gap-2">
        <button
          type="button"
          onClick={() => setShowReactions(!showReactions)}
          className="text-xl hover:scale-125 transition-transform"
        >
          😊
        </button>
        <input
          type="text"
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          placeholder="Mensaje..."
          className="flex-1 bg-gray-800 text-white rounded px-3 py-2 text-sm outline-none border border-purple-500/30 hover:border-purple-500 focus:border-purple-500"
        />
        <button
          type="submit"
          className="px-3 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded font-bold text-sm transition-colors"
        >
          ➤
        </button>
      </form>
    </motion.div>
  );
}
