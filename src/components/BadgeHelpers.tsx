import {
  Sparkles,
  ShieldAlert,
  Scale,
  Copy,
  Check,
  MapPin,
} from 'lucide-react';
import { useState } from 'react';
import type { BoardType, SocialHandle } from '../types';

export function BoardBadge({
  board,
  compact = false,
}: {
  board: BoardType;
  compact?: boolean;
}) {
  if (board === 'red') {
    return (
      <span
        className={`inline-flex items-center gap-1 rounded-full font-bold tracking-tight bg-rose-500 text-white shadow-[0_4px_12px_-3px_rgba(244,63,94,0.45)] ${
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
        className={`inline-flex items-center gap-1 rounded-full font-bold tracking-tight bg-zinc-900 text-amber-300 dark:bg-amber-400 dark:text-zinc-950 border border-amber-500/35 shadow-[0_4px_12px_-3px_rgba(245,158,11,0.35)] ${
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
      className={`inline-flex items-center gap-1 rounded-full font-bold tracking-tight bg-violet-600 text-white shadow-[0_4px_12px_-3px_rgba(124,58,237,0.45)] ${
        compact ? 'px-2.5 py-0.5 text-[11px]' : 'px-3 py-1 text-xs'
      }`}
    >
      <Scale className={compact ? 'h-3 w-3' : 'h-3.5 w-3.5'} />
      红黑争议
    </span>
  );
}

const PLATFORM_META: Record<
  SocialHandle['platform'],
  { label: string; badgeClass: string }
> = {
  xhs: {
    label: '小红书',
    badgeClass:
      'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100 dark:bg-rose-500/15 dark:text-rose-200 dark:border-rose-400/25',
  },
  dy: {
    label: '抖音',
    badgeClass:
      'bg-slate-100 text-slate-800 border-slate-200 hover:bg-slate-200/80 dark:bg-slate-700/60 dark:text-slate-100 dark:border-slate-600',
  },
  wechat: {
    label: '微信',
    badgeClass:
      'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100 dark:bg-emerald-500/15 dark:text-emerald-200 dark:border-emerald-400/25',
  },
  qq: {
    label: 'QQ',
    badgeClass:
      'bg-sky-50 text-sky-700 border-sky-200 hover:bg-sky-100 dark:bg-sky-500/15 dark:text-sky-200 dark:border-sky-400/25',
  },
  weibo: {
    label: '微博',
    badgeClass:
      'bg-orange-50 text-orange-700 border-orange-200 hover:bg-orange-100 dark:bg-orange-500/15 dark:text-orange-200 dark:border-orange-400/25',
  },
  all: {
    label: '全平台',
    badgeClass:
      'bg-indigo-50 text-indigo-700 border-indigo-200 hover:bg-indigo-100 dark:bg-indigo-500/15 dark:text-indigo-200 dark:border-indigo-400/25',
  },
  other: {
    label: '账号',
    badgeClass:
      'bg-zinc-100 text-zinc-700 border-zinc-200 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-200 dark:border-zinc-700',
  },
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
  const meta = PLATFORM_META[social.platform];

  const handleCopy = (e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard?.writeText(social.value).catch(() => {});
    setCopied(true);
    onCopied(meta.label, social.value);
    setTimeout(() => setCopied(false), 1600);
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      title={`点击复制${meta.label}：${social.value}`}
      className={`inline-flex max-w-full items-center gap-1.5 rounded-full border transition duration-150 active:scale-95 ${
        meta.badgeClass
      } ${large ? 'px-3.5 py-1.5 text-xs font-medium' : 'px-2.5 py-0.5 text-[11px] font-medium'}`}
    >
      <span className="shrink-0 font-semibold opacity-80">{meta.label}</span>
      <span className="truncate font-mono">{social.value}</span>
      {copied ? (
        <Check className="h-3 w-3 shrink-0 text-emerald-500" />
      ) : (
        <Copy className="h-3 w-3 shrink-0 opacity-50" />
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
          className="inline-flex items-center gap-0.5 rounded-full bg-sky-50 dark:bg-sky-500/15 border border-sky-200/80 dark:border-sky-400/25 px-2 py-0.5 text-[11px] font-semibold text-sky-700 dark:text-sky-300"
        >
          <MapPin className="h-2.5 w-2.5 text-sky-500 dark:text-sky-400" />
          {r}
        </span>
      ))}
      {regions.length > 3 && (
        <span className="text-[11px] text-zinc-400">+{regions.length - 3}</span>
      )}
    </div>
  );
}
