import {
  MapPin,
  SlidersHorizontal,
  Link2,
  ArrowUpDown,
  RotateCcw,
  Sparkles,
  ShieldAlert,
  Scale,
  Layers,
} from 'lucide-react';
import { motion } from 'motion/react';
import type { FilterState, PriceTier, SortMode } from '../types';

interface FilterBarProps {
  filters: FilterState;
  onChange: (patch: Partial<FilterState>) => void;
  onReset: () => void;
  counts: {
    all: number;
    red: number;
    black: number;
    both: number;
  };
  filteredCount: number;
  topRegions: Array<{ name: string; count: number }>;
  availableTags: Array<{ name: string; count: number; kind: 'red' | 'black' }>;
}

const PRICE_OPTIONS: Array<{ value: 'all' | PriceTier; label: string }> = [
  { value: 'all', label: '不限预算' },
  { value: 'free', label: '互勉 / 免费' },
  { value: 'budget', label: '¥200 以内' },
  { value: 'mid', label: '¥200 - 500' },
  { value: 'premium', label: '¥500+' },
  { value: 'unknown', label: '价格待询' },
];

const SORT_OPTIONS: Array<{ value: SortMode; label: string }> = [
  { value: 'heat', label: '按讨论热度' },
  { value: 'order', label: '按原表顺序' },
  { value: 'red_first', label: '红榜优先' },
  { value: 'black_first', label: '黑榜优先' },
  { value: 'price_asc', label: '价格从低到高' },
  { value: 'name', label: '按名称排序' },
];

