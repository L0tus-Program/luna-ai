import React from 'react';
import { Monitor, Mic, StopCircle, Trash, FileText } from 'lucide-react';
import { Note, Language } from '../types';
import { clsx } from 'clsx';
import ReactMarkdown from 'react-markdown';

interface NotesPanelProps {
  language: Language;
  notes: Note[];
  isNoteTaking: boolean;
  onToggleNoteTaking: () => void;
  onToggleDesktopAudio: () => void;
  onDeleteNote: (id: string) => void;
  isDesktopActive: boolean;
}

export const NotesPanel: React.FC<NotesPanelProps> = ({
  language,
  notes,
  isNoteTaking,
  onToggleNoteTaking,
  onToggleDesktopAudio,
  onDeleteNote,
  isDesktopActive
}) => {
  const t = language === 'pt' ? {
    title: "Notas Inteligentes",
    startScribe: "Iniciar Escriba",
    stopScribe: "Parar e Salvar",
    shareSystem: "Ouvir Desktop",
    systemActive: "Ouvindo Sistema...",
    empty: "Nenhuma nota registrada.",
    desc: "Ative o 'Escriba' para a Luna ouvir sua reunião ou vídeo e gerar anotações automaticamente.",
    note: "Nota"
  } : {
    title: "Smart Notes",
    startScribe: "Start Scribe",
    stopScribe: "Stop & Save",
    shareSystem: "Share Desktop Audio",
    systemActive: "Listening to System...",
    empty: "No notes recorded.",
    desc: "Activate 'Scribe' to let Luna listen to your meeting or video and auto-generate notes.",
    note: "Note"
  };

  return (
    <div className="flex flex-col h-full bg-slate-900/50 overflow-hidden">
      {/* Controls Header */}
      <div className="flex-none p-4 border-b border-slate-700/50 bg-slate-900/30 space-y-3">
        <h3 className="text-sm font-bold text-slate-300 uppercase tracking-wider flex items-center gap-2">
            <FileText size={16} className="text-pink-400"/> {t.title}
        </h3>
        
        <p className="text-xs text-slate-500 leading-snug">
           {t.desc}
        </p>

        <div className="flex gap-2">
            {/* Desktop Audio Toggle */}
            <button
                onClick={onToggleDesktopAudio}
                className={clsx(
                    "flex-1 flex items-center justify-center gap-2 py-2 rounded-lg text-xs font-bold transition-all border",
                    isDesktopActive 
                        ? "bg-blue-600/20 text-blue-400 border-blue-500/50 animate-pulse" 
                        : "bg-slate-800 text-slate-400 border-slate-700 hover:bg-slate-700 hover:text-white"
                )}
            >
                <Monitor size={14} />
                {isDesktopActive ? t.systemActive : t.shareSystem}
            </button>
            
            {/* Scribe Toggle */}
            <button
                onClick={onToggleNoteTaking}
                className={clsx(
                    "flex-1 flex items-center justify-center gap-2 py-2 rounded-lg text-xs font-bold transition-all border shadow-lg",
                    isNoteTaking 
                        ? "bg-red-500 text-white border-red-400 hover:bg-red-600" 
                        : "bg-pink-600 text-white border-pink-500 hover:bg-pink-500"
                )}
            >
                {isNoteTaking ? <StopCircle size={14} /> : <Mic size={14} />}
                {isNoteTaking ? t.stopScribe : t.startScribe}
            </button>
        </div>
      </div>

      {/* Notes List */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar">
         {notes.length === 0 && (
             <div className="text-center py-10 text-slate-600 text-sm italic">
                 {t.empty}
             </div>
         )}
         
         {notes.map((note) => (
             <div key={note.id} className="bg-slate-800/80 border border-slate-700/50 rounded-xl p-4 shadow-sm group">
                <div className="flex justify-between items-start mb-4 border-b border-slate-700/50 pb-2">
                    <span className="text-[10px] text-slate-500 font-mono">
                        {new Date(note.timestamp).toLocaleString()}
                    </span>
                    <button 
                        onClick={() => onDeleteNote(note.id)}
                        className="text-slate-500 hover:text-red-400 transition-colors opacity-0 group-hover:opacity-100"
                    >
                        <Trash size={12} />
                    </button>
                </div>
                
                {/* Markdown Content */}
                <div className="markdown-content text-sm text-slate-300 leading-relaxed">
                   <ReactMarkdown
                     components={{
                        h1: ({node, ...props}) => <h1 className="text-lg font-bold text-pink-400 mb-2 mt-4 first:mt-0" {...props} />,
                        h2: ({node, ...props}) => <h2 className="text-md font-bold text-purple-300 mb-2 mt-3" {...props} />,
                        ul: ({node, ...props}) => <ul className="list-disc list-inside space-y-1 ml-1 mb-3 text-slate-400" {...props} />,
                        ol: ({node, ...props}) => <ol className="list-decimal list-inside space-y-1 ml-1 mb-3 text-slate-400" {...props} />,
                        li: ({node, ...props}) => <li className="pl-1" {...props} />,
                        p: ({node, ...props}) => <p className="mb-2 last:mb-0" {...props} />,
                        strong: ({node, ...props}) => <strong className="text-white font-semibold" {...props} />,
                     }}
                   >
                     {note.text || "Generating..."}
                   </ReactMarkdown>
                </div>
             </div>
         ))}
      </div>
    </div>
  );
};