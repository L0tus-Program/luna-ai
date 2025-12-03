import React from 'react';
import { X, Mic, MessageSquare, Timer, CheckSquare, Globe, Image as ImageIcon, Sparkles, HelpCircle, VolumeX, Monitor, FileText, Palette } from 'lucide-react';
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
          "Botão Stop (Quadrado): Interrompe a fala dela imediatamente."
        ]
      },
      {
        icon: <Globe className="text-blue-400" />,
        title: "Busca na Web (Smart Agent)",
        desc: "Não há comandos especiais. Se você perguntar algo que a Luna não sabe, ela usará automaticamente o agente de pesquisa para encontrar a resposta no Google para você."
      },
      {
        icon: <Palette className="text-orange-400" />,
        title: "Artista (Geração de Imagem)",
        desc: "Peça para a Luna desenhar algo! Ex: 'Desenhe um gato no espaço'. Ela usará o modelo Imagen para criar a arte para você e mostrar no chat."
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
        desc: "A Luna decide sozinha quando você quer ajuda com tarefas.",
        bullets: [
          "Fale naturalmente: 'Tenho que ir ao médico', 'Lembre de comprar pão'.",
          "Ela adicionará à lista na aba 'Foco' automaticamente."
        ]
      },
      {
        icon: <FileText className="text-cyan-400" />,
        title: "Notas & Reuniões",
        desc: "Na aba 'Notas', use a Luna como escriba:",
        bullets: [
          "Botão Monitor: Compartilhe o áudio do sistema (Desktop) para ela ouvir vídeos/reuniões.",
          "Botão Escriba (Mic Rosa): Ela para de falar e começa a transcrever/resumir o que ouve em tópicos."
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
          "Stop Button (Square): Immediately silences her."
        ]
      },
      {
        icon: <Globe className="text-blue-400" />,
        title: "Web Search (Smart Agent)",
        desc: "No special commands needed. If you ask something Luna doesn't know, she will automatically use the research agent to find the answer on Google."
      },
      {
        icon: <Palette className="text-orange-400" />,
        title: "Artist (Image Gen)",
        desc: "Ask Luna to draw something! Ex: 'Draw a cat in space'. She uses the Imagen model to create art for you and show it in the chat."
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
        desc: "Luna autonomously decides when you need task help.",
        bullets: [
          "Speak naturally: 'I need to go to the doctor', 'Remind me to buy bread'.",
          "She will automatically add it to the list in the 'Focus' tab."
        ]
      },
      {
        icon: <FileText className="text-cyan-400" />,
        title: "Notes & Meetings",
        desc: "In the 'Notes' tab, use Luna as a scribe:",
        bullets: [
          "Monitor Button: Share system audio (Desktop) so she can hear videos/meetings.",
          "Scribe Button (Pink Mic): She stops speaking and starts transcribing/summarizing inputs into bullet points."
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