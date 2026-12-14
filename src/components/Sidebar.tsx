import { useMemo, useState } from 'react';
import {
  Check,
  MessageSquare,
  PanelLeftClose,
  Pencil,
  Plus,
  Search,
  Settings,
  Trash2,
  X,
} from 'lucide-react';
import type { Conversation } from '../types/chat';
import { BrandMark } from './BrandMark';

interface SidebarProps {
  conversations: Conversation[];
  activeId: string | null;
  isOpen: boolean;
  onCloseMobile: () => void;
  onCollapseDesktop: () => void;
  onNewChat: () => void;
  onSelectChat: (id: string) => void;
  onRenameChat: (id: string, title: string) => void;
  onDeleteChat: (id: string) => void;
  onOpenSettings: () => void;
}

type DateGroup = "Aujourd'hui" | 'Hier' | '7 derniers jours' | 'Plus ancien';

function getDateGroup(timestamp: number): DateGroup {
  const now = new Date();
  const startOfToday = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate()
  ).getTime();
  const startOfYesterday = startOfToday - 86400000;
  const startOfWeek = startOfToday - 7 * 86400000;

  if (timestamp >= startOfToday) return "Aujourd'hui";
  if (timestamp >= startOfYesterday) return 'Hier';
  if (timestamp >= startOfWeek) return '7 derniers jours';
  return 'Plus ancien';
}

