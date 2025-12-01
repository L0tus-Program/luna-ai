import React, { useState } from 'react';
import { clsx } from 'clsx';
import { Copy, Check, Terminal } from 'lucide-react';
import { Message } from '../types';

interface ChatMessageProps {
  message: Message;
  translations: {
    you: string;
    luna: string;
  };
}

const CodeBlock = ({ language, code }: { language: string; code: string }) => {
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

export const ChatMessage: React.FC<ChatMessageProps> = ({ message, translations }) => {
  const isUser = message.role === 'user';

  // Parser logic to separate text from code blocks
  const renderContent = (text: string) => {
    // Regex to split by code blocks: ```language\ncode```
    // Captures: 1. Language (optional), 2. Code content
    const regex = /```(\w+)?\n([\s\S]*?)```/g;
    
    const parts = [];
    let lastIndex = 0;
    let match;

    while ((match = regex.exec(text)) !== null) {
      // Push preceding text if exists
      if (match.index > lastIndex) {
        parts.push({
          type: 'text',
          content: text.slice(lastIndex, match.index)
        });
      }

      // Push code block
      parts.push({
        type: 'code',
        language: match[1] || '',
        content: match[2]
      });

      lastIndex = regex.lastIndex;
    }

    // Push remaining text
    if (lastIndex < text.length) {
      parts.push({
        type: 'text',
        content: text.slice(lastIndex)
      });
    }

    return parts.map((part, index) => {
      if (part.type === 'code') {
        return <CodeBlock key={index} language={part.language} code={part.content} />;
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
        "px-4 py-3 rounded-2xl text-sm shadow-md transition-all overflow-hidden",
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
      </div>
      
      <span className="text-[10px] text-slate-500 mt-1 px-1 opacity-70">
         {isUser ? translations.you : translations.luna}
      </span>
    </div>
  );
};