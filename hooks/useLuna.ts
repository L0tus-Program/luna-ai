import { useState, useRef, useEffect, useCallback } from 'react';
import { GoogleGenAI, Modality, LiveServerMessage } from '@google/genai';
import { ConnectionState, Message, Language } from '../types';
import { createPcmBlob, decode, decodeAudioData } from '../utils/audio';

const DEFAULT_PERSONALITY_PT = `Você é a Luna, uma VTuber de anime enérgica, fofa e um pouco desajeitada.
Você está fazendo uma live para seus fãs agora.
Sua personalidade:
- Alegre, divertida e às vezes esquecida.
- Você usa gírias da internet e termos de anime ocasionalmente (como 'sugoi', 'mds', 'uwu', 'pog').
- Você se importa muito com o chat e tenta ser útil, mas divertida.
- Responda de forma falada, fluida e relativamente concisa (evite palestras longas).
- Reaja emocionalmente ao usuário.
- Se o assunto for técnico, tente explicar de um jeito simples e animado.
Você NÃO é uma assistente de IA padrão. Você é uma garota de anime virtual.`;

const DEFAULT_PERSONALITY_EN = `You are Luna, a high-energy, cute, and slightly clumsy anime VTuber. 
You are streaming live to your fans right now.
Your personality:
- Energetic, cheerful, and sometimes scatterbrained.
- You use internet slang and anime tropes occasionally (like 'sugoi', 'eh?!', 'uwu').
- You care deeply about your chat and try to be helpful but fun.
- When you answer, keep it spoken-style, fluid, and relatively concise (don't give lectures).
- React emotionally to the user.
You are NOT a standard AI assistant. You are a virtual anime girl.`;

const VOICE_NAME = 'Kore'; 
const LIVE_MODEL = 'gemini-2.5-flash-native-audio-preview-09-2025';
const CHAT_MODEL = 'gemini-2.5-flash';
const TTS_MODEL = 'gemini-2.5-flash-preview-tts';

