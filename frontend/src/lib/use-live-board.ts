'use client';

import { useEffect } from 'react';
import { post } from './api';

const key = process.env.NEXT_PUBLIC_REVERB_APP_KEY;
export const hasLiveBoard = !!key;

export function useLiveBoard(boardId: number | undefined, refresh: () => void) {
  useEffect(() => {
    if (!key || !boardId) return;
    const channel = 'admin.task-board.' + boardId;
    let disconnected = false;
    let cleanup: (() => void) | undefined;

    void Promise.all([import('laravel-echo'), import('pusher-js')]).then(([{ default: Echo }, { default: Pusher }]) => {
      if (disconnected) return;
      const secure = process.env.NEXT_PUBLIC_REVERB_SCHEME === 'https';
      const port = Number(process.env.NEXT_PUBLIC_REVERB_PORT || (secure ? 443 : 8080));
      const connection = new Echo({
        broadcaster: 'reverb', Pusher, key,
        wsHost: process.env.NEXT_PUBLIC_REVERB_HOST || location.hostname,
        wsPort: port, wssPort: port, forceTLS: secure, enabledTransports: ['ws', 'wss'],
        channelAuthorization: {
          endpoint: '/api/v1/broadcasting/auth',
          customHandler: ({ socketId, channelName }, callback) => {
            post<{ auth: string; channel_data?: string }>('broadcasting/auth', { socket_id: socketId, channel_name: channelName })
              .then((auth) => callback(null, auth)).catch((error: Error) => callback(error, null));
          },
        },
      });
      connection.join(channel).listen('.task-board.updated', refresh);
      cleanup = () => { connection.leave(channel); connection.disconnect(); };
    }).catch(() => { /* Polling still refreshes the board. */ });

    return () => { disconnected = true; cleanup?.(); };
  }, [boardId, refresh]);
}
