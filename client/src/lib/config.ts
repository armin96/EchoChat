import io from 'socket.io-client';
import AgoraRTC from 'agora-rtc-sdk-ng';

const isProd = typeof window !== 'undefined' && window.location.hostname !== 'localhost';

export const API_URL =
  import.meta.env.VITE_API_URL || (isProd ? window.location.origin : 'http://localhost:3000');
export const SOCKET_URL =
  import.meta.env.VITE_SOCKET_URL || import.meta.env.VITE_API_URL || (isProd ? window.location.origin : 'http://localhost:3000');

export const socket = io(SOCKET_URL, { transports: ['websocket', 'polling'] });
export const AGORA_APP_ID = import.meta.env.VITE_AGORA_APP_ID || '7d833f08030d4926a9f8693377e64ba8';
export const client = AgoraRTC.createClient({ mode: 'rtc', codec: 'vp8' });
