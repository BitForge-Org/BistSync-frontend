import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import env from '../config/env';
import { getAccessToken } from '../api/axiosClient';
import { useAuth } from './AuthContext';
import { useTheme } from './ThemeContext';

const SocketContext = createContext(null);

export function SocketProvider({ children }) {
  const [socket, setSocket] = useState(null);
  const [connected, setConnected] = useState(false);
  const [reconnecting, setReconnecting] = useState(false);
  const [reconnectCount, setReconnectCount] = useState(0);
  const hasConnectedOnceRef = useRef(false);
  const hiddenAtRef = useRef(null);

  const { user } = useAuth();
  const { applyCafeTheme } = useTheme();

  useEffect(() => {
    const client = io(env.SOCKET_URL, {
      withCredentials: true,
      transports: ['websocket', 'polling'],
    });

    client.on('connect', () => {
      setConnected(true);
      setReconnecting(false);
      if (hasConnectedOnceRef.current) {
        setReconnectCount((c) => c + 1);
      }
      hasConnectedOnceRef.current = true;
    });

    client.on('disconnect', () => {
      setConnected(false);
      if (hasConnectedOnceRef.current) {
        setReconnecting(true);
      }
    });

    client.io.on('reconnect_attempt', () => {
      if (hasConnectedOnceRef.current) {
        setReconnecting(true);
      }
    });

    client.on('cafe_settings_updated', (updatedCafe) => {
      applyCafeTheme(updatedCafe);
    });

    setSocket(client);

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        hiddenAtRef.current = Date.now();
      } else if (document.visibilityState === 'visible') {
        const hiddenMs = hiddenAtRef.current ? Date.now() - hiddenAtRef.current : 0;
        hiddenAtRef.current = null;
        if (!client.connected) {
          client.connect();
        }
        if (hasConnectedOnceRef.current && hiddenMs > 5000) {
          setReconnectCount((c) => c + 1);
        }
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      client.disconnect();
    };
  }, [applyCafeTheme]);

  const joinCafe = useCallback(
    ({ cafeId, token } = {}) => {
      if (!socket || !cafeId) return;
      socket.emit('join_cafe', { cafeId, token: token || getAccessToken() || undefined });
    },
    [socket]
  );

  const joinSession = useCallback(
    ({ sessionId } = {}) => {
      if (!socket || !sessionId) return;
      socket.emit('join_session', { sessionId });
    },
    [socket]
  );

  useEffect(() => {
    if (socket && connected && user?.cafeId) {
      joinCafe({ cafeId: user.cafeId, token: getAccessToken() });
    }
  }, [socket, connected, user, joinCafe]);

  return (
    <SocketContext.Provider
      value={{ socket, connected, reconnecting, reconnectCount, joinCafe, joinSession }}
    >
      {children}
    </SocketContext.Provider>
  );
}

export const useSocket = () => {
  const ctx = useContext(SocketContext);
  if (!ctx) throw new Error('useSocket must be used inside SocketProvider');
  return ctx;
};
