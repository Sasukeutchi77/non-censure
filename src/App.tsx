import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  Download,
  Menu,
  PanelLeftOpen,
  Settings2,
  SquarePen,
} from 'lucide-react';
import {
  DEFAULT_OLLAMA_MODEL,
  DEFAULT_OLLAMA_URL,
  type Attachment,
  type ChatMessage as ChatMessageType,
  type Conversation,
  type UserPreferences,
} from './types/chat';
import { streamOllamaChat } from './services/ollama';
import { Sidebar } from './components/Sidebar';
import { EmptyState } from './components/EmptyState';
import { ChatMessage } from './components/ChatMessage';
import { ChatComposer } from './components/ChatComposer';
import { SettingsModal } from './components/SettingsModal';

const STORAGE_CONVS_KEY = 'dark_gpt_conversations_v2';
const STORAGE_PREFS_KEY = 'dark_gpt_ollama_prefs_v1';
const STORAGE_ACTIVE_KEY = 'dark_gpt_active_id_v2';

const DEFAULT_PREFS: UserPreferences = {
  ollamaUrl: DEFAULT_OLLAMA_URL,
  modelName: DEFAULT_OLLAMA_MODEL,
  customInstruction: '',
};

function generateId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function buildLocalTitle(prompt: string, attachments?: Attachment[]): string {
  const cleaned = prompt.trim().replace(/\s+/g, ' ');
  if (!cleaned) {
    return attachments?.[0]?.name || 'Nouvelle conversation';
  }
  if (cleaned.length <= 44) return cleaned;
  return `${cleaned.slice(0, 44).trimEnd()}…`;
}

function loadPreferences(): UserPreferences {
  try {
    const raw = localStorage.getItem(STORAGE_PREFS_KEY);
    if (!raw) return DEFAULT_PREFS;
    const parsed = JSON.parse(raw) as Partial<UserPreferences>;
    return {
      ollamaUrl: parsed.ollamaUrl?.trim() || DEFAULT_OLLAMA_URL,
      modelName: parsed.modelName?.trim() || DEFAULT_OLLAMA_MODEL,
      customInstruction: parsed.customInstruction ?? '',
    };
  } catch {
    return DEFAULT_PREFS;
  }
}

