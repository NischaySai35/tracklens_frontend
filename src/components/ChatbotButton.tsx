import React, { useState, useEffect, useRef } from 'react';
import { useUser } from '../context/UserContext';

export function ChatbotButton() {
  const { currentUser } = useUser();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<{ role: string; content: string; ts?: string }[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  // auto-scroll to bottom when messages update
  useEffect(() => {
    const el = containerRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [messages, loading]);

  const initials = (currentUser?.name || '')
    .split(' ')
    .map(n => n[0] || '')
    .join('')
    .toUpperCase()
    .slice(0, 2) || 'AI';

  const nowTs = () => new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  const sendMessage = async () => {
    if (!input.trim() || !currentUser) return;
    const userMsg = { role: 'user', content: input.trim(), ts: nowTs() };
    setMessages(prev => [...prev, userMsg]);
    const msg = input.trim();
    setInput('');
    setLoading(true);

    try {
      const res = await fetch(
        `${import.meta.env.VITE_API_URL || 'http://localhost:3001'}/ai/chat`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            message: msg,
            userId: currentUser?.id
          })
        }
      );

      const data = await res.json();
      const botMsg = {
        role: 'assistant',
        content: data?.reply || 'No reply',
        ts: nowTs()
      };
      setMessages(prev => [...prev, botMsg]);
    } catch (err) {
      setMessages(prev => [
        ...prev,
        { role: 'assistant', content: 'Error contacting AI', ts: nowTs() }
      ]);
      console.error('Chatbot send error', err);
    } finally {
      setLoading(false);
    }
  };

  // send on Enter, newline with Shift+Enter
  const onKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  // small helper to limit messages to last 80
  useEffect(() => {
    if (messages.length > 80) {
      setMessages(prev => prev.slice(prev.length - 80));
    }
  }, [messages]);

  if (!currentUser) return null;

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="fixed right-5 bottom-5 z-50 bg-emerald-500 hover:bg-emerald-600 text-white px-4 py-3 rounded-full shadow-lg flex items-center gap-2"
        aria-label="Open chatbot"
      >
        <span className="font-semibold">AI</span>
      </button>

      {open && (
        <div className="fixed right-5 bottom-20 z-50 w-96 bg-white border rounded-lg shadow-xl flex flex-col overflow-hidden">
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 bg-gradient-to-r from-emerald-50 to-white border-b">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-emerald-500 text-white flex items-center justify-center font-semibold">
                {initials}
              </div>
              <div>
                <div className="text-sm font-semibold text-slate-800">AI Assistant</div>
                <div className="text-xs text-slate-500">Ask about your spending</div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  setMessages([]);
                  setOpen(false);
                }}
                className="text-sm text-slate-500 hover:text-slate-700 px-2 py-1"
                title="Close"
              >
                Close
              </button>
            </div>
          </div>

          {/* Messages */}
          <div
            ref={containerRef}
            className="flex-1 p-3 space-y-3 overflow-auto scrollbar-thin scrollbar-thumb-slate-200 bg-slate-50"
            style={{ minHeight: 220, maxHeight: 320 }}
          >
            {messages.length === 0 && (
              <div className="text-center text-sm text-slate-500 mt-8">
                Try asking: "How can I save on food this month?"
              </div>
            )}

            {messages.map((m, i) => (
              <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className={`${m.role === 'user' ? 'bg-emerald-100 text-slate-900' : 'bg-white text-slate-800'} max-w-[80%] p-3 rounded-lg shadow-sm border`}>
                  <div className="text-sm whitespace-pre-wrap">{m.content}</div>
                  <div className="text-xs text-slate-400 mt-1 text-right">{m.ts}</div>
                </div>
              </div>
            ))}

            {loading && (
              <div className="flex justify-start">
                <div className="bg-white p-2 rounded-md shadow-sm border text-sm text-slate-700">
                  <span className="animate-pulse">AI is typing...</span>
                </div>
              </div>
            )}
          </div>

          {/* Input */}
          <div className="px-3 py-2 border-t bg-white">
            <div className="flex gap-2 items-end">
              <textarea
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={onKeyDown}
                placeholder="Ask about your spending... (Enter to send, Shift+Enter for newline)"
                className="flex-1 resize-none border rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-200"
                rows={1}
              />
              <button
                onClick={sendMessage}
                disabled={loading || !input.trim()}
                className="bg-emerald-500 hover:bg-emerald-600 text-white px-4 py-2 rounded-md"
              >
                {loading ? 'Sending...' : 'Send'}
              </button>
            </div>
            <div className="text-xs text-slate-400 mt-1">Tip: Enter to send, Shift+Enter for newline</div>
          </div>
        </div>
      )}
    </>
  );
}
