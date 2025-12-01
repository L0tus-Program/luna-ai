import React from 'react';
import { Play, Pause, RotateCcw, Check, Trash, Plus, CheckCircle2, VolumeX, Volume2 } from 'lucide-react';
import { Task, Language, TimerMode } from '../types';
import { clsx } from 'clsx';

interface FocusPanelProps {
  language: Language;
  // Timer Props (Lifted)
  timerMode: TimerMode;
  timeLeft: number;
  isTimerActive: boolean;
  onStart: (mode: TimerMode) => void;
  onStop: () => void;
  onReset: () => void;
  onSwitchMode: (mode: TimerMode) => void;
  deepFocusMode: boolean;
  setDeepFocusMode: (val: boolean) => void;
  // Tasks Prop Drilling
  tasks: Task[];
  onAddTask: (text: string) => void;
  onToggleTask: (id: string) => void;
  onDeleteTask: (id: string) => void;
}

export const FocusPanel: React.FC<FocusPanelProps> = ({ 
  language,
  timerMode,
  timeLeft,
  isTimerActive,
  onStart,
  onStop,
  onReset,
  onSwitchMode,
  deepFocusMode,
  setDeepFocusMode,
  tasks,
  onAddTask,
  onToggleTask,
  onDeleteTask
}) => {
  const [newTaskText, setNewTaskText] = React.useState('');
  
  const toggleTimer = () => {
    if (!isTimerActive) {
      onStart(timerMode);
    } else {
      onStop();
    }
  };

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  // Task Handlers
  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskText.trim()) return;
    onAddTask(newTaskText);
    setNewTaskText('');
  };

  // Translations
  const t = language === 'pt' ? {
    focus: "Foco",
    shortBreak: "Pausa Curta",
    longBreak: "Pausa Longa",
    start: "Iniciar",
    pause: "Pausar",
    tasks: "Tarefas",
    placeholder: "Adicionar nova tarefa...",
    deepFocus: "Deep Focus (Silenciar Luna)",
  } : {
    focus: "Focus",
    shortBreak: "Short Break",
    longBreak: "Long Break",
    start: "Start",
    pause: "Pause",
    tasks: "Tasks",
    placeholder: "Add new task...",
    deepFocus: "Deep Focus (Mute Luna)",
  };

  return (
    <div className="flex flex-col h-full bg-slate-900/50 overflow-hidden">
      {/* Timer Section - Fixed Height */}
      <div className="flex-none p-6 flex flex-col items-center border-b border-slate-700/50 bg-gradient-to-b from-slate-800/20 to-transparent">
        
        {/* Mode Switcher */}
        <div className="flex bg-slate-800 rounded-lg p-1 mb-6">
          {(['focus', 'shortBreak', 'longBreak'] as TimerMode[]).map((m) => (
            <button
              key={m}
              onClick={() => onSwitchMode(m)}
              className={clsx(
                "px-3 py-1.5 text-xs font-medium rounded-md transition-all",
                timerMode === m 
                  ? "bg-pink-600 text-white shadow-lg" 
                  : "text-slate-400 hover:text-slate-200"
              )}
            >
              {t[m as keyof typeof t]}
            </button>
          ))}
        </div>

        {/* Timer Display */}
        <div className="text-7xl font-mono font-bold text-white mb-8 tracking-wider drop-shadow-lg tabular-nums">
          {formatTime(timeLeft)}
        </div>

        {/* Controls */}
        <div className="flex items-center gap-4 mb-6">
          <button
            onClick={toggleTimer}
            className={clsx(
              "flex items-center gap-2 px-8 py-3 rounded-xl font-bold text-lg transition-all shadow-xl active:scale-95",
              isTimerActive 
                ? "bg-slate-700 text-white hover:bg-slate-600 border border-slate-600"
                : "bg-pink-500 text-white hover:bg-pink-400 border border-pink-400"
            )}
          >
            {isTimerActive ? <Pause size={20} fill="currentColor" /> : <Play size={20} fill="currentColor" />}
            {isTimerActive ? t.pause : t.start}
          </button>
          
          <button
            onClick={onReset}
            className="p-3 rounded-xl bg-slate-800 text-slate-400 hover:bg-slate-700 hover:text-white transition-colors border border-slate-700"
            title="Reset"
          >
            <RotateCcw size={20} />
          </button>
        </div>

        {/* Deep Focus Toggle */}
        <label className="flex items-center gap-2 text-xs text-slate-400 cursor-pointer group select-none">
          <input 
            type="checkbox" 
            checked={deepFocusMode}
            onChange={(e) => setDeepFocusMode(e.target.checked)}
            className="hidden" 
          />
          <div className={clsx(
            "w-4 h-4 rounded border flex items-center justify-center transition-colors",
            deepFocusMode ? "bg-pink-500 border-pink-500" : "border-slate-600 bg-slate-800 group-hover:border-slate-500"
          )}>
            {deepFocusMode && <Check size={10} className="text-white" />}
          </div>
          <span className={clsx("transition-colors", deepFocusMode ? "text-pink-400" : "group-hover:text-slate-300")}>
             {deepFocusMode ? <VolumeX size={12} className="inline mr-1"/> : <Volume2 size={12} className="inline mr-1"/>}
             {t.deepFocus}
          </span>
        </label>
      </div>

      {/* Task List Header (Fixed) */}
      <div className="flex-none px-4 pt-4 pb-2 bg-slate-900/30">
        <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider flex items-center gap-2 mb-3">
            <CheckCircle2 size={16} /> {t.tasks}
            <span className="text-[10px] bg-slate-800 px-2 py-0.5 rounded-full">
              {tasks.filter(t => t.completed).length}/{tasks.length}
            </span>
        </h3>

        <form onSubmit={handleAddTask} className="relative">
          <input
            type="text"
            value={newTaskText}
            onChange={(e) => setNewTaskText(e.target.value)}
            placeholder={t.placeholder}
            className="w-full bg-slate-800/50 text-white text-sm rounded-lg py-3 pl-4 pr-10 border border-slate-700 focus:border-pink-500 focus:outline-none placeholder-slate-500 transition-colors"
          />
          <button 
            type="submit"
            disabled={!newTaskText.trim()}
            className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 bg-slate-700 text-white rounded-md hover:bg-pink-500 disabled:opacity-0 disabled:pointer-events-none transition-all"
          >
            <Plus size={16} />
          </button>
        </form>
      </div>

      {/* Task List Items (Scrollable) */}
      <div className="flex-1 overflow-y-auto min-h-0 px-4 pb-4 pt-2 custom-scrollbar">
        <div className="space-y-2">
          {tasks.map(task => (
            <div 
              key={task.id} 
              className={clsx(
                "group flex items-center gap-3 p-3 rounded-lg border transition-all",
                task.completed 
                  ? "bg-slate-900/30 border-slate-800 opacity-60" 
                  : "bg-slate-800/40 border-slate-700/50 hover:bg-slate-800"
              )}
            >
              <button 
                onClick={() => onToggleTask(task.id)}
                className={clsx(
                  "min-w-[20px] h-5 rounded-full border flex items-center justify-center transition-colors",
                  task.completed 
                    ? "bg-emerald-500/20 border-emerald-500 text-emerald-500" 
                    : "border-slate-500 text-transparent hover:border-pink-400"
                )}
              >
                <Check size={12} />
              </button>
              
              <span className={clsx(
                "flex-1 text-sm truncate",
                task.completed ? "text-slate-500 line-through" : "text-slate-200"
              )}>
                {task.text}
              </span>

              <button 
                onClick={() => onDeleteTask(task.id)}
                className="opacity-0 group-hover:opacity-100 p-1.5 text-slate-500 hover:text-red-400 hover:bg-red-500/10 rounded-md transition-all"
              >
                <Trash size={14} />
              </button>
            </div>
          ))}
          {tasks.length === 0 && (
            <div className="text-center py-8 text-slate-600 text-xs italic">
               No tasks yet. Let's get to work!
            </div>
          )}
        </div>
      </div>
    </div>
  );
};