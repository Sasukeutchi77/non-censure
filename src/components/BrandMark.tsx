import { useState } from 'react';

interface BrandMarkProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export function BrandMark({ size = 'md', className = '' }: BrandMarkProps) {
  const [imgFailed, setImgFailed] = useState(false);

  const dimensions =
    size === 'sm' ? 'w-7 h-7' : size === 'lg' ? 'w-14 h-14' : 'w-8 h-8';

  const radius = size === 'lg' ? 'rounded-2xl' : 'rounded-lg';

  return (
    <div
      className={`${dimensions} ${radius} shrink-0 overflow-hidden bg-[#0D1115] border border-white/10 flex items-center justify-center ${className}`}
    >
      {!imgFailed ? (
        <img
          src="/src/assets/images/dark_gpt_emblem_1797257209430.jpg"
          alt="Emblème Dark GPT"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover"
        />
      ) : (
        <svg
          viewBox="0 0 32 32"
          fill="none"
          aria-hidden="true"
          className="w-2/3 h-2/3 text-emerald-400"
        >
          <polygon
            points="16,3 27,9.5 27,22.5 16,29 5,22.5 5,9.5"
            stroke="currentColor"
            strokeWidth="1.75"
          />
          <path
            d="M12 12.5L16.5 16L12 19.5M17.5 19.5H21"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      )}
    </div>
  );
}
