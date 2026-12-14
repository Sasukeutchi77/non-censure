import { useState } from 'react';
import {
  AlertTriangle,
  Check,
  Copy,
  FileCode2,
  Pencil,
  RotateCcw,
  Settings,
  X,
} from 'lucide-react';
import type { ChatMessage as ChatMessageType } from '../types/chat';
import { BrandMark } from './BrandMark';
import { MarkdownRenderer } from './MarkdownRenderer';

interface ChatMessageProps {
  message: ChatMessageType;
  isStreaming: boolean;
  isLastAssistant: boolean;
  onRegenerate: () => void;
  onEditUserMessage: (messageId: string, newContent: string) => void;
  onRetryFailed?: () => void;
  onOpenSettings?: () => void;
}

function formatTime(timestamp: number): string {
  try {
    return new Intl.DateTimeFormat('fr-FR', {
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(timestamp));
  } catch {
    return '';
  }
}

export function ChatMessage({
  message,
  isStreaming,
  isLastAssistant,
  onRegenerate,
  onEditUserMessage,
  onRetryFailed,
  onOpenSettings,
}: ChatMessageProps) {
  const [copied, setCopied] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editDraft, setEditDraft] = useState(message.content);

  const isUser = message.role === 'user';

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore if clipboard permission denied
    }
  };

  const handleSaveEdit = () => {
    const trimmed = editDraft.trim();
    if (!trimmed) return;
    setIsEditing(false);
    onEditUserMessage(message.id, trimmed);
  };

  if (isUser) {
    return (
      <div className="group flex flex-col items-end gap-1.5 py-3">
        {message.attachments && message.attachments.length > 0 && (
          <div className="flex flex-wrap justify-end gap-2 max-w-[85%] sm:max-w-[75%]">
            {message.attachments.map((att) =>
              att.kind === 'image' ? (
                <div
                  key={att.id}
                  className="overflow-hidden rounded-xl border border-white/10 bg-[#0D1116] max-w-[240px]"
                >
                  <img
                    src={att.data}
                    alt={att.name}
                    className="max-h-48 w-auto object-cover"
                  />
                </div>
              ) : (
                <div
                  key={att.id}
                  className="flex items-center gap-2 px-3 py-2 rounded-xl border border-white/10 bg-[#10151C] text-xs text-zinc-300 font-mono"
                >
                  <FileCode2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span className="truncate max-w-[180px]">{att.name}</span>
                </div>
              )
            )}
          </div>
        )}

        {isEditing ? (
          <div className="w-full max-w-[85%] sm:max-w-[78%] rounded-2xl bg-[#12171E] border border-emerald-500/40 p-3.5">
            <textarea
              value={editDraft}
              onChange={(e) => setEditDraft(e.target.value)}
              rows={3}
              className="w-full bg-transparent text-[15px] leading-relaxed text-zinc-100 resize-y focus:outline-none"
              autoFocus
              aria-label="Modifier votre message"
            />
            <div className="mt-2.5 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setEditDraft(message.content);
                  setIsEditing(false);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-zinc-300 hover:text-white hover:bg-white/6 transition-colors whitespace-nowrap shrink-0"
              >
                <X className="w-3.5 h-3.5" />
                Annuler
              </button>
              <button
                type="button"
                onClick={handleSaveEdit}
                disabled={!editDraft.trim()}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-medium bg-emerald-500 text-[#050807] hover:bg-emerald-400 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
              >
                Envoyer la modification
              </button>
            </div>
          </div>
        ) : (
          <div className="max-w-[85%] sm:max-w-[75%] rounded-2xl rounded-tr-sm bg-[#141A22] border border-white/10 px-4 py-3 text-[15px] leading-[1.6] text-[#EDF2F7] whitespace-pre-wrap break-words">
            {message.content}
          </div>
        )}

        {!isEditing && (
          <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
            <span className="text-[11px] font-mono tabular-nums text-zinc-500">
              {formatTime(message.createdAt)}
            </span>
            <button
              type="button"
              onClick={handleCopy}
              className="p-1.5 rounded-md text-zinc-400 hover:text-zinc-100 hover:bg-white/6 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
              title="Copier le message"
              aria-label="Copier le message"
            >
              {copied ? (
                <Check className="w-3.5 h-3.5 text-emerald-400" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
            </button>
            {!isStreaming && (
              <button
                type="button"
                onClick={() => {
                  setEditDraft(message.content);
                  setIsEditing(true);
                }}
                className="p-1.5 rounded-md text-zinc-400 hover:text-zinc-100 hover:bg-white/6 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                title="Modifier le message"
                aria-label="Modifier le message"
              >
                <Pencil className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="group flex items-start gap-3.5 sm:gap-4 py-4">
      <BrandMark size="md" className="mt-0.5" />
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-1.5 text-xs text-zinc-400">
          <span className="font-display font-semibold text-zinc-100 text-sm">
            DarkGPT
          </span>
          <span aria-hidden="true" className="text-zinc-600">
            ·
          </span>
          <span>IA Locale</span>
          <span aria-hidden="true" className="text-zinc-600">
            ·
          </span>
          <span className="font-mono tabular-nums text-zinc-500">
            {formatTime(message.createdAt)}
          </span>
        </div>

        {message.error ? (
          <div className="rounded-xl border border-rose-500/35 bg-rose-950/25 px-4 py-3.5 text-sm text-rose-100">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              <div className="flex-1 space-y-2">
                <p className="font-medium leading-relaxed whitespace-pre-line">
                  {message.error}
                </p>
                <p className="text-xs text-rose-200/80 font-mono">
                  Exemple sous Linux/macOS : OLLAMA_ORIGINS=* ollama serve
                </p>
                <div className="pt-1 flex flex-wrap items-center gap-2">
                  {onRetryFailed && (
                    <button
                      type="button"
                      onClick={onRetryFailed}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/35 text-xs font-medium text-rose-100 transition-colors whitespace-nowrap shrink-0"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Réessayer
                    </button>
                  )}
                  {onOpenSettings && (
                    <button
                      type="button"
                      onClick={onOpenSettings}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/6 hover:bg-white/12 border border-white/10 text-xs font-medium text-zinc-200 transition-colors whitespace-nowrap shrink-0"
                    >
                      <Settings className="w-3.5 h-3.5" />
                      Paramètres Ollama
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        ) : (
          <MarkdownRenderer
            content={message.content || (isStreaming ? '' : ' ')}
            isStreaming={isStreaming}
          />
        )}

        {!isStreaming && !message.error && message.content && (
          <div className="mt-2.5 flex items-center gap-1 opacity-80 sm:opacity-0 sm:group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs text-zinc-400 hover:text-zinc-100 hover:bg-white/6 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
              aria-label="Copier la réponse"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  <span className="text-emerald-400">Copié</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copier</span>
                </>
              )}
            </button>
            {isLastAssistant && (
              <button
                type="button"
                onClick={onRegenerate}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs text-zinc-400 hover:text-zinc-100 hover:bg-white/6 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                aria-label="Régénérer la réponse"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Régénérer</span>
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
