"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Header from "@/components/Header";
import TranscriptPanel from "@/components/TranscriptPanel";
import SuggestionsPanel from "@/components/SuggestionsPanel";
import ChatPanel from "@/components/ChatPanel";
import SettingsModal from "@/components/SettingsModal";
import { useSessionStore } from "@/store/sessionStore";
import useAudioRecorder from "@/hooks/useAudioRecorder";
import useTranscription from "@/hooks/useTranscription";
import useSuggestions from "@/hooks/useSuggestions";
import useChat from "@/hooks/useChat";

export default function Page() {
  const [mounted, setMounted] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const hydrateSettings = useSessionStore((s) => s.hydrateSettings);
  const settings = useSessionStore((s) => s.settings);
  const transcriptChunks = useSessionStore((s) => s.transcriptChunks);
  const suggestionBatches = useSessionStore((s) => s.suggestionBatches);
  const chatMessages = useSessionStore((s) => s.chatMessages);

  const { ingestBlob } = useTranscription();
  const { refresh: refreshSuggestions } = useSuggestions();
  const { sendDirectMessage, sendSuggestionClick } = useChat();

  const onChunkRef = useRef(async () => {});
  onChunkRef.current = async (blob) => {
    const chunk = await ingestBlob(blob);
    if (chunk) {
      // Auto-generate suggestions after each new transcript chunk
      refreshSuggestions();
    }
  };

  const { isRecording, start, stop, flush, error: recError } = useAudioRecorder({
    chunkSeconds: settings.refreshIntervalSeconds || 30,
    onChunk: (blob) => onChunkRef.current(blob),
  });

  useEffect(() => {
    hydrateSettings();
    setMounted(true);
  }, [hydrateSettings]);

  useEffect(() => {
    useSessionStore.setState({ isRecording });
  }, [isRecording]);

  useEffect(() => {
    if (recError) useSessionStore.getState().setError(recError);
  }, [recError]);

  // Auto-open settings if no API key
  useEffect(() => {
    if (mounted && !settings.groqApiKey) {
      setSettingsOpen(true);
    }
  }, [mounted, settings.groqApiKey]);

  const handleToggleRecord = useCallback(() => {
    if (!settings.groqApiKey) {
      setSettingsOpen(true);
      return;
    }
    if (isRecording) stop();
    else start();
  }, [isRecording, start, stop, settings.groqApiKey]);

  const handleRefresh = useCallback(() => {
    if (isRecording) {
      // flush current chunk; onChunk will transcribe + trigger suggestions
      flush();
    } else {
      refreshSuggestions();
    }
  }, [flush, isRecording, refreshSuggestions]);

  const handleExport = useCallback(() => {
    const data = {
      exportedAt: new Date().toISOString(),
      session: {
        transcript: transcriptChunks.map((c) => ({ timestamp: c.timestamp, text: c.text, createdAt: c.createdAt })),
        suggestions: suggestionBatches
          .slice()
          .reverse()
          .map((b) => ({
            timestamp: b.timestamp,
            createdAt: b.createdAt,
            batchNumber: b.batchNumber,
            suggestions: b.suggestions.map((s) => ({
              type: s.type,
              title: s.title,
              description: s.description,
            })),
          })),
        chat: chatMessages.map((m) => ({
          timestamp: m.timestamp,
          createdAt: m.createdAt,
          role: m.role,
          content: m.content,
          triggeredBy: m.triggeredBy || null,
        })),
      },
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `twinmind-session-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }, [transcriptChunks, suggestionBatches, chatMessages]);

  if (!mounted) {
    return <div className="flex h-screen items-center justify-center text-gray-400">Loading…</div>;
  }

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-white">
      <Header onOpenSettings={() => setSettingsOpen(true)} onExport={handleExport} />

      <main className="grid flex-1 min-h-0 grid-cols-1 md:grid-cols-[320px_1fr_380px]">
        <section className="min-h-0 border-r border-gray-200">
          <TranscriptPanel
            isRecording={isRecording}
            onToggleRecord={handleToggleRecord}
            onRefresh={handleRefresh}
          />
        </section>
        <section className="min-h-0 border-r border-gray-200">
          <SuggestionsPanel onSelectSuggestion={sendSuggestionClick} />
        </section>
        <section className="min-h-0">
          <ChatPanel onSend={sendDirectMessage} />
        </section>
      </main>

      <SettingsModal open={settingsOpen} onClose={() => setSettingsOpen(false)} />
    </div>
  );
}