export function FilterBar({
  filters,
  onChange,
  onReset,
  counts,
  filteredCount,
  topRegions,
  availableTags,
}: FilterBarProps) {
  const hasActiveFilter =
    filters.query.trim() !== '' ||
    filters.board !== 'all' ||
    filters.region !== 'all' ||
    filters.priceTier !== 'all' ||
    filters.tag !== 'all' ||
    filters.onlyWithEvidence ||
    filters.onlyBookmarked;

  const boardTabs: Array<{
    id: FilterState['board'];
    label: string;
    count: number;
    icon: typeof Layers;
    pillClass: string;
    activeTextClass: string;
  }> = [
    {
      id: 'all',
      label: '全部榜单',
      count: counts.all,
      icon: Layers,
      pillClass:
        'bg-white dark:bg-white/16 shadow-[0_6px_18px_-6px_rgba(15,23,42,0.22),inset_0_1px_0_rgba(255,255,255,0.9)] dark:shadow-[0_6px_20px_-6px_rgba(0,0,0,0.6),inset_0_1px_0_rgba(255,255,255,0.2)]',
      activeTextClass: 'text-zinc-950 dark:text-white',
    },
    {
      id: 'red',
      label: '红榜种草',
      count: counts.red,
      icon: Sparkles,
      pillClass:
        'bg-gradient-to-b from-rose-500 to-rose-600 shadow-[0_8px_20px_-6px_rgba(225,29,72,0.55),inset_0_1px_0_rgba(255,255,255,0.35)]',
      activeTextClass: 'text-white',
    },
    {
      id: 'black',
      label: '黑榜避雷',
      count: counts.black,
      icon: ShieldAlert,
      pillClass:
        'bg-gradient-to-b from-zinc-800 to-zinc-950 dark:from-amber-400 dark:to-amber-500 shadow-[0_8px_20px_-6px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.2)]',
      activeTextClass: 'text-amber-300 dark:text-zinc-950',
    },
    {
      id: 'both',
      label: '红黑争议',
      count: counts.both,
      icon: Scale,
      pillClass:
        'bg-gradient-to-r from-rose-500 via-violet-600 to-indigo-600 shadow-[0_8px_20px_-6px_rgba(124,58,237,0.5),inset_0_1px_0_rgba(255,255,255,0.35)]',
      activeTextClass: 'text-white',
    },
  ];

  return (
    <section className="space-y-3">
      {/* Apple iOS 27 Segmented Liquid Glass Track + Sort */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2.5">
        <div className="liquid-dock inline-flex items-center gap-1 overflow-x-auto no-scrollbar scroll-fade-x md:no-mask rounded-full p-1 pr-5 md:pr-1 max-w-full">
          {boardTabs.map((tab) => {
            const Icon = tab.icon;
            const active = filters.board === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onChange({ board: tab.id, tag: 'all' })}
                className={`relative inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2 text-xs sm:text-[13px] font-semibold transition-colors ${
                  active
                    ? tab.activeTextClass
                    : 'text-zinc-600 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="iosSegmentedBoardPill"
                    transition={{ type: 'spring', stiffness: 430, damping: 32, mass: 0.85 }}
                    className={`absolute inset-0 rounded-full ${tab.pillClass}`}
                  />
                )}
                <Icon className="relative z-10 h-3.5 w-3.5" />
                <span className="relative z-10">{tab.label}</span>
                <span
                  className={`relative z-10 rounded-full px-1.5 py-0.2 text-[10.5px] font-bold ${
                    active
                      ? 'bg-black/12 dark:bg-black/20 text-current'
                      : 'bg-zinc-900/[0.06] dark:bg-white/[0.09] text-zinc-500 dark:text-zinc-400'
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Result counter + Sort glass pills */}
        <div className="flex items-center justify-between lg:justify-end gap-2">
          <span className="text-xs text-zinc-500 dark:text-zinc-400 pl-1">
            共匹配{' '}
            <strong className="font-semibold text-zinc-900 dark:text-white">
              {filteredCount}
            </strong>{' '}
            位摄影
          </span>

          <div className="flex items-center gap-1.5">
            <div className="relative inline-flex items-center">
              <ArrowUpDown className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-zinc-400" />
              <select
                value={filters.sort}
                onChange={(e) => onChange({ sort: e.target.value as SortMode })}
                className="appearance-none rounded-full border border-white/70 dark:border-white/12 bg-white/70 dark:bg-white/[0.07] backdrop-blur-xl py-1.5 pl-8.5 pr-7 text-xs font-semibold text-zinc-700 dark:text-zinc-200 shadow-xs focus:border-rose-400/60 focus:outline-none transition"
              >
                {SORT_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </div>

            {hasActiveFilter && (
              <motion.button
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                whileTap={{ scale: 0.94 }}
                type="button"
                onClick={onReset}
                className="inline-flex items-center gap-1 rounded-full border border-white/70 dark:border-white/12 bg-white/75 dark:bg-white/[0.08] backdrop-blur-xl px-3 py-1.5 text-xs font-semibold text-zinc-600 dark:text-zinc-200 hover:text-rose-600 dark:hover:text-rose-300 transition"
              >
                <RotateCcw className="h-3 w-3" />
                重置
              </motion.button>
            )}
          </div>
        </div>
      </div>

      {/* Liquid Glass Facet Filter Dock */}
      <div className="liquid-window rounded-[24px] p-3 sm:p-3.5 space-y-2.5">
        <div className="flex flex-wrap items-center gap-2">
          {/* Region Dropdown + Quick Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar max-w-full">
            <div className="relative shrink-0">
              <MapPin className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-zinc-400" />
              <select
                value={filters.region}
                onChange={(e) => onChange({ region: e.target.value })}
                className="rounded-full border border-white/70 dark:border-white/12 bg-white/70 dark:bg-white/[0.08] py-1.5 pl-8 pr-6 text-xs font-medium text-zinc-700 dark:text-zinc-200 focus:outline-none"
              >
                <option value="all">全部地区 / IP</option>
                <option value="__untagged__">未标注地区</option>
                {topRegions.map((r) => (
                  <option key={r.name} value={r.name}>
                    {r.name} ({r.count})
                  </option>
                ))}
              </select>
            </div>

            <div className="hidden lg:flex items-center gap-1">
              {topRegions.slice(0, 7).map((r) => {
                const active = filters.region === r.name;
                return (
                  <motion.button
                    whileTap={{ scale: 0.94 }}
                    key={r.name}
                    type="button"
                    onClick={() =>
                      onChange({ region: active ? 'all' : r.name })
                    }
                    className={`rounded-full px-2.5 py-1 text-xs font-medium transition ${
                      active
                        ? 'bg-zinc-900 text-white dark:bg-white dark:text-zinc-900 shadow-sm'
                        : 'bg-zinc-900/[0.045] dark:bg-white/[0.07] text-zinc-600 dark:text-zinc-300 hover:bg-zinc-900/[0.09] dark:hover:bg-white/[0.12]'
                    }`}
                  >
                    {r.name}
                  </motion.button>
                );
              })}
            </div>
          </div>

          <div className="h-4 w-px bg-zinc-900/10 dark:bg-white/10 hidden sm:block" />

          {/* Price Tier */}
          <div className="relative shrink-0">
            <SlidersHorizontal className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-zinc-400" />
            <select
              value={filters.priceTier}
              onChange={(e) =>
                onChange({ priceTier: e.target.value as FilterState['priceTier'] })
              }
              className="rounded-full border border-white/70 dark:border-white/12 bg-white/70 dark:bg-white/[0.08] py-1.5 pl-8 pr-6 text-xs font-medium text-zinc-700 dark:text-zinc-200 focus:outline-none"
            >
              {PRICE_OPTIONS.map((p) => (
                <option key={p.value} value={p.value}>
                  {p.label}
                </option>
              ))}
            </select>
          </div>

          {/* Evidence Filter Pill */}
          <motion.button
            whileTap={{ scale: 0.94 }}
            type="button"
            onClick={() =>
              onChange({ onlyWithEvidence: !filters.onlyWithEvidence })
            }
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
              filters.onlyWithEvidence
                ? 'border-amber-400/60 bg-amber-500/18 text-amber-800 dark:text-amber-200 shadow-xs'
                : 'border-white/70 dark:border-white/12 bg-white/65 dark:bg-white/[0.07] text-zinc-600 dark:text-zinc-300 hover:bg-white/90 dark:hover:bg-white/12'
            }`}
          >
            <Link2 className="h-3.5 w-3.5" />
            仅看含证据链
          </motion.button>
        </div>

        {/* Smart Tags Strip */}
        {availableTags.length > 0 && (
          <div className="pt-2 border-t border-zinc-900/[0.06] dark:border-white/[0.07] flex items-center gap-1.5 overflow-x-auto md:overflow-visible md:flex-wrap no-scrollbar scroll-fade-x md:no-mask pr-5 md:pr-0">
            <span className="shrink-0 text-[11px] font-medium text-zinc-400 mr-0.5">
              标签
            </span>
            {availableTags.slice(0, 14).map((t) => {
              const active = filters.tag === t.name;
              const isRed = t.kind === 'red';
              return (
                <motion.button
                  whileTap={{ scale: 0.94 }}
                  key={`${t.kind}-${t.name}`}
                  type="button"
                  onClick={() => onChange({ tag: active ? 'all' : t.name })}
                  className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
                    active
                      ? isRed
                        ? 'bg-teal-600 text-white shadow-xs'
                        : 'bg-orange-600 text-white shadow-xs'
                      : isRed
                        ? 'bg-teal-50 text-teal-700 border border-teal-200/70 hover:bg-teal-100 dark:bg-teal-500/14 dark:text-teal-200 dark:border-teal-400/20'
                        : 'bg-orange-50 text-orange-700 border border-orange-200/70 hover:bg-orange-100 dark:bg-orange-500/14 dark:text-orange-200 dark:border-orange-400/20'
                  }`}
                >
                  {t.name}
                  <span className="ml-1 opacity-55">{t.count}</span>
                </motion.button>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
