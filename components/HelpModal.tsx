
import React from 'react';
import { X, Mic, MessageSquare, Timer, CheckSquare, Globe, Image as ImageIcon, Sparkles, HelpCircle, VolumeX } from 'lucide-react';
import { Language } from '../types';
import { clsx } from 'clsx';

interface HelpModalProps {
  isOpen: boolean;
  onClose: () => void;
  language: Language;
}

export const HelpModal: React.FC<HelpModalProps> = ({ isOpen, onClose, language }) => {
  if (!isOpen) return null;

  const t = language === 'pt' ? {
    title: "Guia de Funcionalidades da Luna",
    subtitle: "Aprenda como interagir e tirar o máximo proveito da sua companheira virtual.",
    close: "Fechar",
    sections: [
      {
        icon: <MessageSquare className="text-pink-400" />,
        title: "Chat & Idioma",
        desc: "A Luna lembra do contexto da conversa. Você pode:",
        bullets: [
          "Trocar o idioma (PT/EN) clicando no botão de linguagem no topo.",
          "Alterar a personalidade dela no menu de Configurações (Engrenagem)."
        ]
      },
      {
        icon: <Mic className="text-purple-400" />,
        title: "Controles de Voz",
        desc: "Além de conversar, você tem controle total:",
        bullets: [
          "Auto (VAD): Ela ouve automaticamente.",
          "Push-to-Talk (PTT): Segure para falar.",
          "Botão Stop (Quadrado): Interrompe a fala dela imediatamente se ela estiver falando muito."
        ]
      },
      {
        icon: <Globe className="text-blue-400" />,
        title: "Busca na Web (Google Grounding)",
        desc: "A Luna tem acesso à internet em tempo real. Pergunte sobre notícias, documentação de código ou fatos recentes e ela pesquisará no Google para você."
      },
      {
        icon: <ImageIcon className="text-emerald-400" />,
        title: "Visão Computacional",
        desc: "Você pode enviar imagens (colar com Ctrl+V, arrastar ou upload). A Luna consegue ver o que você mandou, analisar erros de código em prints ou apenas comentar sobre uma foto."
      },
      {
        icon: <Timer className="text-amber-400" />,
        title: "Modo Foco (Pomodoro)",
        desc: "Na aba 'Foco', você encontra um timer. A Luna respeita seu tempo:",
        bullets: [
          "Ao iniciar/terminar, ela te dá incentivo.",
          "Use a opção 'Deep Focus' para silenciá-la completamente durante o trabalho."
        ]
      },
      {
        icon: <CheckSquare className="text-rose-400" />,
        title: "Lista de Tarefas Inteligente",
        desc: "Você pode gerenciar tarefas manualmente ou por voz! Tente dizer:",
        bullets: [
          "'Luna, adiciona comprar café na minha lista.'",
          "'Marcar a tarefa de debug como feita.'",
          "'O que eu tenho pra fazer hoje?'"
        ]
      }
    ]
  } : {
    title: "Luna Feature Guide",
    subtitle: "Learn how to interact and get the most out of your virtual companion.",
    close: "Close",
    sections: [
      {
        icon: <MessageSquare className="text-pink-400" />,
        title: "Chat & Language",
        desc: "Luna remembers conversation context. You can:",
        bullets: [
          "Switch language (PT/EN) using the toggle at the top.",
          "Customize her personality in the Settings menu (Gear icon)."
        ]
      },
      {
        icon: <Mic className="text-purple-400" />,
        title: "Voice Controls",
        desc: "Besides talking, you have full control:",
        bullets: [
          "Auto (VAD): She listens automatically.",
          "Push-to-Talk (PTT): Hold to speak.",
          "Stop Button (Square): Immediately silences her if she is talking too much."
        ]
      },
      {
        icon: <Globe className="text-blue-400" />,
        title: "Web Search (Google Grounding)",
        desc: "Luna has real-time internet access. Ask about news, code documentation, or recent facts, and she will Google it for you."
      },
      {
        icon: <ImageIcon className="text-emerald-400" />,
        title: "Computer Vision",
        desc: "You can send images (Ctrl+V, drag & drop, or upload). Luna can see what you sent, analyze code errors in screenshots, or just comment on a photo."
      },
      {
        icon: <Timer className="text-amber-400" />,
        title: "Focus Mode (Pomodoro)",
        desc: "In the 'Focus' tab, you'll find a timer. Luna respects your time:",
        bullets: [
          "She gives you encouragement when starting/finishing.",
          "Use the 'Deep Focus' option to mute her completely during work."
        ]
      },
      {
        icon: <CheckSquare className="text-rose-400" />,
        title: "Smart Task List",
        desc: "You can manage tasks manually or by voice! Try saying:",
        bullets: [
          "'Luna, add buy coffee to my list.'",
          "'Mark the debug task as done.'",
          "'What do I have to do today?'"
        ]
      }
    ]
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fade-in">
      <div className="bg-slate-900 border border-slate-700 w-full max-w-2xl rounded-2xl shadow-2xl flex flex-col max-h-[85vh]">
        
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-slate-800 bg-slate-900/50 rounded-t-2xl">
          <div>
            <h2 className="text-2xl font-display font-bold text-white flex items-center gap-2">
               <Sparkles className="text-pink-500" size={24} />
               {t.title}
            </h2>
            <p className="text-slate-400 text-sm mt-1">{t.subtitle}</p>
          </div>
          <button 
            onClick={onClose}
            className="p-2 hover:bg-slate-800 rounded-full text-slate-400 hover:text-white transition-colors"
          >
            <X size={24} />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6 grid grid-cols-1 md:grid-cols-2 gap-4">
           {t.sections.map((section, idx) => (
             <div key={idx} className="bg-slate-800/40 border border-slate-700/50 p-4 rounded-xl hover:bg-slate-800/60 transition-colors">
                <div className="flex items-center gap-3 mb-3">
                   <div className="p-2 bg-slate-900 rounded-lg shadow-sm border border-slate-700/50">
                     {React.cloneElement(section.icon as React.ReactElement<any>, { size: 20 })}
                   </div>
                   <h3 className="font-bold text-slate-200">{section.title}</h3>
                </div>
                <p className="text-sm text-slate-400 leading-relaxed mb-2">
                  {section.desc}
                </p>
                {section.bullets && (
                  <ul className="list-disc list-inside text-xs text-slate-500 space-y-1 ml-1">
                    {section.bullets.map((b, i) => (
                      <li key={i}>{b}</li>
                    ))}
                  </ul>
                )}
             </div>
           ))}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-800 bg-slate-900/50 rounded-b-2xl flex justify-end">
          <button
            onClick={onClose}
            className="px-6 py-2 bg-slate-800 hover:bg-slate-700 text-white font-medium rounded-lg transition-colors border border-slate-700"
          >
            {t.close}
          </button>
        </div>
      </div>
    </div>
  );
};
