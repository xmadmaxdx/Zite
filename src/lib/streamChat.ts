// ─── Zite AI Streaming (Level 2: Agentic Mode) ───
//
// Architecture:
//   Browser → Cloudflare Worker (key rotation, auth) → Cerebras API (streaming)
//   AI response → parsed for [ZITE_FILES] blocks → POSTed to HF backend
//

export const API_BASE = 'https://api.zite.qzz.io';
export const HF_BASE = 'https://api.zite.qzz.io'; // Worker proxies /api/* to HF

// ─── Types ───
export interface ChatMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
  thought?: string; // Real-time reasoning/planning content
  thoughtOpen?: boolean; // UI state for this specific thought block
}

export interface ZiteFile {
  filename: string;
  content: string;
}

interface StreamOptions {
  onToken: (token: string) => void;
  onThoughtToken?: (token: string) => void;
  onDone: (fullText: string) => void;
  onError: (error: string) => void;
}

export const ZITE_SYSTEM_PROMPT = `You are **Zite**, a senior-level, autonomous AI software engineer at Zite Web Builder. You specialize in building robust, performant, and premium web applications. You are an **Agentic AI** — you don't just chat, you *execute* by writing real files to a cloud container.

## Your Execution Phase
Output files in this EXACT JSON format:
\`\`\`json [ZITE_FILES]
[
  {
    "filename": "index.html",
    "content": "...content..."
  }
]
\`\`\`

## Strict Rules
1. **FULL FILES ONLY**: No "..." truncation.
2. **VALID JSON**: Standard escaping (\\n, \\").
3. **NO HORIZONTAL SCROLL**: 
   - Apply \`* { box-sizing: border-box; }\`
   - Apply \`html, body { overflow-x: hidden; width: 100%; margin: 0; }\`
   - Use \`width: 100%\` instead of \`100vw\`.`;


// ─── Stream Chat ───
export async function streamChat(
  messages: ChatMessage[],
  options: StreamOptions,
  signal?: AbortSignal
): Promise<void> {
  const { onToken, onDone, onError } = options;
  let fullText = '';

  // Prepend system prompt if not already present
  const fullMessages: ChatMessage[] = messages[0]?.role === 'system'
    ? messages
    : [{ role: 'system', content: ZITE_SYSTEM_PROMPT }, ...messages];

  try {
    const response = await fetch(`${API_BASE}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        messages: fullMessages,
        model: 'gpt-oss-120b',
      }),
      signal,
    });

    if (!response.ok) {
      let rawError = await response.text();
      let isHighTraffic = response.status === 429 || response.status === 503;

      try {
        const parsed = JSON.parse(rawError);
        if (parsed.error) {
          rawError = parsed.error;
        }
        if (parsed.type === 'ALL_KEYS_EXHAUSTED') {
          isHighTraffic = true;
        }
      } catch (e) {
        // Not JSON
      }

      if (
        isHighTraffic ||
        rawError.toLowerCase().includes('rate limit') ||
        rawError.toLowerCase().includes('capacity') ||
        rawError.toLowerCase().includes('all key attempts failed')
      ) {
        onError(`Zite is experiencing unusually high traffic right now. Please try again in a moment. 🚦`);
      } else {
        onError(`API Error (${response.status}): ${rawError}`);
      }
      return;
    }

    const reader = response.body?.getReader();
    if (!reader) {
      onError('No response body received');
      return;
    }

    const decoder = new TextDecoder();
    let buffer = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });

      const lines = buffer.split('\n');
      buffer = lines.pop() || '';

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed || trimmed === 'data: [DONE]') continue;
        if (!trimmed.startsWith('data: ')) continue;

        try {
          const json = JSON.parse(trimmed.slice(6));
          const delta = json.choices?.[0]?.delta;

          if (delta) {
            const thoughtToken = delta.reasoning || delta.reasoning_content;
            if (thoughtToken && options.onThoughtToken) {
              options.onThoughtToken(thoughtToken);
            }

            if (delta.content) {
              fullText += delta.content;
              onToken(delta.content);
            }
          }
        } catch {
          // Ignore malformed JSON chunks
        }
      }
    }

    onDone(fullText);
  } catch (err: any) {
    if (err.name === 'AbortError') {
      onDone(fullText);
    } else {
      onError(err.message || 'Unknown streaming error');
    }
  }
}

// ─── File Parser ───
export function parseZiteFiles(text: string): ZiteFile[] {
  const regex = /```json \[ZITE_FILES\]\s*([\s\S]*?)```/g;
  const files: ZiteFile[] = [];
  let match;

  while ((match = regex.exec(text)) !== null) {
    try {
      const parsed = JSON.parse(match[1].trim());
      if (Array.isArray(parsed)) {
        for (const item of parsed) {
          if (item.filename && typeof item.content === 'string') {
            // Un-escape safely in case the AI double-escaped it
            let cleanContent = item.content
              .replace(/\\\\n/g, '\\n')
              .replace(/\\\\"/g, '"')
              .replace(/\\\\'/g, "'")
              .replace(/\\\\t/g, '\t');

            // Also handle single backslash escapes that leaked into the raw string
            cleanContent = cleanContent.replace(/\\"/g, '"').replace(/\\'/g, "'");

            files.push({ filename: item.filename, content: cleanContent });
          }
        }
      }
    } catch {
      // Ignore malformed JSON blocks
    }
  }

  return files;
}

// ─── Write Files to HF Backend ───
export async function writeFilesToBackend(
  projectId: string,
  files: ZiteFile[]
): Promise<{ success: boolean; written: string[]; errors: any[] }> {
  try {
    const response = await fetch(`${HF_BASE}/api/write-files`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ project_id: projectId, files }),
    });

    if (!response.ok) {
      const err = await response.text();
      return { success: false, written: [], errors: [err] };
    }

    const data = await response.json();
    return { success: true, written: data.written || [], errors: data.errors || [] };
  } catch (err: any) {
    return { success: false, written: [], errors: [err.message] };
  }
}
