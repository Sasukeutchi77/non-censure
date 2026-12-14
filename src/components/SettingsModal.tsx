import { useEffect, useState } from 'react';
import {
  Activity,
  CheckCircle2,
  RotateCcw,
  Trash2,
  X,
  XCircle,
} from 'lucide-react';
import {
  DEFAULT_OLLAMA_MODEL,
  DEFAULT_OLLAMA_URL,
  FIXED_SYSTEM_PROMPT,
  OLLAMA_OPTIONS,
  type UserPreferences,
} from '../types/chat';
import { testOllamaConnection } from '../services/ollama';

interface SettingsModalProps {
  isOpen: boolean;
  preferences: UserPreferences;
  conversationCount: number;
  onClose: () => void;
  onSavePreferences: (prefs: UserPreferences) => void;
  onClearAllConversations: () => void;
}

export function SettingsModal({
  isOpen,
  preferences,
  conversationCount,
  onClose,
  onSavePreferences,
  onClearAllConversations,
}: SettingsModalProps) {
  const [draft, setDraft] = useState<UserPreferences>(preferences);
  const [confirmClear, setConfirmClear] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{
    ok: boolean;
    models: string[];
    error?: string;
  } | null>(null);

  useEffect(() => {
    if (isOpen) {
      setDraft(preferences);
      setConfirmClear(false);
      setTestResult(null);
    }
  }, [isOpen, preferences]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleTest = async () => {
    setTesting(true);
    setTestResult(null);
    const result = await testOllamaConnection(draft.ollamaUrl);
    setTestResult(result);
    setTesting(false);
  };

  const handleSave = () => {
    onSavePreferences({
      ollamaUrl: draft.ollamaUrl.trim() || DEFAULT_OLLAMA_URL,
      modelName: draft.modelName.trim() || DEFAULT_OLLAMA_MODEL,
      customInstruction: draft.customInstruction,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
    >
      <div className="w-full max-w-xl rounded-2xl bg-[#0D1116] border border-white/12 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/8">
          <h2
            id="settings-modal-title"
            className="font-display text-lg font-semibold text-white"
          >
            Paramètres DarkGPT &amp; Ollama
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="h-9 w-9 rounded-lg flex items-center justify-center text-zinc-400 hover:text-white hover:bg-white/6 transition-colors"
            aria-label="Fermer les paramètres"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-5 max-h-[75vh] overflow-y-auto">
          {/* Ollama URL */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="ollama-url-input"
                className="text-xs font-medium text-zinc-300"
              >
                URL du serveur local Ollama
              </label>
              <button
                type="button"
                onClick={() =>
                  setDraft({ ...draft, ollamaUrl: DEFAULT_OLLAMA_URL })
                }
                className="inline-flex items-center gap-1 text-[11px] text-zinc-400 hover:text-emerald-400 transition-colors"
              >
                <RotateCcw className="w-3 h-3" />
                Défaut
              </button>
            </div>
            <div className="flex gap-2">
              <input
                id="ollama-url-input"
                type="url"
                value={draft.ollamaUrl}
                onChange={(e) =>
                  setDraft({ ...draft, ollamaUrl: e.target.value })
                }
                placeholder={DEFAULT_OLLAMA_URL}
                className="flex-1 h-10 rounded-xl bg-[#090C0F] border border-white/10 focus:border-emerald-500/45 px-3 font-mono text-xs text-zinc-100 placeholder:text-zinc-500 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => void handleTest()}
                disabled={testing}
                className="h-10 px-3.5 rounded-xl bg-[#141B22] hover:bg-[#1B242D] border border-white/10 text-xs font-medium text-zinc-200 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
              >
                <Activity className="w-3.5 h-3.5 text-emerald-400" />
                {testing ? 'Test...' : 'Tester'}
              </button>
            </div>

            {testResult && (
              <div
                className={`mt-2.5 rounded-xl p-3 border text-xs ${
                  testResult.ok
                    ? 'bg-emerald-950/25 border-emerald-500/35 text-emerald-200'
                    : 'bg-rose-950/25 border-rose-500/35 text-rose-200'
                }`}
              >
                <div className="flex items-start gap-2">
                  {testResult.ok ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  ) : (
                    <XCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                  )}
                  <div className="flex-1 space-y-1.5">
                    {testResult.ok ? (
                      <>
                        <p className="font-medium">
                          Connexion réussie ({testResult.models.length} modèle
                          {testResult.models.length > 1 ? 's' : ''} détecté
                          {testResult.models.length > 1 ? 's' : ''}).
                        </p>
                        {testResult.models.length > 0 && (
                          <div className="flex flex-wrap gap-1.5 pt-1">
                            {testResult.models.map((m) => (
                              <button
                                key={m}
                                type="button"
                                onClick={() =>
                                  setDraft({ ...draft, modelName: m })
                                }
                                className={`px-2 py-1 rounded-md font-mono text-[11px] border transition-colors ${
                                  draft.modelName === m
                                    ? 'bg-emerald-500/20 border-emerald-500/45 text-emerald-200'
                                    : 'bg-[#0A0D11] border-white/10 text-zinc-300 hover:border-emerald-500/35'
                                }`}
                              >
                                {m}
                              </button>
                            ))}
                          </div>
                        )}
                      </>
                    ) : (
                      <p className="leading-relaxed whitespace-pre-line">
                        {testResult.error}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Model Name */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="ollama-model-input"
                className="text-xs font-medium text-zinc-300"
              >
                Modèle Ollama
              </label>
              <button
                type="button"
                onClick={() =>
                  setDraft({ ...draft, modelName: DEFAULT_OLLAMA_MODEL })
                }
                className="inline-flex items-center gap-1 text-[11px] text-zinc-400 hover:text-emerald-400 transition-colors"
              >
                <RotateCcw className="w-3 h-3" />
                Défaut
              </button>
            </div>
            <input
              id="ollama-model-input"
              type="text"
              value={draft.modelName}
              onChange={(e) =>
                setDraft({ ...draft, modelName: e.target.value })
              }
              placeholder={DEFAULT_OLLAMA_MODEL}
              className="w-full h-10 rounded-xl bg-[#090C0F] border border-white/10 focus:border-emerald-500/45 px-3 font-mono text-xs text-zinc-100 placeholder:text-zinc-500 focus:outline-none"
            />
            <p className="mt-1.5 text-[11px] text-zinc-500 font-mono tabular-nums">
              Options fixes : num_ctx = {OLLAMA_OPTIONS.num_ctx} · temperature ={' '}
              {OLLAMA_OPTIONS.temperature}
            </p>
          </div>

          {/* Fixed System Prompt preview */}
          <div>
            <div className="text-xs font-medium text-zinc-300 mb-1.5">
              System Prompt fixe
            </div>
            <div className="rounded-xl bg-[#090C0F] border border-white/8 p-3 text-xs leading-relaxed text-zinc-400">
              {FIXED_SYSTEM_PROMPT}
            </div>
          </div>

          {/* Optional extra instructions */}
          <div>
            <label
              htmlFor="custom-instruction"
              className="block text-xs font-medium text-zinc-300 mb-1.5"
            >
              Instructions complémentaires (optionnel)
            </label>
            <textarea
              id="custom-instruction"
              value={draft.customInstruction}
              onChange={(e) =>
                setDraft({ ...draft, customInstruction: e.target.value })
              }
              rows={2}
              placeholder="Ex. : Privilégie TypeScript strict ou des commandes Linux détaillées..."
              className="w-full rounded-xl bg-[#090C0F] border border-white/10 focus:border-emerald-500/45 p-3 text-xs text-zinc-100 placeholder:text-zinc-500 focus:outline-none resize-y"
            />
          </div>

          {/* Clear History */}
          <div className="pt-2 border-t border-white/8 flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-zinc-200">
                Historique local
              </p>
              <p className="text-xs text-zinc-500 tabular-nums">
                {conversationCount} conversation
                {conversationCount > 1 ? 's' : ''} sauvegardée
                {conversationCount > 1 ? 's' : ''} dans localStorage
              </p>
            </div>

            {conversationCount > 0 && (
              <>
                {!confirmClear ? (
                  <button
                    type="button"
                    onClick={() => setConfirmClear(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-rose-500/30 bg-rose-500/10 hover:bg-rose-500/20 text-xs font-medium text-rose-300 transition-colors whitespace-nowrap shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Tout effacer
                  </button>
                ) : (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setConfirmClear(false)}
                      className="px-2.5 py-1.5 rounded-lg text-xs text-zinc-400 hover:text-white"
                    >
                      Annuler
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onClearAllConversations();
                        setConfirmClear(false);
                        onClose();
                      }}
                      className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-xs font-medium text-white whitespace-nowrap shrink-0"
                    >
                      Confirmer
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>

        <div className="px-5 py-3.5 bg-[#0A0D11] border-t border-white/8 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-medium text-zinc-300 hover:text-white hover:bg-white/6 transition-colors whitespace-nowrap shrink-0"
          >
            Annuler
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="px-4 py-2 rounded-xl text-xs font-medium bg-emerald-500 text-[#050807] hover:bg-emerald-400 transition-colors whitespace-nowrap shrink-0"
          >
            Enregistrer
          </button>
        </div>
      </div>
    </div>
  );
}
