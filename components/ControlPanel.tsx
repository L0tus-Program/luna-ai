import React, { useState, useRef, useEffect } from 'react';
import { Mic, MicOff, Send, MessageSquare, Settings, Languages } from 'lucide-react';
import { ConnectionState, Message, Language } from '../types';
import { clsx } from 'clsx';

interface ControlPanelProps {
  connectionState: ConnectionState;
  onConnect: () => void;
  onDisconnect: () => void;
  onSendText: (text: string) => void;
  messages: Message[];
  language: Language;
  onToggleLanguage: () => void;
  onOpenSettings: () => void;
}

export const ControlPanel: React.FC<ControlPanelProps> = ({ 
  connectionState, 
  onConnect, 
  onDisconnect, 
  onSendText,
  messages,
  language,
  onToggleLanguage,
  onOpenSettings
}) => {
  const [inputText, setInputText] = useState('');
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Auto-scroll chat
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (inputText.trim()) {
      onSendText(inputText);
      setInputText('');
    }
  };

  const isConnected = connectionState === ConnectionState.CONNECTED;
  const isConnecting = connectionState === ConnectionState.CONNECTING;

  return (
    <div className="flex flex-col h-full max-h-[600px] w-full max-w-md bg-slate-900/80 backdrop-blur-xl border border-slate-700/50 rounded-2xl shadow-2xl overflow-hidden">
      
      {/* Header */}
      <div className="p-3 border-b border-slate-700/50 flex flex-col gap-3 bg-slate-900/50">
        
        {/* Top Row: Title + Settings */}
        <div className="flex items-center justify-between">
            <h2 className="font-display font-bold text-lg text-pink-400 flex items-center gap-2">
            <MessageSquare size={18} /> Chat with Luna
            </h2>
            
            <div className="flex items-center gap-1">
                <button
                    onClick={onToggleLanguage}
                    title="Switch Language"
                    className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-full transition-colors flex items-center gap-1 text-xs font-bold"
                >
                    <Languages size={16} />
                    {language.toUpperCase()}
                </button>
                <button
                    onClick={onOpenSettings}
                    title="Settings"
                    className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-full transition-colors"
                >
                    <Settings size={18} />
                </button>
            </div>
        </div>

        {/* Connection Toggle */}
        <button
          onClick={isConnected ? onDisconnect : onConnect}
          disabled={isConnecting}
          className={clsx(
            "w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-sm font-semibold transition-all shadow-lg",
            isConnected 
              ? "bg-red-500/20 text-red-400 hover:bg-red-500/30 border border-red-500/50"
              : "bg-emerald-500/20 text-emerald-400 hover:bg-emerald-500/30 border border-emerald-500/50",
            isConnecting && "opacity-50 cursor-not-allowed"
          )}
        >
          {isConnected ? <Mic size={16} /> : <MicOff size={16} />}
          {isConnected ? "Live Voice On (Click to Stop)" : "Start Voice Call"}
        </button>
      </div>

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.length === 0 && (
            <div className="h-full flex flex-col items-center justify-center text-slate-500 text-sm text-center p-4">
                <p>Olá! Eu sou a Luna.</p>
                <p className="mt-2 text-xs opacity-70">
                   {language === 'pt' ? 'Fale comigo em português!' : 'Talk to me in English!'}
                </p>
            </div>
        )}
        {messages.map((msg) => (
          <div 
            key={msg.id} 
            className={clsx(
              "flex flex-col max-w-[85%]",
              msg.role === 'user' ? "self-end items-end" : "self-start items-start"
            )}
          >
            <div className={clsx(
              "px-4 py-2 rounded-2xl text-sm leading-relaxed",
              msg.role === 'user' 
                ? "bg-purple-600 text-white rounded-br-none"
                : "bg-slate-700 text-slate-200 rounded-bl-none"
            )}>
              {msg.text}
            </div>
            <span className="text-[10px] text-slate-500 mt-1 px-1">
               {msg.role === 'user' ? 'You' : 'Luna'}
            </span>
          </div>
        ))}
        <div ref={chatEndRef} />
      </div>

      {/* Input Area */}
      <form onSubmit={handleSubmit} className="p-4 border-t border-slate-700/50 bg-slate-900/50">
        <div className="relative">
          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder={language === 'pt' ? "Digite uma mensagem..." : "Type a message..."}
            className="w-full bg-slate-800 text-white placeholder-slate-500 rounded-xl py-3 pl-4 pr-12 focus:outline-none focus:ring-2 focus:ring-pink-500/50 transition-all border border-slate-700 hover:border-slate-600"
          />
          <button
            type="submit"
            disabled={!inputText.trim()}
            className="absolute right-2 top-1/2 -translate-y-1/2 p-2 bg-pink-500 text-white rounded-lg hover:bg-pink-600 disabled:opacity-50 disabled:hover:bg-pink-500 transition-colors"
          >
            <Send size={16} />
          </button>
        </div>
      </form>
    </div>
  );
};