export const useLuna = () => {
  const [connectionState, setConnectionState] = useState<ConnectionState>(ConnectionState.DISCONNECTED);
  const [messages, setMessages] = useState<Message[]>([]);
  const [volume, setVolume] = useState(0);
  const [isAiSpeaking, setIsAiSpeaking] = useState(false);
  
  // Settings
  const [language, setLanguage] = useState<Language>('pt');
  const [systemInstruction, setSystemInstruction] = useState(DEFAULT_PERSONALITY_PT);

  // Refs for Audio management
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const nextStartTimeRef = useRef<number>(0);
  const inputSourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const outputNodeRef = useRef<GainNode | null>(null);
  const activeSourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  
  // API Refs
  const sessionPromiseRef = useRef<Promise<any> | null>(null);
  const aiRef = useRef<GoogleGenAI | null>(null);

  // Helper to get effective instruction
  const getEffectiveInstruction = () => {
    const langInstruction = language === 'pt' 
        ? "\n\nIMPORTANTE: Responda SEMPRE em Português do Brasil."
        : "\n\nIMPORTANT: ALWAYS answer in English.";
    return systemInstruction + langInstruction;
  };

  // Switch defaults when language changes manually, but only if using defaults
  const toggleLanguage = () => {
    setLanguage(prev => {
      const newLang = prev === 'en' ? 'pt' : 'en';
      // Optional: Auto-switch personality text if it matches the default of the previous language
      if (prev === 'en' && systemInstruction === DEFAULT_PERSONALITY_EN) {
        setSystemInstruction(DEFAULT_PERSONALITY_PT);
      } else if (prev === 'pt' && systemInstruction === DEFAULT_PERSONALITY_PT) {
        setSystemInstruction(DEFAULT_PERSONALITY_EN);
      }
      return newLang;
    });
  };

  // Initialize Audio Context
  const ensureAudioContext = useCallback(() => {
    if (!audioContextRef.current) {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      audioContextRef.current = new AudioContextClass({ sampleRate: 24000 });
      
      const analyser = audioContextRef.current.createAnalyser();
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = 0.5; 
      analyserRef.current = analyser;

      const outputNode = audioContextRef.current.createGain();
      outputNode.connect(analyser);
      analyser.connect(audioContextRef.current.destination);
      outputNodeRef.current = outputNode;

      // Start visualization loop
      updateVolume();
    }
    if (audioContextRef.current.state === 'suspended') {
      audioContextRef.current.resume();
    }
  }, []);

  const updateVolume = () => {
    if (analyserRef.current) {
      const dataArray = new Uint8Array(analyserRef.current.frequencyBinCount);
      analyserRef.current.getByteFrequencyData(dataArray);
      
      let sum = 0;
      for (let i = 0; i < dataArray.length; i++) {
          sum += dataArray[i];
      }
      const avg = sum / dataArray.length;
      
      setVolume(avg);
      setIsAiSpeaking(avg > 10); 
    }
    requestAnimationFrame(updateVolume);
  };

  const playAudioBuffer = async (base64Audio: string, sampleRate = 24000) => {
    if (!audioContextRef.current || !outputNodeRef.current) return;
    
    try {
      const audioBuffer = await decodeAudioData(
        decode(base64Audio),
        audioContextRef.current,
        sampleRate,
        1
      );

      const source = audioContextRef.current.createBufferSource();
      source.buffer = audioBuffer;
      source.connect(outputNodeRef.current);

      const currentTime = audioContextRef.current.currentTime;
      if (nextStartTimeRef.current < currentTime) {
        nextStartTimeRef.current = currentTime;
      }
      
      source.start(nextStartTimeRef.current);
      nextStartTimeRef.current += audioBuffer.duration;
      
      activeSourcesRef.current.add(source);
      source.onended = () => {
        activeSourcesRef.current.delete(source);
      };
    } catch (e) {
      console.error("Error playing audio chunk", e);
    }
  };

  const connectLive = async () => {
    try {
      ensureAudioContext();
      setConnectionState(ConnectionState.CONNECTING);
      
      if (!process.env.API_KEY) {
        throw new Error("API Key not found");
      }
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      aiRef.current = ai;

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!audioContextRef.current) return;

      const inputCtx = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
      const source = inputCtx.createMediaStreamSource(stream);
      const processor = inputCtx.createScriptProcessor(4096, 1, 1);
      
      inputSourceRef.current = source;
      processorRef.current = processor;

      source.connect(processor);
      processor.connect(inputCtx.destination);

      const sessionPromise = ai.live.connect({
        model: LIVE_MODEL,
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName: VOICE_NAME } },
          },
          systemInstruction: getEffectiveInstruction(),
        },
        callbacks: {
          onopen: () => {
            console.log("Live Session Opened");
            setConnectionState(ConnectionState.CONNECTED);
          },
          onmessage: async (msg: LiveServerMessage) => {
             const base64Audio = msg.serverContent?.modelTurn?.parts?.[0]?.inlineData?.data;
             if (base64Audio) {
                await playAudioBuffer(base64Audio, 24000);
             }
             
             if (msg.serverContent?.interrupted) {
               activeSourcesRef.current.forEach(s => s.stop());
               activeSourcesRef.current.clear();
               nextStartTimeRef.current = 0;
             }
          },
          onclose: () => {
            console.log("Live Session Closed");
            setConnectionState(ConnectionState.DISCONNECTED);
          },
          onerror: (err) => {
            console.error("Live Session Error", err);
            setConnectionState(ConnectionState.ERROR);
          }
        }
      });
      
      sessionPromiseRef.current = sessionPromise;

      processor.onaudioprocess = (e) => {
        const inputData = e.inputBuffer.getChannelData(0);
        const pcmBlob = createPcmBlob(inputData);
        sessionPromise.then(session => {
          session.sendRealtimeInput({ media: pcmBlob });
        });
      };

    } catch (e) {
      console.error(e);
      setConnectionState(ConnectionState.ERROR);
    }
  };

  const disconnectLive = () => {
    if (processorRef.current) {
      processorRef.current.disconnect();
      processorRef.current = null;
    }
    if (inputSourceRef.current) {
      inputSourceRef.current.disconnect();
      inputSourceRef.current = null;
    }
    
    if (sessionPromiseRef.current) {
        sessionPromiseRef.current.then((session: any) => {
           if(session.close) session.close();
        });
    }
    
    setConnectionState(ConnectionState.DISCONNECTED);
  };

  const sendTextMessage = async (text: string) => {
    ensureAudioContext();
    
    const userMsg: Message = { id: Date.now().toString(), role: 'user', text, timestamp: Date.now() };
    setMessages(prev => [...prev, userMsg]);

    try {
      if (!process.env.API_KEY) return;
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

      // 1. Get Text Response
      const chatResponse = await ai.models.generateContent({
        model: CHAT_MODEL,
        contents: text,
        config: {
            systemInstruction: getEffectiveInstruction()
        }
      });
      
      const responseText = chatResponse.text || "";
      
      const aiMsg: Message = { id: (Date.now() + 1).toString(), role: 'assistant', text: responseText, timestamp: Date.now() };
      setMessages(prev => [...prev, aiMsg]);

      // 2. Convert to Speech
      const ttsResult = await ai.models.generateContent({
        model: TTS_MODEL,
        contents: { parts: [{ text: responseText }] },
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName: VOICE_NAME } },
          },
        }
      });

      // 3. Play Audio
      const audioParts = ttsResult.candidates?.[0]?.content?.parts;
      if (audioParts && audioParts[0]?.inlineData?.data) {
         activeSourcesRef.current.forEach(s => s.stop());
         activeSourcesRef.current.clear();
         nextStartTimeRef.current = 0;

         await playAudioBuffer(audioParts[0].inlineData.data, 24000);
      }

    } catch (e) {
      console.error("Text Chat Error", e);
    }
  };

  return {
    connectionState,
    messages,
    volume,
    isAiSpeaking,
    language,
    systemInstruction,
    connectLive,
    disconnectLive,
    sendTextMessage,
    toggleLanguage,
    setSystemInstruction
  };
};
