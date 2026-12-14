import { useMemo, useState, type ReactNode } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import hljs from 'highlight.js/lib/common';
import { Check, Copy } from 'lucide-react';

interface MarkdownRendererProps {
  content: string;
  isStreaming?: boolean;
}

function CodeBlock({
  language,
  code,
}: {
  language: string;
  code: string;
}) {
  const [copied, setCopied] = useState(false);

  const highlighted = useMemo(() => {
    try {
      const normalizedLang = language.trim().toLowerCase();
      if (normalizedLang && hljs.getLanguage(normalizedLang)) {
        return hljs.highlight(code, {
          language: normalizedLang,
          ignoreIllegals: true,
        }).value;
      }
      return hljs.highlightAuto(code).value;
    } catch {
      return null;
    }
  }, [code, language]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore if clipboard unavailable
    }
  };

  return (
    <div className="my-4 rounded-xl overflow-hidden border border-white/10 bg-[#0A0D11]">
      <div className="flex items-center justify-between px-4 py-2 bg-[#10151B] border-b border-white/8">
        <span className="font-mono text-xs text-emerald-400/90 tracking-tight lowercase">
          {language || 'code'}
        </span>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs text-zinc-400 hover:text-zinc-100 hover:bg-white/6 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
          aria-label="Copier le bloc de code"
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
      </div>
      <pre className="p-4 overflow-x-auto text-[13.5px] leading-relaxed font-mono">
        {highlighted !== null ? (
          <code
            className="hljs"
            dangerouslySetInnerHTML={{ __html: highlighted }}
          />
        ) : (
          <code className="text-zinc-200">{code}</code>
        )}
      </pre>
    </div>
  );
}

export function MarkdownRenderer({ content, isStreaming }: MarkdownRendererProps) {
  return (
    <div className="prose-dark text-[15px] leading-[1.7] text-[#E6EDF3] break-words">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          h1: ({ children }: { children?: ReactNode }) => (
            <h1 className="font-display text-xl font-semibold text-white mt-5 mb-2.5 tracking-tight">
              {children}
            </h1>
          ),
          h2: ({ children }: { children?: ReactNode }) => (
            <h2 className="font-display text-lg font-semibold text-white mt-4 mb-2 tracking-tight">
              {children}
            </h2>
          ),
          h3: ({ children }: { children?: ReactNode }) => (
            <h3 className="font-display text-base font-semibold text-zinc-100 mt-3.5 mb-1.5">
              {children}
            </h3>
          ),
          p: ({ children }: { children?: ReactNode }) => (
            <p className="mb-3 last:mb-0 text-[#DCE4EC]">{children}</p>
          ),
          ul: ({ children }: { children?: ReactNode }) => (
            <ul className="my-3 ml-5 list-disc space-y-1.5 text-[#DCE4EC] marker:text-emerald-500/80">
              {children}
            </ul>
          ),
          ol: ({ children }: { children?: ReactNode }) => (
            <ol className="my-3 ml-5 list-decimal space-y-1.5 text-[#DCE4EC] marker:text-emerald-400 marker:font-mono marker:text-xs">
              {children}
            </ol>
          ),
          li: ({ children }: { children?: ReactNode }) => (
            <li className="pl-1">{children}</li>
          ),
          blockquote: ({ children }: { children?: ReactNode }) => (
            <blockquote className="my-3 px-4 py-2.5 rounded-lg bg-[#0E1318] border border-white/10 text-zinc-300">
              {children}
            </blockquote>
          ),
          a: ({ href, children }: { href?: string; children?: ReactNode }) => (
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="text-emerald-400 underline decoration-emerald-500/40 underline-offset-4 hover:text-emerald-300 hover:decoration-emerald-400 transition-colors"
            >
              {children}
            </a>
          ),
          hr: () => <hr className="my-5 border-white/10" />,
          table: ({ children }: { children?: ReactNode }) => (
            <div className="my-4 overflow-x-auto rounded-xl border border-white/10 bg-[#0B0E12]">
              <table className="w-full text-left text-sm border-collapse tabular-nums">
                {children}
              </table>
            </div>
          ),
          thead: ({ children }: { children?: ReactNode }) => (
            <thead className="bg-[#11161D] text-zinc-200 border-b border-white/10">
              {children}
            </thead>
          ),
          th: ({ children }: { children?: ReactNode }) => (
            <th className="px-3.5 py-2.5 font-medium text-xs text-zinc-300">
              {children}
            </th>
          ),
          td: ({ children }: { children?: ReactNode }) => (
            <td className="px-3.5 py-2.5 border-t border-white/6 text-zinc-300">
              {children}
            </td>
          ),
          code: ({
            className,
            children,
          }: {
            className?: string;
            children?: ReactNode;
          }) => {
            const match = /language-([\w-]+)/.exec(className || '');
            const text = String(children ?? '').replace(/\n$/, '');
            const isMultiline = Boolean(match) || text.includes('\n');

            if (isMultiline) {
              return <CodeBlock language={match ? match[1] : ''} code={text} />;
            }

            return (
              <code className="px-1.5 py-0.5 mx-0.5 rounded bg-[#141A21] border border-white/10 font-mono text-[13px] text-emerald-300">
                {children}
              </code>
            );
          },
          pre: ({ children }: { children?: ReactNode }) => <>{children}</>,
        }}
      >
        {content}
      </ReactMarkdown>
      {isStreaming && <span className="terminal-cursor" aria-hidden="true" />}
    </div>
  );
}
