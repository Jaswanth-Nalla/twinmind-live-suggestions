"use client";

const TYPE_META = {
  QUESTION_TO_ASK: { label: "Question", icon: "❓", bg: "bg-indigo-50", fg: "text-indigo-700", ring: "ring-indigo-200" },
  TALKING_POINT: { label: "Talking Point", icon: "💬", bg: "bg-amber-50", fg: "text-amber-700", ring: "ring-amber-200" },
  ANSWER: { label: "Answer", icon: "💡", bg: "bg-emerald-50", fg: "text-emerald-700", ring: "ring-emerald-200" },
  FACT_CHECK: { label: "Fact Check", icon: "🔍", bg: "bg-rose-50", fg: "text-rose-700", ring: "ring-rose-200" },
  CLARIFICATION: { label: "Clarify", icon: "📖", bg: "bg-sky-50", fg: "text-sky-700", ring: "ring-sky-200" },
  ACTION_ITEM: { label: "Action Item", icon: "✅", bg: "bg-violet-50", fg: "text-violet-700", ring: "ring-violet-200" },
};

export default function SuggestionCard({ suggestion, onClick }) {
  const meta = TYPE_META[suggestion.type] || TYPE_META.TALKING_POINT;
  return (
    <button
      onClick={() => onClick(suggestion)}
      className={`group w-full rounded-lg border border-gray-200 bg-white p-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-blue-400 hover:shadow-md`}
    >
      <div className="mb-2 flex items-center gap-2">
        <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ${meta.bg} ${meta.fg} ring-1 ring-inset ${meta.ring}`}>
          <span>{meta.icon}</span>
          <span>{meta.label}</span>
        </span>
      </div>
      <h3 className="text-sm font-semibold text-gray-900 group-hover:text-blue-700">{suggestion.title}</h3>
      <p className="mt-1 text-sm text-gray-600 leading-relaxed">{suggestion.description}</p>
      <div className="mt-3 text-xs text-blue-600 opacity-0 group-hover:opacity-100">Click for detailed answer →</div>
    </button>
  );
}
