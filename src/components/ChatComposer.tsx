import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type KeyboardEvent,
} from 'react';
import {
  ArrowUp,
  FileCode2,
  Paperclip,
  Square,
  X,
} from 'lucide-react';
import type { Attachment } from '../types/chat';

interface ChatComposerProps {
  onSend: (content: string, attachments: Attachment[]) => void;
  onStop: () => void;
  isStreaming: boolean;
}

const TEXT_EXTENSIONS = new Set([
  'txt',
  'md',
  'json',
  'js',
  'jsx',
  'ts',
  'tsx',
  'py',
  'sh',
  'bash',
  'zsh',
  'css',
  'html',
  'xml',
  'yaml',
  'yml',
  'sql',
  'rs',
  'go',
  'c',
  'cpp',
  'h',
  'java',
  'env',
  'log',
  'csv',
]);

export function ChatComposer({
  onSend,
  onStop,
  isStreaming,
}: ChatComposerProps) {
  const [input, setInput] = useState('');
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [fileError, setFileError] = useState<string | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 200)}px`;
  }, [input]);

  const handleSubmit = () => {
    if (isStreaming) return;
    const trimmed = input.trim();
    if (!trimmed && attachments.length === 0) return;
    onSend(trimmed, attachments);
    setInput('');
    setAttachments([]);
    setFileError(null);
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const handleFileSelect = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (files.length === 0) return;
    setFileError(null);

    const added: Attachment[] = [];

    for (const file of files.slice(0, 4)) {
      if (file.size > 6 * 1024 * 1024) {
        setFileError(`"${file.name}" dépasse la limite de 6 Mo.`);
        continue;
      }

      const isImage = file.type.startsWith('image/');
      const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
      const isText =
        file.type.startsWith('text/') ||
        file.type === 'application/json' ||
        TEXT_EXTENSIONS.has(ext);

      if (!isImage && !isText) {
        setFileError(
          `Format non pris en charge pour "${file.name}" (images et fichiers texte/code uniquement).`
        );
        continue;
      }

      if (isImage) {
        const dataUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result ?? ''));
          reader.onerror = () => reject(new Error('Lecture impossible'));
          reader.readAsDataURL(file);
        }).catch(() => '');

        if (dataUrl) {
          added.push({
            id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
            name: file.name,
            mimeType: file.type,
            size: file.size,
            kind: 'image',
            data: dataUrl,
          });
        }
      } else {
        const textContent = await file.text().catch(() => '');
        if (textContent) {
          added.push({
            id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
            name: file.name,
            mimeType: file.type || 'text/plain',
            size: file.size,
            kind: 'text',
            data: textContent.slice(0, 45000),
          });
        }
      }
    }

    if (added.length > 0) {
      setAttachments((prev) => [...prev, ...added].slice(0, 4));
    }
  };

  const removeAttachment = (id: string) => {
    setAttachments((prev) => prev.filter((item) => item.id !== id));
  };

  const canSend =
    !isStreaming && (input.trim().length > 0 || attachments.length > 0);

  return (
    <div className="w-full max-w-3xl mx-auto px-4 pb-4 pt-2">
      {fileError && (
        <div className="mb-2 px-3 py-2 rounded-lg bg-rose-950/30 border border-rose-500/30 text-xs text-rose-200 flex items-center justify-between gap-2">
          <span>{fileError}</span>
          <button
            type="button"
            onClick={() => setFileError(null)}
            className="text-rose-300 hover:text-white"
            aria-label="Fermer l'alerte"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      <div className="rounded-2xl bg-[#0E1318] border border-white/12 focus-within:border-emerald-500/45 transition-colors shadow-[0_8px_32px_rgba(0,0,0,0.45)]">
        {attachments.length > 0 && (
          <div className="flex flex-wrap gap-2 px-3.5 pt-3 pb-1">
            {attachments.map((att) => (
              <div
                key={att.id}
                className="relative group flex items-center gap-2 rounded-xl border border-white/10 bg-[#141B22] p-1.5 pr-7"
              >
                {att.kind === 'image' ? (
                  <img
                    src={att.data}
                    alt={att.name}
                    className="w-10 h-10 rounded-lg object-cover"
                  />
                ) : (
                  <div className="w-10 h-10 rounded-lg bg-[#0B0F13] flex items-center justify-center">
                    <FileCode2 className="w-5 h-5 text-emerald-400" />
                  </div>
                )}
                <div className="min-w-0">
                  <p className="text-xs font-medium text-zinc-200 truncate max-w-[130px]">
                    {att.name}
                  </p>
                  <p className="text-[11px] font-mono tabular-nums text-zinc-500">
                    {Math.max(1, Math.round(att.size / 1024))} Ko
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => removeAttachment(att.id)}
                  className="absolute top-1.5 right-1.5 p-1 rounded-md text-zinc-400 hover:text-white hover:bg-white/10 transition-colors"
                  aria-label={`Retirer ${att.name}`}
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}

        <div className="flex items-end gap-2 px-3 py-2.5">
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept="image/*,.txt,.md,.json,.js,.jsx,.ts,.tsx,.py,.sh,.css,.html,.yaml,.yml,.sql,.rs,.go,.c,.cpp,.java,.log,.csv"
            onChange={handleFileSelect}
            className="hidden"
          />

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={isStreaming}
            className="h-10 w-10 rounded-xl flex items-center justify-center text-zinc-400 hover:text-zinc-100 hover:bg-white/6 disabled:opacity-40 transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
            title="Joindre une image ou un fichier de code"
            aria-label="Joindre un fichier"
          >
            <Paperclip className="w-[18px] h-[18px]" />
          </button>

          <div className="flex-1 flex items-start gap-2 py-2 min-w-0">
            <span
              aria-hidden="true"
              className="font-mono text-sm font-semibold text-emerald-400/90 select-none pt-[1px]"
            >
              &gt;
            </span>
            <textarea
              ref={textareaRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Envoyer un message à DarkGPT..."
              rows={1}
              className="w-full max-h-[200px] bg-transparent text-[15px] leading-6 text-zinc-100 placeholder:text-zinc-500 resize-none focus:outline-none"
              aria-label="Message pour DarkGPT"
            />
          </div>

          {isStreaming ? (
            <button
              type="button"
              onClick={onStop}
              className="h-10 px-3.5 rounded-xl bg-zinc-200 text-[#080A0C] hover:bg-white font-medium text-xs inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
              aria-label="Arrêter la génération"
            >
              <Square className="w-3.5 h-3.5 fill-current" />
              <span>Arrêter</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={handleSubmit}
              disabled={!canSend}
              className="h-10 w-10 rounded-xl bg-emerald-500 text-[#050807] hover:bg-emerald-400 disabled:bg-zinc-800 disabled:text-zinc-500 flex items-center justify-center transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
              title="Envoyer (Entrée)"
              aria-label="Envoyer le message"
            >
              <ArrowUp className="w-[18px] h-[18px] stroke-[2.25]" />
            </button>
          )}
        </div>
      </div>

      <p className="mt-2 text-center text-[11px] text-zinc-500">
        DarkGPT fonctionne localement sur votre serveur Ollama. Vérifiez les commandes critiques avant exécution.
      </p>
    </div>
  );
}
