import React, { useState } from 'react';
import { clsx } from 'clsx';
import { Copy, Check, Terminal, Search, ExternalLink, Globe } from 'lucide-react';
import { Message, GroundingMetadata } from '../types';

interface ChatMessageProps {
  message: Message;
  translations: {
    you: string;
    luna: string;
  };
}

interface CodeBlockProps {
  language: string;
  code: string;
}

const CodeBlock: React.FC<CodeBlockProps> = ({ language, code }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="my-3 rounded-lg overflow-hidden border border-slate-700/50 bg-[#0d1117] shadow-lg">
      {/* Header of the code block */}
      <div className="flex items-center justify-between px-3 py-1.5 bg-slate-800/50 border-b border-slate-700/50">
        <div className="flex items-center gap-2">
          <Terminal size={12} className="text-slate-400" />
          <span className="text-xs font-mono text-slate-300 uppercase tracking-wider">
            {language || 'CODE'}
          </span>
        </div>
        <button
          onClick={handleCopy}
          className="flex items-center gap-1.5 text-[10px] text-slate-400 hover:text-white transition-colors py-1 px-2 rounded hover:bg-slate-700"
        >
          {copied ? <Check size={12} className="text-emerald-400" /> : <Copy size={12} />}
          {copied ? 'Copied!' : 'Copy'}
        </button>
      </div>
      {/* Code Content */}
      <div className="p-3 overflow-x-auto custom-scrollbar">
        <pre className="font-mono text-xs md:text-sm leading-relaxed text-slate-300">
          <code>{code}</code>
        </pre>
      </div>
    </div>
  );
};

const GroundingSources = ({ metadata }: { metadata: GroundingMetadata }) => {
  if (!metadata || !metadata.groundingChunks || metadata.groundingChunks.length === 0) return null;

  // Filter chunks that have web data and deduplicate by URI
  const uniqueSources = new Map();
  metadata.groundingChunks.forEach(chunk => {
    if (chunk.web) {
      uniqueSources.set(chunk.web.uri, chunk.web);
    }
  });

  if (uniqueSources.size === 0) return null;

  return (
    <div className="mt-3 pt-3 border-t border-white/10 flex flex-col gap-2">
      {/* Search Queries */}
      {metadata.webSearchQueries && metadata.webSearchQueries.length > 0 && (
        <div className="flex flex-wrap gap-2 mb-1">
            {metadata.webSearchQueries.map((query, idx) => (
                <div key={idx} className="flex items-center gap-1 text-[10px] text-slate-400 bg-black/20 px-2 py-1 rounded-full">
                    <Search size={10} />
                    <span>"{query}"</span>
                </div>
            ))}
        </div>
      )}

      {/* Source Links */}
      <div className="grid grid-cols-1 gap-1">
        {Array.from(uniqueSources.values()).map((source, idx) => (
          <a 
            key={idx}
            href={source.uri}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 p-2 rounded bg-white/5 hover:bg-white/10 transition-colors group text-left"
          >
            <div className="min-w-[20px] h-[20px] rounded-full bg-slate-700 flex items-center justify-center text-slate-300">
               <Globe size={12} />
            </div>
            <div className="flex-1 min-w-0">
               <div className="text-xs font-medium text-pink-300 truncate group-hover:text-pink-200">
                 {source.title}
               </div>
               <div className="text-[10px] text-slate-500 truncate">
                 {source.uri}
               </div>
            </div>
            <ExternalLink size={12} className="text-slate-500 opacity-0 group-hover:opacity-100 transition-opacity" />
          </a>
        ))}
      </div>
    </div>
  );
};

export const ChatMessage: React.FC<ChatMessageProps> = ({ message, translations }) => {
  const isUser = message.role === 'user';

  // Parser logic to separate text from code blocks
  const renderContent = (text: string) => {
    // Regex to split by code blocks: ```language\ncode```
    const regex = /```(\w+)?\n([\s\S]*?)```/g;
    
    interface Part {
      type: 'text' | 'code';
      content: string;
      language?: string;
    }
    const parts: Part[] = [];
    
    let lastIndex = 0;
    let match;

    while ((match = regex.exec(text)) !== null) {
      if (match.index > lastIndex) {
        parts.push({ type: 'text', content: text.slice(lastIndex, match.index) });
      }
      parts.push({ type: 'code', language: match[1] || '', content: match[2] });
      lastIndex = regex.lastIndex;
    }
    if (lastIndex < text.length) {
      parts.push({ type: 'text', content: text.slice(lastIndex) });
    }

    return parts.map((part, index) => {
      if (part.type === 'code') {
        return <CodeBlock key={index} language={part.language || ''} code={part.content} />;
      }
      return (
        <p key={index} className="whitespace-pre-wrap mb-1 last:mb-0">
          {part.content}
        </p>
      );
    });
  };

  return (
    <div 
      className={clsx(
        "flex flex-col max-w-[90%] md:max-w-[85%]",
        isUser ? "self-end items-end" : "self-start items-start"
      )}
    >
      <div className={clsx(
        "px-4 py-3 rounded-2xl text-sm shadow-md transition-all overflow-hidden w-full",
        isUser 
          ? "bg-gradient-to-br from-purple-600 to-purple-700 text-white rounded-br-none border border-purple-500/30"
          : "bg-slate-800/90 text-slate-200 rounded-bl-none border border-slate-700/50 backdrop-blur-sm"
      )}>
        {/* Render Image if present */}
        {message.image && (
          <div className="mb-3 rounded-lg overflow-hidden border border-white/10">
            <img 
              src={message.image} 
              alt="Uploaded content" 
              className="max-w-full h-auto max-h-[200px] object-cover"
            />
          </div>
        )}

        {renderContent(message.text)}

        {/* Render Google Search Results if present */}
        {message.groundingMetadata && (
            <GroundingSources metadata={message.groundingMetadata} />
        )}
      </div>
      
      <span className="text-[10px] text-slate-500 mt-1 px-1 opacity-70">
         {isUser ? translations.you : translations.luna}
      </span>
    </div>
  );
};