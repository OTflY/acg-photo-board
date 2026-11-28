import { X, ChevronLeft, ChevronRight } from 'lucide-react';
import { useEffect } from 'react';
import type { EvidencePhoto } from '../types';

const KIND_LABELS: Record<EvidencePhoto['kind'], string> = {
  profile: '平台主页截图',
  fail: '翻车作品 / 避雷图',
  showcase: '实拍例图',
  chat: '聊天 / 证据截图',
};

export function ImageLightbox({
  photos,
  index,
  onChangeIndex,
  onClose,
}: {
  photos: EvidencePhoto[];
  index: number | null;
  onChangeIndex: (next: number) => void;
  onClose: () => void;
}) {
  useEffect(() => {
    if (index === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft' && index > 0) onChangeIndex(index - 1);
      if (e.key === 'ArrowRight' && index < photos.length - 1) onChangeIndex(index + 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [index, photos.length, onChangeIndex, onClose]);

  if (index === null || !photos[index]) return null;
  const current = photos[index];

  return (
    <div
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-black/90 p-4 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        className="absolute top-4 inset-x-4 flex items-center justify-between text-white pt-safe"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2 text-xs">
          <span className="rounded-full bg-white/15 px-3 py-1 font-semibold">
            {KIND_LABELS[current.kind]}
          </span>
          <span className="opacity-70">
            {index + 1} / {photos.length}
          </span>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="flex h-10 w-10 items-center justify-center rounded-full bg-white/15 hover:bg-white/25 transition"
          aria-label="关闭大图预览"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div
        className="relative flex max-h-[78dvh] max-w-[92vw] items-center justify-center"
        onClick={(e) => e.stopPropagation()}
      >
        {index > 0 && (
          <button
            type="button"
            onClick={() => onChangeIndex(index - 1)}
            className="absolute -left-2 sm:-left-14 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-black/50 text-white border border-white/20 hover:bg-black/80"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
        )}

        <img
          src={current.src}
          alt={current.caption || KIND_LABELS[current.kind]}
          className="max-h-[78dvh] max-w-[92vw] rounded-2xl object-contain shadow-2xl"
        />

        {index < photos.length - 1 && (
          <button
            type="button"
            onClick={() => onChangeIndex(index + 1)}
            className="absolute -right-2 sm:-right-14 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-black/50 text-white border border-white/20 hover:bg-black/80"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        )}
      </div>

      {current.caption && (
        <p className="mt-4 max-w-xl rounded-full bg-white/10 px-4 py-2 text-center text-xs text-white/90">
          {current.caption}
        </p>
      )}
    </div>
  );
}
