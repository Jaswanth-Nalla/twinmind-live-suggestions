"use client";
import { useSessionStore } from "@/store/sessionStore";
import SuggestionCard from "./SuggestionCard";
import { relativeTime } from "@/lib/utils";

function SkeletonCard() {
  return (
    <div className="w-full rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
      <div className="mb-2 h-4 w-20 animate-pulse rounded bg-gray-200" />
      <div className="mb-2 h-4 w-3/4 animate-pulse rounded bg-gray-200" />
      <div className="h-3 w-full animate-pulse rounded bg-gray-100" />
      <div className="mt-1 h-3 w-5/6 animate-pulse rounded bg-gray-100" />
    </div>
  );
}

export default function SuggestionsPanel({ onSelectSuggestion }) {
  const batches = useSessionStore((s) => s.suggestionBatches);
  const isGenerating = useSessionStore((s) => s.isGeneratingSuggestions);
  const error = useSessionStore((s) => s.errorMessage);

  return (
    <div className="flex h-full flex-col bg-gray-50">
      <div className="border-b border-gray-200 bg-white px-4 py-3">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-gray-500">Live Suggestions</h2>
        <p className="mt-0.5 text-xs text-gray-400">
          3 AI-powered suggestions · newest on top · click for details
        </p>
      </div>

      <div className="scrollbar-thin flex-1 overflow-y-auto p-4 space-y-6">
        {error && (
          <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>
        )}

        {isGenerating && (
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium uppercase tracking-wide text-blue-600">Generating…</span>
            </div>
            <SkeletonCard />
            <SkeletonCard />
            <SkeletonCard />
          </section>
        )}

        {batches.length === 0 && !isGenerating && !error && (
          <div className="mt-10 text-center text-sm text-gray-400">
            <p className="text-3xl mb-2">💡</p>
            <p>Suggestions will appear here as you talk.</p>
            <p className="mt-1 text-xs">Each batch = 3 contextual suggestions.</p>
          </div>
        )}

        {batches.map((batch) => (
          <section key={batch.id} className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium uppercase tracking-wide text-gray-500">
                Batch #{batch.batchNumber}
              </span>
              <span className="text-xs text-gray-400">{relativeTime(batch.createdAt)} · {batch.timestamp}</span>
            </div>
            {batch.suggestions.map((s) => (
              <SuggestionCard key={s.id} suggestion={s} onClick={onSelectSuggestion} />
            ))}
          </section>
        ))}
      </div>
    </div>
  );
}
