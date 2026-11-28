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
  Palette,
} from 'lucide-react';
import { motion } from 'motion/react';
import { useEffect, useRef } from 'react';
import type { ThemeStyle } from './BadgeHelpers';

interface HeaderBarProps {
  datasetTitle: string;
  totalCount: number;
  query: string;
  onQueryChange: (q: string) => void;
  dark: boolean;
  onToggleDark: () => void;
  themeStyle: ThemeStyle;
  onToggleThemeStyle: () => void;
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
  themeStyle,
  onToggleThemeStyle,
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
        <div className="liquid-dock flex h-14 sm:h-[60px] items-center justify-between gap-2 sm:gap-3 rounded-[22px] sm:rounded-full px-2.5 sm:px-4">
          {/* Brand */}
          <div className="flex items-center gap-2.5 shrink-0 pl-0.5">
            <div
              className={`flex h-9 w-9 items-center justify-center rounded-[14px] sm:rounded-full text-white shadow-xs ${
                themeStyle === 'minimal'
                  ? 'bg-zinc-900 dark:bg-white dark:text-zinc-900'
                  : 'bg-gradient-to-br from-rose-500 via-pink-500 to-violet-600'
              }`}
            >
              <Camera className="h-4.5 w-4.5" />
            </div>
            <div className="leading-tight">
              <div className="flex items-center gap-1.5">
                <h1 className="text-[15px] sm:text-base font-bold tracking-tight text-zinc-900 dark:text-white">
                  次元摄榜
                </h1>
                <span className="hidden sm:inline-flex items-center rounded-full bg-zinc-900/[0.07] dark:bg-white/10 px-2 py-0.5 text-[10px] font-semibold text-zinc-600 dark:text-zinc-300">
                  {totalCount}
                </span>
              </div>
              <p className="hidden md:block text-[10.5px] text-zinc-500 dark:text-zinc-400 truncate max-w-[175px]">
                {datasetTitle}
              </p>
            </div>
          </div>

          {/* Search Capsule */}
          <div className="relative flex-1 min-w-[120px] max-w-xl">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <input
              ref={inputRef}
              type="search"
              value={query}
              onChange={(e) => onQueryChange(e.target.value)}
              placeholder="搜摄影 / 城市 / 瓜条"
              className="w-full rounded-full border border-zinc-200/90 dark:border-white/10 bg-zinc-100/80 dark:bg-white/[0.07] py-2 pl-9.5 pr-9 text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:bg-white dark:focus:bg-white/[0.12] focus:border-zinc-400 dark:focus:border-white/30 focus:outline-none transition"
            />
            {query ? (
              <button
                type="button"
                onClick={() => onQueryChange('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-zinc-400 hover:bg-zinc-200/80 dark:hover:bg-white/10"
                aria-label="清除搜索"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            ) : (
              <kbd className="pointer-events-none hidden md:inline-block absolute right-3 top-1/2 -translate-y-1/2 rounded-full border border-zinc-300/70 dark:border-white/12 bg-white/80 dark:bg-white/5 px-2 py-0.5 text-[10px] font-mono text-zinc-400">
                /
              </kbd>
            )}
          </div>

          {/* Action Cluster */}
          <div className="flex items-center gap-1.5 shrink-0">
            {/* Theme Style Switcher: 默认新主题(极简绿红) ⇄ 经典原版 */}
            <button
              type="button"
              onClick={onToggleThemeStyle}
              title="切换界面配色主题：极简绿红（默认） / 经典原版"
              className="inline-flex items-center gap-1 rounded-full border border-zinc-200/90 dark:border-white/12 bg-zinc-100/80 dark:bg-white/[0.07] px-2.5 py-1.5 text-[11px] font-semibold text-zinc-700 dark:text-zinc-200 hover:bg-zinc-200/80 dark:hover:bg-white/12 transition active:scale-95"
            >
              <Palette className="h-3.5 w-3.5 shrink-0" />
              <span className="hidden sm:inline">
                {themeStyle === 'minimal' ? '极简主题' : '原版主题'}
              </span>
            </button>

            {/* Desktop view switch */}
            <div className="hidden lg:flex items-center rounded-full border border-zinc-200/80 dark:border-white/10 bg-zinc-100/80 dark:bg-white/[0.06] p-0.5">
              {(
                [
                  { id: 'cards', icon: LayoutGrid, title: '卡片视图' },
                  { id: 'table', icon: List, title: '表格视图' },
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
                        className="absolute inset-0 rounded-full bg-white dark:bg-white/15 shadow-xs"
                      />
                    )}
                    <Icon className="relative z-10 h-3.5 w-3.5" />
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={onToggleBookmarked}
              className={`hidden md:inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition active:scale-95 ${
                onlyBookmarked
                  ? 'border-zinc-900 bg-zinc-900 text-white dark:bg-white dark:text-zinc-900'
                  : 'border-zinc-200/90 dark:border-white/10 bg-zinc-100/80 dark:bg-white/[0.06] text-zinc-700 dark:text-zinc-200'
              }`}
            >
              <Bookmark className="h-3.5 w-3.5" fill={onlyBookmarked ? 'currentColor' : 'none'} />
              收藏
              {bookmarkCount > 0 && (
                <span className="rounded-full bg-black/15 dark:bg-white/20 px-1.5 text-[10px] font-bold">
                  {bookmarkCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={onOpenCompare}
              className="hidden md:inline-flex items-center gap-1.5 rounded-full border border-zinc-200/90 dark:border-white/10 bg-zinc-100/80 dark:bg-white/[0.06] px-3 py-1.5 text-xs font-semibold text-zinc-700 dark:text-zinc-200 transition active:scale-95"
            >
              <Scale className="h-3.5 w-3.5" />
              对比
              {compareCount > 0 && (
                <span className="rounded-full bg-zinc-900 dark:bg-white px-1.5 text-[10px] font-bold text-white dark:text-zinc-900">
                  {compareCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => onOpenDataHub('submit')}
              className="hidden sm:inline-flex items-center gap-1 rounded-full bg-zinc-900 dark:bg-white px-3.5 py-1.5 text-xs font-semibold text-white dark:text-zinc-900 hover:opacity-90 transition active:scale-95"
            >
              <Plus className="h-3.5 w-3.5" />
              免费投稿
            </button>

            <button
              type="button"
              onClick={() => onOpenDataHub('import')}
              className="hidden xl:inline-flex items-center gap-1 rounded-full border border-zinc-200/90 dark:border-white/10 bg-zinc-100/80 dark:bg-white/[0.06] px-3 py-1.5 text-xs font-semibold text-zinc-700 dark:text-zinc-200 transition active:scale-95"
            >
              <Upload className="h-3.5 w-3.5" />
              Excel
            </button>

            <button
              type="button"
              onClick={onToggleDark}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-zinc-200/90 dark:border-white/12 bg-zinc-100/80 dark:bg-white/[0.07] text-zinc-700 dark:text-zinc-200 transition active:scale-90"
              title={dark ? '切换浅色模式' : '切换深色模式'}
              aria-label="切换深浅模式"
            >
              {dark ? <Sun className="h-4 w-4 text-amber-300" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
