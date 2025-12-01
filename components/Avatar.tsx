import React, { useEffect, useState, useMemo } from 'react';
import { clsx } from 'clsx';

interface AvatarProps {
  volume: number; // 0-100 (approx)
  isSpeaking: boolean;
  isConnected: boolean;
  isProcessing?: boolean; // New prop for thinking state
}

export const Avatar: React.FC<AvatarProps> = ({ volume, isSpeaking, isConnected, isProcessing }) => {
  const [blink, setBlink] = useState(false);
  
  // Blink logic: random intervals between 2s and 6s
  useEffect(() => {
    let timeout: ReturnType<typeof setTimeout>;
    const triggerBlink = () => {
      setBlink(true);
      setTimeout(() => setBlink(false), 150); // Blink duration
      const nextBlink = Math.random() * 4000 + 2000;
      timeout = setTimeout(triggerBlink, nextBlink);
    };
    timeout = setTimeout(triggerBlink, 3000);
    return () => clearTimeout(timeout);
  }, []);

  // Mouth Shape Logic
  // Anime mouths usually snap between frames rather than morph smoothly
  const getMouthPath = () => {
    // Thresholds for mouth openness
    if (!isSpeaking || volume < 5) {
      // Neutral / Small smile
      return "M 95,135 Q 100,138 105,135";
    } 
    if (volume < 20) {
      // Small open
      return "M 95,135 Q 100,145 105,135";
    }
    if (volume < 40) {
      // Medium open
      return "M 92,133 Q 100,155 108,133"; 
    }
    // Wide open (Shouting/Loud)
    return "M 90,130 Q 100,165 110,130";
  };

  // Head bobbing (breathing) + Bounce when loud
  const bounceY = isSpeaking ? Math.min(volume / 5, 5) : 0;

  return (
    <div className="relative w-full h-full flex items-center justify-center">
      {/* Background Aura / Glow */}
      <div 
        className={clsx(
          "absolute w-[450px] h-[450px] rounded-full blur-3xl transition-all duration-500",
          isConnected ? "bg-pink-500/20" : "bg-slate-700/20"
        )}
        style={{
            transform: `scale(${1 + volume/150})`,
            opacity: 0.3 + (volume/200)
        }}
      />

      {/* Thinking Bubble Indicator */}
      {isProcessing && (
        <div className="absolute top-[5%] right-[15%] z-50 animate-bounce-slight">
           <div className="relative bg-white text-slate-900 rounded-2xl p-3 shadow-lg border-2 border-slate-200">
              <div className="flex gap-1">
                 <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce [animation-delay:-0.3s]"></div>
                 <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce [animation-delay:-0.15s]"></div>
                 <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce"></div>
              </div>
              {/* Little triangles for bubble tail */}
              <div className="absolute -bottom-2 left-2 w-3 h-3 bg-white border-r-2 border-b-2 border-slate-200 transform rotate-45"></div>
              <div className="absolute -bottom-5 left-0 w-2 h-2 bg-white rounded-full border border-slate-200"></div>
           </div>
        </div>
      )}

      {/* SVG Character */}
      <div className="relative z-10 w-[300px] md:w-[400px] h-[300px] md:h-[400px] filter drop-shadow-2xl">
        <svg 
          viewBox="0 0 200 200" 
          className="w-full h-full overflow-visible"
        >
          {/* Group for Head Animation (Bobbing + Bounce) */}
          <g className="animate-breathing" style={{ transform: `translateY(${-bounceY}px)` }}>
            
            {/* --- BACK HAIR --- */}
            <path 
              d="M 50,60 C 20,80 10,160 30,190 C 50,210 150,210 170,190 C 190,160 180,80 150,60" 
              fill="#2D1B4E" /* Dark Purple */
              stroke="#1A0F2E"
              strokeWidth="2"
            />
            
            {/* --- NECK --- */}
            <path d="M 90,140 L 90,170 L 110,170 L 110,140 Z" fill="#FFE0BD" />

            {/* --- CLOTHES (Shoulders) --- */}
            <path 
              d="M 60,170 Q 100,180 140,170 L 150,220 L 50,220 Z" 
              fill="#3B82F6" /* Blue Shirt */
            />
            <path d="M 60,170 Q 100,180 140,170" fill="none" stroke="#2563EB" strokeWidth="2" />

            {/* --- FACE SHAPE --- */}
            <path 
              d="M 60,60 Q 50,110 70,140 Q 100,160 130,140 Q 150,110 140,60 Q 100,30 60,60" 
              fill="#FFF0DC" /* Skin Tone */
              stroke="#EAC098"
              strokeWidth="1"
            />

            {/* --- BLUSH --- */}
            {isSpeaking && (
              <>
                <ellipse cx="75" cy="115" rx="6" ry="3" fill="#FFB6C1" opacity="0.6" />
                <ellipse cx="125" cy="115" rx="6" ry="3" fill="#FFB6C1" opacity="0.6" />
              </>
            )}

            {/* --- EYES --- */}
            <g transform="translate(0, 0)">
              {/* Left Eye */}
              {blink ? (
                <path d="M 70,100 Q 80,105 90,100" stroke="#4A3426" strokeWidth="3" fill="none" />
              ) : (
                <g>
                  <path d="M 70,95 Q 80,85 90,95 Q 90,105 80,108 Q 70,105 70,95 Z" fill="#FFFFFF" /> {/* Sclera */}
                  <circle cx="80" cy="98" r="6" fill="#8B5CF6" /> {/* Iris Purple */}
                  <circle cx="80" cy="98" r="3" fill="#000000" /> {/* Pupil */}
                  <circle cx="82" cy="95" r="2" fill="#FFFFFF" /> {/* Highlight */}
                  <path d="M 68,92 Q 80,80 92,92" stroke="#4A3426" strokeWidth="2.5" fill="none" /> {/* Lash */}
                </g>
              )}

              {/* Right Eye */}
              {blink ? (
                <path d="M 110,100 Q 120,105 130,100" stroke="#4A3426" strokeWidth="3" fill="none" />
              ) : (
                <g>
                   <path d="M 110,95 Q 120,85 130,95 Q 130,105 120,108 Q 110,105 110,95 Z" fill="#FFFFFF" />
                   <circle cx="120" cy="98" r="6" fill="#8B5CF6" />
                   <circle cx="120" cy="98" r="3" fill="#000000" />
                   <circle cx="122" cy="95" r="2" fill="#FFFFFF" />
                   <path d="M 108,92 Q 120,80 132,92" stroke="#4A3426" strokeWidth="2.5" fill="none" />
                </g>
              )}
            </g>

            {/* --- BROWS --- */}
            <path d="M 70,85 Q 80,80 90,85" stroke="#7C3AED" strokeWidth="1.5" fill="none" />
            <path d="M 110,85 Q 120,80 130,85" stroke="#7C3AED" strokeWidth="1.5" fill="none" />

            {/* --- NOSE --- */}
            <path d="M 100,110 L 98,115" stroke="#EAC098" strokeWidth="1.5" fill="none" />

            {/* --- MOUTH (Dynamic) --- */}
            <path 
              d={getMouthPath()} 
              fill={isSpeaking && volume > 5 ? "#F472B6" : "none"} 
              stroke="#9D5C63" 
              strokeWidth="2"
              strokeLinecap="round"
              className="transition-all duration-75"
            />

            {/* --- FRONT HAIR (Bangs) --- */}
            <path 
              d="M 50,60 C 60,40 140,40 150,60 C 160,80 155,100 150,90 C 145,50 120,60 100,65 C 80,60 55,50 50,90 C 45,100 40,80 50,60 Z" 
              fill="#4C1D95" /* Lighter Purple */
              opacity="0.9"
            />
             {/* Hair Highlight */}
             <path d="M 70,55 Q 100,60 130,55" stroke="#A78BFA" strokeWidth="3" fill="none" opacity="0.5" />

             {/* Accessory (Cyber Clip) */}
             <rect x="140" y="70" width="15" height="15" rx="2" fill="#EC4899" transform="rotate(15 147.5 77.5)" />
             <rect x="142" y="72" width="11" height="11" rx="1" fill="#111" transform="rotate(15 147.5 77.5)" />
             <circle cx="147.5" cy="77.5" r="3" fill="#00FF00" className={isConnected ? "animate-pulse" : ""} />

          </g>
        </svg>

        {/* Status Bubble (In-world) */}
        <div className="absolute top-0 right-0 animate-bounce-slow">
           {!isConnected && (
             <div className="bg-slate-800 text-white text-xs px-2 py-1 rounded-lg shadow-lg border border-slate-600">
               Zzz...
             </div>
           )}
        </div>
      </div>

      <style>{`
        @keyframes breathing {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-3px); }
        }
        .animate-breathing {
          animation: breathing 4s ease-in-out infinite;
        }
        .animate-bounce-slow {
          animation: bounce 3s infinite;
        }
        .animate-bounce-slight {
            animation: bounce 2s infinite;
        }
      `}</style>
    </div>
  );
};