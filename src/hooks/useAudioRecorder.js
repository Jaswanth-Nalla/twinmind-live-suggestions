"use client";
import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Records mic audio in rolling N-second chunks. Emits a blob for each chunk via onChunk.
 * Seamless: we use a single MediaRecorder with timeslice OR restart cycle. We choose the
 * restart cycle so each blob is an independently-decodable webm file (required for Whisper).
 */
export default function useAudioRecorder({ chunkSeconds = 30, onChunk } = {}) {
  const [isRecording, setIsRecording] = useState(false);
  const [error, setError] = useState("");
  const streamRef = useRef(null);
  const recorderRef = useRef(null);
  const timerRef = useRef(null);
  const shouldContinueRef = useRef(false);
  const chunkSecondsRef = useRef(chunkSeconds);

  useEffect(() => {
    chunkSecondsRef.current = chunkSeconds;
  }, [chunkSeconds]);

  const cleanup = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (recorderRef.current && recorderRef.current.state !== "inactive") {
      try { recorderRef.current.stop(); } catch {}
    }
    recorderRef.current = null;
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
  }, []);

  const startCycle = useCallback(() => {
    if (!streamRef.current || !shouldContinueRef.current) return;

    const mimeCandidates = [
      "audio/webm;codecs=opus",
      "audio/webm",
      "audio/ogg;codecs=opus",
      "audio/mp4",
    ];
    const mimeType = mimeCandidates.find((m) =>
      typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(m)
    ) || "";

    let recorder;
    try {
      recorder = mimeType ? new MediaRecorder(streamRef.current, { mimeType }) : new MediaRecorder(streamRef.current);
    } catch (e) {
      setError("MediaRecorder init failed: " + e.message);
      return;
    }
    recorderRef.current = recorder;
    const parts = [];

    recorder.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) parts.push(e.data);
    };
    recorder.onstop = () => {
      if (parts.length > 0 && onChunk) {
        const blob = new Blob(parts, { type: recorder.mimeType || "audio/webm" });
        onChunk(blob);
      }
      // Schedule next cycle immediately for seamless recording
      if (shouldContinueRef.current) {
        startCycle();
      }
    };

    try {
      recorder.start();
    } catch (e) {
      setError("recorder.start() failed: " + e.message);
      return;
    }

    timerRef.current = setTimeout(() => {
      if (recorderRef.current && recorderRef.current.state === "recording") {
        try { recorderRef.current.stop(); } catch {}
      }
    }, chunkSecondsRef.current * 1000);
  }, [onChunk]);

  const start = useCallback(async () => {
    setError("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      shouldContinueRef.current = true;
      setIsRecording(true);
      startCycle();
    } catch (e) {
      setError("Microphone access denied or unavailable: " + e.message);
      setIsRecording(false);
    }
  }, [startCycle]);

  const stop = useCallback(() => {
    shouldContinueRef.current = false;
    cleanup();
    setIsRecording(false);
  }, [cleanup]);

  // Force flush current chunk without stopping recording
  const flush = useCallback(() => {
    if (recorderRef.current && recorderRef.current.state === "recording") {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      try { recorderRef.current.stop(); } catch {}
    }
  }, []);

  useEffect(() => () => cleanup(), [cleanup]);

  return { isRecording, error, start, stop, flush };
}
