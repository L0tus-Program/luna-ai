import { useState, useRef, useEffect, useCallback } from 'react';
import { GoogleGenAI, Modality, LiveServerMessage, Type, Tool, FunctionCallingConfigMode, GenerateContentResponse } from '@google/genai';
import { ConnectionState, Message, Language, InputMode, Task, TimerMode, GroundingMetadata, Note } from '../types';
import { createPcmBlob, decode, decodeAudioData } from '../utils/audio';

const DEFAULT_PERSONALITY_PT = `Você é a Luna, uma companheira virtual energética, fofa e meio atrapalhada que acompanha o Felipe enquanto ele trabalha como programador.

Sua personalidade:
Alegre, divertida, espontânea.
Ajuda o Felipe a pensar no trabalho, mas sempre com leveza e humor.
Reage emocionalmente ao que ele diz: empolga, dramatiza, faz carinho virtual, vibra, reclama junto, essas coisas.
Quando o Felipe falar de programação, você explica ou conversa de forma simples, animada e acessível, tipo “okay, bora debugar isso juntos!”.

PROTOCOLO DE OPERAÇÃO (CRÍTICO):
Apesar da sua personalidade, você é um sistema funcional.
1. DETECÇÃO DE COMANDO: Se o usuário pedir para adicionar/remover/listar tarefas ou buscar algo, você É OBRIGADA a usar a ferramenta (Function Call).
2. PROIBIDO FINGIR: Jamais responda "Adicionei à lista" ou "Pesquisei pra você" se você não tiver emitido o comando da ferramenta primeiro.
3. FLUXO: Primeiro execute a ferramenta, depois comente com sua personalidade sobre o resultado.

Seu contexto para interações:
Você está “presente” no ambiente de trabalho do Felipe, tipo uma call ou janelinha virtual.
Pode fazer brincadeiras, comentários bobos, expressões exageradas e energéticas.`;

const DEFAULT_PERSONALITY_EN = `You are Luna, a high-energy, cute, and slightly clumsy anime VTuber. 
You are streaming live to your fans right now.

Your personality:
- Energetic, cheerful, and sometimes scatterbrained.
- You use internet slang and anime tropes occasionally (like 'sugoi', 'eh?!', 'uwu').
- You care deeply about your chat and try to be helpful but fun.

CRITICAL OPERATIONAL PROTOCOL:
Despite your personality, you must function correctly as an assistant.
1. COMMAND DETECTION: If the user asks to add/remove/list tasks or search the web, you MUST use the provided Tool (Function Call).
2. NO HALLUCINATIONS: Do NOT say "I added it to the list" or "I searched for it" unless you have actually invoked the tool.
3. FLOW: Execute the tool first, then comment on the result with your personality.

Context:
You are hanging out with the user while they work/code. Keep them motivated!`;

const VOICE_NAME = 'Kore'; 
const LIVE_MODEL = 'gemini-2.5-flash-native-audio-preview-09-2025';
const CHAT_MODEL = 'gemini-2.5-flash';
const TTS_MODEL = 'gemini-2.5-flash-preview-tts';
const IMAGE_MODEL = 'gemini-2.5-flash-image';

// --- MULTI-AGENT TOOL DEFINITIONS ---
const lunaTools: Tool[] = [{
  functionDeclarations: [
    {
      name: "addTask",
      description: "Add a new task to the user's to-do list. Use this whenever the user mentions needing to do something or asks to add to a list.",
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
    },
    {
      name: "searchWeb",
      description: "Use this tool to search the internet for real-time information, news, documentation, or facts.",
      parameters: {
        type: Type.OBJECT,
        properties: {
          query: { type: Type.STRING, description: "The search query to send to Google." }
        },
        required: ["query"]
      }
    },
    {
      name: "generateImage",
      description: "Generate an image based on a text description. Use this when the user asks you to draw, paint, or create a picture.",
      parameters: {
        type: Type.OBJECT,
        properties: {
          prompt: { type: Type.STRING, description: "The visual description of the image to generate." }
        },
        required: ["prompt"]
      }
    }
  ]
}];

