import React from 'react';
import { X, Save, Mic, MicOff, RefreshCw } from 'lucide-react';
import { Language, InputMode } from '../types';
import { clsx } from 'clsx';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  systemInstruction: string;
  onSave: (newInstruction: string) => void;
  language: Language;
  onToggleLanguage: () => void;
  inputMode: InputMode;
  setInputMode: (mode: InputMode) => void;
  noiseThreshold: number;
  setNoiseThreshold: (val: number) => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  systemInstruction,
  onSave,
  language,
  onToggleLanguage,
  inputMode,
  setInputMode,
  noiseThreshold,
  setNoiseThreshold
}) => {
  const [localInstruction, setLocalInstruction] = React.useState(systemInstruction);

  React.useEffect(() => {
    setLocalInstruction(systemInstruction);
  }, [systemInstruction, isOpen]);

  if (!isOpen) return null;

  // Translations
  const t = language === 'pt' ? {
    title: "Configurações e Personalidade",
    activeLang: "Idioma Ativo",
    audioHeader: "Áudio e Interação",
    inputMode: "Modo de Entrada",
    auto: "Auto (VAD)",
    ptt: "Push-to-Talk",
    autoDesc: "Luna ouve automaticamente. Use o slider abaixo para ignorar ruídos.",
    pttDesc: "Luna SÓ ouve enquanto você segura o botão. Melhor para pensar sem interrupções.",
    micGate: "Sensibilidade do Mic",
    micDesc: "Aumente se ela estiver respondendo ao teclado ou ruídos.",
    personalityHeader: "Personalidade",
    sysInstr: "Instrução do Sistema",
    tip: "Dica: Você pode mudar o nome dela, papel ou jeito de falar aqui.",
    cancel: "Cancelar",
    save: "Salvar Alterações",
    placeholder: "Defina quem é a Luna..."
  } : {
    title: "Settings & Personality",
    activeLang: "Active Language",
    audioHeader: "Audio & Interaction",
    inputMode: "Input Mode",
    auto: "Auto (VAD)",
    ptt: "Push-to-Talk",
    autoDesc: "Luna listens automatically. Use the slider below to ignore background noise.",
    pttDesc: "Luna ONLY listens while you hold the mic button. Best for thinking without interruptions.",
    micGate: "Mic Sensitivity Gate",
    micDesc: "Increase this if she replies to keyboard typing or background noise.",
    personalityHeader: "Personality",
    sysInstr: "System Instruction",
    tip: "Tip: You can change her name, role, or how she speaks here.",
    cancel: "Cancel",
    save: "Save Changes",
    placeholder: "Define who Luna is..."
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
      <div className="bg-slate-900 border border-slate-700 w-full max-w-lg rounded-2xl shadow-2xl flex flex-col max-h-[90vh]">
        
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-slate-800">
          <h2 className="text-xl font-display font-bold text-white flex items-center gap-2">
            {t.title}
          </h2>
          <button 
            onClick={onClose}
            className="p-2 hover:bg-slate-800 rounded-full text-slate-400 hover:text-white transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 flex-1 overflow-y-auto space-y-6">
          
          {/* General Info & Language */}
          <div className="flex items-center justify-between bg-slate-800/50 p-3 rounded-lg border border-slate-700/50">
               <span className="text-sm text-slate-300 font-medium">{t.activeLang}</span>
               <button 
                 onClick={onToggleLanguage}
                 className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-700 hover:bg-slate-600 border border-slate-600 hover:border-slate-500 transition-all group"
               >
                 <span className="text-xs font-bold text-pink-400 uppercase tracking-wider group-hover:text-pink-300">
                   {language === 'en' ? 'English' : 'Português'}
                 </span>
                 <RefreshCw size={12} className="text-slate-400 group-hover:rotate-180 transition-transform duration-500" />
               </button>
          </div>

          {/* Audio Settings */}
          <div className="space-y-4 pt-2 border-t border-slate-800/50">
             <h3 className="text-sm font-bold text-white uppercase tracking-wider opacity-80">{t.audioHeader}</h3>
             
             {/* Input Mode */}
             <div className="space-y-2">
               <label className="text-sm text-slate-300">{t.inputMode}</label>
               <div className="grid grid-cols-2 gap-2">
                 <button
                   onClick={() => setInputMode('voice-activity')}
                   className={clsx(
                     "px-3 py-2 rounded-lg text-sm font-medium border transition-all",
                     inputMode === 'voice-activity' 
                       ? "bg-pink-600 border-pink-500 text-white" 
                       : "bg-slate-800 border-slate-700 text-slate-400 hover:bg-slate-700"
                   )}
                 >
                   {t.auto}
                 </button>
                 <button
                   onClick={() => setInputMode('push-to-talk')}
                   className={clsx(
                     "px-3 py-2 rounded-lg text-sm font-medium border transition-all",
                     inputMode === 'push-to-talk' 
                       ? "bg-pink-600 border-pink-500 text-white" 
                       : "bg-slate-800 border-slate-700 text-slate-400 hover:bg-slate-700"
                   )}
                 >
                   {t.ptt}
                 </button>
               </div>
               <p className="text-[11px] text-slate-500 leading-relaxed">
                  {inputMode === 'voice-activity' 
                    ? t.autoDesc 
                    : t.pttDesc}
               </p>
             </div>

             {/* Noise Threshold */}
             {inputMode === 'voice-activity' && (
                 <div className="space-y-3 bg-slate-800/30 p-3 rounded-lg border border-slate-700/30">
                   <div className="flex justify-between text-sm text-slate-300">
                      <span>{t.micGate}</span>
                      <span className="font-mono text-pink-400">{noiseThreshold}%</span>
                   </div>
                   <input 
                      type="range" 
                      min="1" 
                      max="30" 
                      step="1"
                      value={noiseThreshold}
                      onChange={(e) => setNoiseThreshold(parseInt(e.target.value))}
                      className="w-full accent-pink-500 h-1.5 bg-slate-700 rounded-lg appearance-none cursor-pointer"
                   />
                   <p className="text-[10px] text-slate-400">
                     {t.micDesc}
                   </p>
                 </div>
             )}
          </div>

          {/* Personality Settings */}
          <div className="space-y-3 pt-4 border-t border-slate-800/50">
            <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-white uppercase tracking-wider opacity-80">{t.personalityHeader}</h3>
                <span className="text-[10px] text-slate-500 uppercase tracking-wide">{t.sysInstr}</span>
            </div>
            
            <textarea
              value={localInstruction}
              onChange={(e) => setLocalInstruction(e.target.value)}
              className="w-full h-48 bg-slate-950 text-slate-200 text-sm p-4 rounded-xl border border-slate-700 focus:border-pink-500 focus:ring-1 focus:ring-pink-500 outline-none resize-none font-mono leading-relaxed"
              spellCheck={false}
              placeholder={t.placeholder}
            />
            <p className="text-[11px] text-slate-500">
                {t.tip}
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-800 flex justify-end gap-3 bg-slate-900/50 rounded-b-2xl">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm text-slate-400 hover:text-white transition-colors"
          >
            {t.cancel}
          </button>
          <button
            onClick={() => {
              onSave(localInstruction);
              onClose();
            }}
            className="flex items-center gap-2 px-6 py-2 bg-pink-600 hover:bg-pink-500 text-white text-sm font-semibold rounded-lg transition-all shadow-lg shadow-pink-900/20 active:scale-95"
          >
            <Save size={16} />
            {t.save}
          </button>
        </div>
      </div>
    </div>
  );
};