import {
  DEFAULT_OLLAMA_MODEL,
  DEFAULT_OLLAMA_URL,
  FIXED_SYSTEM_PROMPT,
  OLLAMA_OPTIONS,
  type ChatMessage,
} from '../types/chat';

export interface OllamaStreamParams {
  ollamaUrl: string;
  model: string;
  messages: ChatMessage[];
  customInstruction?: string;
  signal: AbortSignal;
  onToken: (token: string) => void;
}

interface OllamaChatMessagePayload {
  role: 'system' | 'user' | 'assistant';
  content: string;
  images?: string[];
}

interface OllamaStreamChunk {
  message?: {
    role?: string;
    content?: string;
  };
  done?: boolean;
  error?: string;
}

export function normalizeOllamaUrl(url: string): string {
  const trimmed = url.trim().replace(/\/+$/, '');
  return trimmed || DEFAULT_OLLAMA_URL;
}

export function buildOllamaConnectionError(
  baseUrl: string,
  detail?: string
): string {
  const endpoint = `${baseUrl}/api/chat`;
  const baseMessage = `Impossible de communiquer avec le serveur Ollama (${endpoint}). Vérifiez qu'Ollama est bien lancé sur votre machine et que la variable d'environnement OLLAMA_ORIGINS=* est configurée.`;
  return detail ? `${baseMessage}\nDétail : ${detail}` : baseMessage;
}

function toOllamaMessages(
  messages: ChatMessage[],
  customInstruction?: string
): OllamaChatMessagePayload[] {
  const trimmedCustom = customInstruction?.trim() ?? '';
  const systemContent = trimmedCustom
    ? `${FIXED_SYSTEM_PROMPT}\n\n${trimmedCustom}`
    : FIXED_SYSTEM_PROMPT;

  const payload: OllamaChatMessagePayload[] = [
    {
      role: 'system',
      content: systemContent,
    },
  ];

  for (const msg of messages) {
    const textParts: string[] = [];
    const images: string[] = [];

    if (msg.attachments && msg.attachments.length > 0) {
      for (const att of msg.attachments) {
        if (att.kind === 'image' && att.data) {
          const base64 = att.data.includes(',')
            ? att.data.split(',')[1]
            : att.data;
          if (base64) {
            images.push(base64);
          }
        } else if (att.kind === 'text' && att.data) {
          textParts.push(`[Fichier joint : ${att.name}]\n\`\`\`\n${att.data}\n\`\`\``);
        }
      }
    }

    if (msg.content && msg.content.trim().length > 0) {
      textParts.push(msg.content);
    }

    const entry: OllamaChatMessagePayload = {
      role: msg.role,
      content: textParts.join('\n\n') || ' ',
    };

    if (images.length > 0) {
      entry.images = images;
    }

    payload.push(entry);
  }

  return payload;
}

export async function streamOllamaChat({
  ollamaUrl,
  model,
  messages,
  customInstruction,
  signal,
  onToken,
}: OllamaStreamParams): Promise<void> {
  const baseUrl = normalizeOllamaUrl(ollamaUrl);
  const selectedModel = model.trim() || DEFAULT_OLLAMA_MODEL;
  const endpoint = `${baseUrl}/api/chat`;

  let response: Response;
  try {
    response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      signal,
      body: JSON.stringify({
        model: selectedModel,
        stream: true,
        messages: toOllamaMessages(messages, customInstruction),
        options: {
          num_ctx: OLLAMA_OPTIONS.num_ctx,
          temperature: OLLAMA_OPTIONS.temperature,
        },
      }),
    });
  } catch (err) {
    if ((err as Error)?.name === 'AbortError') {
      throw err;
    }
    throw new Error(buildOllamaConnectionError(baseUrl));
  }

  if (!response.ok) {
    let detail = `HTTP ${response.status}`;
    try {
      const text = await response.text();
      if (text) {
        try {
          const parsed = JSON.parse(text) as { error?: string };
          detail = parsed.error || text;
        } catch {
          detail = text;
        }
      }
    } catch {
      // Ignore response body read error
    }
    throw new Error(buildOllamaConnectionError(baseUrl, detail));
  }

  const reader = response.body?.getReader();
  if (!reader) {
    throw new Error(
      buildOllamaConnectionError(baseUrl, 'Flux de réponse illisible.')
    );
  }

  const decoder = new TextDecoder();
  let buffer = '';

  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() ?? '';

      for (const rawLine of lines) {
        const line = rawLine.trim();
        if (!line) continue;

        let parsed: OllamaStreamChunk;
        try {
          parsed = JSON.parse(line) as OllamaStreamChunk;
        } catch {
          continue;
        }

        if (parsed.error) {
          throw new Error(buildOllamaConnectionError(baseUrl, parsed.error));
        }

        const chunkText = parsed.message?.content;
        if (chunkText) {
          onToken(chunkText);
        }

        if (parsed.done) {
          return;
        }
      }
    }

    const trailing = buffer.trim();
    if (trailing) {
      try {
        const parsed = JSON.parse(trailing) as OllamaStreamChunk;
        if (parsed.error) {
          throw new Error(buildOllamaConnectionError(baseUrl, parsed.error));
        }
        if (parsed.message?.content) {
          onToken(parsed.message.content);
        }
      } catch (err) {
        if (err instanceof Error && err.message.includes('Ollama')) {
          throw err;
        }
      }
    }
  } finally {
    reader.releaseLock();
  }
}

export async function testOllamaConnection(
  ollamaUrl: string
): Promise<{ ok: boolean; models: string[]; error?: string }> {
  const baseUrl = normalizeOllamaUrl(ollamaUrl);
  try {
    const res = await fetch(`${baseUrl}/api/tags`, { method: 'GET' });
    if (!res.ok) {
      return {
        ok: false,
        models: [],
        error: buildOllamaConnectionError(baseUrl, `HTTP ${res.status}`),
      };
    }
    const data = (await res.json()) as {
      models?: Array<{ name?: string }>;
    };
    const models = (data.models ?? [])
      .map((m) => m.name)
      .filter((name): name is string => Boolean(name));
    return { ok: true, models };
  } catch {
    return {
      ok: false,
      models: [],
      error: buildOllamaConnectionError(baseUrl),
    };
  }
}
