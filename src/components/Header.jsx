"use client";
import { useSessionStore } from "@/store/sessionStore";

export default function Header({ onOpenSettings, onExport }) {
  const isRecording = useSessionStore((s) => s.isRecording);
  return (
    <header className="flex items-center justify-between border-b border-gray-200 bg-white px-6 py-3">
      <div className="flex items-center gap-3">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600 text-white font-bold">T</div>
        <div>
          <h1 className="text-lg font-semibold text-gray-900">TwinMind Live Suggestions</h1>
          <p className="text-xs text-gray-500">
            {isRecording ? (
              <span className="inline-flex items-center gap-1.5">
                <span className="recording-pulse inline-block h-2 w-2 rounded-full bg-red-500" />
                Recording live
              </span>
            ) : (
              "AI meeting copilot"
            )}
          </p>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <button
          onClick={onExport}
          className="rounded-md border border-gray-300 bg-white px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-50"
        >
          📥 Export
        </button>
        <button
          onClick={onOpenSettings}
          className="rounded-md border border-gray-300 bg-white px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-50"
        >
          ⚙️ Settings
        </button>
      </div>
    </header>
  );
}
