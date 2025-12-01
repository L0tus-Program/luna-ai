export enum ConnectionState {
  DISCONNECTED = 'DISCONNECTED',
  CONNECTING = 'CONNECTING',
  CONNECTED = 'CONNECTED',
  ERROR = 'ERROR'
}

export interface Message {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: number;
  image?: string; // Base64 image string
}

export interface AudioVisualizerState {
  volume: number; // 0 to 100
  isActive: boolean;
}

export type Language = 'en' | 'pt';

export type InputMode = 'voice-activity' | 'push-to-talk';