import { useState } from 'react';
import { Image as ImageIcon } from 'lucide-react';

interface ResilientImageProps {
  src?: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
  isPortrait?: boolean;
}

function getInitials(label: string): string {
  const parts = label.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'KM';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export function ResilientImage({
  src,
  alt,
  className = 'w-full h-full object-cover',
  fallbackLabel = '',
  isPortrait = false,
}: ResilientImageProps) {
  const [failed, setFailed] = useState(false);

  const resolvedSrc =
    src?.startsWith('/src/assets/') || src?.startsWith('/assets/') ? `.${src}` : src;

  if (!resolvedSrc || failed) {
    if (isPortrait) {
      return (
        <div
          className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-[#EEF2F9] via-[#E5EAF4] to-[#DCE3F0] text-[#1E3A8A] select-none"
          aria-label={alt}
        >
          <span className="font-serif text-2xl font-semibold tracking-tight">
            {getInitials(fallbackLabel || alt)}
          </span>
        </div>
      );
    }

    return (
      <div
        className="w-full h-full flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-[#F1EFE9] to-[#E6E2D8] text-zinc-500 p-6 text-center"
        aria-label={alt}
      >
        <ImageIcon className="w-7 h-7 text-zinc-400" strokeWidth={1.5} />
        <span className="text-xs font-medium text-zinc-500 max-w-[20ch] truncate">
          {fallbackLabel || alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={resolvedSrc}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