function loadConversations(): Conversation[] {
  try {
    const raw = localStorage.getItem(STORAGE_CONVS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveConversationsSafely(conversations: Conversation[]) {
  try {
    localStorage.setItem(STORAGE_CONVS_KEY, JSON.stringify(conversations));
  } catch {
    try {
      const compact = conversations.map((conv) => ({
        ...conv,
        messages: conv.messages.map((m) => ({
          ...m,
          attachments: m.attachments?.map((att) =>
            att.kind === 'image' ? { ...att, data: '' } : att
          ),
        })),
      }));
      localStorage.setItem(STORAGE_CONVS_KEY, JSON.stringify(compact));
    } catch {
      // Ignore storage error
    }
  }
}

function formatShortModelLabel(modelName: string): string {
  const lastSegment = modelName.split('/').pop() || modelName;
  return lastSegment.length > 32
    ? `${lastSegment.slice(0, 32)}…`
    : lastSegment;
}

export default function App() {
  const [preferences, setPreferences] = useState<UserPreferences>(loadPreferences);
  const [conversations, setConversations] = useState<Conversation[]>(loadConversations);
  const [activeId, setActiveId] = useState<string | null>(() => {
    try {
      return localStorage.getItem(STORAGE_ACTIVE_KEY);
    } catch {
      return null;
    }
  });

  const [sidebarDesktopOpen, setSidebarDesktopOpen] = useState(true);
  const [sidebarMobileOpen, setSidebarMobileOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const [streamingConvId, setStreamingConvId] = useState<string | null>(null);
  const [streamingMsgId, setStreamingMsgId] = useState<string | null>(null);
  const [showScrollBottom, setShowScrollBottom] = useState(false);

  const abortRef = useRef<AbortController | null>(null);
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const userScrolledUpRef = useRef(false);

  const activeConversation = useMemo(
    () => conversations.find((c) => c.id === activeId) ?? null,
    [conversations, activeId]
  );

  useEffect(() => {
    saveConversationsSafely(conversations);
  }, [conversations]);

  useEffect(() => {
    try {
      if (activeId) {
        localStorage.setItem(STORAGE_ACTIVE_KEY, activeId);
      } else {
        localStorage.removeItem(STORAGE_ACTIVE_KEY);
      }
    } catch {
      // Ignore
    }
  }, [activeId]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_PREFS_KEY, JSON.stringify(preferences));
    } catch {
      // Ignore
    }
  }, [preferences]);

  const scrollToBottom = useCallback((behavior: ScrollBehavior = 'smooth') => {
    const el = scrollAreaRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior });
  }, []);

  const handleScroll = () => {
    const el = scrollAreaRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    const isNearBottom = distanceFromBottom < 80;
    userScrolledUpRef.current = !isNearBottom;
    setShowScrollBottom(!isNearBottom);
  };

  useEffect(() => {
    if (!userScrolledUpRef.current) {
      scrollToBottom('auto');
    }
  }, [activeConversation?.messages.length, streamingMsgId, scrollToBottom]);

  const stopGeneration = useCallback(() => {
    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
    }
    setStreamingConvId(null);
    setStreamingMsgId(null);
  }, []);

  const handleNewChat = useCallback(() => {
    if (streamingConvId) {
      stopGeneration();
    }
    setActiveId(null);
    userScrolledUpRef.current = false;
  }, [stopGeneration, streamingConvId]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        handleNewChat();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleNewChat]);

  const streamAssistantReply = useCallback(
    async (convId: string, historyMessages: ChatMessageType[], modelName: string) => {
      const assistantMsgId = generateId();
      const placeholder: ChatMessageType = {
        id: assistantMsgId,
        role: 'assistant',
        content: '',
        createdAt: Date.now(),
        model: modelName,
      };

      setConversations((prev) =>
        prev.map((c) =>
          c.id === convId
            ? {
                ...c,
                model: modelName,
                messages: [...historyMessages, placeholder],
                updatedAt: Date.now(),
              }
            : c
        )
      );

      setStreamingConvId(convId);
      setStreamingMsgId(assistantMsgId);
      userScrolledUpRef.current = false;

      const controller = new AbortController();
      abortRef.current = controller;

      let accumulated = '';

      try {
        await streamOllamaChat({
          ollamaUrl: preferences.ollamaUrl,
          model: modelName,
          messages: historyMessages,
          customInstruction: preferences.customInstruction,
          signal: controller.signal,
          onToken: (token) => {
            accumulated += token;
            setConversations((prev) =>
              prev.map((c) =>
                c.id === convId
                  ? {
                      ...c,
                      updatedAt: Date.now(),
                      messages: c.messages.map((m) =>
                        m.id === assistantMsgId
                          ? { ...m, content: accumulated }
                          : m
                      ),
                    }
                  : c
              )
            );
            if (!userScrolledUpRef.current) {
              requestAnimationFrame(() => scrollToBottom('auto'));
            }
          },
        });
      } catch (err) {
        if ((err as Error)?.name === 'AbortError') {
          return;
        }
        const message =
          err instanceof Error
            ? err.message
            : `Impossible de communiquer avec le serveur Ollama (${preferences.ollamaUrl}/api/chat). Vérifiez qu'Ollama est bien lancé et que OLLAMA_ORIGINS=* est configuré.`;
        setConversations((prev) =>
          prev.map((c) =>
            c.id === convId
              ? {
                  ...c,
                  messages: c.messages.map((m) =>
                    m.id === assistantMsgId ? { ...m, error: message } : m
                  ),
                }
              : c
          )
        );
      } finally {
        if (abortRef.current === controller) {
          abortRef.current = null;
        }
        setStreamingConvId(null);
        setStreamingMsgId(null);
      }
    },
    [preferences.customInstruction, preferences.ollamaUrl, scrollToBottom]
  );

  const handleSendMessage = async (content: string, attachments: Attachment[]) => {
    if (streamingConvId) return;

    const userMsg: ChatMessageType = {
      id: generateId(),
      role: 'user',
      content,
      attachments: attachments.length > 0 ? attachments : undefined,
      createdAt: Date.now(),
    };

    const activeModel = preferences.modelName.trim() || DEFAULT_OLLAMA_MODEL;

    if (!activeConversation) {
      const newConvId = generateId();
      const newConv: Conversation = {
        id: newConvId,
        title: buildLocalTitle(content, attachments),
        messages: [userMsg],
        model: activeModel,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };

      setConversations((prev) => [newConv, ...prev]);
      setActiveId(newConvId);

      await streamAssistantReply(newConvId, [userMsg], activeModel);
    } else {
      const updatedMessages = [...activeConversation.messages, userMsg];
      setConversations((prev) =>
        prev.map((c) =>
          c.id === activeConversation.id
            ? {
                ...c,
                title:
                  c.messages.length === 0
                    ? buildLocalTitle(content, attachments)
                    : c.title,
                messages: updatedMessages,
                updatedAt: Date.now(),
              }
            : c
        )
      );

      await streamAssistantReply(
        activeConversation.id,
        updatedMessages,
        activeModel
      );
    }
  };

  const handleRegenerate = async () => {
    if (!activeConversation || streamingConvId) return;
    const msgs = activeConversation.messages;
    if (msgs.length === 0) return;

    let cutIndex = msgs.length;
    while (cutIndex > 0 && msgs[cutIndex - 1].role === 'assistant') {
      cutIndex--;
    }
    const baseMessages = msgs.slice(0, cutIndex);
    if (baseMessages.length === 0) return;

    const activeModel = preferences.modelName.trim() || DEFAULT_OLLAMA_MODEL;
    await streamAssistantReply(activeConversation.id, baseMessages, activeModel);
  };

  const handleEditUserMessage = async (messageId: string, newContent: string) => {
    if (!activeConversation || streamingConvId) return;
    const idx = activeConversation.messages.findIndex((m) => m.id === messageId);
    if (idx === -1) return;

    const editedMsg: ChatMessageType = {
      ...activeConversation.messages[idx],
      content: newContent,
      createdAt: Date.now(),
    };
    const truncated = [...activeConversation.messages.slice(0, idx), editedMsg];

    setConversations((prev) =>
      prev.map((c) =>
        c.id === activeConversation.id
          ? { ...c, messages: truncated, updatedAt: Date.now() }
          : c
      )
    );

    const activeModel = preferences.modelName.trim() || DEFAULT_OLLAMA_MODEL;
    await streamAssistantReply(activeConversation.id, truncated, activeModel);
  };

  const handleExportMarkdown = () => {
    if (!activeConversation || activeConversation.messages.length === 0) return;
    const lines: string[] = [`# ${activeConversation.title}`, ''];
    for (const msg of activeConversation.messages) {
      lines.push(msg.role === 'user' ? '## Vous' : '## DarkGPT');
      lines.push('');
      lines.push(msg.content || msg.error || '');
      lines.push('');
    }
    const blob = new Blob([lines.join('\n')], {
      type: 'text/markdown;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${
      activeConversation.title
        .toLowerCase()
        .replace(/[^a-z0-9-_]+/gi, '-')
        .replace(/^-|-$/g, '') || 'darkgpt'
    }.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDeleteChat = (id: string) => {
    if (streamingConvId === id) {
      stopGeneration();
    }
    setConversations((prev) => prev.filter((c) => c.id !== id));
    if (activeId === id) {
      setActiveId(null);
    }
  };

  const handleRenameChat = (id: string, title: string) => {
    setConversations((prev) =>
      prev.map((c) => (c.id === id ? { ...c, title } : c))
    );
  };

  const handleClearAll = () => {
    stopGeneration();
    setConversations([]);
    setActiveId(null);
  };

  const lastAssistantId = useMemo(() => {
    if (!activeConversation) return null;
    for (let i = activeConversation.messages.length - 1; i >= 0; i--) {
      if (activeConversation.messages[i].role === 'assistant') {
        return activeConversation.messages[i].id;
      }
    }
    return null;
  }, [activeConversation]);

  const sortedConversations = useMemo(
    () => [...conversations].sort((a, b) => b.updatedAt - a.updatedAt),
    [conversations]
  );

  return (
    <div className="h-dvh w-full flex bg-[#080A0C] text-[#E6EDF3] overflow-hidden">
      <Sidebar
        conversations={sortedConversations}
        activeId={activeId}
        isOpen={sidebarDesktopOpen || sidebarMobileOpen}
        onCloseMobile={() => setSidebarMobileOpen(false)}
        onCollapseDesktop={() => setSidebarDesktopOpen(false)}
        onNewChat={handleNewChat}
        onSelectChat={(id) => {
          if (streamingConvId && streamingConvId !== id) {
            stopGeneration();
          }
          setActiveId(id);
          userScrolledUpRef.current = false;
        }}
        onRenameChat={handleRenameChat}
        onDeleteChat={handleDeleteChat}
        onOpenSettings={() => setSettingsOpen(true)}
      />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 h-full relative">
        {/* Top Bar */}
        <header className="h-14 px-3 sm:px-5 border-b border-white/6 flex items-center justify-between gap-4 shrink-0 bg-[#080A0C]/95 backdrop-blur-sm z-20">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarMobileOpen(true)}
              className="md:hidden h-10 w-10 rounded-xl flex items-center justify-center text-zinc-400 hover:text-white hover:bg-white/6 transition-colors shrink-0"
              aria-label="Ouvrir le menu"
            >
              <Menu className="w-5 h-5" />
            </button>

            {!sidebarDesktopOpen && (
              <button
                type="button"
                onClick={() => setSidebarDesktopOpen(true)}
                className="hidden md:flex h-10 w-10 rounded-xl items-center justify-center text-zinc-400 hover:text-white hover:bg-white/6 transition-colors shrink-0"
                title="Afficher la barre latérale"
                aria-label="Afficher la barre latérale"
              >
                <PanelLeftOpen className="w-[18px] h-[18px]" />
              </button>
            )}

            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              className="h-10 px-3 rounded-xl hover:bg-white/6 flex items-center gap-2 text-left transition-colors min-w-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
              title="Configurer l'URL Ollama et le modèle"
            >
              <span className="font-display font-semibold text-sm sm:text-base text-white whitespace-nowrap shrink-0">
                DarkGPT
              </span>
              <span className="hidden sm:inline text-xs font-mono text-zinc-400 truncate max-w-[260px]">
                · {formatShortModelLabel(preferences.modelName)}
              </span>
              <Settings2 className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
            </button>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {activeConversation && activeConversation.messages.length > 0 && (
              <button
                type="button"
                onClick={handleExportMarkdown}
                className="h-10 px-3 rounded-xl text-xs font-medium text-zinc-300 hover:text-white hover:bg-white/6 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                title="Exporter la conversation en Markdown"
              >
                <Download className="w-4 h-4" />
                <span className="hidden sm:inline">Exporter</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleNewChat}
              className="h-10 w-10 rounded-xl flex items-center justify-center text-zinc-300 hover:text-white hover:bg-white/6 transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
              title="Nouvelle conversation"
              aria-label="Nouvelle conversation"
            >
              <SquarePen className="w-[18px] h-[18px]" />
            </button>
          </div>
        </header>

        {/* Scrollable Message Viewport */}
        <main
          ref={scrollAreaRef}
          onScroll={handleScroll}
          className="flex-1 overflow-y-auto flex flex-col"
        >
          {!activeConversation || activeConversation.messages.length === 0 ? (
            <EmptyState
              onSelectPrompt={(prompt) => void handleSendMessage(prompt, [])}
            />
          ) : (
            <div className="w-full max-w-3xl mx-auto px-4 pt-4 pb-8 divide-y divide-white/5">
              {activeConversation.messages.map((msg) => (
                <ChatMessage
                  key={msg.id}
                  message={msg}
                  isStreaming={
                    streamingConvId === activeConversation.id &&
                    streamingMsgId === msg.id
                  }
                  isLastAssistant={msg.id === lastAssistantId}
                  onRegenerate={() => void handleRegenerate()}
                  onEditUserMessage={(id, text) =>
                    void handleEditUserMessage(id, text)
                  }
                  onRetryFailed={() => void handleRegenerate()}
                  onOpenSettings={() => setSettingsOpen(true)}
                />
              ))}
            </div>
          )}
        </main>

        {/* Scroll to bottom floating button */}
        {showScrollBottom &&
          activeConversation &&
          activeConversation.messages.length > 0 && (
            <div className="absolute bottom-36 left-1/2 -translate-x-1/2 z-20">
              <button
                type="button"
                onClick={() => {
                  userScrolledUpRef.current = false;
                  scrollToBottom('smooth');
                }}
                className="h-9 w-9 rounded-full bg-[#12171E] border border-white/15 hover:border-emerald-500/45 text-zinc-200 hover:text-white shadow-lg flex items-center justify-center transition-colors"
                aria-label="Défiler vers le bas"
              >
                <ArrowDown className="w-4 h-4" />
              </button>
            </div>
          )}

        {/* Composer */}
        <footer className="shrink-0 bg-gradient-to-t from-[#080A0C] via-[#080A0C] to-transparent">
          <ChatComposer
            onSend={(text, atts) => void handleSendMessage(text, atts)}
            onStop={stopGeneration}
            isStreaming={streamingConvId !== null}
          />
        </footer>
      </div>

      <SettingsModal
        isOpen={settingsOpen}
        preferences={preferences}
        conversationCount={conversations.length}
        onClose={() => setSettingsOpen(false)}
        onSavePreferences={(prefs) => setPreferences(prefs)}
        onClearAllConversations={handleClearAll}
      />
    </div>
  );
}
