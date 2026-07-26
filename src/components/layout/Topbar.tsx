'use client';

import { useState } from 'react';
import { signOut } from 'next-auth/react';
import { LogOut, Bell, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { api } from '@/lib/trpc/client';
import { cn } from '@/lib/utils';

interface TopbarProps {
  userName: string;
  userEmail: string;
}

export function Topbar({ userName, userEmail }: TopbarProps) {
  const [showNotifs, setShowNotifs] = useState(false);
  const utils = api.useUtils();

  const { data: unreadCount } = api.notification.unreadCount.useQuery(undefined, {
    refetchInterval: 60_000, // refetch cada minuto
  });
  const { data: notifications } = api.notification.list.useQuery(undefined, {
    enabled: showNotifs,
  });

  const markAsRead = api.notification.markAsRead.useMutation({
    onSuccess: () => {
      utils.notification.unreadCount.invalidate();
      utils.notification.list.invalidate();
    },
  });

  const markAllAsRead = api.notification.markAllAsRead.useMutation({
    onSuccess: () => {
      utils.notification.unreadCount.invalidate();
      utils.notification.list.invalidate();
    },
  });

  const initials = userName
    .split(' ')
    .map((n) => n[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  return (
    <header className="flex h-16 items-center justify-end gap-4 border-b border-charcoal/10 bg-white px-6">
      <div className="relative">
        <Button
          variant="ghost"
          size="icon"
          aria-label="Notificaciones"
          onClick={() => setShowNotifs((s) => !s)}
        >
          <Bell className="h-4 w-4" strokeWidth={1.5} />
          {(unreadCount ?? 0) > 0 && (
            <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-rose-400" />
          )}
        </Button>

        {showNotifs && (
          <>
            <div
              className="fixed inset-0 z-10"
              onClick={() => setShowNotifs(false)}
            />
            <div className="absolute right-0 top-12 z-20 w-80 max-h-96 overflow-y-auto rounded-lg border border-charcoal/10 bg-white shadow-lg">
              <div className="flex items-center justify-between p-3 border-b border-charcoal/10">
                <p className="font-medium text-sm text-charcoal">Notificaciones</p>
                {(unreadCount ?? 0) > 0 && (
                  <button
                    onClick={() => markAllAsRead.mutate()}
                    className="text-xs text-rose-500 hover:underline"
                  >
                    Marcar todas leídas
                  </button>
                )}
              </div>
              {!notifications || notifications.length === 0 ? (
                <p className="p-6 text-center text-sm text-charcoal/55">
                  Sin notificaciones por ahora.
                </p>
              ) : (
                <ul className="divide-y divide-charcoal/5">
                  {notifications.map((n) => (
                    <li
                      key={n.id}
                      className={cn(
                        'p-3 hover:bg-cream/50 cursor-pointer transition-colors',
                        !n.read && 'bg-rose-50/40'
                      )}
                      onClick={() => !n.read && markAsRead.mutate({ id: n.id })}
                    >
                      <div className="flex items-start gap-2">
                        {!n.read && (
                          <span className="mt-1.5 h-1.5 w-1.5 flex-shrink-0 rounded-full bg-rose-400" />
                        )}
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-charcoal">{n.title}</p>
                          {n.body && (
                            <p className="text-xs text-charcoal/65 mt-0.5">{n.body}</p>
                          )}
                          <p className="text-xs text-charcoal/45 mt-1">
                            {new Date(n.createdAt).toLocaleString('es-CO')}
                          </p>
                        </div>
                        {n.read && <Check className="h-3 w-3 text-charcoal/30 mt-1" />}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </>
        )}
      </div>

      <div className="flex items-center gap-3">
        <div className="text-right hidden sm:block">
          <p className="text-sm font-medium text-charcoal">{userName}</p>
          <p className="text-xs text-charcoal/50">{userEmail}</p>
        </div>
        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-rose-100 text-sm font-medium text-rose-500">
          {initials}
        </div>
      </div>

      <Button
        variant="ghost"
        size="icon"
        onClick={() => signOut({ callbackUrl: '/login' })}
        aria-label="Cerrar sesión"
      >
        <LogOut className="h-4 w-4" strokeWidth={1.5} />
      </Button>
    </header>
  );
}
