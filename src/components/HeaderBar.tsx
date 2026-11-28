import {
  Camera,
  Search,
  X,
  Sun,
  Moon,
  Upload,
  LayoutGrid,
  List,
  Scale,
  Bookmark,
  Plus,
} from 'lucide-react';
import { motion } from 'motion/react';
import { useEffect, useRef } from 'react';

interface HeaderBarProps {
  datasetTitle: string;
  totalCount: number;
  query: string;
  onQueryChange: (q: string) => void;
  dark: boolean;
  onToggleDark: () => void;
  viewMode: 'cards' | 'table';
  onViewModeChange: (m: 'cards' | 'table') => void;
  compareCount: number;
  bookmarkCount: number;
  onlyBookmarked: boolean;
  onToggleBookmarked: () => void;
  onOpenCompare: () => void;
  onOpenDataHub: (initialTab?: 'import' | 'submit') => void;
}

export function HeaderBar({
  datasetTitle,
  totalCount,
  query,
  onQueryChange,
  dark,
  onToggleDark,
  viewMode,
  onViewModeChange,
  compareCount,
  bookmarkCount,
  onlyBookmarked,
  onToggleBookmarked,
  onOpenCompare,
  onOpenDataHub,
}: HeaderBarProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.key === '/' &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA'
      ) {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <header className="sticky top-0 z-40 pt-safe px-3 sm:px-6 pt-2.5 sm:pt-3.5">
      <div className="mx-auto max-w-7xl">
        <div className="liquid-dock flex h-14 sm:h-[62px] items-center justify-between gap-2 sm:gap-3.5 rounded-[22px] sm:rounded-full px-2.5 sm:px-4">
          {/* Brand */}
          <div className="flex items-center gap-2.5 shrink-0 pl-0.5">
            <motion.div
              whileHover={{ scale: 1.06, rotate: -3 }}
              whileTap={{ scale: 0.94 }}
              transition={{ type: 'spring', stiffness: 450, damping: 24 }}
              className="flex h-9 w-9 items-center justify-center rounded-[14px] sm:rounded-full bg-gradient-to-br from-rose-500 via-pink-500 to-violet-600 text-white shadow-[0_6px_18px_-4px_rgba(225,29,72,0.5),inset_0_1px_1px_rgba(255,255,255,0.45)]"
            >
              <Camera className="h-4.5 w-4.5" />
            </motion.div>
            <div className="leading-tight">
              <div className="flex items-center gap-1.5">
                <h1 className="text-[15px] sm:text-base font-bold tracking-tight text-zinc-900 dark:text-white">
                  次元摄榜
                </h1>
                <span className="hidden sm:inline-flex items-center rounded-full bg-rose-500/12 dark:bg-rose-400/18 border border-rose-500/20 px-2 py-0.5 text-[10px] font-semibold text-rose-600 dark:text-rose-200">
                  {totalCount}
                </span>
              </div>
              <p className="hidden md:block text-[10.5px] text-zinc-500 dark:text-zinc-400 truncate max-w-[190px]">
                {datasetTitle}
              </p>
            </div>
          </div>

          {/* Floating Glass Search Capsule */}
          <div className="relative flex-1 min-w-[130px] max-w-xl">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400 dark:text-zinc-500" />
            <input
              ref={inputRef}
              type="search"
              value={query}
              onChange={(e) => onQueryChange(e.target.value)}
              placeholder="搜摄影 / 城市 / 瓜条"
              className="w-full rounded-full border border-white/65 dark:border-white/10 bg-white/65 dark:bg-white/[0.07] py-2 pl-9.5 pr-9 text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 shadow-[inset_0_1px_2px_rgba(15,23,42,0.05)] focus:bg-white/95 dark:focus:bg-white/[0.12] focus:border-rose-400/60 focus:outline-none focus:ring-3 focus:ring-rose-500/12 transition"
            />
            {query ? (
              <button
                type="button"
                onClick={() => onQueryChange('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-zinc-400 hover:bg-zinc-200/70 dark:hover:bg-white/10 hover:text-zinc-700 dark:hover:text-zinc-200 transition"
                aria-label="清除搜索"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            ) : (
              <kbd className="pointer-events-none hidden md:inline-block absolute right-3 top-1/2 -translate-y-1/2 rounded-full border border-zinc-300/70 dark:border-white/12 bg-white/70 dark:bg-white/5 px-2 py-0.5 text-[10px] font-mono text-zinc-400">
                /
              </kbd>
            )}
          </div>

          {/* Action Cluster */}
          <div className="flex items-center gap-1.5 shrink-0">
            {/* Desktop view switch pill */}
            <div className="hidden lg:flex items-center rounded-full border border-white/60 dark:border-white/10 bg-zinc-900/[0.04] dark:bg-white/[0.06] p-0.5">
              {(
                [
                  { id: 'cards', icon: LayoutGrid, title: '玻璃窗预览视图' },
                  { id: 'table', icon: List, title: '紧凑列表视图' },
                ] as const
              ).map((mode) => {
                const Icon = mode.icon;
                const active = viewMode === mode.id;
                return (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => onViewModeChange(mode.id)}
                    className={`relative rounded-full p-1.5 transition ${
                      active
                        ? 'text-zinc-900 dark:text-white'
                        : 'text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200'
                    }`}
                    title={mode.title}
                  >
                    {active && (
                      <motion.span
                        layoutId="viewModePill"
                        transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                        className="absolute inset-0 rounded-full bg-white dark:bg-white/15 shadow-sm"
                      />
                    )}
                    <Icon className="relative z-10 h-3.5 w-3.5" />
                  </button>
                );
              })}
            </div>

            <motion.button
              whileTap={{ scale: 0.94 }}
              type="button"
              onClick={onToggleBookmarked}
              className={`hidden md:inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                onlyBookmarked
                  ? 'border-rose-400/50 bg-rose-500 text-white shadow-[0_6px_16px_-4px_rgba(225,29,72,0.5)]'
                  : 'border-white/60 dark:border-white/10 bg-white/55 dark:bg-white/[0.06] text-zinc-700 dark:text-zinc-200 hover:bg-white/85 dark:hover:bg-white/12'
              }`}
            >
              <Bookmark className="h-3.5 w-3.5" fill={onlyBookmarked ? 'currentColor' : 'none'} />
              收藏
              {bookmarkCount > 0 && (
                <span
                  className={`rounded-full px-1.5 text-[10px] font-bold ${
                    onlyBookmarked
                      ? 'bg-white/25 text-white'
                      : 'bg-rose-500/15 text-rose-600 dark:text-rose-300'
                  }`}
                >
                  {bookmarkCount}
                </span>
              )}
            </motion.button>

            <motion.button
              whileTap={{ scale: 0.94 }}
              type="button"
              onClick={onOpenCompare}
              className="hidden md:inline-flex items-center gap-1.5 rounded-full border border-white/60 dark:border-white/10 bg-white/55 dark:bg-white/[0.06] px-3 py-1.5 text-xs font-semibold text-zinc-700 dark:text-zinc-200 hover:bg-white/85 dark:hover:bg-white/12 transition"
            >
              <Scale className="h-3.5 w-3.5" />
              对比
              {compareCount > 0 && (
                <span className="rounded-full bg-violet-500 px-1.5 text-[10px] font-bold text-white">
                  {compareCount}
                </span>
              )}
            </motion.button>

            <motion.button
              whileTap={{ scale: 0.94 }}
              type="button"
              onClick={() => onOpenDataHub('submit')}
              className="hidden sm:inline-flex items-center gap-1 rounded-full border border-white/60 dark:border-white/10 bg-white/55 dark:bg-white/[0.06] px-3 py-1.5 text-xs font-semibold text-zinc-700 dark:text-zinc-200 hover:bg-white/85 dark:hover:bg-white/12 transition"
            >
              <Plus className="h-3.5 w-3.5" />
              投稿
            </motion.button>

            <motion.button
              whileTap={{ scale: 0.94 }}
              type="button"
              onClick={() => onOpenDataHub('import')}
              className="hidden md:inline-flex items-center gap-1.5 rounded-full bg-zinc-900 dark:bg-white px-3.5 py-1.5 text-xs font-semibold text-white dark:text-zinc-900 shadow-[0_6px_18px_-6px_rgba(0,0,0,0.45)] hover:opacity-90 transition"
            >
              <Upload className="h-3.5 w-3.5" />
              导入 Excel
            </motion.button>

            <motion.button
              whileTap={{ scale: 0.9, rotate: 18 }}
              type="button"
              onClick={onToggleDark}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-white/65 dark:border-white/12 bg-white/60 dark:bg-white/[0.07] text-zinc-700 dark:text-zinc-200 hover:bg-white/90 dark:hover:bg-white/14 transition"
              title={dark ? '切换浅色液态玻璃' : '切换暗房液态玻璃'}
              aria-label="切换深浅主题"
            >
              {dark ? <Sun className="h-4 w-4 text-amber-300" /> : <Moon className="h-4 w-4 text-indigo-600" />}
            </motion.button>
          </div>
        </div>
      </div>
    </header>
  );
}
