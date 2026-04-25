"use client";
import { create } from "zustand";
import { DEFAULT_SUGGESTION_PROMPT, DEFAULT_DETAIL_PROMPT, DEFAULT_CHAT_PROMPT } from "@/lib/prompts";

const defaultSettings = {
  groqApiKey: "",
  suggestionPrompt: DEFAULT_SUGGESTION_PROMPT,
  detailPrompt: DEFAULT_DETAIL_PROMPT,
  chatPrompt: DEFAULT_CHAT_PROMPT,
  contextWindowChunks: 5,
  detailContextChunks: 0, // 0 = full transcript
  refreshIntervalSeconds: 30,
  whisperLanguage: "en",
};

const loadSettings = () => {
  if (typeof window === "undefined") return defaultSettings;
  try {
    const raw = localStorage.getItem("twinmind_settings");
    if (!raw) return defaultSettings;
    return { ...defaultSettings, ...JSON.parse(raw) };
  } catch {
    return defaultSettings;
  }
};

const persistSettings = (settings) => {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem("twinmind_settings", JSON.stringify(settings));
  } catch {}
};

export const useSessionStore = create((set, get) => ({
  settings: defaultSettings,
  transcriptChunks: [],
  suggestionBatches: [], // newest at index 0
  chatMessages: [],
  isRecording: false,
  isTranscribing: false,
  isGeneratingSuggestions: false,
  errorMessage: "",

  hydrateSettings: () => set({ settings: loadSettings() }),
  updateSettings: (patch) =>
    set((state) => {
      const next = { ...state.settings, ...patch };
      persistSettings(next);
      return { settings: next };
    }),
  resetSettings: () => {
    const fresh = { ...defaultSettings, groqApiKey: get().settings.groqApiKey };
    persistSettings(fresh);
    set({ settings: fresh });
  },

  setRecording: (v) => set({ isRecording: v }),
  setTranscribing: (v) => set({ isTranscribing: v }),
  setGenerating: (v) => set({ isGeneratingSuggestions: v }),
  setError: (msg) => set({ errorMessage: msg || "" }),

  addTranscriptChunk: (chunk) =>
    set((state) => ({ transcriptChunks: [...state.transcriptChunks, chunk] })),

  addSuggestionBatch: (batch) =>
    set((state) => ({ suggestionBatches: [batch, ...state.suggestionBatches] })),

  addChatMessage: (msg) =>
    set((state) => ({ chatMessages: [...state.chatMessages, msg] })),

  updateChatMessage: (id, patch) =>
    set((state) => ({
      chatMessages: state.chatMessages.map((m) => (m.id === id ? { ...m, ...patch } : m)),
    })),

  clearSession: () =>
    set({ transcriptChunks: [], suggestionBatches: [], chatMessages: [], errorMessage: "" }),
}));
