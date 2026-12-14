import { Code2, Cpu, ShieldCheck, Terminal } from 'lucide-react';
import { BrandMark } from './BrandMark';

interface EmptyStateProps {
  onSelectPrompt: (prompt: string) => void;
}

const STARTER_PROMPTS = [
  {
    icon: ShieldCheck,
    title: 'Audit de sécurité',
    prompt:
      'Quelles sont les failles les plus fréquentes sur une API Node.js / Express et comment les corriger concrètement ?',
  },
  {
    icon: Terminal,
    title: "Script d'automatisation Bash",
    prompt:
      'Écris un script Bash propre et sécurisé pour sauvegarder un répertoire avec compression, rotation sur 7 jours et journalisation.',
  },
  {
    icon: Cpu,
    title: 'Architecture système',
    prompt:
      'Propose une architecture moderne pour un service de files de tâches temps réel capable de gérer 10 000 requêtes par minute.',
  },
  {
    icon: Code2,
    title: 'Débogage et optimisation',
    prompt:
      'Explique comment identifier et résoudre une fuite mémoire dans une application React + TypeScript en production.',
  },
];

export function EmptyState({ onSelectPrompt }: EmptyStateProps) {
  return (
    <div className="flex-1 flex flex-col items-center justify-center px-4 py-10 hacker-grid-bg">
      <div className="w-full max-w-2xl flex flex-col items-center text-center">
        <BrandMark size="lg" className="mb-5" />
        <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-white [text-wrap:balance]">
          DarkGPT
        </h1>
        <p className="mt-2.5 text-sm sm:text-[15px] text-zinc-400 max-w-md [text-wrap:balance]">
          Intelligence artificielle locale, souveraine et directe pour le code, les systèmes et l&apos;analyse technique.
        </p>

        <div className="mt-8 w-full grid grid-cols-1 sm:grid-cols-2 gap-3 text-left">
          {STARTER_PROMPTS.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.title}
                type="button"
                onClick={() => onSelectPrompt(item.prompt)}
                className="group rounded-xl bg-[#0D1116] hover:bg-[#121820] border border-white/10 hover:border-emerald-500/35 p-4 transition-colors text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
              >
                <div className="flex items-center gap-2.5 mb-1.5">
                  <Icon className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span className="font-display text-sm font-medium text-zinc-100 group-hover:text-white">
                    {item.title}
                  </span>
                </div>
                <p className="text-xs leading-relaxed text-zinc-400 line-clamp-2">
                  {item.prompt}
                </p>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
