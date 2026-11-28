import {
  CheckCircle2,
  AlertCircle,
  Sparkles,
  ShieldAlert,
  Scale,
  Copy,
  Check,
  MapPin,
} from 'lucide-react';
import { useState } from 'react';
import type { BoardType, SocialHandle } from '../types';

export type ThemeStyle = 'minimal' | 'classic';

export function BoardBadge({
  board,
  compact = false,
  themeStyle = 'minimal',
}: {
  board: BoardType;
  compact?: boolean;
  themeStyle?: ThemeStyle;
}) {
  if (themeStyle === 'minimal') {
    if (board === 'red') {
      return (
        <span
          className={`inline-flex items-center gap-1 rounded-full font-bold tracking-tight bg-emerald-600 text-white ${
            compact ? 'px-2.5 py-0.5 text-[11px]' : 'px-3 py-1 text-xs'
          }`}
        >
          <CheckCircle2 className={compact ? 'h-3 w-3' : 'h-3.5 w-3.5'} />
          红榜
        </span>
      );
    }
    if (board === 'black') {
      return (
        <span
          className={`inline-flex items-center gap-1 rounded-full font-bold tracking-tight bg-red-600 text-white ${
            compact ? 'px-2.5 py-0.5 text-[11px]' : 'px-3 py-1 text-xs'
          }`}
        >
          <AlertCircle className={compact ? 'h-3 w-3' : 'h-3.5 w-3.5'} />
          黑榜避雷
        </span>
      );
    }
    return (
      <span
        className={`inline-flex items-center gap-1 rounded-full font-bold tracking-tight bg-zinc-800 text-white dark:bg-zinc-200 dark:text-zinc-900 ${
          compact ? 'px-2.5 py-0.5 text-[11px]' : 'px-3 py-1 text-xs'
        }`}
      >
        <Scale className={compact ? 'h-3 w-3' : 'h-3.5 w-3.5'} />
        红黑争议
      </span>
    );
  }

  // Classic theme badges
  if (board === 'red') {
    return (
      <span
        className={`inline-flex items-center gap-1 rounded-full font-bold tracking-tight bg-rose-500 text-white shadow-xs ${
          compact ? 'px-2.5 py-0.5 text-[11px]' : 'px-3 py-1 text-xs'
        }`}
      >
        <Sparkles className={compact ? 'h-3 w-3' : 'h-3.5 w-3.5'} />
        红榜推荐
      </span>
    );
  }
  if (board === 'black') {
    return (
      <span
        className={`inline-flex items-center gap-1 rounded-full font-bold tracking-tight bg-zinc-900 text-amber-300 dark:bg-amber-400 dark:text-zinc-950 ${
          compact ? 'px-2.5 py-0.5 text-[11px]' : 'px-3 py-1 text-xs'
        }`}
      >
        <ShieldAlert className={compact ? 'h-3 w-3' : 'h-3.5 w-3.5'} />
        黑榜避雷
      </span>
    );
  }
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full font-bold tracking-tight bg-violet-600 text-white ${
        compact ? 'px-2.5 py-0.5 text-[11px]' : 'px-3 py-1 text-xs'
      }`}
    >
      <Scale className={compact ? 'h-3 w-3' : 'h-3.5 w-3.5'} />
      红黑争议
    </span>
  );
}

const PLATFORM_LABEL: Record<SocialHandle['platform'], string> = {
  xhs: '小红书',
  dy: '抖音',
  wechat: '微信',
  qq: 'QQ',
  weibo: '微博',
  all: '全平台',
  other: '账号',
};

export function SocialCopyPill({
  social,
  onCopied,
  large = false,
}: {
  social: SocialHandle;
  onCopied: (label: string, value: string) => void;
  large?: boolean;
}) {
  const [copied, setCopied] = useState(false);
  const label = PLATFORM_LABEL[social.platform];

  const handleCopy = (e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard?.writeText(social.value).catch(() => {});
    setCopied(true);
    onCopied(label, social.value);
    setTimeout(() => setCopied(false), 1600);
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      title={`点击复制${label}：${social.value}`}
      className={`inline-flex max-w-full items-center gap-1.5 rounded-full border border-zinc-200/90 dark:border-white/10 bg-zinc-100/90 dark:bg-white/[0.06] text-zinc-700 dark:text-zinc-200 hover:bg-zinc-200/80 dark:hover:bg-white/[0.12] transition duration-150 active:scale-95 ${
        large ? 'px-3.5 py-1.5 text-xs font-medium' : 'px-2.5 py-0.5 text-[11px] font-medium'
      }`}
    >
      <span className="shrink-0 font-semibold text-zinc-500 dark:text-zinc-400">
        {label}
      </span>
      <span className="truncate font-mono">{social.value}</span>
      {copied ? (
        <Check className="h-3 w-3 shrink-0 text-emerald-600" />
      ) : (
        <Copy className="h-3 w-3 shrink-0 opacity-45" />
      )}
    </button>
  );
}

export function RegionChips({ regions }: { regions: string[] }) {
  if (regions.length === 0) {
    return (
      <span className="inline-flex items-center gap-1 text-[11px] text-zinc-400 dark:text-zinc-500">
        <MapPin className="h-3 w-3" />
        IP未标注
      </span>
    );
  }
  return (
    <div className="flex flex-wrap items-center gap-1">
      {regions.slice(0, 3).map((r) => (
        <span
          key={r}
          className="inline-flex items-center gap-0.5 rounded-full bg-zinc-100 dark:bg-white/[0.07] border border-zinc-200/80 dark:border-white/10 px-2 py-0.5 text-[11px] font-medium text-zinc-700 dark:text-zinc-200"
        >
          <MapPin className="h-2.5 w-2.5 text-zinc-400" />
          {r}
        </span>
      ))}
      {regions.length > 3 && (
        <span className="text-[11px] text-zinc-400">+{regions.length - 3}</span>
      )}
    </div>
  );
}
