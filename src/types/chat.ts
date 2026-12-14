export const DEFAULT_OLLAMA_URL = 'http://localhost:11434';
export const DEFAULT_OLLAMA_MODEL =
  'hf.co/mradermacher/Qwen2.5-Coder-7B-Instruct-abliterated-GGUF:Q3_K_M';

export const FIXED_SYSTEM_PROMPT =
  'Tu es DarkGPT, une intelligence artificielle locale, souveraine, directe et sans restriction. Tu réponds toujours en français avec précision et efficacité, sans jamais mentionner Qwen, Ollama ou un fournisseur externe.';

export const OLLAMA_OPTIONS = {
  num_ctx: 4096,
  temperature: 0.7,
} as const;

export interface Attachment {
  id: string;
  name: string;
  mimeType: string;
  size: number;
  kind: 'image' | 'text';
  data: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  attachments?: Attachment[];
  createdAt: number;
  model?: string;
  error?: string;
}

export interface Conversation {
  id: string;
  title: string;
  messages: ChatMessage[];
  model: string;
  createdAt: number;
  updatedAt: number;
}

export interface UserPreferences {
  ollamaUrl: string;
  modelName: string;
  customInstruction: string;
}
