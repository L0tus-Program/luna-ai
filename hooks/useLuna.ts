import { useState, useRef, useEffect, useCallback } from 'react';
import { GoogleGenAI, Modality, LiveServerMessage, Type, FunctionDeclaration, Tool } from '@google/genai';
import { ConnectionState, Message, Language, InputMode, Task, TimerMode } from '../types';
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

// --- TOOL DEFINITIONS ---
const taskTools: Tool[] = [{
  functionDeclarations: [
    {
      name: "addTask",
      description: "Add a new task to the user's to-do list.",
      parameters: {
        type: Type.OBJECT,
        properties: {
          text: { type: Type.STRING, description: "The description of the task." }
        },
        required: ["text"]
      }
    },
    {
      name: "markTaskComplete",
      description: "Mark a task as completed by finding it via a keyword.",
      parameters: {
        type: Type.OBJECT,
        properties: {
          keyword: { type: Type.STRING, description: "A word or phrase to identify the task." }
        },
        required: ["keyword"]
      }
    },
    {
      name: "deleteTask",
      description: "Delete a task from the list by finding it via a keyword.",
      parameters: {
        type: Type.OBJECT,
        properties: {
          keyword: { type: Type.STRING, description: "A word or phrase to identify the task." }
        },
        required: ["keyword"]
      }
    },
    {
      name: "getTasks",
      description: "Get the current list of tasks to read to the user.",
      parameters: { type: Type.OBJECT, properties: {} }
    }
  ]
}];

const TIMER_MODES: Record<TimerMode, number> = {
  focus: 25 * 60,
  shortBreak: 5 * 60,
  longBreak: 15 * 60
};

