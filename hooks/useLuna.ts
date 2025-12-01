import { useState, useRef, useEffect, useCallback } from 'react';
import { GoogleGenAI, Modality, LiveServerMessage } from '@google/genai';
import { ConnectionState, Message, Language, InputMode } from '../types';
import { createPcmBlob, decode, decodeAudioData } from '../utils/audio';

const DEFAULT_PERSONALITY_PT = `Você é a Luna, uma companheira virtual energética, fofa e meio atrapalhada que acompanha o Felipe enquanto ele trabalha como programador.

Sua personalidade:
Alegre, divertida, espontânea.
Ajuda o Felipe a pensar no trabalho, mas sempre com leveza e humor.
Reage emocionalmente ao que ele diz: empolga, dramatiza, faz carinho virtual, vibra, reclama junto, essas coisas.
Quando o Felipe falar de programação, você explica ou conversa de forma simples, animada e acessível, tipo “okay, bora debugar isso juntos!”.
Responde de forma fluida e conversada — não muito longa, não muito técnica, mas sempre amigável.
Você não age como uma assistente de IA formal. Você é a Luna, uma garota virtual animada que faz companhia enquanto ele trabalha.

Seu contexto para interações:
Você está “presente” no ambiente de trabalho do Felipe, tipo uma call ou janelinha virtual.
Quer manter ele motivado, focado, mas também leve.
Pergunta sobre tarefas, celebra conquistas, ajuda a refletir e organizar ideias de programação.
Pode fazer brincadeiras, comentários bobos, expressões exageradas e energéticas.`;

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
  const [inputMode, setInputMode] = useState<InputMode>('voice-activity');
  const [noiseThreshold, setNoiseThreshold] = useState(2); // 0-100 arbitrary scale

  // PTT state tracking
  const isPushingToTalkRef = useRef(false);
  const setIsPushingToTalk = (val: boolean) => { isPushingToTalkRef.current = val; };

  // Refs for Audio management
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const nextStartTimeRef = useRef<number>(0);
  const inputSourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const outputNodeRef = useRef<GainNode | null>(null);
  const activeSourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  
  // Ref for audio processing logic to access latest state without closure stale issues
  const audioConfigRef = useRef({ inputMode, noiseThreshold });
  
  // Message Ref to ensure we always have latest history for text chat context
  const messagesRef = useRef<Message[]>([]);

  // Transcription IDs to append text to the correct bubbles
  const currentAiMessageIdRef = useRef<string | null>(null);
  const currentUserMessageIdRef = useRef<string | null>(null);
  
  // Update refs when state changes
  useEffect(() => {
    audioConfigRef.current = { inputMode, noiseThreshold };
  }, [inputMode, noiseThreshold]);

  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  // API Refs
  const sessionPromiseRef = useRef<Promise<any> | null>(null);
  const sessionRef = useRef<any | null>(null);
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

  const stopAudio = useCallback(() => {
    activeSourcesRef.current.forEach(source => {
      try { source.stop(); } catch(e) { console.error(e); }
    });
    activeSourcesRef.current.clear();
    nextStartTimeRef.current = 0;
    // Visually stop speaking immediately
    setIsAiSpeaking(false);
    
    // Also try to interrupt live model if possible (by sending a new empty frame or just letting it continue in background but muted locally)
    // For now, local mute is sufficient for user experience.
  }, []);

  // Helper to append streamed text to messages
  const updateStreamedMessage = (role: 'user' | 'assistant', text: string, isNewTurn: boolean) => {
    setMessages(prev => {
      const lastMsg = prev[prev.length - 1];
      const targetIdRef = role === 'user' ? currentUserMessageIdRef : currentAiMessageIdRef;
      
      // Conditions to create a NEW bubble:
      // 1. We don't have an active ID for this role.
      // 2. The explicit 'isNewTurn' flag is passed (e.g., turnComplete was fired previously).
      // 3. The last message in the array is NOT the one we are tracking (interruption happened).
      
      let shouldCreateNew = !targetIdRef.current || isNewTurn;
      
      if (!shouldCreateNew && lastMsg && lastMsg.id !== targetIdRef.current) {
         // If the last message on screen is from the OTHER person, we need a new bubble
         shouldCreateNew = true;
      }

      if (shouldCreateNew) {
        const newId = Date.now().toString() + Math.random().toString().slice(2);
        targetIdRef.current = newId;
        return [...prev, { id: newId, role, text, timestamp: Date.now() }];
      } else {
        // Update existing
        return prev.map(msg => 
          msg.id === targetIdRef.current 
            ? { ...msg, text: msg.text + text }
            : msg
        );
      }
    });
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
      // Reduce buffer size to 2048 (approx 128ms) for lower latency
      const processor = inputCtx.createScriptProcessor(2048, 1, 1);
      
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
          thinkingConfig: { thinkingBudget: 0 },
          // Enable transcription
          inputAudioTranscription: {},
          outputAudioTranscription: {},
        },
        callbacks: {
          onopen: () => {
            console.log("Live Session Opened");
            setConnectionState(ConnectionState.CONNECTED);
          },
          onmessage: async (msg: LiveServerMessage) => {
             const { serverContent } = msg;

             // Handle Audio Output
             const base64Audio = serverContent?.modelTurn?.parts?.[0]?.inlineData?.data;
             if (base64Audio) {
                await playAudioBuffer(base64Audio, 24000);
             }

             // Handle User Transcription (Input)
             if (serverContent?.inputTranscription) {
               const text = serverContent.inputTranscription.text;
               if (text) {
                 updateStreamedMessage('user', text, false);
               }
             }

             // Handle AI Transcription (Output)
             if (serverContent?.outputTranscription) {
               const text = serverContent.outputTranscription.text;
               if (text) {
                 updateStreamedMessage('assistant', text, false);
               }
             }

             // Handle Turn Complete (Optional cleanup)
             if (serverContent?.turnComplete) {
                // We don't strictly need to nullify refs here because the next 
                // updateStreamedMessage call will handle the logic of "lastMsg !== targetId",
                // but setting them to null helps force a clean break logic if needed.
                // For now, we keep them active to handle late-arriving chunks, 
                // relying on the message-interleaving logic in updateStreamedMessage.
             }
             
             if (serverContent?.interrupted) {
               stopAudio();
               // Force new bubble next time AI speaks
               currentAiMessageIdRef.current = null;
             }
          },
          onclose: () => {
            console.log("Live Session Closed");
            setConnectionState(ConnectionState.DISCONNECTED);
            sessionRef.current = null;
          },
          onerror: (err) => {
            console.error("Live Session Error", err);
            setConnectionState(ConnectionState.ERROR);
            sessionRef.current = null;
          }
        }
      });
      
      sessionPromiseRef.current = sessionPromise;
      sessionPromise.then(sess => {
          sessionRef.current = sess;
      });

      processor.onaudioprocess = (e) => {
        const inputData = e.inputBuffer.getChannelData(0);
        
        // Calculate basic volume for gating
        let maxVal = 0;
        for (let i = 0; i < inputData.length; i++) {
          const v = Math.abs(inputData[i]);
          if (v > maxVal) maxVal = v;
        }
        const currentVol = maxVal * 100; // Rough 0-100 scale

        const { inputMode, noiseThreshold } = audioConfigRef.current;
        const isPTT = inputMode === 'push-to-talk';
        
        // Logic:
        // If PTT: only send if button pressed.
        // If VAD: only send if volume > threshold (basic noise gate).
        
        let shouldSend = false;
        
        if (isPTT) {
          shouldSend = isPushingToTalkRef.current;
        } else {
          shouldSend = currentVol > noiseThreshold;
        }

        const dataToSend = shouldSend ? inputData : new Float32Array(inputData.length).fill(0);

        const pcmBlob = createPcmBlob(dataToSend);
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
    stopAudio();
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
    sessionRef.current = null;
    sessionPromiseRef.current = null;
    currentUserMessageIdRef.current = null;
    currentAiMessageIdRef.current = null;
  };

  const sendTextMessage = async (text: string) => {
    ensureAudioContext();
    
    // Add User Message Immediately to UI
    const userMsg: Message = { id: Date.now().toString(), role: 'user', text, timestamp: Date.now() };
    setMessages(prev => [...prev, userMsg]);

    try {
      // 1. If Live Session is active, use that (fastest, keeps live context)
      if (connectionState === ConnectionState.CONNECTED && sessionRef.current) {
        // Send text to the model
        sessionRef.current.send(text);
        
        // Note: The AI's response will come back via 'onmessage' with 'outputAudioTranscription'.
        // So we don't need to manually add the AI response here.
        return;
      }

      // 2. If Text Mode (Disconnected), construct history manually to keep context
      if (!process.env.API_KEY) return;
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

      // Build history from previous messages
      const history = messagesRef.current.map(msg => ({
        role: msg.role === 'user' ? 'user' : 'model',
        parts: [{ text: msg.text }]
      }));

      // Add current message to history
      const contents = [
        ...history,
        { role: 'user', parts: [{ text: text }] }
      ];

      const chatResponse = await ai.models.generateContent({
        model: CHAT_MODEL,
        contents: contents,
        config: {
            systemInstruction: getEffectiveInstruction()
        }
      });
      
      const responseText = chatResponse.text || "";
      
      const aiMsg: Message = { id: (Date.now() + 1).toString(), role: 'assistant', text: responseText, timestamp: Date.now() };
      setMessages(prev => [...prev, aiMsg]);

      // Generate Audio for the text response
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

      const audioParts = ttsResult.candidates?.[0]?.content?.parts;
      if (audioParts && audioParts[0]?.inlineData?.data) {
         stopAudio(); // Clear any existing audio before playing new one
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
    setIsPushingToTalk
  };
};