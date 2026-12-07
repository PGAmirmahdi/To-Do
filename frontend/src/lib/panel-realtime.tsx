'use client';

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type Echo from 'laravel-echo';
import type { Person } from 'src/features/board/types';
import { post } from './api';

const key = process.env.NEXT_PUBLIC_REVERB_APP_KEY;
type Reverb = Echo<'reverb'>;
type Channel = ReturnType<Reverb['connector']['pusher']['subscribe']>;

export type OnlinePerson = Person & { can_write?: boolean };
type Participant = { id: string; info: OnlinePerson };
type PresenceState = {
  channel?: Channel;
  members: OnlinePerson[];
  ready: boolean;
};

const disconnected: PresenceState = { members: [], ready: false };
const RealtimeContext = createContext<Reverb | null>(null);

export function PanelRealtimeProvider({ children }: { children: ReactNode }) {
  const [echo, setEcho] = useState<Reverb | null>(null);

  useEffect(() => {
    if (!key) return;
    let active = true;
    let connection: Reverb | undefined;

    void Promise.all([import('laravel-echo'), import('pusher-js')]).then(([{ default: EchoClient }, { default: Pusher }]) => {
      if (!active) return;
      const secure = process.env.NEXT_PUBLIC_REVERB_SCHEME === 'https';
      const port = Number(process.env.NEXT_PUBLIC_REVERB_PORT || (secure ? 443 : 8080));
      connection = new EchoClient({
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
      setEcho(connection);
    }).catch(() => { /* API refresh stays available while realtime is unavailable. */ });

    return () => { active = false; connection?.disconnect(); };
  }, []);

  return <RealtimeContext.Provider value={echo}>{children}</RealtimeContext.Provider>;
}

export function usePanelPresence(name?: string): PresenceState {
  const echo = useContext(RealtimeContext);
  const [current, setCurrent] = useState<{ name: string; presence: PresenceState }>();

  useEffect(() => {
    if (!echo || !name) return;
    const pusher = echo.connector.pusher;
    const topic = 'presence-' + name;
    const channel = pusher.subscribe(topic);
    const update = (presence: PresenceState) => setCurrent({ name, presence });
    const joined = (members: { each: (callback: (member: Participant) => void) => void }) => {
      const people: OnlinePerson[] = [];
      members.each(({ info }) => { people.push(info); });
      update({ channel, members: people, ready: true });
    };
    const add = ({ info }: Participant) => setCurrent((state) => state?.name === name
      ? { name, presence: { ...state.presence, members: [...state.presence.members.filter((person) => person.id !== info.id), info] } }
      : state);
    const remove = ({ id }: Participant) => setCurrent((state) => state?.name === name
      ? { name, presence: { ...state.presence, members: state.presence.members.filter((person) => person.id !== Number(id)) } }
      : state);
    const reset = () => update({ channel, members: [], ready: false });
    const resetOnDisconnect = ({ current }: { current: string }) => { if (current !== 'connected') reset(); };

    channel.bind('pusher:subscription_succeeded', joined);
    channel.bind('pusher:subscription_error', reset);
    channel.bind('pusher:member_added', add);
    channel.bind('pusher:member_removed', remove);
    pusher.connection.bind('state_change', resetOnDisconnect);
    update({ channel, members: [], ready: false });

    return () => {
      channel.unbind('pusher:subscription_succeeded', joined);
      channel.unbind('pusher:subscription_error', reset);
      channel.unbind('pusher:member_added', add);
      channel.unbind('pusher:member_removed', remove);
      pusher.connection.unbind('state_change', resetOnDisconnect);
      pusher.unsubscribe(topic);
    };
  }, [echo, name]);

  return current?.name === name ? current?.presence ?? disconnected : disconnected;
}