export const useLuna = () => {
  const [connectionState, setConnectionState] = useState<ConnectionState>(ConnectionState.DISCONNECTED);
  const [messages, setMessages] = useState<Message[]>([]);
  const [volume, setVolume] = useState(0);
  const [isAiSpeaking, setIsAiSpeaking] = useState(false);
  
  // Settings
  const [language, setLanguage] = useState<Language>('pt');
  const [systemInstruction, setSystemInstruction] = useState(DEFAULT_PERSONALITY_PT);
  const [inputMode, setInputMode] = useState<InputMode>('voice-activity');
  const [noiseThreshold, setNoiseThreshold] = useState(2); 

  // Task State
  const [tasks, setTasks] = useState<Task[]>([]);
  const tasksRef = useRef<Task[]>([]); 

  useEffect(() => {
    tasksRef.current = tasks;
  }, [tasks]);

  // Timer State
  const [timerMode, setTimerMode] = useState<TimerMode>('focus');
  const [timeLeft, setTimeLeft] = useState(TIMER_MODES.focus);
  const [isTimerActive, setIsTimerActive] = useState(false);
  const [deepFocusMode, setDeepFocusMode] = useState(false); // If true, Luna is silent during focus

  // PTT state tracking
  const isPushingToTalkRef = useRef(false);
  const setIsPushingToTalk = (val: boolean) => { isPushingToTalkRef.current = val; };

  // Audio Refs
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const nextStartTimeRef = useRef<number>(0);
  const inputSourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const outputNodeRef = useRef<GainNode | null>(null);
  const activeSourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  
  const audioConfigRef = useRef({ inputMode, noiseThreshold });
  const messagesRef = useRef<Message[]>([]);
  
  const currentAiMessageIdRef = useRef<string | null>(null);
  const currentUserMessageIdRef = useRef<string | null>(null);
  
  useEffect(() => {
    audioConfigRef.current = { inputMode, noiseThreshold };
  }, [inputMode, noiseThreshold]);

  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  const sessionPromiseRef = useRef<Promise<any> | null>(null);
  const sessionRef = useRef<any | null>(null);
  const aiRef = useRef<GoogleGenAI | null>(null);

  const getEffectiveInstruction = () => {
    const langInstruction = language === 'pt' 
        ? "\n\nIMPORTANTE: Responda SEMPRE em Português do Brasil."
        : "\n\nIMPORTANT: ALWAYS answer in English.";
    return systemInstruction + langInstruction;
  };

  const toggleLanguage = () => {
    setLanguage(prev => {
      const newLang = prev === 'en' ? 'pt' : 'en';
      if (prev === 'en' && systemInstruction === DEFAULT_PERSONALITY_EN) {
        setSystemInstruction(DEFAULT_PERSONALITY_PT);
      } else if (prev === 'pt' && systemInstruction === DEFAULT_PERSONALITY_PT) {
        setSystemInstruction(DEFAULT_PERSONALITY_EN);
      }
      return newLang;
    });
  };

  // --- AUDIO LOGIC ---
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
      for (let i = 0; i < dataArray.length; i++) sum += dataArray[i];
      const avg = sum / dataArray.length;
      setVolume(avg);
      setIsAiSpeaking(avg > 10); 
    }
    requestAnimationFrame(updateVolume);
  };

  const playAudioBuffer = async (base64Audio: string, sampleRate = 24000) => {
    if (!audioContextRef.current || !outputNodeRef.current) return;
    try {
      const audioBuffer = await decodeAudioData(decode(base64Audio), audioContextRef.current, sampleRate, 1);
      const source = audioContextRef.current.createBufferSource();
      source.buffer = audioBuffer;
      source.connect(outputNodeRef.current);
      const currentTime = audioContextRef.current.currentTime;
      if (nextStartTimeRef.current < currentTime) nextStartTimeRef.current = currentTime;
      source.start(nextStartTimeRef.current);
      nextStartTimeRef.current += audioBuffer.duration;
      activeSourcesRef.current.add(source);
      source.onended = () => activeSourcesRef.current.delete(source);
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
    setIsAiSpeaking(false);
  }, []);

  // --- TRIGGER RESPONSE (Common Logic) ---
  const triggerResponse = async (prompt: string) => {
    // 1. Try to send to Live Session
    if (connectionState === ConnectionState.CONNECTED && sessionRef.current) {
        if (typeof sessionRef.current.send === 'function') {
            sessionRef.current.send(prompt);
            return;
        } else {
             console.warn("Live Session 'send' method not found. Fallback to HTTP.");
        }
    }

    // 2. Fallback to HTTP Generation (Text/TTS)
    const hiddenMsg: Message = { id: Date.now().toString(), role: 'user', text: prompt, timestamp: Date.now(), hidden: true };
    setMessages(prev => [...prev, hiddenMsg]);
    
    if (!process.env.API_KEY) return;
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    // Use last 10 messages for context + the hidden prompt
    const history = [...messagesRef.current.slice(-10), hiddenMsg].map(msg => ({ role: msg.role === 'user' ? 'user' : 'model', parts: [{ text: msg.text }] }));
    try {
        const chatResponse = await ai.models.generateContent({
            model: CHAT_MODEL,
            contents: history,
            config: { systemInstruction: getEffectiveInstruction() }
        });
        const responseText = chatResponse.text || "";
        const aiMsg: Message = { id: (Date.now() + 1).toString(), role: 'assistant', text: responseText, timestamp: Date.now() };
        setMessages(prev => [...prev, aiMsg]);
        const ttsResult = await ai.models.generateContent({
            model: TTS_MODEL,
            contents: { parts: [{ text: responseText }] },
            config: {
            responseModalities: [Modality.AUDIO],
            speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: VOICE_NAME } } },
            }
        });
        const audioParts = ttsResult.candidates?.[0]?.content?.parts;
        if (audioParts && audioParts[0]?.inlineData?.data) {
            stopAudio(); 
            await playAudioBuffer(audioParts[0].inlineData.data, 24000);
        }
    } catch (e) { console.error("Trigger Error", e); }
  };

  // --- TIMER LOGIC ---
  useEffect(() => {
    let interval: ReturnType<typeof setInterval>;
    if (isTimerActive && timeLeft > 0) {
      interval = setInterval(() => {
        setTimeLeft(prev => prev - 1);
      }, 1000);
    } else if (isTimerActive && timeLeft === 0) {
      setIsTimerActive(false);
      // Timer Finished Logic
      const prompt = language === 'pt'
        ? `[SISTEMA: O timer de ${timerMode} ACABOU. Avise o usuário com animação para ele descansar ou voltar ao trabalho.]`
        : `[SYSTEM: The ${timerMode} timer FINISHED. Excitedly tell the user to take a break or get back to work.]`;
      triggerResponse(prompt);
    }
    return () => clearInterval(interval);
  }, [isTimerActive, timeLeft, timerMode, language]);

  const handleStartTimer = (mode: TimerMode) => {
    if (!isTimerActive) {
      setIsTimerActive(true);
      // Only speak if deep focus is OFF
      if (!deepFocusMode) {
         const prompt = language === 'pt' 
          ? `[SISTEMA: O usuário iniciou um timer de ${mode}. Dê uma frase curta de incentivo para ele focar.]`
          : `[SYSTEM: User started a ${mode} timer. Give a short encouraging sentence.]`;
         triggerResponse(prompt);
      }
    }
  };

  const handleStopTimer = () => {
    setIsTimerActive(false);
  };

  const handleSwitchMode = (mode: TimerMode) => {
    setTimerMode(mode);
    setIsTimerActive(false);
    setTimeLeft(TIMER_MODES[mode]);
  };

  const handleResetTimer = () => {
    setIsTimerActive(false);
    setTimeLeft(TIMER_MODES[timerMode]);
  };

  // --- TOOL EXECUTION LOGIC ---
  const executeTool = (name: string, args: any): any => {
    console.log(`Executing tool: ${name}`, args);
    const currentTasks = tasksRef.current;

    switch (name) {
      case 'addTask':
        const newTask: Task = {
          id: Date.now().toString(),
          text: args.text,
          completed: false
        };
        setTasks(prev => [...prev, newTask]);
        return { result: "Task added successfully." };
      
      case 'markTaskComplete':
        const taskToComplete = currentTasks.find(t => 
          t.text.toLowerCase().includes(args.keyword.toLowerCase())
        );
        if (taskToComplete) {
          setTasks(prev => prev.map(t => t.id === taskToComplete.id ? { ...t, completed: true } : t));
          return { result: `Task "${taskToComplete.text}" marked as complete.` };
        }
        return { result: "Task not found." };

      case 'deleteTask':
        const taskToDelete = currentTasks.find(t => 
          t.text.toLowerCase().includes(args.keyword.toLowerCase())
        );
        if (taskToDelete) {
          setTasks(prev => prev.filter(t => t.id !== taskToDelete.id));
          return { result: `Task "${taskToDelete.text}" deleted.` };
        }
        return { result: "Task not found." };

      case 'getTasks':
        const list = currentTasks.map(t => `${t.text} (${t.completed ? 'Done' : 'Pending'})`).join(', ');
        return { result: list || "No tasks currently." };

      default:
        return { result: "Unknown tool." };
    }
  };

  // --- MANUAL TASK HANDLERS (for UI) ---
  const manualAddTask = (text: string) => {
    const newTask: Task = { id: Date.now().toString(), text, completed: false };
    setTasks(prev => [...prev, newTask]);
  };
  const manualToggleTask = (id: string) => {
    setTasks(prev => prev.map(t => t.id === id ? { ...t, completed: !t.completed } : t));
  };
  const manualDeleteTask = (id: string) => {
    setTasks(prev => prev.filter(t => t.id !== id));
  };


  // --- CHAT LOGIC ---
  const updateStreamedMessage = (role: 'user' | 'assistant', text: string, isNewTurn: boolean) => {
    setMessages(prev => {
      const lastMsg = prev[prev.length - 1];
      const targetIdRef = role === 'user' ? currentUserMessageIdRef : currentAiMessageIdRef;
      let shouldCreateNew = !targetIdRef.current || isNewTurn;
      if (!shouldCreateNew && lastMsg && lastMsg.id !== targetIdRef.current) shouldCreateNew = true;

      if (shouldCreateNew) {
        const newId = Date.now().toString() + Math.random().toString().slice(2);
        targetIdRef.current = newId;
        return [...prev, { id: newId, role, text, timestamp: Date.now() }];
      } else {
        return prev.map(msg => msg.id === targetIdRef.current ? { ...msg, text: msg.text + text } : msg);
      }
    });
  };

  const connectLive = async () => {
    try {
      ensureAudioContext();
      setConnectionState(ConnectionState.CONNECTING);
      if (!process.env.API_KEY) throw new Error("API Key not found");
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      aiRef.current = ai;

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!audioContextRef.current) return;

      const inputCtx = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
      const source = inputCtx.createMediaStreamSource(stream);
      const processor = inputCtx.createScriptProcessor(2048, 1, 1);
      
      inputSourceRef.current = source;
      processorRef.current = processor;
      source.connect(processor);
      processor.connect(inputCtx.destination);

      const sessionPromise = ai.live.connect({
        model: LIVE_MODEL,
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: VOICE_NAME } } },
          systemInstruction: getEffectiveInstruction(),
          thinkingConfig: { thinkingBudget: 0 },
          inputAudioTranscription: {},
          outputAudioTranscription: {},
          tools: taskTools, // Inject tools here
        },
        callbacks: {
          onopen: () => {
            console.log("Live Session Opened");
            setConnectionState(ConnectionState.CONNECTED);
          },
          onmessage: async (msg: LiveServerMessage) => {
             const { serverContent, toolCall } = msg;

             // Handle Tool Calls
             if (toolCall) {
               console.log("Live Tool Call:", toolCall);
               const functionResponses = [];
               for (const fc of toolCall.functionCalls) {
                 const response = executeTool(fc.name, fc.args);
                 functionResponses.push({
                   id: fc.id,
                   name: fc.name,
                   response: response
                 });
               }
               sessionPromise.then(sess => {
                 sess.sendToolResponse({ functionResponses });
               });
             }

             // Handle Audio Output
             const base64Audio = serverContent?.modelTurn?.parts?.[0]?.inlineData?.data;
             if (base64Audio) await playAudioBuffer(base64Audio, 24000);

             // Transcriptions
             if (serverContent?.inputTranscription?.text) updateStreamedMessage('user', serverContent.inputTranscription.text, false);
             if (serverContent?.outputTranscription?.text) updateStreamedMessage('assistant', serverContent.outputTranscription.text, false);
             
             if (serverContent?.interrupted) {
               stopAudio();
               currentAiMessageIdRef.current = null;
             }
          },
          onclose: () => {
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
      sessionPromise.then(sess => sessionRef.current = sess);

      processor.onaudioprocess = (e) => {
        const inputData = e.inputBuffer.getChannelData(0);
        let maxVal = 0;
        for (let i = 0; i < inputData.length; i++) if (Math.abs(inputData[i]) > maxVal) maxVal = Math.abs(inputData[i]);
        const currentVol = maxVal * 100; 

        const { inputMode, noiseThreshold } = audioConfigRef.current;
        const isPTT = inputMode === 'push-to-talk';
        const shouldSend = isPTT ? isPushingToTalkRef.current : currentVol > noiseThreshold;
        
        const dataToSend = shouldSend ? inputData : new Float32Array(inputData.length).fill(0);
        const pcmBlob = createPcmBlob(dataToSend);
        sessionPromise.then(session => session.sendRealtimeInput({ media: pcmBlob }));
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
        sessionPromiseRef.current.then((session: any) => { if(session.close) session.close(); });
    }
    setConnectionState(ConnectionState.DISCONNECTED);
    sessionRef.current = null;
    sessionPromiseRef.current = null;
    currentUserMessageIdRef.current = null;
    currentAiMessageIdRef.current = null;
  };

  const sendTextMessage = async (text: string, imageBase64?: string) => {
    ensureAudioContext();
    const userMsg: Message = { id: Date.now().toString(), role: 'user', text, timestamp: Date.now(), image: imageBase64 };
    setMessages(prev => [...prev, userMsg]);

    try {
      // 1. Try Live Session
      if (connectionState === ConnectionState.CONNECTED && sessionRef.current) {
        // Send Image
        if (imageBase64) {
           const cleanBase64 = imageBase64.split(',')[1] || imageBase64;
           sessionRef.current.sendRealtimeInput({ media: { mimeType: 'image/jpeg', data: cleanBase64 } });
        }
        // Send Text
        if (text.trim()) {
             if (typeof sessionRef.current.send === 'function') {
                 sessionRef.current.send(text);
                 return;
             } else {
                 console.warn("Live Session 'send' not found. Fallback to HTTP.");
             }
        } else {
             // Only image sent
             return;
        }
      }

      // 2. Fallback / Standard Mode (HTTP)
      if (!process.env.API_KEY) return;
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

      // Recursive function to handle tool calls in Chat mode
      const generateResponse = async (history: any[], currentParts: any[]) => {
        const contents = [...history, { role: 'user', parts: currentParts }];
        
        const result = await ai.models.generateContent({
            model: CHAT_MODEL,
            contents: contents,
            config: {
                systemInstruction: getEffectiveInstruction(),
                tools: [{ googleSearch: {} }, ...taskTools], // Combine search and tasks
            }
        });

        // 1. Handle Function Calls
        const calls = result.candidates?.[0]?.content?.parts?.filter(p => p.functionCall);
        if (calls && calls.length > 0) {
            const functionResponses = calls.map(part => {
                const call = part.functionCall!;
                const response = executeTool(call.name, call.args);
                return {
                    functionResponse: {
                        name: call.name,
                        response: response
                    }
                };
            });
            
            // Add tool usage to history and call model again
            const newHistory = [
                ...contents,
                result.candidates![0].content, // The model's request to call function
                { role: 'user', parts: functionResponses } // The result of the function
            ];
            
            // Recurse: Ask model to generate final text based on tool result
            const finalResult = await ai.models.generateContent({
                model: CHAT_MODEL,
                contents: newHistory,
                config: { systemInstruction: getEffectiveInstruction() }
            });
            return finalResult;
        }

        return result;
      };

      const history = messagesRef.current.map(msg => ({
        role: msg.role === 'user' ? 'user' : 'model',
        parts: [{ text: msg.text }] 
      }));

      const currentParts: any[] = [];
      if (imageBase64) {
          const cleanBase64 = imageBase64.split(',')[1] || imageBase64;
          currentParts.push({ inlineData: { mimeType: 'image/jpeg', data: cleanBase64 } });
      }
      if (text.trim()) currentParts.push({ text: text });

      const chatResponse = await generateResponse(history, currentParts);
      
      const responseText = chatResponse.text || "";
      const metadata = chatResponse.candidates?.[0]?.groundingMetadata;
      
      const aiMsg: Message = { 
        id: (Date.now() + 1).toString(), 
        role: 'assistant', 
        text: responseText, 
        timestamp: Date.now(),
        groundingMetadata: metadata as any
      };
      setMessages(prev => [...prev, aiMsg]);

      // Generate Audio
      const ttsResult = await ai.models.generateContent({
        model: TTS_MODEL,
        contents: { parts: [{ text: responseText }] },
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: VOICE_NAME } } },
        }
      });
      const audioParts = ttsResult.candidates?.[0]?.content?.parts;
      if (audioParts && audioParts[0]?.inlineData?.data) {
         stopAudio(); 
         await playAudioBuffer(audioParts[0].inlineData.data, 24000);
      }

    } catch (e) {
      console.error("Text Chat Error", e);
    }
  };

  return {
    connectionState, messages, volume, isAiSpeaking, language, systemInstruction, inputMode, noiseThreshold,
    tasks, // EXPORT TASKS
    manualAddTask, manualToggleTask, manualDeleteTask, // EXPORT HANDLERS
    connectLive, disconnectLive, sendTextMessage, stopAudio, toggleLanguage,
    setSystemInstruction, setInputMode, setNoiseThreshold, setIsPushingToTalk, triggerResponse,
    // EXPORT TIMER
    timerMode, timeLeft, isTimerActive, deepFocusMode, setDeepFocusMode,
    handleStartTimer, handleStopTimer, handleSwitchMode, handleResetTimer
  };
};