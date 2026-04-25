const GROQ_BASE = "https://api.groq.com/openai/v1";

export async function transcribeAudio(audioBlob, apiKey, { language = "en", prompt = "" } = {}) {
  if (!apiKey) throw new Error("Missing Groq API key");
  const formData = new FormData();
  formData.append("file", audioBlob, "audio.webm");
  formData.append("model", "whisper-large-v3");
  if (language) formData.append("language", language);
  formData.append("response_format", "text");
  if (prompt) formData.append("prompt", prompt.slice(-800));

  const response = await fetch(`${GROQ_BASE}/audio/transcriptions`, {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}` },
    body: formData,
  });
  if (!response.ok) {
    const err = await response.text();
    throw new Error(`Transcription failed: ${response.status} ${err}`);
  }
  const text = await response.text();
  return text.trim();
}

export async function generateSuggestions(systemPrompt, apiKey) {
  if (!apiKey) throw new Error("Missing Groq API key");
  const response = await fetch(`${GROQ_BASE}/chat/completions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "openai/gpt-oss-120b",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: "Generate exactly 3 suggestions based on the conversation context above. Return only JSON." },
      ],
      temperature: 0.7,
      max_tokens: 1200,
      response_format: { type: "json_object" },
    }),
  });
  if (!response.ok) {
    const err = await response.text();
    throw new Error(`Suggestion generation failed: ${response.status} ${err}`);
  }
  const data = await response.json();
  const content = data.choices?.[0]?.message?.content || "{}";
  try {
    const parsed = JSON.parse(content);
    return parsed.suggestions || [];
  } catch (e) {
    throw new Error("Failed to parse suggestions JSON: " + content.slice(0, 200));
  }
}

export async function* streamChat(messages, apiKey) {
  if (!apiKey) throw new Error("Missing Groq API key");
  const response = await fetch(`${GROQ_BASE}/chat/completions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "openai/gpt-oss-120b",
      messages,
      temperature: 0.7,
      max_tokens: 2000,
      stream: true,
    }),
  });
  if (!response.ok) {
    const err = await response.text();
    throw new Error(`Chat failed: ${response.status} ${err}`);
  }
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() || "";
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed.startsWith("data:")) continue;
      const data = trimmed.slice(5).trim();
      if (data === "[DONE]") return;
      try {
        const parsed = JSON.parse(data);
        const content = parsed.choices?.[0]?.delta?.content;
        if (content) yield content;
      } catch {
        // ignore parse errors on partial chunks
      }
    }
  }
}
