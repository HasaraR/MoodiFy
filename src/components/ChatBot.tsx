'use client';

import React, { useState, useEffect, useRef } from 'react';

interface Message {
  role: 'user' | 'bot';
  content: string;
}

const ChatIcon = ({ className = "w-6 h-6" }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
    <path strokeLinecap="round" strokeLinejoin="round" d="M8 10h.01M12 10h.01M16 10h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
  </svg>
);

const CloseIcon = ({ className = "w-6 h-6" }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
  </svg>
);

const SendIcon = ({ className = "w-5 h-5" }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
    <path strokeLinecap="round" strokeLinejoin="round" d="M6 12L3.269 3.126A59.768 59.768 0 0121.485 12 59.77 59.77 0 013.27 20.876L5.999 12zm0 0h7.5" />
  </svg>
);

const ResetIcon = ({ className = "w-5 h-5" }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
    <path strokeLinecap="round" strokeLinejoin="round" d="M3 4v6h6M4.5 15a8 8 0 101.9-8.2L3 10" />
  </svg>
);

const initialMessages: Message[] = [
  { role: 'bot', content: "Hi there! I'm MoodiFy AI. How can I help you today?" }
];

const suggestedPrompts = [
  'I feel stressed. Can you suggest a quick reset?',
  'How do I get mood-based recommendations?',
  'Give me a gentle journaling prompt.',
];

