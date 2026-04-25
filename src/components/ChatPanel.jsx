"use client";
import { useEffect, useRef, useState } from "react";
import { useSessionStore } from "@/store/sessionStore";
import ChatMessage from "./ChatMessage";

export default function ChatPanel({ onSend }) {
  const messages = useSessionStore((s) => s.chatMessages);
  const [input, setInput] = useState("");
  const [isSending, setIsSending] = useState(false);
  const listRef = useRef(null);

  useEffect(() => {
    if (listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight;
  }, [messages]);

  const submit = async (e) => {
    e?.preventDefault();
    const text = input.trim();
    if (!text || isSending) return;
    setInput("");
    setIsSending(true);
    try {
      await onSend(text);
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="flex h-full flex-col bg-white">
      <div className="border-b border-gray-200 px-4 py-3">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-gray-500">Chat</h2>
        <p className="mt-0.5 text-xs text-gray-400">Click a suggestion or ask your own question</p>
      </div>

      <div ref={listRef} className="scrollbar-thin flex-1 overflow-y-auto px-4 py-4 space-y-4">
        {messages.length === 0 ? (
          <div className="mt-10 text-center text-sm text-gray-400">
            <p className="text-3xl mb-2">💬</p>
            <p>No messages yet.</p>
            <p className="mt-1 text-xs">Click a suggestion or type a question below.</p>
          </div>
        ) : (
          messages.map((m) => <ChatMessage key={m.id} message={m} />)
        )}
      </div>

      <form onSubmit={submit} className="border-t border-gray-200 bg-white p-3">
        <div className="flex gap-2">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask a question about the conversation..."
            className="flex-1 rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
          />
          <button
            type="submit"
            disabled={!input.trim() || isSending}
            className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
          >
            Send
          </button>
        </div>
      </form>
    </div>
  );
}
