import React, { useState, useRef, useEffect } from 'react';
import { Mic, MicOff, Send, MessageSquare, Settings, Languages, Hand, Square, Image as ImageIcon, X, UploadCloud } from 'lucide-react';
import { ConnectionState, Message, Language, InputMode } from '../types';
import { clsx } from 'clsx';
import { ChatMessage } from './ChatMessage';

interface ControlPanelProps {
  connectionState: ConnectionState;
  onConnect: () => void;
  onDisconnect: () => void;
  onSendText: (text: string, imageBase64?: string) => void;
  messages: Message[];
  language: Language;
  onToggleLanguage: () => void;
  onOpenSettings: () => void;
  inputMode: InputMode;
  setIsPushingToTalk: (val: boolean) => void;
  onStopAudio: () => void;
  isAiSpeaking: boolean;
}

export const ControlPanel: React.FC<ControlPanelProps> = ({ 
  connectionState, 
  onConnect, 
  onDisconnect, 
  onSendText,
  messages,
  language,
  onToggleLanguage,
  onOpenSettings,
  inputMode,
  setIsPushingToTalk,
  onStopAudio,
  isAiSpeaking
}) => {
  const [inputText, setInputText] = useState('');
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isHolding, setIsHolding] = useState(false);

  // Auto-scroll chat
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, selectedImage]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (inputText.trim() || selectedImage) {
      onSendText(inputText, selectedImage || undefined);
      setInputText('');
      setSelectedImage(null);
    }
  };

  // Helper to process file reading
  const handleImageFile = (file: File) => {
    if (!file.type.startsWith('image/')) return;
    
    const reader = new FileReader();
    reader.onloadend = () => {
      setSelectedImage(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleImageFile(file);
    }
  };

  // Paste Handler (Ctrl+V)
  const handlePaste = (e: React.ClipboardEvent) => {
    const items = e.clipboardData.items;
    for (let i = 0; i < items.length; i++) {
      if (items[i].type.indexOf('image') !== -1) {
        const file = items[i].getAsFile();
        if (file) {
          handleImageFile(file);
          e.preventDefault(); // Prevent pasting the binary string text if any
        }
      }
    }
  };

  // Drag and Drop Handlers
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      handleImageFile(file);
    }
  };

  const triggerFileInput = () => {
    fileInputRef.current?.click();
  };

  const clearImage = () => {
    setSelectedImage(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const isConnected = connectionState === ConnectionState.CONNECTED;
  const isConnecting = connectionState === ConnectionState.CONNECTING;

  // Translations
  const t = language === 'pt' ? {
    chatTitle: "Conversar com Luna",
    startCall: "Iniciar Chamada",
    stopCall: "Parar Chamada",
    holdSpeak: "Segure p/ Falar",
    listening: "Ouvindo...",
    modeLabel: "Modo:",
    autoMode: "Detecção Auto",
    pttMode: "Push-to-Talk",
    you: "Você",
    luna: "Luna",
    placeholder: "Digite ou cole uma imagem...",
    introTitle: "Olá! Eu sou a Luna.",
    introSubtitle: "Fale comigo em português!",
    disconnect: "Desconectar",
    stopAudio: "Silenciar",
    imageTip: "Imagem anexada",
    dropHere: "Solte a imagem aqui!"
  } : {
    chatTitle: "Chat with Luna",
    startCall: "Start Voice Call",
    stopCall: "Stop Live Voice",
    holdSpeak: "Hold to Speak",
    listening: "Listening...",
    modeLabel: "Mode:",
    autoMode: "Auto Detection",
    pttMode: "Push-to-Talk",
    you: "You",
    luna: "Luna",
    placeholder: "Type or paste an image...",
    introTitle: "Hi! I am Luna.",
    introSubtitle: "Talk to me in English!",
    disconnect: "Disconnect",
    stopAudio: "Silence",
    imageTip: "Image attached",
    dropHere: "Drop image here!"
  };

  // Handler for PTT
  const handleMouseDown = () => {
    if (isConnected && inputMode === 'push-to-talk') {
        setIsPushingToTalk(true);
        setIsHolding(true);
    }
  };

  const handleMouseUp = () => {
    if (isConnected && inputMode === 'push-to-talk') {
        setIsPushingToTalk(false);
        setIsHolding(false);
    }
  };

  const handleMainButtonClick = () => {
      if (!isConnected) {
          onConnect();
      } else if (inputMode === 'voice-activity') {
          onDisconnect();
      }
  };

  return (
    <div 
        className={clsx(
            "flex flex-col h-full max-h-[600px] w-full max-w-md bg-slate-900/80 backdrop-blur-xl border rounded-2xl shadow-2xl overflow-hidden relative transition-all",
            isDragging ? "border-pink-500 scale-[1.02] shadow-pink-500/20" : "border-slate-700/50"
        )}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
    >
      
      {/* Drag Overlay */}
      {isDragging && (
          <div className="absolute inset-0 z-50 bg-slate-900/90 flex flex-col items-center justify-center pointer-events-none animate-fade-in border-2 border-dashed border-pink-500 m-2 rounded-xl">
             <UploadCloud size={48} className="text-pink-500 mb-4 animate-bounce" />
             <h3 className="text-xl font-bold text-white">{t.dropHere}</h3>
          </div>
      )}

      {/* Header */}
      <div className="p-3 border-b border-slate-700/50 flex flex-col gap-3 bg-slate-900/50">
        
        {/* Top Row: Title + Settings */}
        <div className="flex items-center justify-between">
            <h2 className="font-display font-bold text-lg text-pink-400 flex items-center gap-2">
            <MessageSquare size={18} /> {t.chatTitle}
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

        {/* Connection / PTT Toggle / Stop Audio */}
        <div className="flex gap-2">
            {/* Main Action Button */}
            <button
            onMouseDown={handleMouseDown}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseUp}
            onClick={handleMainButtonClick}
            disabled={isConnecting}
            className={clsx(
                "flex-1 flex items-center justify-center gap-2 px-3 py-3 rounded-xl text-sm font-semibold transition-all shadow-lg select-none",
                !isConnected && "bg-emerald-500/20 text-emerald-400 hover:bg-emerald-500/30 border border-emerald-500/50",
                isConnected && inputMode === 'voice-activity' && "bg-red-500/20 text-red-400 hover:bg-red-500/30 border border-red-500/50",
                isConnected && inputMode === 'push-to-talk' && isHolding && "bg-pink-500 text-white border border-pink-400 scale-[0.98]",
                isConnected && inputMode === 'push-to-talk' && !isHolding && "bg-slate-700 text-slate-300 border border-slate-600 hover:bg-slate-600",
                isConnecting && "opacity-50 cursor-not-allowed"
            )}
            >
            {!isConnected ? (
                <> <Mic size={16} /> {t.startCall} </>
            ) : inputMode === 'voice-activity' ? (
                <> <MicOff size={16} /> {t.stopCall} </>
            ) : (
                <> <Hand size={16} /> {isHolding ? t.listening : t.holdSpeak} </>
            )}
            </button>

            {/* Stop Audio Button */}
            <button 
                onClick={onStopAudio}
                className={clsx(
                    "px-3 rounded-xl border transition-all flex items-center justify-center",
                    isAiSpeaking 
                        ? "bg-amber-500/20 text-amber-400 border-amber-500/50 hover:bg-amber-500/30" 
                        : "bg-slate-800 text-slate-500 border-slate-700 opacity-50 cursor-not-allowed"
                )}
                disabled={!isAiSpeaking}
                title={t.stopAudio}
            >
                <Square size={16} fill="currentColor" />
            </button>

            {isConnected && inputMode === 'push-to-talk' && (
                <button 
                    onClick={onDisconnect}
                    className="px-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 hover:bg-red-500/20"
                    title={t.disconnect}
                >
                    <MicOff size={16} />
                </button>
            )}
        </div>
        
        <div className="text-[10px] text-center text-slate-500">
             {t.modeLabel} <span className="text-slate-400 font-semibold">{inputMode === 'voice-activity' ? t.autoMode : t.pttMode}</span>
        </div>
      </div>

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.length === 0 && (
            <div className="h-full flex flex-col items-center justify-center text-slate-500 text-sm text-center p-4">
                <p>{t.introTitle}</p>
                <p className="mt-2 text-xs opacity-70">
                   {t.introSubtitle}
                </p>
            </div>
        )}
        {messages.map((msg) => (
          <ChatMessage 
            key={msg.id} 
            message={msg} 
            translations={{ you: t.you, luna: t.luna }}
          />
        ))}
        <div ref={chatEndRef} />
      </div>

      {/* Image Preview Area */}
      {selectedImage && (
        <div className="px-4 pb-2 bg-slate-900/50 border-t border-slate-700/50 flex items-center gap-3 animate-fade-in">
           <div className="relative group">
              <img src={selectedImage} alt="Preview" className="h-16 w-16 object-cover rounded-lg border border-slate-600" />
              <button 
                onClick={clearImage}
                className="absolute -top-1 -right-1 bg-red-500 text-white rounded-full p-0.5 shadow-md hover:bg-red-600 transition-colors"
              >
                <X size={12} />
              </button>
           </div>
           <span className="text-xs text-slate-400 italic">{t.imageTip}</span>
        </div>
      )}

      {/* Input Area */}
      <form onSubmit={handleSubmit} className="p-4 border-t border-slate-700/50 bg-slate-900/50">
        <div className="flex gap-2 items-center">
          <input 
            type="file" 
            accept="image/*" 
            ref={fileInputRef} 
            className="hidden" 
            onChange={handleFileSelect}
          />
          
          <button
             type="button"
             onClick={triggerFileInput}
             className={clsx(
                 "p-3 rounded-xl transition-colors",
                 selectedImage 
                   ? "bg-purple-500/20 text-purple-400 hover:bg-purple-500/30 border border-purple-500/30" 
                   : "bg-slate-800 text-slate-400 hover:bg-slate-700 hover:text-white border border-slate-700"
             )}
             title="Send Image"
          >
             <ImageIcon size={18} />
          </button>

          <div className="relative flex-1">
            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              onPaste={handlePaste}
              placeholder={t.placeholder}
              className="w-full bg-slate-800 text-white placeholder-slate-500 rounded-xl py-3 pl-4 pr-12 focus:outline-none focus:ring-2 focus:ring-pink-500/50 transition-all border border-slate-700 hover:border-slate-600"
            />
            <button
              type="submit"
              disabled={!inputText.trim() && !selectedImage}
              className="absolute right-2 top-1/2 -translate-y-1/2 p-2 bg-pink-500 text-white rounded-lg hover:bg-pink-600 disabled:opacity-50 disabled:hover:bg-pink-500 transition-colors"
            >
              <Send size={16} />
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};