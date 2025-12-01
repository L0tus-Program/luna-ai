import React, { useState, useRef, useEffect } from 'react';
import { Mic, MicOff, Send, MessageSquare, Settings, Languages, Hand, Square, Image as ImageIcon, X, UploadCloud, Timer, MessagesSquare, Loader2, Trash2, FileText } from 'lucide-react';
import { ConnectionState, Message, Language, InputMode, Task, TimerMode, Note } from '../types';
import { clsx } from 'clsx';
import { ChatMessage } from './ChatMessage';
import { FocusPanel } from './FocusPanel';
import { NotesPanel } from './NotesPanel';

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
  isProcessing?: boolean; 
  onClearHistory: () => void;
  // Focus Panel Props
  timerMode: TimerMode;
  timeLeft: number;
  isTimerActive: boolean;
  onTimerStart: (mode: TimerMode) => void;
  onTimerStop: () => void;
  onTimerReset: () => void;
  onTimerSwitchMode: (mode: TimerMode) => void;
  deepFocusMode: boolean;
  setDeepFocusMode: (val: boolean) => void;
  // Tasks Props
  tasks: Task[];
  onAddTask: (text: string) => void;
  onToggleTask: (id: string) => void;
  onDeleteTask: (id: string) => void;
  // Notes Props
  notes: Note[];
  isNoteTaking: boolean;
  onToggleNoteTaking: () => void;
  onToggleDesktopAudio: () => void;
  onDeleteNote: (id: string) => void;
  isDesktopActive: boolean;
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
  isAiSpeaking,
  isProcessing = false,
  onClearHistory,
  timerMode,
  timeLeft,
  isTimerActive,
  onTimerStart,
  onTimerStop,
  onTimerReset,
  onTimerSwitchMode,
  deepFocusMode,
  setDeepFocusMode,
  tasks,
  onAddTask,
  onToggleTask,
  onDeleteTask,
  notes,
  isNoteTaking,
  onToggleNoteTaking,
  onToggleDesktopAudio,
  onDeleteNote,
  isDesktopActive
}) => {
  const [activeTab, setActiveTab] = useState<'chat' | 'focus' | 'notes'>('chat');
  const [inputText, setInputText] = useState('');
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isHolding, setIsHolding] = useState(false);

  // Auto-scroll chat
  useEffect(() => {
    if (activeTab === 'chat') {
      chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, selectedImage, activeTab]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if ((inputText.trim() || selectedImage) && !isProcessing) {
      onSendText(inputText, selectedImage || undefined);
      setInputText('');
      setSelectedImage(null);
    }
  };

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
    if (file) handleImageFile(file);
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    const items = e.clipboardData.items;
    for (let i = 0; i < items.length; i++) {
      if (items[i].type.indexOf('image') !== -1) {
        const file = items[i].getAsFile();
        if (file) {
          handleImageFile(file);
          e.preventDefault(); 
        }
      }
    }
  };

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
    if (file) handleImageFile(file);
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
    chatTitle: "Luna",
    startCall: "Iniciar Chamada",
    stopCall: "Parar",
    holdSpeak: "Segure",
    listening: "Ouvindo",
    placeholder: isProcessing ? "Luna está pensando..." : "Digite ou cole uma imagem...",
    introTitle: "Olá! Eu sou a Luna.",
    introSubtitle: "Fale comigo em português!",
    stopAudio: "Silenciar",
    imageTip: "Imagem anexada",
    dropHere: "Solte a imagem aqui!",
    tabChat: "Chat",
    tabFocus: "Foco",
    tabNotes: "Notas",
    clearChat: "Limpar Conversa"
  } : {
    chatTitle: "Luna",
    startCall: "Start Call",
    stopCall: "Stop",
    holdSpeak: "Hold",
    listening: "Listening",
    placeholder: isProcessing ? "Luna is thinking..." : "Type or paste an image...",
    introTitle: "Hi! I am Luna.",
    introSubtitle: "Talk to me in English!",
    stopAudio: "Silence",
    imageTip: "Image attached",
    dropHere: "Drop image here!",
    tabChat: "Chat",
    tabFocus: "Focus",
    tabNotes: "Notes",
    clearChat: "Clear Chat"
  };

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
            "flex flex-col w-full bg-slate-900/80 backdrop-blur-xl md:rounded-l-2xl shadow-2xl overflow-hidden relative transition-all border-l border-t border-b border-slate-700/50 h-full",
            isDragging && "border-pink-500 shadow-pink-500/20"
        )}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
    >
      
      {isDragging && (
          <div className="absolute inset-0 z-50 bg-slate-900/90 flex flex-col items-center justify-center pointer-events-none animate-fade-in border-2 border-dashed border-pink-500 m-2 rounded-xl">
             <UploadCloud size={48} className="text-pink-500 mb-4 animate-bounce" />
             <h3 className="text-xl font-bold text-white">{t.dropHere}</h3>
          </div>
      )}

      {/* Header */}
      <div className="flex-none p-3 border-b border-slate-700/50 flex flex-col gap-3 bg-slate-900/50">
        
        <div className="flex items-center justify-between">
            <h2 className="font-display font-bold text-lg text-pink-400 flex items-center gap-2">
               <MessageSquare size={18} /> {t.chatTitle}
            </h2>
            
            <div className="flex items-center gap-1">
                 <button
                    type="button"
                    onClick={onClearHistory}
                    title={t.clearChat}
                    className="p-2 text-slate-400 hover:text-red-400 hover:bg-slate-800 rounded-full transition-colors"
                >
                    <Trash2 size={18} />
                </button>
                <div className="w-px h-4 bg-slate-700 mx-1"></div>
                <button
                    onClick={onToggleLanguage}
                    className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-full transition-colors flex items-center gap-1 text-xs font-bold"
                >
                    <Languages size={16} />
                    {language.toUpperCase()}
                </button>
                <button
                    onClick={onOpenSettings}
                    className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-full transition-colors"
                >
                    <Settings size={18} />
                </button>
            </div>
        </div>

        <div className="flex gap-2">
            <button
            onMouseDown={handleMouseDown}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseUp}
            onClick={handleMainButtonClick}
            disabled={isConnecting}
            className={clsx(
                "flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-sm font-semibold transition-all shadow-lg select-none",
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

            <button 
                onClick={onStopAudio}
                className={clsx(
                    "px-3 rounded-lg border transition-all flex items-center justify-center",
                    isAiSpeaking 
                        ? "bg-amber-500/20 text-amber-400 border-amber-500/50 hover:bg-amber-500/30" 
                        : "bg-slate-800 text-slate-500 border-slate-700 opacity-50 cursor-not-allowed"
                )}
                disabled={!isAiSpeaking}
                title={t.stopAudio}
            >
                <Square size={16} fill="currentColor" />
            </button>
        </div>

        {/* Tab Switcher */}
        <div className="flex p-1 bg-slate-800 rounded-lg">
            <button
                onClick={() => setActiveTab('chat')}
                className={clsx(
                    "flex-1 py-1.5 text-xs font-medium rounded-md flex items-center justify-center gap-2 transition-all",
                    activeTab === 'chat' 
                        ? "bg-slate-700 text-white shadow" 
                        : "text-slate-400 hover:text-slate-200"
                )}
            >
                <MessagesSquare size={14} /> {t.tabChat}
            </button>
            <button
                onClick={() => setActiveTab('focus')}
                className={clsx(
                    "flex-1 py-1.5 text-xs font-medium rounded-md flex items-center justify-center gap-2 transition-all",
                    activeTab === 'focus' 
                        ? "bg-pink-600/80 text-white shadow" 
                        : "text-slate-400 hover:text-slate-200"
                )}
            >
                <Timer size={14} /> {t.tabFocus}
            </button>
            <button
                onClick={() => setActiveTab('notes')}
                className={clsx(
                    "flex-1 py-1.5 text-xs font-medium rounded-md flex items-center justify-center gap-2 transition-all",
                    activeTab === 'notes' 
                        ? "bg-blue-600/80 text-white shadow" 
                        : "text-slate-400 hover:text-slate-200"
                )}
            >
                <FileText size={14} /> {t.tabNotes}
            </button>
        </div>
      </div>

      {/* Content Area */}
      {activeTab === 'chat' ? (
        <>
          <div className="flex-1 overflow-y-auto min-h-0 p-4 space-y-4 custom-scrollbar bg-black/20">
            {messages.filter(m => !m.hidden).length === 0 && (
                <div className="h-full flex flex-col items-center justify-center text-slate-500 text-sm text-center p-4">
                    <p>{t.introTitle}</p>
                    <p className="mt-2 text-xs opacity-70">
                       {t.introSubtitle}
                    </p>
                </div>
            )}
            {messages.filter(m => !m.hidden).map((msg) => (
              <ChatMessage 
                key={msg.id} 
                message={msg} 
                translations={{ you: "User", luna: "Luna" }} // Fallback if explicit translations needed here
              />
            ))}
            <div ref={chatEndRef} />
          </div>

          {selectedImage && (
            <div className="flex-none px-4 pb-2 bg-slate-900/50 border-t border-slate-700/50 flex items-center gap-3 animate-fade-in">
               <div className="relative group mt-2">
                  <img src={selectedImage} alt="Preview" className="h-16 w-16 object-cover rounded-lg border border-slate-600" />
                  <button 
                    onClick={clearImage}
                    className="absolute -top-1 -right-1 bg-red-500 text-white rounded-full p-0.5 shadow-md hover:bg-red-600 transition-colors"
                  >
                    <X size={12} />
                  </button>
               </div>
               <span className="text-xs text-slate-400 italic mt-2">{t.imageTip}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="flex-none p-4 border-t border-slate-700/50 bg-slate-900/50">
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
                 disabled={isProcessing}
                 className={clsx(
                     "p-3 rounded-xl transition-colors",
                     selectedImage 
                       ? "bg-purple-500/20 text-purple-400 hover:bg-purple-500/30 border border-purple-500/30" 
                       : "bg-slate-800 text-slate-400 hover:bg-slate-700 hover:text-white border border-slate-700",
                     isProcessing && "opacity-50 cursor-not-allowed"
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
                  disabled={isProcessing}
                  className="w-full bg-slate-800 text-white placeholder-slate-500 rounded-xl py-3 pl-4 pr-12 focus:outline-none focus:ring-2 focus:ring-pink-500/50 transition-all border border-slate-700 hover:border-slate-600 disabled:opacity-50 disabled:cursor-not-allowed disabled:bg-slate-800/50"
                />
                <button
                  type="submit"
                  disabled={(!inputText.trim() && !selectedImage) || isProcessing}
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-2 bg-pink-500 text-white rounded-lg hover:bg-pink-600 disabled:opacity-50 disabled:hover:bg-pink-500 transition-colors"
                >
                  {isProcessing ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
                </button>
              </div>
            </div>
          </form>
        </>
      ) : activeTab === 'focus' ? (
        <FocusPanel 
          language={language}
          timerMode={timerMode}
          timeLeft={timeLeft}
          isTimerActive={isTimerActive}
          onStart={onTimerStart}
          onStop={onTimerStop}
          onReset={onTimerReset}
          onSwitchMode={onTimerSwitchMode}
          deepFocusMode={deepFocusMode}
          setDeepFocusMode={setDeepFocusMode}
          tasks={tasks}
          onAddTask={onAddTask}
          onToggleTask={onToggleTask}
          onDeleteTask={onDeleteTask}
        />
      ) : (
        /* Notes Tab */
        <NotesPanel 
            language={language}
            notes={notes}
            isNoteTaking={isNoteTaking}
            onToggleNoteTaking={onToggleNoteTaking}
            onToggleDesktopAudio={onToggleDesktopAudio}
            onDeleteNote={onDeleteNote}
            isDesktopActive={isDesktopActive}
        />
      )}

    </div>
  );
}