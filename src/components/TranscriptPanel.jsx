"use client";
import { useEffect, useRef } from "react";
import { useSessionStore } from "@/store/sessionStore";

export default function TranscriptPanel({ isRecording, onToggleRecord, onRefresh }) {
  const chunks = useSessionStore((s) => s.transcriptChunks);
  const isTranscribing = useSessionStore((s) => s.isTranscribing);
  const isGenerating = useSessionStore((s) => s.isGeneratingSuggestions);
  const scrollRef = useRef(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [chunks.length]);

  return (
    <div className="flex h-full flex-col bg-white">
      <div className="border-b border-gray-200 px-4 py-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-gray-500">Transcript</h2>
          <span className="text-xs text-gray-400">{chunks.length} chunk{chunks.length === 1 ? "" : "s"}</span>
        </div>
        <div className="mt-3 flex gap-2">
          <button
            onClick={onToggleRecord}
            className={`flex-1 rounded-md px-3 py-2 text-sm font-medium text-white transition ${
              isRecording ? "bg-red-600 hover:bg-red-700" : "bg-blue-600 hover:bg-blue-700"
            }`}
          >
            {isRecording ? "⏹  Stop" : "🎤  Start"}
          </button>
          <button
            onClick={onRefresh}
            disabled={isGenerating}
            className="rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-700 hover:bg-gray-50 disabled:opacity-50"
            title="Flush audio, transcribe, and refresh suggestions"
          >
            🔄
          </button>
        </div>
        {(isTranscribing || isGenerating) && (
          <p className="mt-2 text-xs text-gray-500">
            {isTranscribing && "Transcribing… "}
            {isGenerating && "Generating suggestions…"}
          </p>
        )}
      </div>

      <div ref={scrollRef} className="scrollbar-thin flex-1 overflow-y-auto px-4 py-3">
        {chunks.length === 0 ? (
          <div className="mt-10 text-center text-sm text-gray-400">
            <p className="text-3xl mb-2">🎤</p>
            <p>Press Start to begin recording.</p>
            <p className="mt-1 text-xs">Audio is transcribed in 30s chunks.</p>
          </div>
        ) : (
          <ul className="space-y-3">
            {chunks.map((c) => (
              <li key={c.id} className="rounded-md bg-gray-50 p-3">
                <div className="mb-1 text-xs text-gray-400">{c.timestamp}</div>
                <div className="text-sm text-gray-800 leading-relaxed">{c.text}</div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
