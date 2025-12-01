import React from 'react';
import { X, Save, RotateCcw } from 'lucide-react';
import { Language } from '../types';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  systemInstruction: string;
  onSave: (newInstruction: string) => void;
  language: Language;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  systemInstruction,
  onSave,
  language
}) => {
  const [localInstruction, setLocalInstruction] = React.useState(systemInstruction);

  React.useEffect(() => {
    setLocalInstruction(systemInstruction);
  }, [systemInstruction, isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
      <div className="bg-slate-900 border border-slate-700 w-full max-w-lg rounded-2xl shadow-2xl flex flex-col max-h-[90vh]">
        
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-slate-800">
          <h2 className="text-xl font-display font-bold text-white flex items-center gap-2">
            Settings & Personality
          </h2>
          <button 
            onClick={onClose}
            className="p-2 hover:bg-slate-800 rounded-full text-slate-400 hover:text-white transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 flex-1 overflow-y-auto">
          <div className="space-y-4">
            
            <div className="flex items-center justify-between bg-slate-800/50 p-3 rounded-lg border border-slate-700/50">
               <span className="text-sm text-slate-300">Current Language</span>
               <span className="text-xs font-bold px-2 py-1 rounded bg-slate-700 text-pink-400 uppercase tracking-wider">
                 {language === 'en' ? 'English' : 'Português'}
               </span>
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-300 mb-2">
                System Instruction (Personality)
              </label>
              <p className="text-xs text-slate-500 mb-3">
                Edit how Luna behaves. She will adhere to these instructions during the chat.
              </p>
              <textarea
                value={localInstruction}
                onChange={(e) => setLocalInstruction(e.target.value)}
                className="w-full h-64 bg-slate-950 text-slate-200 text-sm p-4 rounded-xl border border-slate-700 focus:border-pink-500 focus:ring-1 focus:ring-pink-500 outline-none resize-none font-mono leading-relaxed"
                spellCheck={false}
              />
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-800 flex justify-end gap-3 bg-slate-900/50 rounded-b-2xl">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm text-slate-400 hover:text-white transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={() => {
              onSave(localInstruction);
              onClose();
            }}
            className="flex items-center gap-2 px-6 py-2 bg-pink-600 hover:bg-pink-500 text-white text-sm font-semibold rounded-lg transition-all shadow-lg shadow-pink-900/20"
          >
            <Save size={16} />
            Save Changes
          </button>
        </div>
      </div>
    </div>
  );
};