export default function ChatBot() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>(initialMessages);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [replyError, setReplyError] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    if (isOpen) {
      scrollToBottom();
    }
  }, [messages, isOpen]);

  const requestReply = async (conversation: Message[]) => {
    setIsLoading(true);
    setReplyError('');

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: conversation.map((message) => ({ role: message.role, content: message.content })) }),
      });

      const data: { content?: unknown; error?: unknown } = await response.json();
      const responseContent = data.content;
      if (!response.ok || typeof responseContent !== 'string' || !responseContent.trim()) {
        throw new Error(typeof data.error === 'string' ? data.error : 'The assistant could not respond. Please try again.');
      }
      setMessages((current) => [...current, { role: 'bot', content: responseContent }]);
    } catch (error) {
      console.error('Chat request failed:', error);
      setReplyError(error instanceof Error ? error.message : 'Sorry, I could not connect. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSend = async (message = input) => {
    const userMessage = message.trim();
    if (!userMessage || isLoading || userMessage.length > 1000) return;

    const conversation = [...messages, { role: 'user' as const, content: userMessage }];
    setInput('');
    setMessages(conversation);
    await requestReply(conversation);
  };

  const handleRetry = () => {
    if (isLoading) return;
    void requestReply(messages);
  };

  const handleReset = () => {
    if (isLoading) return;
    setMessages(initialMessages);
    setInput('');
    setReplyError('');
  };

  const renderMessageContent = (content: string) => {
    const linkRegex = /\[([^\]]+)\]\(([^)]+)\)/g;
    const parts = [];
    let lastIndex = 0;
    let match;

    while ((match = linkRegex.exec(content)) !== null) {
      if (match.index > lastIndex) {
        parts.push(content.substring(lastIndex, match.index));
      }
      const href = match[2].trim();
      const isInternalLink = href.startsWith('/') && !href.startsWith('//');
      let isExternalLink = false;
      try {
        const parsedUrl = new URL(href);
        isExternalLink = parsedUrl.protocol === 'https:' || parsedUrl.protocol === 'http:';
      } catch {
        isExternalLink = false;
      }
      parts.push(isInternalLink || isExternalLink
        ? (
          <a
            key={match.index}
            href={href}
            target={isExternalLink ? '_blank' : undefined}
            rel={isExternalLink ? 'noopener noreferrer' : undefined}
            className="font-semibold text-teal-700 underline decoration-teal-300 underline-offset-2 transition-colors hover:text-teal-900"
          >
            {match[1]}
          </a>
        )
        : match[1]
      );
      lastIndex = match.index + match[0].length;
    }
    
    if (lastIndex < content.length) {
      parts.push(content.substring(lastIndex));
    }

    return parts.length > 0 ? parts : content;
  };

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col items-end sm:bottom-5 sm:right-5">
      {/* Chat Window */}
      {isOpen && (
        <section
          id="moodify-chat-panel"
          aria-label="MoodiFy AI chat"
          className="mb-3 flex h-[min(500px,calc(100dvh-92px))] min-h-[220px] w-[min(360px,calc(100vw-32px))] flex-col overflow-hidden rounded-[22px] border border-slate-200 bg-white shadow-[0_20px_60px_rgba(15,23,42,0.20)] animate-in fade-in slide-in-from-bottom-4 duration-300 sm:w-[360px]"
        >
          {/* Header */}
          <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50 px-4 py-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-teal-500 to-cyan-500 shadow-sm">
                <ChatIcon className="h-4 w-4 text-white" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-800">MoodiFy AI</h3>
                <div className="mt-0.5 flex items-center gap-1.5">
                  <div className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  <span className="text-[9px] font-semibold uppercase tracking-[0.14em] text-slate-400">Wellness assistant</span>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={handleReset}
                disabled={isLoading || messages.length === 1}
                aria-label="Start a new conversation"
                title="Start a new conversation"
                className="flex h-8 w-8 items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-200/70 hover:text-teal-700 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ResetIcon className="h-4 w-4" />
              </button>
              <button
              type="button"
              onClick={() => setIsOpen(false)}
              aria-label="Close chat"
              className="flex h-8 w-8 items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-200/70 hover:text-slate-700"
            >
              <CloseIcon className="h-4 w-4" />
            </button>
            </div>
          </div>

          {/* Messages */}
          <div role="log" aria-live="polite" aria-relevant="additions text" aria-label="Conversation" className="flex-1 space-y-3 overflow-y-auto bg-white px-4 py-4 [scrollbar-width:thin] [&::-webkit-scrollbar]:w-1 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-slate-200">
            {messages.map((msg, i) => (
              <div
                key={i}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[88%] break-words whitespace-pre-wrap rounded-2xl px-3 py-2 text-[13px] leading-5 ${
                    msg.role === 'user'
                      ? 'rounded-br-md border border-teal-600 bg-teal-600 text-white'
                      : 'rounded-bl-md border border-slate-200 bg-slate-50 text-slate-700'
                  }`}
                >
                  {renderMessageContent(msg.content)}
                </div>
              </div>
            ))}
            {messages.length === 1 && !isLoading && (
              <div className="space-y-2 pt-1">
                <p className="text-[10px] font-semibold text-slate-500">Try asking:</p>
                {suggestedPrompts.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => void handleSend(prompt)}
                    className="block w-full rounded-xl border border-teal-100 bg-teal-50/70 px-3 py-2 text-left text-[11px] leading-4 text-teal-900 transition hover:border-teal-200 hover:bg-teal-50 focus:outline-none focus:ring-2 focus:ring-teal-200"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            )}
            {replyError && (
              <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
                <p>{replyError}</p>
                <button
                  type="button"
                  onClick={handleRetry}
                  className="mt-2 font-bold underline underline-offset-2 hover:text-rose-950"
                >
                  Try again
                </button>
              </div>
            )}
            {isLoading && (
              <div className="flex justify-start" role="status" aria-label="MoodiFy AI is thinking">
                <div className="flex gap-1 rounded-2xl rounded-bl-md border border-slate-200 bg-slate-50 px-3 py-3">
                  <div className="h-1.5 w-1.5 animate-bounce rounded-full bg-slate-400" />
                  <div className="h-1.5 w-1.5 animate-bounce rounded-full bg-slate-400 [animation-delay:0.2s]" />
                  <div className="h-1.5 w-1.5 animate-bounce rounded-full bg-slate-400 [animation-delay:0.4s]" />
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Input */}
          <div className="border-t border-slate-100 bg-slate-50 p-3">
            <label htmlFor="moodify-chat-input" className="sr-only">Message MoodiFy AI</label>
            <div className="flex items-end gap-2">
              <textarea
                id="moodify-chat-input"
                value={input}
                maxLength={1000}
                rows={2}
                onChange={(event) => setInput(event.currentTarget.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' && !event.shiftKey) {
                    event.preventDefault();
                    void handleSend();
                  }
                }}
                disabled={isLoading}
                placeholder="Ask MoodiFy AI..."
                className="max-h-24 min-h-10 flex-1 resize-y rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-[13px] leading-5 text-slate-800 placeholder-slate-400 transition focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-100 disabled:opacity-60"
              />
              <button
                type="button"
                onClick={() => void handleSend()}
                disabled={!input.trim() || input.length > 1000 || isLoading}
                aria-label="Send message"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-teal-700 transition hover:bg-teal-100 disabled:cursor-not-allowed disabled:text-slate-300"
              >
                <SendIcon className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-1.5 text-[9px] text-slate-400">Enter to send · Shift+Enter for a new line</p>
          </div>
        </section>
      )}

      {/* Floating Toggle Button */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        aria-label={isOpen ? 'Close chat' : 'Open MoodiFy chat'}
        aria-expanded={isOpen}
        aria-controls="moodify-chat-panel"
        className={`flex h-12 w-12 items-center justify-center rounded-full shadow-xl transition-all duration-300 hover:scale-105 active:scale-95 ${
          isOpen 
            ? 'border border-slate-200 bg-white text-slate-600' 
            : 'border border-white/40 bg-gradient-to-br from-teal-500 to-cyan-500 text-white'
        }`}
      >
        {isOpen ? <CloseIcon className="h-5 w-5" /> : <ChatIcon className="h-5 w-5" />}
      </button>
    </div>
  );
}
