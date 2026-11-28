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
        className={`inline-flex items-center gap-1 rounded-full font-semibold tracking-tight backdrop-blur-md bg-rose-500/14 text-rose-600 dark:bg-rose-400/18 dark:text-rose-200 border border-rose-500/25 shadow-[inset_0_1px_0_rgba(255,255,255,0.45)] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] ${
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
        className={`inline-flex items-center gap-1 rounded-full font-semibold tracking-tight backdrop-blur-md bg-zinc-900/85 text-amber-300 dark:bg-amber-400/15 dark:text-amber-200 border border-zinc-700/60 dark:border-amber-400/30 shadow-[inset_0_1px_0_rgba(255,255,255,0.15)] ${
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
      className={`inline-flex items-center gap-1 rounded-full font-semibold tracking-tight backdrop-blur-md bg-gradient-to-r from-rose-500/16 via-violet-500/18 to-amber-500/16 text-violet-700 dark:text-violet-200 border border-violet-500/30 shadow-[inset_0_1px_0_rgba(255,255,255,0.4)] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.14)] ${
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
      'bg-rose-500/10 text-rose-700 border-rose-400/30 hover:bg-rose-500/16 dark:bg-rose-400/12 dark:text-rose-200 dark:border-rose-400/25',
  },
  dy: {
    label: '抖音',
    badgeClass:
      'bg-zinc-900/6 text-zinc-800 border-zinc-900/10 hover:bg-zinc-900/10 dark:bg-white/10 dark:text-zinc-100 dark:border-white/12',
  },
  wechat: {
    label: '微信',
    badgeClass:
      'bg-emerald-500/10 text-emerald-700 border-emerald-400/30 hover:bg-emerald-500/16 dark:bg-emerald-400/12 dark:text-emerald-200 dark:border-emerald-400/25',
  },
  qq: {
    label: 'QQ',
    badgeClass:
      'bg-sky-500/10 text-sky-700 border-sky-400/30 hover:bg-sky-500/16 dark:bg-sky-400/12 dark:text-sky-200 dark:border-sky-400/25',
  },
  weibo: {
    label: '微博',
    badgeClass:
      'bg-orange-500/10 text-orange-700 border-orange-400/30 hover:bg-orange-500/16 dark:bg-orange-400/12 dark:text-orange-200 dark:border-orange-400/25',
  },
  all: {
    label: '全平台',
    badgeClass:
      'bg-indigo-500/10 text-indigo-700 border-indigo-400/30 hover:bg-indigo-500/16 dark:bg-indigo-400/12 dark:text-indigo-200 dark:border-indigo-400/25',
  },
  other: {
    label: '账号',
    badgeClass:
      'bg-slate-500/10 text-slate-700 border-slate-400/25 hover:bg-slate-500/16 dark:bg-slate-400/12 dark:text-slate-200 dark:border-slate-400/20',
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
      className={`inline-flex max-w-full items-center gap-1.5 rounded-full border backdrop-blur-md transition duration-200 active:scale-95 ${
        meta.badgeClass
      } ${large ? 'px-3.5 py-1.5 text-xs font-medium' : 'px-2.5 py-0.5 text-[11px] font-medium'}`}
    >
      <span className="shrink-0 opacity-75">{meta.label}</span>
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
          className="inline-flex items-center gap-0.5 rounded-full bg-zinc-900/[0.055] dark:bg-white/[0.08] border border-white/50 dark:border-white/[0.08] px-2 py-0.5 text-[11px] font-medium text-zinc-700 dark:text-zinc-200"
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