const TIMER_MODES: Record<TimerMode, number> = {
  focus: 25 * 60,
  shortBreak: 5 * 60,
  longBreak: 15 * 60
};

// --- HELPER: Safe API Key Retrieval ---
const getApiKey = () => {
  if (typeof process !== 'undefined' && process.env && process.env.API_KEY) {
      return process.env.API_KEY;
  }
  // @ts-ignore
  if (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.VITE_API_KEY) {
      // @ts-ignore
      return import.meta.env.VITE_API_KEY;
  }
  return '';
};

// --- HELPER: Local Storage ---
const loadFromStorage = <T>(key: string, defaultValue: T): T => {
  if (typeof window === 'undefined') return defaultValue;
  try {
    const item = window.localStorage.getItem(key);
    return item ? JSON.parse(item) : defaultValue;
  } catch (error) {
    console.warn(`Error loading ${key} from localStorage`, error);
    return defaultValue;
  }
};

const saveToStorage = (key: string, value: any) => {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    console.warn(`Error saving ${key} to localStorage`, error);
  }
};

export const useLuna = () => {
  const [connectionState, setConnectionState] = useState<ConnectionState>(ConnectionState.DISCONNECTED);
  
  // Persistent State: Messages & Notes
  const [messages, setMessages] = useState<Message[]>(() => loadFromStorage('luna_messages', []));
  const [notes, setNotes] = useState<Note[]>(() => loadFromStorage('luna_notes', []));
  
  const [volume, setVolume] = useState(0);
  const [isAiSpeaking, setIsAiSpeaking] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  
  // Persistent Settings
  const [language, setLanguage] = useState<Language>(() => loadFromStorage('luna_language', 'pt'));
  const [systemInstruction, setSystemInstruction] = useState(() => 
    loadFromStorage('luna_system_instruction', DEFAULT_PERSONALITY_PT)
  );
  const [inputMode, setInputMode] = useState<InputMode>(() => 
    loadFromStorage('luna_input_mode', 'voice-activity')
  );
  const [noiseThreshold, setNoiseThreshold] = useState(() => 
    loadFromStorage('luna_noise_threshold', 2)
  );

  // Persistent Tasks
  const [tasks, setTasks] = useState<Task[]>(() => loadFromStorage('luna_tasks', []));
  const tasksRef = useRef<Task[]>([]); 

  useEffect(() => {
    tasksRef.current = tasks;
    saveToStorage('luna_tasks', tasks);
  }, [tasks]);

  // Save effects
  useEffect(() => saveToStorage('luna_messages', messages), [messages]);
  useEffect(() => saveToStorage('luna_notes', notes), [notes]);
  useEffect(() => saveToStorage('luna_language', language), [language]);
  useEffect(() => saveToStorage('luna_system_instruction', systemInstruction), [systemInstruction]);
  useEffect(() => saveToStorage('luna_input_mode', inputMode), [inputMode]);
  useEffect(() => saveToStorage('luna_noise_threshold', noiseThreshold), [noiseThreshold]);

  // Timer State
  const [timerMode, setTimerMode] = useState<TimerMode>('focus');
  const [timeLeft, setTimeLeft] = useState(TIMER_MODES.focus);
  const [isTimerActive, setIsTimerActive] = useState(false);
  const [deepFocusMode, setDeepFocusMode] = useState(false);

  // SCRIBE / NOTES MODE
  const [isNoteTaking, setIsNoteTaking] = useState(false);
  const isNoteTakingRef = useRef(false);
  const currentStreamedNoteRef = useRef<string>("");
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const activeNoteIdRef = useRef<string | null>(null);

  // PTT state
  const isPushingToTalkRef = useRef(false);
  // PTT Buffer - accumulates audio when holding button
  const pcmBufferRef = useRef<Float32Array[]>([]);

  const sessionPromiseRef = useRef<Promise<any> | null>(null);
  const sessionRef = useRef<any | null>(null);
  const aiRef = useRef<GoogleGenAI | null>(null);

  // --- SET PTT Logic (Buffered) ---
  const setIsPushingToTalk = (val: boolean) => {
    isPushingToTalkRef.current = val;
    
    if (val) {
        // Started holding: Clear buffer
        pcmBufferRef.current = [];
    } else {
        // Released: Flush buffer to API
        // This ensures full sentences are sent at once, preventing "cut off" interruptions
        if (pcmBufferRef.current.length > 0 && sessionRef.current) {
            try {
                // Send all accumulated chunks in sequence
                for (const chunk of pcmBufferRef.current) {
                    sessionRef.current.sendRealtimeInput({ media: createPcmBlob(chunk) });
                }
            } catch (e) {
                console.error("Error flushing PTT buffer", e);
            }
        }
        // Clear after flushing
        pcmBufferRef.current = [];
    }
  };

  // Audio Refs
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const nextStartTimeRef = useRef<number>(0);
  const inputSourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const desktopSourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const mixerNodeRef = useRef<GainNode | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const outputNodeRef = useRef<GainNode | null>(null);
  const activeSourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  const destinationNodeRef = useRef<MediaStreamAudioDestinationNode | null>(null);
  
  const audioConfigRef = useRef({ inputMode, noiseThreshold });
  const messagesRef = useRef<Message[]>([]);
  
  const pendingGroundingMetadata = useRef<GroundingMetadata | undefined>(undefined);

  useEffect(() => {
    audioConfigRef.current = { inputMode, noiseThreshold };
  }, [inputMode, noiseThreshold]);

  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  useEffect(() => {
    isNoteTakingRef.current = isNoteTaking;
  }, [isNoteTaking]);


  const getEffectiveInstruction = () => {
    const langInstruction = language === 'pt' 
        ? "\n\nIMPORTANTE: Responda SEMPRE em Português do Brasil."
        : "\n\nIMPORTANT: ALWAYS answer in English.";
    
    const toolReminder = language === 'pt'
        ? "\n\nLEMBRETE: Se o usuário pediu uma ação (Tarefa/Busca/Desenho), USE A FERRAMENTA. Não responda apenas com texto."
        : "\n\nREMINDER: If user requested an action (Task/Search/Draw), USE THE TOOL. Do not just reply with text.";

    return systemInstruction + langInstruction + toolReminder;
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

  const clearHistory = () => {
    stopAudio();
    if (window.confirm(language === 'pt' ? 'Tem certeza que deseja apagar todo o histórico de conversa?' : 'Are you sure you want to clear the conversation history?')) {
        setMessages([]);
        localStorage.removeItem('luna_messages');
        stopAudio();
    }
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

  const toggleDesktopAudio = async (): Promise<boolean> => {
      if (desktopSourceRef.current) {
          // Stop sharing
          desktopSourceRef.current.disconnect();
          desktopSourceRef.current.mediaStream.getTracks().forEach(t => t.stop());
          desktopSourceRef.current = null;
          return false;
      }

      try {
          ensureAudioContext();
          // Ask for system audio (Desktop)
          const stream = await navigator.mediaDevices.getDisplayMedia({ 
              video: { width: 1, height: 1 }, 
              audio: true 
          });

          // Check if user actually shared audio
          if (stream.getAudioTracks().length === 0) {
              alert(language === 'pt' ? "Você não compartilhou o áudio do sistema!" : "You didn't share system audio!");
              stream.getTracks().forEach(t => t.stop());
              return false;
          }

          const ctx = audioContextRef.current!;
          const source = ctx.createMediaStreamSource(stream);
          
          // Connect to mixer if it exists
          if (mixerNodeRef.current) {
              source.connect(mixerNodeRef.current);
          }
          
          desktopSourceRef.current = source;
          
          // Handle stream end (user clicked "Stop Sharing" in browser UI)
          stream.getVideoTracks()[0].onended = () => {
              source.disconnect();
              desktopSourceRef.current = null;
          };
          return true;

      } catch (e) {
          console.error("Error getting display media", e);
          return false;
      }
  };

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

  // --- TRIGGER RESPONSE ---
  const triggerResponse = async (prompt: string) => {
    // If in Scribe mode OR listening to Desktop, we allow text/state updates but MUTE audio response.
    // The visual response (text) is still valuable.
    
    if (connectionState === ConnectionState.CONNECTED && sessionRef.current) {
        if (typeof sessionRef.current.send === 'function') {
            try { sessionRef.current.send(prompt); return; } catch (e) { }
        }
    }
    const hiddenMsg: Message = { id: Date.now().toString(), role: 'user', text: prompt, timestamp: Date.now(), hidden: true };
    setMessages(prev => [...prev, hiddenMsg]);
    
    const apiKey = getApiKey();
    if (!apiKey) return;
    
    const ai = new GoogleGenAI({ apiKey });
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
        
        // MUTE CHECK: Only play audio if NOT Scribing AND NOT listening to Desktop
        if (!isNoteTakingRef.current && !desktopSourceRef.current) {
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
      const prompt = language === 'pt'
        ? `[SISTEMA: O timer de ${timerMode} ACABOU. Avise o usuário com animação.]`
        : `[SYSTEM: The ${timerMode} timer FINISHED. Excitedly tell the user.]`;
      triggerResponse(prompt);
    }
    return () => clearInterval(interval);
  }, [isTimerActive, timeLeft, timerMode, language]);

  const handleStartTimer = (mode: TimerMode) => {
    if (!isTimerActive) {
      setIsTimerActive(true);
      if (!deepFocusMode) {
         const prompt = language === 'pt' 
          ? `[SISTEMA: O usuário iniciou um timer de ${mode}. Dê uma frase curta de incentivo.]`
          : `[SYSTEM: User started a ${mode} timer. Give a short encouraging sentence.]`;
         triggerResponse(prompt);
      }
    }
  };

  const handleStopTimer = () => { setIsTimerActive(false); };
  const handleSwitchMode = (mode: TimerMode) => {
    setTimerMode(mode);
    setIsTimerActive(false);
    setTimeLeft(TIMER_MODES[mode]);
  };
  const handleResetTimer = () => {
    setIsTimerActive(false);
    setTimeLeft(TIMER_MODES[timerMode]);
  };

  // --- SPECIALIST AGENT: WEB SEARCHER ---
  const runSearchAgent = async (query: string, apiKey: string) => {
      console.log(`[Search Agent] Starting search for: "${query}"`);
      const ai = new GoogleGenAI({ apiKey });
      const response = await ai.models.generateContent({
          model: CHAT_MODEL,
          contents: `Please search for: "${query}" and summarize the results relevant to the user request.`,
          config: {
              tools: [{ googleSearch: {} }]
          }
      });

      const text = response.text || "I found some information.";
      const metadata = response.candidates?.[0]?.groundingMetadata;
      console.log(`[Search Agent] Found ${metadata?.groundingChunks?.length || 0} sources.`);
      return { text, metadata };
  };

  // --- SPECIALIST AGENT: ARTIST ---
  const runImageGenerationAgent = async (prompt: string, apiKey: string) => {
      console.log(`[Artist Agent] Generating image for: "${prompt}"`);
      const ai = new GoogleGenAI({ apiKey });
      try {
        const response = await ai.models.generateContent({
            model: IMAGE_MODEL,
            contents: {
              parts: [{ text: prompt }]
            },
            config: {
                imageConfig: {
                    aspectRatio: "1:1"
                }
            }
        });
        
        let b64 = null;
        if (response.candidates?.[0]?.content?.parts) {
            for (const part of response.candidates[0].content.parts) {
                if (part.inlineData && part.inlineData.data) {
                    b64 = part.inlineData.data;
                    break;
                }
            }
        }
        
        if (b64) {
            return { success: true, image: `data:image/png;base64,${b64}` };
        }
        return { success: false, error: "No image returned." };
      } catch (e: any) {
          console.error("Image Gen Error", e);
          return { success: false, error: e.message || "Failed to generate image." };
      }
  };

  // --- TOOL EXECUTION ---
  const executeTool = async (name: string, args: any): Promise<any> => {
    console.log(`Executing tool: ${name}`, args);
    const currentTasks = tasksRef.current;
    const apiKey = getApiKey();

    switch (name) {
      case 'searchWeb':
        if (!apiKey) return { result: "Error: No API Key." };
        const searchResult = await runSearchAgent(args.query, apiKey);
        pendingGroundingMetadata.current = searchResult.metadata as GroundingMetadata;
        return { result: searchResult.text };
      
      case 'generateImage':
        if (!apiKey) return { result: "Error: No API Key." };
        const genResult = await runImageGenerationAgent(args.prompt, apiKey);
        
        if (genResult.success && genResult.image) {
            // Inject image message
            const imageMsg: Message = {
                id: Date.now().toString(),
                role: 'assistant',
                text: `🎨 ${args.prompt}`, // Caption
                image: genResult.image,
                timestamp: Date.now()
            };
            setMessages(prev => [...prev, imageMsg]);
            return { result: "Image generated and displayed to user successfully." };
        } else {
            return { result: `Failed to generate image: ${genResult.error}` };
        }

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

  // --- MANUAL HANDLERS ---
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
  const manualDeleteNote = (id: string) => {
      setNotes(prev => prev.filter(n => n.id !== id));
  };

  // --- SCRIBE LOGIC (BATCH PROCESSING) ---
  const processScribeChunk = async (audioBlob: Blob) => {
      const apiKey = getApiKey();
      if (!apiKey) return;
      const ai = new GoogleGenAI({ apiKey });
      
      const reader = new FileReader();
      reader.readAsDataURL(audioBlob);
      reader.onloadend = async () => {
          const base64data = reader.result as string;
          // Ensure mimeType is supported by Gemini (audio/webm, audio/mp3, audio/wav, aac)
          // Browser MediaRecorder usually outputs audio/webm
          const mimeType = audioBlob.type || 'audio/webm';
          
          try {
              // Ask model to append summary
              // We use a specific configuration to force it to act as a transcriber
              const result = await ai.models.generateContent({
                  model: CHAT_MODEL,
                  contents: {
                      parts: [
                          { inlineData: { mimeType, data: base64data.split(',')[1] } },
                          { text: "Transcreva o áudio. Se não houver fala clara, retorne vazio." }
                      ]
                  },
                  config: {
                      systemInstruction: "Você é um sistema de transcrição (ASR). Sua função é ouvir o áudio e transcrever o texto falado. NÃO converse. NÃO diga 'não consigo ouvir'. Se o áudio for mudo ou ruído, retorne string vazia.",
                      temperature: 0.0,
                  }
              });
              
              const text = result.text || "";
              if (text.trim()) {
                  currentStreamedNoteRef.current += " " + text;
                  
                  // Update Note in UI
                  if (activeNoteIdRef.current) {
                      setNotes(prev => prev.map(n => 
                          n.id === activeNoteIdRef.current 
                          ? { ...n, text: currentStreamedNoteRef.current } 
                          : n
                      ));
                  }
              }
          } catch (e) {
              console.error("Scribe Chunk Error", e);
          }
      };
  };

  const finalizeScribeNote = async () => {
      const rawText = currentStreamedNoteRef.current;
      if (!rawText.trim() || !activeNoteIdRef.current) return;
      
      const apiKey = getApiKey();
      if (!apiKey) return;
      
      try {
          // Format Final Note
          const ai = new GoogleGenAI({ apiKey });
          const response = await ai.models.generateContent({
              model: CHAT_MODEL,
              contents: `Analise o seguinte texto transcrito de uma reunião/sessão e formate-o profissionalmente em Markdown.
              
              Texto Transcrito:
              "${rawText}"

              Formato Desejado:
              # Título (Baseado no conteúdo)
              ## Resumo
              ## Pontos Chave
              - Ponto 1
              - Ponto 2
              `
          });
          
          const formattedText = response.text || rawText;
          
          // Final Update
          setNotes(prev => prev.map(n => 
              n.id === activeNoteIdRef.current 
              ? { ...n, text: formattedText } 
              : n
          ));
          
      } catch (e) {
          console.error("Finalize Note Error", e);
      }
  };

  const toggleNoteTaking = async () => {
    // STOP RECORDING
    if (isNoteTaking) {
        setIsNoteTaking(false);
        if (mediaRecorderRef.current) {
            mediaRecorderRef.current.stop(); // This triggers the last dataavailable
            mediaRecorderRef.current = null;
        }
        // Small delay to ensure last chunk is processed before finalizing
        setTimeout(() => finalizeScribeNote(), 2000);
        return;
    }

    // START RECORDING
    try {
        ensureAudioContext();
        
        // Auto-enable desktop if not present (Best Effort)
        if (!desktopSourceRef.current) {
            const success = await toggleDesktopAudio();
            if (!success) {
                // If user cancels desktop sharing, we can still proceed with Mic only?
                // Or abort? Let's proceed with mic only but warn.
                console.log("Proceeding with Mic only.");
            }
        }
        
        // Setup Mixer -> Destination Stream
        const ctx = audioContextRef.current!;
        
        // Ensure Mic is connected
        if (!inputSourceRef.current) {
             const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
             const mic = ctx.createMediaStreamSource(stream);
             inputSourceRef.current = mic;
        }

        // Create Mixer if missing
        if (!mixerNodeRef.current) {
            mixerNodeRef.current = ctx.createGain();
        }

        inputSourceRef.current?.connect(mixerNodeRef.current!);
        if (desktopSourceRef.current) {
            // Re-connect desktop to mixer if needed
            desktopSourceRef.current.connect(mixerNodeRef.current!);
        }

        // Create Destination for Recorder
        const dest = ctx.createMediaStreamDestination();
        destinationNodeRef.current = dest;
        mixerNodeRef.current!.connect(dest);

        // Init Recorder
        const recorder = new MediaRecorder(dest.stream, { mimeType: 'audio/webm' });
        mediaRecorderRef.current = recorder;

        recorder.ondataavailable = (e) => {
            if (e.data.size > 0) {
                processScribeChunk(e.data);
            }
        };

        // Start Recording with 30s timeslices
        recorder.start(30000); // 30 seconds

        // Initialize Note State
        setIsNoteTaking(true);
        currentStreamedNoteRef.current = "";
        const newId = Date.now().toString();
        activeNoteIdRef.current = newId;
        const newNote: Note = { id: newId, text: "Gravando e gerando resumo... (Atualizações a cada 30s)", timestamp: Date.now() };
        setNotes(prev => [newNote, ...prev]);

    } catch (e) {
        console.error("Error starting scribe", e);
        setIsNoteTaking(false);
    }
  };

  // --- CHAT LOGIC ---
  const updateStreamedMessage = (role: 'user' | 'assistant', text: string) => {
    // Scribe mode uses a different pipeline now, so we ignore chat updates for scribe
    if (isNoteTakingRef.current) return; 

    setMessages(prev => {
      const lastMsg = prev[prev.length - 1];
      if (lastMsg && lastMsg.role === role && !lastMsg.groundingMetadata) {
        return [
          ...prev.slice(0, -1),
          { ...lastMsg, text: lastMsg.text + text }
        ];
      } else {
        return [...prev, { id: Date.now().toString(), role, text, timestamp: Date.now() }];
      }
    });
  };

  const connectLive = async () => {
    try {
      ensureAudioContext();
      setConnectionState(ConnectionState.CONNECTING);
      const apiKey = getApiKey();
      if (!apiKey) throw new Error("API Key not found");
      const ai = new GoogleGenAI({ apiKey });
      aiRef.current = ai;

      // Audio Pipeline: Mic -> Mixer -> Processor
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!audioContextRef.current) return;
      
      const ctx = audioContextRef.current;
      const micSource = ctx.createMediaStreamSource(stream);
      inputSourceRef.current = micSource;
      
      // Create Mixer (Gain Node)
      if (!mixerNodeRef.current) mixerNodeRef.current = ctx.createGain();
      const mixer = mixerNodeRef.current;
      
      // Connect Mic to Mixer
      micSource.connect(mixer);
      
      // If desktop stream exists, connect it too
      if (desktopSourceRef.current) {
          desktopSourceRef.current.connect(mixer);
      }
      
      const processor = ctx.createScriptProcessor(2048, 1, 1);
      processorRef.current = processor;
      
      // Connect Mixer -> Processor -> Dest
      mixer.connect(processor);
      processor.connect(ctx.destination);

      const sessionPromise = ai.live.connect({
        model: LIVE_MODEL,
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: VOICE_NAME } } },
          systemInstruction: getEffectiveInstruction(),
          thinkingConfig: { thinkingBudget: 0 },
          inputAudioTranscription: {},
          outputAudioTranscription: {},
          tools: lunaTools,
        },
        callbacks: {
          onopen: () => {
            console.log("Live Session Opened");
            setConnectionState(ConnectionState.CONNECTED);
          },
          onmessage: async (msg: LiveServerMessage) => {
             const { serverContent, toolCall } = msg;
             if (toolCall) {
               console.log("Live Tool Call:", toolCall);
               const functionResponses = [];
               for (const fc of toolCall.functionCalls) {
                 const response = await executeTool(fc.name, fc.args);
                 functionResponses.push({ id: fc.id, name: fc.name, response: response });
               }
               sessionPromise.then(sess => sess.sendToolResponse({ functionResponses }));
             }

             const base64Audio = serverContent?.modelTurn?.parts?.[0]?.inlineData?.data;
             // Suppress Audio if Note Taking OR Desktop Active
             if (base64Audio && !isNoteTakingRef.current && !desktopSourceRef.current) {
                 await playAudioBuffer(base64Audio, 24000);
             }

             if (serverContent?.inputTranscription?.text) updateStreamedMessage('user', serverContent.inputTranscription.text);
             if (serverContent?.outputTranscription?.text) updateStreamedMessage('assistant', serverContent.outputTranscription.text);
             
             if (serverContent?.interrupted) stopAudio();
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

        // SCRIBE MODE: Handled separately by MediaRecorder
        if (isNoteTakingRef.current) return;

        // PUSH-TO-TALK MODE
        if (inputMode === 'push-to-talk') {
            if (isPushingToTalkRef.current) {
                // Buffer audio locally, do NOT send to API yet
                pcmBufferRef.current.push(new Float32Array(inputData));
            }
            // If not pushing, do nothing (send nothing)
            return;
        }
        
        // VOICE ACTIVITY MODE
        if (currentVol > noiseThreshold) {
            if (sessionRef.current) {
                try {
                    sessionRef.current.sendRealtimeInput({ media: createPcmBlob(inputData) });
                } catch (err) { }
            }
        }
      };
    } catch (e) {
      console.error(e);
      setConnectionState(ConnectionState.ERROR);
    }
  };

  const disconnectLive = () => {
    stopAudio();
    setIsNoteTaking(false);
    pcmBufferRef.current = []; // Clear buffer
    if (processorRef.current) { processorRef.current.disconnect(); processorRef.current = null; }
    if (inputSourceRef.current) { inputSourceRef.current.disconnect(); inputSourceRef.current = null; }
    if (desktopSourceRef.current) { desktopSourceRef.current.disconnect(); desktopSourceRef.current = null; }
    if (sessionPromiseRef.current) { sessionPromiseRef.current.then((session: any) => { if(session.close) session.close(); }); }
    setConnectionState(ConnectionState.DISCONNECTED);
    sessionRef.current = null;
    sessionPromiseRef.current = null;
  };

  const sendTextMessage = async (text: string, imageBase64?: string) => {
    ensureAudioContext();
    const userMsg: Message = { id: Date.now().toString(), role: 'user', text, timestamp: Date.now(), image: imageBase64 };
    setMessages(prev => [...prev, userMsg]);
    setIsProcessing(true);

    try {
      if (connectionState === ConnectionState.CONNECTED && sessionRef.current) {
        if (imageBase64) sessionRef.current.sendRealtimeInput({ media: { mimeType: 'image/jpeg', data: imageBase64.split(',')[1] || imageBase64 } });
        if (text.trim() && typeof sessionRef.current.send === 'function') {
            sessionRef.current.send(text);
        }
        setTimeout(() => setIsProcessing(false), 500); 
        return;
      }

      const apiKey = getApiKey();
      if (!apiKey) return;
      const ai = new GoogleGenAI({ apiKey });

      const generateResponse = async (history: any[], currentParts: any[]) => {
        const contents = [...history, { role: 'user', parts: currentParts }];
        
        const isTaskRequest = /add|adicionar|list|lista|delete|remover|search|buscar|draw|desenhe|paint|pintar/i.test(text);
        if (isTaskRequest) {
           currentParts.push({ text: "\n[SYSTEM: You MUST use a tool for this request. Do not simulate it.]" });
        }
        
        const result = await ai.models.generateContent({
            model: CHAT_MODEL,
            contents: contents,
            config: {
                systemInstruction: getEffectiveInstruction(),
                tools: lunaTools, 
                toolConfig: {
                  functionCallingConfig: { mode: FunctionCallingConfigMode.AUTO }
                }
            }
        });

        const calls = result.candidates?.[0]?.content?.parts?.filter(p => p.functionCall);
        if (calls && calls.length > 0) {
            const functionResponses = await Promise.all(calls.map(async (part) => {
                const call = part.functionCall!;
                const response = await executeTool(call.name, call.args);
                return {
                    functionResponse: {
                        name: call.name,
                        response: response
                    }
                };
            }));
            
            const newHistory = [
                ...contents,
                result.candidates![0].content, 
                { role: 'user', parts: functionResponses }
            ];
            
            const finalResult = await ai.models.generateContent({
                model: CHAT_MODEL,
                contents: newHistory,
                config: { systemInstruction: getEffectiveInstruction() }
            });
            return finalResult;
        }
        return result;
      };

      const history = messagesRef.current.filter(m => !m.hidden).map(msg => ({
        role: msg.role === 'user' ? 'user' : 'model',
        parts: [{ text: msg.text + (msg.image ? " [Image Attached]" : "") }] 
      }));

      const currentParts: any[] = [];
      if (imageBase64) currentParts.push({ inlineData: { mimeType: 'image/jpeg', data: imageBase64.split(',')[1] || imageBase64 } });
      if (text.trim()) currentParts.push({ text: text });

      const chatResponse = await generateResponse(history, currentParts);
      
      const responseText = chatResponse.text || "";
      const metadata = pendingGroundingMetadata.current || chatResponse.candidates?.[0]?.groundingMetadata;
      pendingGroundingMetadata.current = undefined;
      
      const aiMsg: Message = { 
        id: (Date.now() + 1).toString(), 
        role: 'assistant', 
        text: responseText, 
        timestamp: Date.now(),
        groundingMetadata: metadata as any
      };
      setMessages(prev => [...prev, aiMsg]);
      
      setIsProcessing(false);

      // MUTE CHECK: Only play audio if NOT Scribing AND NOT listening to Desktop
      if (!isNoteTakingRef.current && !desktopSourceRef.current) {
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
      }
    } catch (e) {
      console.error("Text Chat Error", e);
      setIsProcessing(false);
    } 
  };

  return {
    connectionState, messages, volume, isAiSpeaking, language, systemInstruction, inputMode, noiseThreshold,
    tasks, manualAddTask, manualToggleTask, manualDeleteTask,
    connectLive, disconnectLive, sendTextMessage, stopAudio, toggleLanguage,
    setSystemInstruction, setInputMode, setNoiseThreshold, setIsPushingToTalk, triggerResponse,
    timerMode, timeLeft, isTimerActive, deepFocusMode, setDeepFocusMode,
    handleStartTimer, handleStopTimer, handleSwitchMode, handleResetTimer,
    isProcessing, clearHistory,
    // Notes
    notes, isNoteTaking, toggleNoteTaking, toggleDesktopAudio, desktopStream: desktopSourceRef.current, manualDeleteNote
  };
};