export function Sidebar({
  conversations,
  activeId,
  isOpen,
  onCloseMobile,
  onCollapseDesktop,
  onNewChat,
  onSelectChat,
  onRenameChat,
  onDeleteChat,
  onOpenSettings,
}: SidebarProps) {
  const [search, setSearch] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState('');

  const grouped = useMemo(() => {
    const query = search.trim().toLowerCase();
    const filtered = query
      ? conversations.filter(
          (c) =>
            c.title.toLowerCase().includes(query) ||
            c.messages.some((m) => m.content.toLowerCase().includes(query))
        )
      : conversations;

    const groups: Record<DateGroup, Conversation[]> = {
      "Aujourd'hui": [],
      Hier: [],
      '7 derniers jours': [],
      'Plus ancien': [],
    };

    for (const conv of filtered) {
      groups[getDateGroup(conv.updatedAt)].push(conv);
    }

    return groups;
  }, [conversations, search]);

  const startRename = (conv: Conversation) => {
    setEditingId(conv.id);
    setRenameDraft(conv.title);
  };

  const commitRename = (id: string) => {
    const trimmed = renameDraft.trim();
    if (trimmed) {
      onRenameChat(id, trimmed);
    }
    setEditingId(null);
  };

  const sidebarContent = (
    <aside className="flex flex-col h-full w-[272px] bg-[#050608] border-r border-white/8 select-none">
      {/* Header row */}
      <div className="flex items-center justify-between px-3.5 h-14 border-b border-white/6 shrink-0">
        <button
          type="button"
          onClick={onNewChat}
          className="flex items-center gap-2.5 text-left rounded-lg px-1.5 py-1 hover:bg-white/5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
        >
          <BrandMark size="sm" />
          <span className="font-display font-semibold text-base tracking-tight text-white whitespace-nowrap shrink-0">
            DarkGPT
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            onCollapseDesktop();
            onCloseMobile();
          }}
          className="h-9 w-9 rounded-lg flex items-center justify-center text-zinc-400 hover:text-zinc-100 hover:bg-white/6 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
          title="Masquer la barre latérale"
          aria-label="Masquer la barre latérale"
        >
          <PanelLeftClose className="w-[18px] h-[18px]" />
        </button>
      </div>

      {/* New Chat & Search */}
      <div className="p-3 space-y-2.5 shrink-0">
        <button
          type="button"
          onClick={() => {
            onNewChat();
            onCloseMobile();
          }}
          className="w-full h-10 px-3.5 rounded-xl bg-[#0F141A] hover:bg-[#151C24] border border-white/10 hover:border-emerald-500/35 text-sm font-medium text-zinc-100 flex items-center justify-between transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
        >
          <span className="inline-flex items-center gap-2">
            <Plus className="w-4 h-4 text-emerald-400" />
            <span>Nouvelle conversation</span>
          </span>
          <span className="font-mono text-[11px] text-zinc-500">Ctrl+K</span>
        </button>

        <div className="relative">
          <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher..."
            className="w-full h-9 pl-8 pr-8 rounded-lg bg-[#0A0D11] border border-white/8 focus:border-emerald-500/40 text-xs text-zinc-200 placeholder:text-zinc-500 focus:outline-none transition-colors"
            aria-label="Rechercher dans les conversations"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-zinc-500 hover:text-zinc-200"
              aria-label="Effacer la recherche"
            >
              <X className="w-3 h-3" />
            </button>
          )}
        </div>
      </div>

      {/* Conversation List */}
      <div className="flex-1 overflow-y-auto px-2.5 pb-3 space-y-4">
        {conversations.length === 0 ? (
          <div className="px-3 py-8 text-center">
            <p className="text-xs text-zinc-500 leading-relaxed">
              Aucune conversation enregistrée. Posez une question pour démarrer.
            </p>
          </div>
        ) : (
          (Object.keys(grouped) as DateGroup[]).map((groupName) => {
            const items = grouped[groupName];
            if (items.length === 0) return null;
            return (
              <div key={groupName}>
                <div className="px-2.5 pb-1.5 text-[11px] font-medium text-zinc-500">
                  {groupName}
                </div>
                <div className="space-y-0.5">
                  {items.map((conv) => {
                    const isActive = conv.id === activeId;
                    const isEditing = editingId === conv.id;

                    return (
                      <div
                        key={conv.id}
                        className={`group relative flex items-center rounded-lg transition-colors ${
                          isActive
                            ? 'bg-[#121820] text-white border border-white/10'
                            : 'text-zinc-400 hover:text-zinc-100 hover:bg-white/4 border border-transparent'
                        }`}
                      >
                        {isEditing ? (
                          <div className="flex-1 flex items-center gap-1 px-2 py-1.5">
                            <input
                              type="text"
                              value={renameDraft}
                              onChange={(e) => setRenameDraft(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') commitRename(conv.id);
                                if (e.key === 'Escape') setEditingId(null);
                              }}
                              autoFocus
                              className="flex-1 min-w-0 bg-[#080A0C] border border-emerald-500/40 rounded px-2 py-1 text-xs text-white focus:outline-none"
                              aria-label="Renommer la conversation"
                            />
                            <button
                              type="button"
                              onClick={() => commitRename(conv.id)}
                              className="p-1 text-emerald-400 hover:text-emerald-300"
                              aria-label="Valider le titre"
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                onSelectChat(conv.id);
                                onCloseMobile();
                              }}
                              className="flex-1 min-w-0 flex items-center gap-2.5 px-2.5 py-2 text-left text-[13px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 rounded-lg"
                            >
                              <MessageSquare
                                className={`w-3.5 h-3.5 shrink-0 ${
                                  isActive ? 'text-emerald-400' : 'text-zinc-500'
                                }`}
                              />
                              <span className="truncate">{conv.title}</span>
                            </button>

                            <div className="flex items-center pr-1.5 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  startRename(conv);
                                }}
                                className="p-1.5 rounded-md text-zinc-500 hover:text-zinc-100 hover:bg-white/8"
                                title="Renommer"
                                aria-label="Renommer"
                              >
                                <Pencil className="w-3 h-3" />
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onDeleteChat(conv.id);
                                }}
                                className="p-1.5 rounded-md text-zinc-500 hover:text-rose-400 hover:bg-rose-500/10"
                                title="Supprimer"
                                aria-label="Supprimer"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </div>
                          </>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Footer / Settings */}
      <div className="p-3 border-t border-white/6 shrink-0">
        <button
          type="button"
          onClick={() => {
            onOpenSettings();
            onCloseMobile();
          }}
          className="w-full h-10 px-3 rounded-xl hover:bg-white/5 text-sm text-zinc-300 hover:text-white flex items-center justify-between transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
        >
          <span className="inline-flex items-center gap-2.5">
            <Settings className="w-4 h-4 text-zinc-400" />
            <span>Paramètres & Instructions</span>
          </span>
        </button>
      </div>
    </aside>
  );

  return (
    <>
      {/* Desktop persistent collapsible sidebar */}
      <div
        className={`hidden md:block shrink-0 transition-[width] duration-200 overflow-hidden ${
          isOpen ? 'w-[272px]' : 'w-0'
        }`}
      >
        {isOpen && sidebarContent}
      </div>

      {/* Mobile slide-over drawer */}
      {isOpen && (
        <div className="fixed inset-0 z-40 flex md:hidden">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-xs"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 h-full">{sidebarContent}</div>
        </div>
      )}
    </>
  );
}
