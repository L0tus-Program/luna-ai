import React, { useState, useCallback, useEffect, useRef } from 'react';
import { useLuna } from './hooks/useLuna';
import { Avatar } from './components/Avatar';
import { Scenery } from './components/Scenery'; // Import Scenery
import { ControlPanel } from './components/ControlPanel';
import { SettingsModal } from './components/SettingsModal';
import { HelpModal } from './components/HelpModal';
import { Sparkles, HelpCircle, GripVertical } from 'lucide-react';

export default function App() {
  const { 
    connectionState, 
    messages, 
    volume, 
    isAiSpeaking, 
    language,
    systemInstruction,
    inputMode,
    noiseThreshold,
    connectLive, 
    disconnectLive, 
    sendTextMessage,
    stopAudio,
    toggleLanguage,
    setSystemInstruction,
    setInputMode,
    setNoiseThreshold,
    setIsPushingToTalk,
    triggerResponse,
    tasks,
    manualAddTask,
    manualToggleTask,
    manualDeleteTask,
    // Timer Logic
    timerMode,
    timeLeft,
    isTimerActive,
    deepFocusMode,
    setDeepFocusMode,
    handleStartTimer,
    handleStopTimer,
    handleResetTimer,
    handleSwitchMode,
    // Processing State
    isProcessing,
    clearHistory,
    // Notes Logic
    notes,
    isNoteTaking,
    toggleNoteTaking,
    toggleDesktopAudio,
    desktopStream,
    manualDeleteNote
  } = useLuna();

  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isHelpOpen, setIsHelpOpen] = useState(false);

  // --- RESIZE LOGIC (Horizontal Sidebar) ---
  const [sidebarWidth, setSidebarWidth] = useState(450);
  const [isResizing, setIsResizing] = useState(false);
  const sidebarRef = useRef<HTMLDivElement>(null);

  const startResizing = useCallback((e: React.MouseEvent) => {
    setIsResizing(true);
    e.preventDefault(); // Prevent text selection
  }, []);

  const stopResizing = useCallback(() => {
    setIsResizing(false);
  }, []);

  const resize = useCallback((e: MouseEvent) => {
    if (isResizing) {
      // Calculate new width based on mouse position from the right edge of the screen
      const newWidth = window.innerWidth - e.clientX;
      // Clamp values (min 350px, max 800px)
      if (newWidth > 350 && newWidth < 800) {
        setSidebarWidth(newWidth);
      }
    }
  }, [isResizing]);

  useEffect(() => {
    window.addEventListener('mousemove', resize);
    window.addEventListener('mouseup', stopResizing);
    return () => {
      window.removeEventListener('mousemove', resize);
      window.removeEventListener('mouseup', stopResizing);
    };
  }, [resize, stopResizing]);

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col md:flex-row overflow-hidden relative selection:bg-pink-500/30">
      
      {/* 
          SCENERY BACKGROUND 
          Placed here with Z-index 0 to sit behind the Avatar but above the base background 
      */}
      <Scenery volume={volume} isConnected={connectionState === 'CONNECTED'} />

      {/* Background Decor (Fallback / Atmosphere) */}
      <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none opacity-50">
         <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-slate-900/0 via-slate-950/50 to-black/80" />
      </div>

      {/* Main Content Area - Avatar */}
      <main className="relative z-10 flex-1 flex flex-col items-center justify-center p-6 lg:p-12 min-h-[50vh] transition-all duration-100">
        
        {/* Branding */}
        <div className="absolute top-6 left-6 flex items-center gap-2">
            <div className="w-8 h-8 bg-gradient-to-br from-pink-500 to-purple-600 rounded-lg flex items-center justify-center shadow-lg shadow-purple-500/20">
               <Sparkles size={16} className="text-white" />
            </div>
            <h1 className="font-display font-bold text-xl tracking-tight text-white drop-shadow-md">
                Luna <span className="text-pink-500">Live</span>
            </h1>
        </div>

        {/* Avatar Component */}
        <div className="w-full max-w-2xl aspect-square max-h-[60vh] flex items-center justify-center">
             <Avatar 
                volume={volume} 
                isSpeaking={isAiSpeaking} 
                isConnected={connectionState === 'CONNECTED'} 
                isProcessing={isProcessing}
             />
        </div>
      </main>

      {/* Sidebar Container */}
      <aside 
        ref={sidebarRef}
        style={{ width: `${sidebarWidth}px` }}
        className="relative z-20 h-screen bg-slate-950/60 md:bg-transparent backdrop-blur-sm md:backdrop-blur-none flex flex-col border-l border-white/5 shadow-2xl transition-all duration-75 ease-out"
      >
        {/* Drag Handle (Left side of sidebar) */}
        <div
            onMouseDown={startResizing}
            className="hidden md:flex absolute left-0 top-0 bottom-0 w-1.5 cursor-ew-resize items-center justify-center hover:bg-pink-500/50 transition-colors z-50 group"
        >
            <div className="h-8 w-1 rounded-full bg-slate-700 group-hover:bg-white transition-colors" />
        </div>

        {/* Content Container */}
        <div className="h-full w-full flex flex-col p-4 md:p-0 md:pl-2">
            <ControlPanel 
              connectionState={connectionState}
              onConnect={connectLive}
              onDisconnect={disconnectLive}
              onSendText={sendTextMessage}
              messages={messages}
              language={language}
              onToggleLanguage={toggleLanguage}
              onOpenSettings={() => setIsSettingsOpen(true)}
              inputMode={inputMode}
              setIsPushingToTalk={setIsPushingToTalk}
              onStopAudio={stopAudio}
              isAiSpeaking={isAiSpeaking}
              isProcessing={isProcessing}
              onClearHistory={clearHistory}
              // Focus Panel Props
              timerMode={timerMode}
              timeLeft={timeLeft}
              isTimerActive={isTimerActive}
              onTimerStart={handleStartTimer}
              onTimerStop={handleStopTimer}
              onTimerReset={handleResetTimer}
              onTimerSwitchMode={handleSwitchMode}
              deepFocusMode={deepFocusMode}
              setDeepFocusMode={setDeepFocusMode}
              // Task Props
              tasks={tasks}
              onAddTask={manualAddTask}
              onToggleTask={manualToggleTask}
              onDeleteTask={manualDeleteTask}
              // Notes Props
              notes={notes}
              isNoteTaking={isNoteTaking}
              onToggleNoteTaking={toggleNoteTaking}
              onToggleDesktopAudio={toggleDesktopAudio}
              onDeleteNote={manualDeleteNote}
              isDesktopActive={!!desktopStream}
            />
        </div>
      </aside>

      {/* Floating Help Button - Moved to Left */}
      <button
        onClick={() => setIsHelpOpen(true)}
        className="fixed bottom-6 left-6 z-40 p-3 bg-gradient-to-br from-slate-800 to-slate-900 border border-slate-700 rounded-full shadow-2xl text-slate-400 hover:text-white hover:scale-110 transition-all hover:border-pink-500/50 group"
        title="Help & Documentation"
      >
        <HelpCircle size={24} className="group-hover:animate-pulse" />
      </button>

      {/* Modals */}
      <SettingsModal 
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        systemInstruction={systemInstruction}
        onSave={setSystemInstruction}
        language={language}
        onToggleLanguage={toggleLanguage}
        inputMode={inputMode}
        setInputMode={setInputMode}
        noiseThreshold={noiseThreshold}
        setNoiseThreshold={setNoiseThreshold}
      />

      <HelpModal 
        isOpen={isHelpOpen}
        onClose={() => setIsHelpOpen(false)}
        language={language}
      />
    </div>
  );
}