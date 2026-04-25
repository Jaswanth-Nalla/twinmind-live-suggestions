"use client";

function renderContent(text) {
  // lightweight markdown-ish rendering: split into paragraphs, preserve bullets
  const lines = text.split("\n");
  const blocks = [];
  let current = [];
  let inList = false;
  let listItems = [];

  const flushPara = () => {
    if (current.length) {
      blocks.push({ type: "p", text: current.join(" ") });
      current = [];
    }
  };
  const flushList = () => {
    if (listItems.length) {
      blocks.push({ type: "ul", items: listItems });
      listItems = [];
    }
    inList = false;
  };

  for (const line of lines) {
    const trimmed = line.trim();
    if (/^[-*•]\s+/.test(trimmed)) {
      flushPara();
      inList = true;
      listItems.push(trimmed.replace(/^[-*•]\s+/, ""));
    } else if (/^#{1,4}\s+/.test(trimmed)) {
      flushPara();
      flushList();
      const level = trimmed.match(/^(#+)/)[1].length;
      blocks.push({ type: "h", level, text: trimmed.replace(/^#+\s+/, "") });
    } else if (trimmed === "") {
      flushPara();
      flushList();
    } else {
      if (inList) flushList();
      current.push(trimmed);
    }
  }
  flushPara();
  flushList();
  return blocks;
}

function InlineText({ text }) {
  // bold **x** and italic *x*
  const parts = [];
  let rest = text;
  let key = 0;
  while (rest.length) {
    const bold = rest.match(/\*\*(.+?)\*\*/);
    if (bold && bold.index !== undefined) {
      if (bold.index > 0) parts.push(<span key={key++}>{rest.slice(0, bold.index)}</span>);
      parts.push(<strong key={key++} className="font-semibold">{bold[1]}</strong>);
      rest = rest.slice(bold.index + bold[0].length);
    } else {
      parts.push(<span key={key++}>{rest}</span>);
      rest = "";
    }
  }
  return <>{parts}</>;
}

export default function ChatMessage({ message }) {
  const isUser = message.role === "user";
  const blocks = renderContent(message.content || "");

  return (
    <div className={`flex ${isUser ? "justify-end" : "justify-start"}`}>
      <div
        className={`max-w-[90%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
          isUser
            ? "bg-blue-600 text-white rounded-br-sm"
            : "bg-gray-100 text-gray-800 rounded-bl-sm"
        }`}
      >
        {message.triggeredBy && (
          <div className={`mb-1 text-[11px] uppercase tracking-wide ${isUser ? "text-blue-100" : "text-gray-500"}`}>
            {message.triggeredBy.type.replace(/_/g, " ").toLowerCase()}
          </div>
        )}
        {blocks.length === 0 && message.streaming ? (
          <span className="blink-cursor">&nbsp;</span>
        ) : (
          <div className="space-y-2">
            {blocks.map((b, i) => {
              if (b.type === "h") {
                const level = Math.min(Math.max(b.level, 1), 4);
                const sizes = { 1: "text-base", 2: "text-base", 3: "text-sm", 4: "text-sm" };
                return (
                  <div key={i} className={`font-semibold ${sizes[level]}`}>
                    <InlineText text={b.text} />
                  </div>
                );
              }
              if (b.type === "ul") {
                return (
                  <ul key={i} className="list-disc pl-5 space-y-1">
                    {b.items.map((it, j) => (
                      <li key={j}><InlineText text={it} /></li>
                    ))}
                  </ul>
                );
              }
              return (
                <p key={i}>
                  <InlineText text={b.text} />
                  {message.streaming && i === blocks.length - 1 && <span className="blink-cursor" />}
                </p>
              );
            })}
          </div>
        )}
        <div className={`mt-1 text-[10px] ${isUser ? "text-blue-100" : "text-gray-400"}`}>{message.timestamp}</div>
      </div>
    </div>
  );
}
