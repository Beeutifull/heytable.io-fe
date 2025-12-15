import { useEffect, useRef, useState, useCallback } from 'react';
import { io } from 'socket.io-client';

// Izvedi socket URL iz API URL-a (ukloni /api suffix)
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';
const SOCKET_URL = API_URL.replace(/\/api$/, '');

/**
 * Hook za praćenje statusa narudžbine u realnom vremenu
 * Kreira socket konekciju i pridružuje se sobi narudžbine
 *
 * @param {string|null} orderId - ID narudžbine za praćenje
 * @param {function} onStatusUpdate - Callback kada se status promeni
 */
const useGuestSocket = (orderId, onStatusUpdate) => {
  const socketRef = useRef(null);
  const onStatusUpdateRef = useRef(onStatusUpdate);
  const [isConnected, setIsConnected] = useState(false);

  // Ažuriraj ref kada se callback promeni
  useEffect(() => {
    onStatusUpdateRef.current = onStatusUpdate;
  }, [onStatusUpdate]);

  useEffect(() => {
    // Ne povezuj se ako nema orderId
    if (!orderId) {
      return;
    }

    // Kreiraj novu socket konekciju
    socketRef.current = io(SOCKET_URL, {
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000
    });

    socketRef.current.on('connect', () => {
      console.info(`[GuestSocket] Connected: ${socketRef.current.id}`);
      setIsConnected(true);
      // Pridruži se sobi narudžbine
      socketRef.current.emit('join:order', orderId);
    });

    socketRef.current.on('order:updated', (order) => {
      console.info(`[GuestSocket] Order updated:`, order.status);
      if (order.id === orderId && onStatusUpdateRef.current) {
        onStatusUpdateRef.current(order);
      }
    });

    socketRef.current.on('disconnect', () => {
      console.info('[GuestSocket] Disconnected');
      setIsConnected(false);
    });

    socketRef.current.on('connect_error', (error) => {
      console.error('[GuestSocket] Connection error:', error.message);
      setIsConnected(false);
    });

    // Cleanup na unmount
    return () => {
      if (socketRef.current) {
        console.info('[GuestSocket] Cleaning up...');
        socketRef.current.disconnect();
        socketRef.current = null;
        setIsConnected(false);
      }
    };
  }, [orderId]);

  // Funkcija za ručno reconnect (ako treba)
  const reconnect = useCallback(() => {
    if (socketRef.current && !socketRef.current.connected) {
      socketRef.current.connect();
    }
  }, []);

  return {
    isConnected,
    reconnect
  };
};

export default useGuestSocket;
