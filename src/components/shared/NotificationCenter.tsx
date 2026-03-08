'use client';

import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { supabase } from '@/lib/supabase/client';

interface Notification {
  id: string;
  type: string;
  title: string;
  description?: string;
  icon_emoji?: string;
  read: boolean;
}

interface NotificationsProps {
  playerId: string;
}

export default function NotificationCenter({ playerId }: NotificationsProps) {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [showPanel, setShowPanel] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    if (!playerId) return;

    const loadNotifications = async () => {
      try {
        // @ts-ignore
        const { data, error } = await supabase
          .from('notifications')
          .select('*')
          .eq('player_id', playerId)
          .order('created_at', { ascending: false })
          .limit(20);

        if (error) throw error;
        setNotifications(data || []);
        setUnreadCount((data || []).filter((n: any) => !n.read).length);
      } catch (error) {
        console.error('Error loading notifications:', error);
      }
    };

    loadNotifications();

    // Suscribirse a nuevas notificaciones
    // @ts-ignore - Supabase realtime API
    const channel = supabase.channel(`notifications:${playerId}`);
    channel
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'notifications',
          filter: `player_id=eq.${playerId}`,
        },
        (payload: any) => {
          const newNotif = payload.new;
          setNotifications((prev) => [newNotif, ...prev]);
          setUnreadCount((c) => c + 1);

          // Auto-hide after 5 seconds
          setTimeout(() => {
            markAsRead(newNotif.id);
          }, 5000);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [playerId]);

  const markAsRead = async (notificationId: string) => {
    try {
      // @ts-ignore - Supabase update type inference
      const result = await supabase
        .from('notifications')
        // @ts-ignore
        .update({ read: true })
        .eq('id', notificationId);

      setNotifications((prev) =>
        prev.map((n) => (n.id === notificationId ? { ...n, read: true } : n))
      );
      setUnreadCount((c) => Math.max(0, c - 1));
    } catch (error) {
      console.error('Error marking notification as read:', error);
    }
  };

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'achievement':
        return '🏆';
      case 'victory':
        return '🎉';
      case 'leaderboard':
        return '📊';
      case 'invited':
        return '👋';
      default:
        return '📢';
    }
  };

  return (
    <>
      {/* Notification Bell */}
      <motion.button
        onClick={() => setShowPanel(!showPanel)}
        className="fixed bottom-20 right-4 w-14 h-14 bg-gradient-to-br from-yellow-500 to-orange-600 rounded-full shadow-lg flex items-center justify-center text-white text-xl hover:scale-110 transition-transform relative z-30"
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.95 }}
      >
        🔔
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

      {/* Notifications Panel */}
      <AnimatePresence>
        {showPanel && (
          <motion.div
            className="fixed bottom-32 right-4 w-80 bg-gradient-to-b from-gray-900 to-black border border-yellow-500/30 rounded-2xl shadow-2xl overflow-hidden z-30"
            initial={{ opacity: 0, scale: 0.8, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.8, y: 20 }}
          >
            {/* Header */}
            <div className="bg-gradient-to-r from-yellow-600 to-orange-600 px-4 py-3">
              <h3 className="font-bold text-white">Notificaciones</h3>
            </div>

            {/* Notifications List */}
            <div className="max-h-96 overflow-y-auto">
              {notifications.length === 0 ? (
                <div className="p-4 text-center text-gray-400">
                  <p className="text-4xl mb-2">🦗</p>
                  <p>Sin notificaciones</p>
                </div>
              ) : (
                <div className="space-y-2 p-2">
                  {notifications.map((notif) => (
                    <motion.div
                      key={notif.id}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      className={`p-3 rounded-lg border cursor-pointer transition-all ${
                        notif.read
                          ? 'bg-gray-800/50 border-gray-700/50'
                          : 'bg-yellow-500/10 border-yellow-500/30 hover:bg-yellow-500/20'
                      }`}
                      onClick={() => markAsRead(notif.id)}
                    >
                      <div className="flex items-start gap-3">
                        <span className="text-2xl">{notif.icon_emoji || getNotificationIcon(notif.type)}</span>
                        <div className="flex-1">
                          <p className="font-bold text-white text-sm">{notif.title}</p>
                          {notif.description && (
                            <p className="text-xs text-gray-400 mt-1">{notif.description}</p>
                          )}
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
