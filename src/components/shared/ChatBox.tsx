'use client';

import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { MessageSquare, Send, SmilePlus, X } from 'lucide-react';
import { supabase, sendChatMessage, getChatMessages } from '@/lib/supabase/client';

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

    let mounted = true;

    getChatMessages(roomId, 50).then((msgs) => {
      if (mounted) setMessages(msgs);
    });

    const channel = supabase.channel(`chat_${roomId}_${Math.random().toString(36).substring(7)}`);
    channel
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'chat_messages',
          filter: `room_id=eq.${roomId}`,
        },
        async (payload: any) => {
          if (!mounted) return;

          // Get player data to enrich the message
          const { data: playerData } = await supabase
            .from('players')
            .select('nickname, avatar')
            .eq('id', payload.new.player_id)
            .single();

          const enrichedMessage = {
            ...payload.new,
            player: playerData || { nickname: 'Unknown', avatar: '?' }
          };

          setMessages((prev) => {
            if (prev.find(m => m.id === enrichedMessage.id)) return prev;
            // Sorting by created_at to avoid race conditions causing out-of-order messages
            const nextMessages = [...prev, enrichedMessage];
            return nextMessages.sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
          });

          if (!isOpen) {
            setUnreadCount((c) => c + 1);
          }
        }
      )
      .subscribe();

    return () => {
      mounted = false;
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
        className="fixed bottom-6 right-6 w-14 h-14 bg-gradient-to-br from-primary-500 to-secondary-500 rounded-full shadow-[0_8px_32px_rgba(168,85,247,0.3)] flex items-center justify-center text-white hover:scale-110 transition-transform relative border border-white/20 z-50"
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.95 }}
      >
        <MessageSquare className="w-6 h-6" />
        {unreadCount > 0 && (
          <motion.div
            className="absolute -top-2 -right-2 bg-rose-500 text-white text-[10px] rounded-full min-w-[24px] h-6 px-1 flex items-center justify-center font-bold border-2 border-bg-dark shadow-sm"
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
          >
            {unreadCount > 99 ? '99+' : unreadCount}
          </motion.div>
        )}
      </motion.button>
    );
  }

  return (
    <motion.div
      className="fixed bottom-6 right-6 w-[340px] h-[450px] glass-panel rounded-2xl flex flex-col overflow-hidden z-50"
      initial={{ opacity: 0, scale: 0.9, y: 20 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.9, y: 20 }}
    >
      {/* Header */}
      <div className="bg-gradient-to-r from-bg-card/90 to-bg-dark/90 px-4 py-3 flex items-center justify-between border-b border-white/10">
        <div className="flex items-center gap-2.5">
          <div className="p-1.5 bg-primary-500/20 rounded-lg">
            <MessageSquare className="w-4 h-4 text-primary-400" />
          </div>
          <h3 className="font-heading font-bold text-text-main text-sm">Chat de Sala</h3>
        </div>
        {isMinimized && (
          <button
            onClick={() => setIsOpen(false)}
            className="text-text-muted hover:text-white hover:bg-white/10 rounded-lg p-1.5 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-bg-dark/40">
        <AnimatePresence mode="popLayout">
          {messages.map((msg, idx) => {
            const isMe = msg.player.nickname === playerNickname;
            
            return (
              <motion.div
                key={`${msg.id}-${idx}`}
                initial={{ opacity: 0, y: 10, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0 }}
                className={`flex gap-3 max-w-[85%] ${isMe ? 'ml-auto flex-row-reverse' : ''}`}
              >
                {!isMe && (
                  <div className="w-8 h-8 rounded-full border border-white/10 overflow-hidden shrink-0 bg-bg-card flex items-center justify-center">
                    {msg.player.avatar && msg.player.avatar.startsWith('http') ? (
                      <img src={msg.player.avatar} alt="avatar" className="w-full h-full object-cover" />
                    ) : (
                      <span className="text-sm">{msg.player.avatar || '😁'}</span>
                    )}
                  </div>
                )}
                
                <div className="flex flex-col">
                  {!isMe && (
                    <span className="text-[10px] text-text-muted font-bold ml-1 mb-1 lowercase tracking-wide">{msg.player.nickname}</span>
                  )}
                  
                  <div
                    className={`px-3.5 py-2.5 rounded-2xl text-sm leading-relaxed ${
                      isMe
                        ? 'bg-primary-500/20 border border-primary-500/30 text-white rounded-tr-sm'
                        : 'bg-white/5 border border-white/10 text-text-main rounded-tl-sm'
                    }`}
                  >
                    <p className="break-words">{msg.message}</p>
                  </div>
                </div>
              </motion.div>
            );
          })}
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
            className="flex flex-wrap items-center justify-start gap-1 p-3 bg-bg-card/95 border-t border-white/5"
          >
            {QUICK_EMOJIS.map((emoji) => (
              <motion.button
                key={emoji}
                onClick={() => handleQuickReaction(emoji)}
                className="w-8 h-8 flex items-center justify-center text-lg hover:bg-white/10 rounded-lg transition-colors"
                whileHover={{ scale: 1.2 }}
                whileTap={{ scale: 0.9 }}
              >
                {emoji}
              </motion.button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Input */}
      <form onSubmit={handleSendMessage} className="p-3 bg-bg-card/90 border-t border-white/10 flex gap-2 items-end">
        <button
          type="button"
          onClick={() => setShowReactions(!showReactions)}
          className={`p-2 rounded-xl transition-colors shrink-0 mb-0.5 ${showReactions ? 'bg-primary-500/20 text-primary-400' : 'text-text-muted hover:text-white hover:bg-white/5'}`}
        >
          <SmilePlus className="w-5 h-5" />
        </button>
        <div className="flex-1 bg-black/40 border border-white/10 rounded-xl focus-within:border-primary-500/50 focus-within:ring-1 focus-within:ring-primary-500/50 transition-all">
          <input
            type="text"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            placeholder="Escribe un mensaje..."
            className="w-full bg-transparent text-white px-3 py-2.5 text-sm outline-none placeholder:text-gray-500"
          />
        </div>
        <button
          type="submit"
          disabled={!inputValue.trim()}
          className="p-2.5 bg-gradient-to-br from-primary-400 to-primary-600 hover:from-primary-300 hover:to-primary-500 text-white rounded-xl shadow-md transition-all disabled:opacity-50 disabled:cursor-not-allowed shrink-0 mb-0.5"
        >
          <Send className="w-4 h-4 ml-0.5" />
        </button>
      </form>
    </motion.div>
  );
}
