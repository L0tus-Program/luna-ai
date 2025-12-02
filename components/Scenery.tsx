import React from 'react';
import { clsx } from 'clsx';

interface SceneryProps {
  volume: number; // 0-100
  isConnected: boolean;
}

export const Scenery: React.FC<SceneryProps> = ({ volume, isConnected }) => {
  // Calculate lighting intensity based on voice volume
  const lightIntensity = isConnected ? 0.3 + (volume / 100) : 0.1;
  
  // Helper to generate random windows for buildings
  const renderWindows = (count: number) => {
    return [...Array(count)].map((_, i) => (
      <div 
        key={i}
        className="absolute w-1 h-1 bg-yellow-200/60 rounded-sm animate-window-blink"
        style={{
          left: Math.random() * 80 + 10 + '%',
          top: Math.random() * 80 + 10 + '%',
          animationDelay: Math.random() * 10 + 's',
          animationDuration: Math.random() * 5 + 3 + 's'
        }}
      />
    ));
  };

  return (
    <div className="absolute inset-0 w-full h-full overflow-hidden pointer-events-none select-none z-0">
      {/* --- ROOM STRUCTURE --- */}
      
      {/* Back Wall Gradient */}
      <div className="absolute inset-0 bg-gradient-to-b from-slate-900 via-[#1a1625] to-[#0f0e17]"></div>

      {/* Grid Floor (Holographic) */}
      <div className="absolute bottom-0 w-full h-[40%] opacity-30 perspective-grid">
         <div className="w-full h-full bg-[linear-gradient(to_bottom,transparent_0%,#a855f7_100%)] opacity-20"></div>
      </div>

      {/* --- WINDOW TO CYBER CITY --- */}
      <div className="absolute top-[10%] left-1/2 -translate-x-1/2 w-[80%] md:w-[60%] h-[50%] bg-slate-950/80 rounded-t-full md:rounded-lg border-4 border-slate-800 shadow-[0_0_50px_rgba(0,0,0,0.8)_inset] overflow-hidden">
        {/* Sky */}
        <div className="absolute inset-0 bg-gradient-to-b from-[#0f172a] to-[#312e81] opacity-60"></div>
        
        {/* Stars / Particles */}
        <div className="stars-container absolute inset-0">
           {[...Array(20)].map((_, i) => (
             <div 
               key={i}
               className="absolute bg-white rounded-full animate-twinkle"
               style={{
                 width: Math.random() * 2 + 1 + 'px',
                 height: Math.random() * 2 + 1 + 'px',
                 top: Math.random() * 100 + '%',
                 left: Math.random() * 100 + '%',
                 animationDelay: Math.random() * 5 + 's',
                 opacity: Math.random()
               }}
             />
           ))}
        </div>

        {/* Shooting Stars */}
        <div className="absolute top-0 right-0 w-full h-full overflow-hidden">
            <div className="absolute top-[-10%] right-[-10%] w-[100px] h-[2px] bg-gradient-to-l from-transparent via-white to-transparent rotate-[-45deg] animate-shooting-star opacity-0"></div>
             <div className="absolute top-[20%] right-[-20%] w-[70px] h-[1px] bg-gradient-to-l from-transparent via-cyan-200 to-transparent rotate-[-45deg] animate-shooting-star opacity-0" style={{ animationDelay: '7s', animationDuration: '12s' }}></div>
        </div>

        {/* Distant City Silhouettes (CSS Shapes) */}
        <div className="absolute bottom-0 w-full flex items-end justify-center opacity-90 gap-1 text-[0px]">
           <div className="relative w-8 h-24 bg-indigo-950/80 border-t border-white/10">
              {renderWindows(3)}
           </div>
           <div className="relative w-12 h-16 bg-indigo-900/80 border-t border-white/10">
              {renderWindows(2)}
           </div>
           <div className="relative w-6 h-32 bg-indigo-950/90 border-t border-white/10">
              {renderWindows(5)}
           </div>
           <div className="relative w-16 h-20 bg-indigo-900/80 border-t border-white/10">
              {renderWindows(4)}
           </div>
           <div className="relative w-10 h-28 bg-indigo-950/80 border-t border-white/10">
              {renderWindows(3)}
           </div>
        </div>

        {/* Moon / Neon Sun */}
        <div className={clsx(
          "absolute top-10 right-10 w-16 h-16 rounded-full blur-[2px] transition-all duration-1000",
          isConnected ? "bg-pink-500 shadow-[0_0_40px_#ec4899]" : "bg-indigo-400 shadow-[0_0_20px_#818cf8]"
        )}></div>

        {/* Window Frame Highlights */}
        <div className="absolute inset-0 border-[1px] border-white/5 pointer-events-none"></div>
      </div>

      {/* --- AMBIENT LIGHTING (Volumetric) --- */}
      {/* Pink Neon Glow (Reacts to Voice) */}
      <div 
        className="absolute top-[20%] left-1/2 -translate-x-1/2 w-[60%] h-[60%] bg-pink-600/20 blur-[100px] rounded-full transition-all duration-75"
        style={{ opacity: lightIntensity }}
      />
      
      {/* Blue Ambient Glow (Constant) */}
      <div className="absolute bottom-0 left-0 w-full h-[50%] bg-purple-900/10 blur-[80px]"></div>

      {/* --- FLOATING CODE SYMBOLS --- */}
      <div className="absolute inset-0 overflow-hidden">
        {['{ }', '</>', ';', 'function', 'const', 'return', 'if', 'while'].map((sym, i) => (
          <div 
            key={i}
            className="absolute text-pink-500/10 font-mono text-sm md:text-xl font-bold animate-float-up"
            style={{
              left: Math.random() * 90 + 5 + '%',
              bottom: '-20px',
              animationDuration: (Math.random() * 10 + 10) + 's',
              animationDelay: (Math.random() * 5) + 's'
            }}
          >
            {sym}
          </div>
        ))}
      </div>

      <style>{`
        .perspective-grid {
          background-image: 
            linear-gradient(to right, rgba(168, 85, 247, 0.1) 1px, transparent 1px),
            linear-gradient(to bottom, rgba(168, 85, 247, 0.1) 1px, transparent 1px);
          background-size: 40px 40px;
          transform: perspective(500px) rotateX(60deg);
          transform-origin: bottom center;
        }
        @keyframes twinkle {
          0%, 100% { opacity: 0.2; }
          50% { opacity: 1; }
        }
        .animate-twinkle {
          animation: twinkle 3s infinite ease-in-out;
        }
        @keyframes float-up {
          0% { transform: translateY(0) rotate(0deg); opacity: 0; }
          20% { opacity: 0.1; }
          80% { opacity: 0.1; }
          100% { transform: translateY(-100vh) rotate(20deg); opacity: 0; }
        }
        .animate-float-up {
          animation: float-up 15s linear infinite;
        }
        @keyframes window-blink {
          0%, 90%, 100% { opacity: 0; }
          95% { opacity: 1; }
        }
        .animate-window-blink {
          animation-name: window-blink;
          animation-iteration-count: infinite;
        }
        @keyframes shooting-star {
          0% { transform: translateX(0) translateY(0); opacity: 1; width: 0; }
          10% { width: 100px; }
          20% { transform: translateX(-300px) translateY(300px); opacity: 0; width: 0; }
          100% { transform: translateX(-300px) translateY(300px); opacity: 0; }
        }
        .animate-shooting-star {
          animation: shooting-star 10s infinite ease-out;
        }
      `}</style>
    </div>
  );
};
