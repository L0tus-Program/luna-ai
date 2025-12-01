export enum ConnectionState {
  DISCONNECTED = 'DISCONNECTED',
  CONNECTING = 'CONNECTING',
  CONNECTED = 'CONNECTED',
  ERROR = 'ERROR'
}

export interface WebSource {
  uri: string;
  title: string;
}

export interface GroundingChunk {
  web?: WebSource;
}

export interface GroundingMetadata {
  webSearchQueries: string[];
  groundingChunks: GroundingChunk[];
}

export interface Message {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: number;
  image?: string; // Base64 image string
  groundingMetadata?: GroundingMetadata;
  hidden?: boolean; // If true, not rendered in UI but sent to LLM context
}

export interface Note {
  id: string;
  text: string;
  timestamp: number;
}

export interface AudioVisualizerState {
  volume: number; // 0 to 100
  isActive: boolean;
}

export type Language = 'en' | 'pt';

export type InputMode = 'voice-activity' | 'push-to-talk';

export interface Task {
  id: string;
  text: string;
  completed: boolean;
}

export type TimerMode = 'focus' | 'shortBreak' | 'longBreak';