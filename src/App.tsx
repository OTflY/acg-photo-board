import {
  useCallback,
  useDeferredValue,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  FileSpreadsheet,
  SearchX,
  AlertCircle,
  ExternalLink,
  Scale,
  Github,
  ShieldCheck,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { DEFAULT_DATASET } from './data/defaultDataset';
import communityMediaJson from './data/communityMedia.json';
import type {
  EvidencePhoto,
  FilterState,
  Photographer,
  PhotographerMedia,
  RawBoardDataset,
  UserNote,
} from './types';
import { buildPhotographersFromRaw, normalizeNameKey } from './utils/parser';
import type { ImportResult } from './utils/excel';
import { loadAllMedia, savePhotographerMedia } from './utils/media';
import { GITHUB_REPO_URL } from './utils/github';
import { HeaderBar } from './components/HeaderBar';
import type { ThemeStyle } from './components/BadgeHelpers';
import { FilterBar } from './components/FilterBar';
import {
  PhotographerCard,
  PhotographerTable,
} from './components/PhotographerCard';
import { DetailDrawer } from './components/DetailDrawer';
import { CompareModal } from './components/CompareModal';
import {
  DataHubModal,
  type NewPhotographerPayload,
} from './components/DataHubModal';
import { MobileBottomNav } from './components/MobileBottomNav';
import { ToastBanner, type ToastMessage } from './components/Toast';
import { ImageLightbox } from './components/Lightbox';

const SHARED_CLOUD_MEDIA = communityMediaJson as Record<string, PhotographerMedia>;

function mergeCloudAndLocalMedia(
  cloud: Record<string, PhotographerMedia>,
  local: Record<string, PhotographerMedia>
): Record<string, PhotographerMedia> {
  const keys = new Set([...Object.keys(cloud), ...Object.keys(local)]);
  const merged: Record<string, PhotographerMedia> = {};
  for (const id of keys) {
    const c = cloud[id];
    const l = local[id];
    if (!c && l) {
      merged[id] = l;
      continue;
    }
    if (c && !l) {
      merged[id] = c;
      continue;
    }
    const linksMap = new Map((c?.profileLinks || []).map((x) => [x.url, x]));
    for (const x of l?.profileLinks || []) linksMap.set(x.url, x);
    const photosMap = new Map((c?.photos || []).map((x) => [x.src, x]));
    for (const x of l?.photos || []) photosMap.set(x.src, x);
    merged[id] = {
      avatar: l?.avatar || c?.avatar,
      profileLinks: Array.from(linksMap.values()),
      photos: Array.from(photosMap.values()),
      updatedAt: l?.updatedAt || c?.updatedAt,
    };
  }
  return merged;
}

const STORAGE_DATASET_KEY = 'acg_photo_board_dataset_v2';
const STORAGE_NOTES_KEY = 'acg_photo_board_notes_v1';
const STORAGE_THEME_KEY = 'acg_photo_board_theme_v1';
const STORAGE_STYLE_KEY = 'acg_photo_board_style_v1';
const PAGE_SIZE = 24;

const INITIAL_FILTERS: FilterState = {
  query: '',
  board: 'all',
  region: 'all',
  priceTier: 'all',
  tag: 'all',
  onlyWithEvidence: false,
  onlyBookmarked: false,
  sort: 'heat',
};

function loadSavedDataset(): RawBoardDataset {
  try {
    const raw = localStorage.getItem(STORAGE_DATASET_KEY);
    if (!raw) return DEFAULT_DATASET;
    const parsed = JSON.parse(raw) as RawBoardDataset;
    if (
      parsed &&
      Array.isArray(parsed.redRows) &&
      Array.isArray(parsed.blackRows)
    ) {
      const builtInTotal =
        DEFAULT_DATASET.redRows.length + DEFAULT_DATASET.blackRows.length;
      const savedTotal = parsed.redRows.length + parsed.blackRows.length;
      if (
        (savedTotal < builtInTotal || parsed.updatedAt !== DEFAULT_DATASET.updatedAt) &&
        parsed.sourceUrl === DEFAULT_DATASET.sourceUrl
      ) {
        return DEFAULT_DATASET;
      }
      return parsed;
    }
  } catch {
    // ignore corrupted storage
  }
  return DEFAULT_DATASET;
}

function loadSavedNotes(): Record<string, UserNote> {
  try {
    const raw = localStorage.getItem(STORAGE_NOTES_KEY);
    return raw ? (JSON.parse(raw) as Record<string, UserNote>) : {};
  } catch {
    return {};
  }
}

export default function App() {
  const [dark, setDark] = useState<boolean>(() => {
    const saved = localStorage.getItem(STORAGE_THEME_KEY);
    if (saved) return saved === 'dark';
    return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
  });

  const [themeStyle, setThemeStyle] = useState<ThemeStyle>(() => {
    const saved = localStorage.getItem(STORAGE_STYLE_KEY);
    return saved === 'classic' ? 'classic' : 'minimal';
  });

  const [dataset, setDataset] = useState<RawBoardDataset>(loadSavedDataset);
  const [notes, setNotes] = useState<Record<string, UserNote>>(loadSavedNotes);
  const [localMediaMap, setLocalMediaMap] = useState<Record<string, PhotographerMedia>>({});
  const mediaMap = useMemo(
    () => mergeCloudAndLocalMedia(SHARED_CLOUD_MEDIA, localMediaMap),
    [localMediaMap]
  );
  const [filters, setFilters] = useState<FilterState>(INITIAL_FILTERS);
  const deferredQuery = useDeferredValue(filters.query);

  const [viewMode, setViewMode] = useState<'cards' | 'table'>('cards');
  const [visibleCount, setVisibleCount] = useState<number>(PAGE_SIZE);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [compareOpen, setCompareOpen] = useState(false);
  const [dataHubState, setDataHubState] = useState<{
    open: boolean;
    tab: 'import' | 'submit';
  }>({ open: false, tab: 'submit' });
  const [lightbox, setLightbox] = useState<{
    photos: EvidencePhoto[];
    index: number | null;
  }>({ photos: [], index: null });
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const loadMoreRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    void loadAllMedia().then(setLocalMediaMap);
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
    localStorage.setItem(STORAGE_THEME_KEY, dark ? 'dark' : 'light');
  }, [dark]);

  useEffect(() => {
    document.documentElement.dataset.theme = themeStyle;
    localStorage.setItem(STORAGE_STYLE_KEY, themeStyle);
  }, [themeStyle]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_DATASET_KEY, JSON.stringify(dataset));
    } catch {
      // storage full fallback
    }
  }, [dataset]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_NOTES_KEY, JSON.stringify(notes));
    } catch {
      // ignore
    }
  }, [notes]);

  // Reset progressive render window whenever filters change
  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [
    deferredQuery,
    filters.board,
    filters.region,
    filters.priceTier,
    filters.tag,
    filters.onlyWithEvidence,
    filters.onlyBookmarked,
    filters.sort,
  ]);

  const showToast = useCallback(
    (text: string, tone: ToastMessage['tone'] = 'success') => {
      const id = Date.now();
      setToast({ id, text, tone });
      setTimeout(() => {
        setToast((prev) => (prev?.id === id ? null : prev));
      }, 2400);
    },
    []
  );

  const photographers = useMemo(
    () => buildPhotographersFromRaw(dataset),
    [dataset]
  );

  const counts = useMemo(() => {
    let red = 0;
    let black = 0;
    let both = 0;
    for (const p of photographers) {
      if (p.board === 'red') red++;
      else if (p.board === 'black') black++;
      else both++;
    }
    return { all: photographers.length, red, black, both };
  }, [photographers]);

  const topRegions = useMemo(() => {
    const freq = new Map<string, number>();
    for (const p of photographers) {
      for (const r of p.regions) {
        freq.set(r, (freq.get(r) || 0) + 1);
      }
    }
    return Array.from(freq.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count);
  }, [photographers]);

  const availableTags = useMemo(() => {
    const redFreq = new Map<string, number>();
    const blackFreq = new Map<string, number>();

    for (const p of photographers) {
      if (filters.board === 'red' && p.board === 'black') continue;
      if (filters.board === 'black' && p.board === 'red') continue;
      for (const t of p.redTags) redFreq.set(t, (redFreq.get(t) || 0) + 1);
      for (const t of p.blackTags) blackFreq.set(t, (blackFreq.get(t) || 0) + 1);
    }

    const reds = Array.from(redFreq.entries()).map(([name, count]) => ({
      name,
      count,
      kind: 'red' as const,
    }));
    const blacks = Array.from(blackFreq.entries()).map(([name, count]) => ({
      name,
      count,
      kind: 'black' as const,
    }));

    if (filters.board === 'red') return reds.sort((a, b) => b.count - a.count);
    if (filters.board === 'black') return blacks.sort((a, b) => b.count - a.count);

    return [...blacks, ...reds].sort((a, b) => b.count - a.count);
  }, [photographers, filters.board]);

  const bookmarkCount = useMemo(
    () => Object.values(notes).filter((n) => n.status !== 'none').length,
    [notes]
  );

  const filtered = useMemo(() => {
    const q = deferredQuery.trim().toLowerCase();

    const list = photographers.filter((p) => {
      if (filters.board !== 'all' && p.board !== filters.board) return false;

      if (filters.region !== 'all') {
        if (filters.region === '__untagged__') {
          if (p.regions.length > 0) return false;
        } else if (!p.regions.includes(filters.region)) {
          return false;
        }
      }

      if (filters.priceTier !== 'all' && p.priceTier !== filters.priceTier) {
        return false;
      }

      if (filters.tag !== 'all') {
        if (!p.redTags.includes(filters.tag) && !p.blackTags.includes(filters.tag)) {
          return false;
        }
      }

      if (filters.onlyWithEvidence) {
        const m = mediaMap[p.id];
        const hasAnyEvidence =
          p.evidenceLinks.length > 0 || (m && m.photos.length > 0);
        if (!hasAnyEvidence) return false;
      }

      if (filters.onlyBookmarked) {
        const n = notes[p.id];
        if (!n || n.status === 'none') return false;
      }

      if (q) {
        const m = mediaMap[p.id];
        const haystack = [
          p.name,
          ...p.aliases,
          ...p.regions,
          p.priceDisplay,
          ...p.priceRaw,
          ...p.socials.map((s) => s.value),
          ...(m?.profileLinks.map((l) => l.url) || []),
          ...p.redTags,
          ...p.blackTags,
          ...p.redComments.map((c) => c.text),
          ...p.blackComments.map((c) => c.text),
          notes[p.id]?.memo || '',
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }

      return true;
    });

    const sorted = [...list];
    switch (filters.sort) {
      case 'heat':
        sorted.sort((a, b) => b.heatScore - a.heatScore);
        break;
      case 'red_first': {
        const rank = { red: 0, both: 1, black: 2 };
        sorted.sort(
          (a, b) => rank[a.board] - rank[b.board] || b.heatScore - a.heatScore
        );
        break;
      }
      case 'black_first': {
        const rank = { black: 0, both: 1, red: 2 };
        sorted.sort(
          (a, b) => rank[a.board] - rank[b.board] || b.heatScore - a.heatScore
        );
        break;
      }
      case 'price_asc':
        sorted.sort((a, b) => {
          const av = a.priceMin ?? 999999;
          const bv = b.priceMin ?? 999999;
          return av - bv;
        });
        break;
      case 'name':
        sorted.sort((a, b) => a.name.localeCompare(b.name, 'zh-CN'));
        break;
      case 'order':
      default:
        break;
    }

    return sorted;
  }, [photographers, deferredQuery, filters, notes, mediaMap]);

  const visibleItems = useMemo(
    () => filtered.slice(0, visibleCount),
    [filtered, visibleCount]
  );

  // Seamless infinite scroll observer for progressive mobile rendering
  useEffect(() => {
    const el = loadMoreRef.current;
    if (!el || visibleCount >= filtered.length) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisibleCount((prev) => Math.min(filtered.length, prev + PAGE_SIZE));
        }
      },
      { rootMargin: '360px 0px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [visibleCount, filtered.length]);

  const selectedPhotographer = useMemo(
    () => photographers.find((p) => p.id === selectedId) || null,
    [photographers, selectedId]
  );

  const comparedPhotographers = useMemo(
    () =>
      compareIds
        .map((id) => photographers.find((p) => p.id === id))
        .filter((x): x is Photographer => Boolean(x)),
    [compareIds, photographers]
  );

  const handleUpdateMedia = useCallback(
    (photographerId: string, next: PhotographerMedia) => {
      setLocalMediaMap((prev) => ({ ...prev, [photographerId]: next }));
      void savePhotographerMedia(photographerId, next);
    },
    []
  );

  const handleToggleBookmark = useCallback(
    (id: string, e: React.MouseEvent) => {
      e.stopPropagation();
      setNotes((prev) => {
        const existing = prev[id];
        const nextStatus: UserNote['status'] =
          existing && existing.status !== 'none' ? 'none' : 'wishlist';
        showToast(nextStatus === 'wishlist' ? '已加入我的收藏本' : '已取消收藏');
        return {
          ...prev,
          [id]: {
            photographerId: id,
            status: nextStatus,
            memo: existing?.memo || '',
            updatedAt: new Date().toISOString(),
          },
        };
      });
    },
    [showToast]
  );

  const handleUpdateNote = useCallback(
    (photographerId: string, status: UserNote['status'], memo: string) => {
      setNotes((prev) => ({
        ...prev,
        [photographerId]: {
          photographerId,
          status,
          memo,
          updatedAt: new Date().toISOString(),
        },
      }));
    },
    []
  );

  const handleToggleCompare = useCallback(
    (id: string, e?: React.MouseEvent) => {
      e?.stopPropagation();
      setCompareIds((prev) => {
        if (prev.includes(id)) {
          showToast('已移出对比列表', 'info');
          return prev.filter((x) => x !== id);
        }
        if (prev.length >= 3) {
          showToast('最多同时对比 3 位摄影师', 'warning');
          return prev;
        }
        showToast('已加入横向对比');
        return [...prev, id];
      });
    },
    [showToast]
  );

  const handleCopied = useCallback(
    (label: string, val: string) => {
      showToast(`已复制${label}：${val}`);
    },
    [showToast]
  );

  const handleAddComment = (
    photographerId: string,
    board: 'red' | 'black',
    text: string
  ) => {
    const pg = photographers.find((p) => p.id === photographerId);
    if (!pg) return;
    setDataset((prev) => {
      const nextRowNum =
        (board === 'red' ? prev.redRows.length : prev.blackRows.length) + 1000;
      if (board === 'red') {
        const cells = prev.redHasRegionColumn
          ? [pg.name, '', '', '', '', text]
          : [pg.name, '', '', '', text];
        return {
          ...prev,
          redRows: [...prev.redRows, { row: nextRowNum, cells }],
        };
      }
      return {
        ...prev,
        blackRows: [
          ...prev.blackRows,
          { row: nextRowNum, cells: [pg.name, '', '', text] },
        ],
      };
    });
    showToast('已补充新评价到本地榜单');
  };

  const handleCreatePhotographer = (payload: NewPhotographerPayload) => {
    const { key } = normalizeNameKey(payload.name);
    const targetId = `pg-${encodeURIComponent(key)}`;

    setDataset((prev) => {
      const nextRowNum =
        (payload.board === 'red' ? prev.redRows.length : prev.blackRows.length) +
        2000;
      if (payload.board === 'red') {
        const cells = prev.redHasRegionColumn
          ? [
              payload.name,
              payload.region,
              payload.xhs,
              payload.dy,
              payload.price,
              payload.comment,
            ]
          : [
              payload.name,
              payload.xhs,
              payload.dy,
              payload.price,
              payload.region ? `【${payload.region}】${payload.comment}` : payload.comment,
            ];
        return {
          ...prev,
          redRows: [{ row: nextRowNum, cells }, ...prev.redRows],
        };
      }
      return {
        ...prev,
        blackRows: [
          {
            row: nextRowNum,
            cells: [
              payload.name,
              payload.region,
              payload.price,
              payload.comment,
              payload.xhs ? `xhs:${payload.xhs}` : '',
              payload.dy ? `dy:${payload.dy}` : '',
            ],
          },
          ...prev.blackRows,
        ],
      };
    });

    if (payload.avatar || payload.profileLinks.length > 0 || payload.photos.length > 0) {
      const existing = mediaMap[targetId] || { profileLinks: [], photos: [] };
      handleUpdateMedia(targetId, {
        avatar: payload.avatar || existing.avatar,
        profileLinks: [...payload.profileLinks, ...existing.profileLinks],
        photos: [...payload.photos, ...existing.photos],
        updatedAt: new Date().toISOString(),
      });
    }

    showToast(`已添加「${payload.name}」到榜单`);
  };

  const handleImported = (res: ImportResult) => {
    setDataset(res.dataset);
    setFilters(INITIAL_FILTERS);
    showToast(`已加载 ${res.stats.mergedCount} 位摄影数据`);
  };

  const handleResetDefault = () => {
    setDataset(DEFAULT_DATASET);
    localStorage.removeItem(STORAGE_DATASET_KEY);
    setFilters(INITIAL_FILTERS);
    showToast('已恢复内置最新榜单数据', 'info');
  };

  return (
    <div className="relative min-h-dvh flex flex-col text-zinc-900 dark:text-zinc-100 pb-24 md:pb-12">
      {/* Zero-cost Static Optical Ambient Wallpaper */}
      <div className="ios-ambient-bg" aria-hidden="true" />

      <div className="relative z-10 flex min-h-dvh flex-col">
        <HeaderBar
          datasetTitle={dataset.title}
          totalCount={photographers.length}
          query={filters.query}
          onQueryChange={(query) => setFilters((f) => ({ ...f, query }))}
          dark={dark}
          onToggleDark={() => setDark((d) => !d)}
          themeStyle={themeStyle}
          onToggleThemeStyle={() => {
            setThemeStyle((s) => {
              const next = s === 'minimal' ? 'classic' : 'minimal';
              showToast(
                next === 'minimal' ? '已切换：极简绿红主题（默认）' : '已切换：经典原版主题',
                'info'
              );
              return next;
            });
          }}
          viewMode={viewMode}
          onViewModeChange={setViewMode}
          compareCount={compareIds.length}
          bookmarkCount={bookmarkCount}
          onlyBookmarked={filters.onlyBookmarked}
          onToggleBookmarked={() =>
            setFilters((f) => ({ ...f, onlyBookmarked: !f.onlyBookmarked }))
          }
          onOpenCompare={() => setCompareOpen(true)}
          onOpenDataHub={(tab = 'submit') => setDataHubState({ open: true, tab })}
        />

        <main className="mx-auto w-full max-w-7xl flex-1 px-3 sm:px-6 py-4 sm:py-5 space-y-4">
          {/* Sleek Community Notice Banner */}
          <div className="liquid-window flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 rounded-[22px] px-4 py-3 text-xs">
            <div className="flex items-start sm:items-center gap-2 text-zinc-600 dark:text-zinc-300">
              <AlertCircle className="h-4 w-4 shrink-0 text-rose-500 mt-0.5 sm:mt-0" />
              <span>
                二次元摄影口碑与避雷榜（更新于 {dataset.updatedAt}）。点开任意卡片可补充<strong>头像、平台主页链接、主页截图与翻车作品图</strong>，并一键投稿至 GitHub 社区。
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setDataHubState({ open: true, tab: 'submit' })}
                className="inline-flex items-center gap-1 rounded-full bg-rose-500/12 px-3 py-1 font-semibold text-rose-600 dark:text-rose-300 hover:bg-rose-500/20 transition"
              >
                投稿 / 补图
              </button>
              <button
                type="button"
                onClick={() => setDataHubState({ open: true, tab: 'import' })}
                className="inline-flex items-center gap-1 rounded-full bg-zinc-900/[0.06] dark:bg-white/[0.1] px-3 py-1 font-semibold text-zinc-800 dark:text-zinc-100 hover:bg-zinc-900/[0.12] transition"
              >
                <FileSpreadsheet className="h-3.5 w-3.5" />
                Excel
              </button>
              <a
                href={GITHUB_REPO_URL}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-zinc-500 hover:text-zinc-900 dark:hover:text-white transition font-medium"
              >
                <Github className="h-3.5 w-3.5" />
                开源仓库
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          </div>

          <FilterBar
            filters={filters}
            themeStyle={themeStyle}
            onChange={(patch) => setFilters((prev) => ({ ...prev, ...patch }))}
            onReset={() => setFilters(INITIAL_FILTERS)}
            counts={counts}
            filteredCount={filtered.length}
            topRegions={topRegions}
            availableTags={availableTags}
          />

          {filters.onlyBookmarked && (
            <div className="liquid-window flex items-center justify-between rounded-[20px] border-rose-400/35 px-4 py-2.5 text-xs text-rose-700 dark:text-rose-200">
              <span>
                当前仅显示<strong>我的收藏 / 约拍备忘本</strong>（共 {filtered.length} 位）
              </span>
              <button
                type="button"
                onClick={() => setFilters((f) => ({ ...f, onlyBookmarked: false }))}
                className="font-bold underline"
              >
                返回全部榜单
              </button>
            </div>
          )}

          {filtered.length === 0 ? (
            <div className="liquid-window rounded-[30px] py-20 text-center space-y-3">
              <SearchX className="mx-auto h-10 w-10 text-zinc-400" />
              <p className="text-sm font-semibold text-zinc-700 dark:text-zinc-200">
                没有找到匹配的摄影师
              </p>
              <p className="text-xs text-zinc-400">
                试试换个关键词、清空筛选条件，或点击「投稿」手动添加
              </p>
              <button
                type="button"
                onClick={() => setFilters(INITIAL_FILTERS)}
                className="inline-flex items-center rounded-full bg-zinc-900 dark:bg-white px-5 py-2 text-xs font-semibold text-white dark:text-zinc-900"
              >
                清空全部筛选
              </button>
            </div>
          ) : viewMode === 'table' ? (
            <div className="hidden lg:block">
              <PhotographerTable
                items={visibleItems}
                mediaMap={mediaMap}
                notes={notes}
                themeStyle={themeStyle}
                compareIds={compareIds}
                onSelect={(p) => setSelectedId(p.id)}
                onToggleBookmark={handleToggleBookmark}
                onToggleCompare={handleToggleCompare}
                onCopied={handleCopied}
              />
            </div>
          ) : null}

          {filtered.length > 0 && (
            <div
              className={`grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4 ${
                viewMode === 'table' ? 'lg:hidden' : ''
              }`}
            >
              {visibleItems.map((item) => (
                <PhotographerCard
                  key={item.id}
                  item={item}
                  media={mediaMap[item.id]}
                  note={notes[item.id]}
                  themeStyle={themeStyle}
                  isCompared={compareIds.includes(item.id)}
                  onSelect={() => setSelectedId(item.id)}
                  onToggleBookmark={(e) => handleToggleBookmark(item.id, e)}
                  onToggleCompare={(e) => handleToggleCompare(item.id, e)}
                  onCopied={handleCopied}
                />
              ))}
            </div>
          )}

          {/* Progressive Infinite Scroll Sentinel */}
          {visibleCount < filtered.length && (
            <div ref={loadMoreRef} className="flex justify-center pt-2 pb-4">
              <button
                type="button"
                onClick={() =>
                  setVisibleCount((prev) =>
                    Math.min(filtered.length, prev + PAGE_SIZE)
                  )
                }
                className="liquid-dock rounded-full px-5 py-2 text-xs font-semibold text-zinc-700 dark:text-zinc-200 active:scale-95 transition"
              >
                加载更多（已显示 {visibleCount} / {filtered.length} 位）
              </button>
            </div>
          )}

          {/* Non-Commercial Open Source Footer */}
          <footer className="pt-4 pb-6 text-center text-[11px] text-zinc-400 dark:text-zinc-500 space-y-1">
            <p className="inline-flex items-center justify-center gap-1">
              <ShieldCheck className="h-3.5 w-3.5" />
              次元摄榜 · 二次元摄影口碑与避雷指南 · 禁止商用（PolyForm Noncommercial 1.0.0 & CC BY-NC-SA 4.0）
            </p>
            <p>
              托管于 GitHub Pages ·{' '}
              <a
                href={GITHUB_REPO_URL}
                target="_blank"
                rel="noreferrer"
                className="underline hover:text-zinc-700 dark:hover:text-zinc-300"
              >
                GitHub 开源协作
              </a>
            </p>
          </footer>
        </main>
      </div>

      {/* Desktop Floating Liquid Glass Compare Dock */}
      <AnimatePresence>
        {compareIds.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.92 }}
            transition={{ type: 'spring', stiffness: 420, damping: 28 }}
            className="hidden md:flex fixed bottom-6 right-6 z-40"
          >
            <button
              type="button"
              onClick={() => setCompareOpen(true)}
              className="inline-flex items-center gap-2 rounded-full border border-white/30 bg-gradient-to-r from-violet-600 to-indigo-600 px-5 py-3 text-sm font-bold text-white shadow-[0_14px_34px_-8px_rgba(124,58,237,0.6)] hover:opacity-95 active:scale-95 transition"
            >
              <Scale className="h-4 w-4" />
              开始对比 ({compareIds.length}/3)
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating Glass Detail Preview Sheet */}
      <DetailDrawer
        photographer={selectedPhotographer}
        media={selectedPhotographer ? mediaMap[selectedPhotographer.id] : undefined}
        note={selectedPhotographer ? notes[selectedPhotographer.id] : undefined}
        isCompared={
          selectedPhotographer
            ? compareIds.includes(selectedPhotographer.id)
            : false
        }
        onClose={() => setSelectedId(null)}
        onUpdateNote={handleUpdateNote}
        onUpdateMedia={handleUpdateMedia}
        onOpenLightbox={(photos, index) => setLightbox({ photos, index })}
        onToggleCompare={(id) => handleToggleCompare(id)}
        onAddComment={handleAddComment}
        onCopied={handleCopied}
        onToast={showToast}
      />

      <CompareModal
        open={compareOpen}
        items={comparedPhotographers}
        onClose={() => setCompareOpen(false)}
        onRemove={(id) => setCompareIds((prev) => prev.filter((x) => x !== id))}
        onClear={() => setCompareIds([])}
        onSelect={(p) => setSelectedId(p.id)}
        onCopied={handleCopied}
      />

      <DataHubModal
        open={dataHubState.open}
        initialTab={dataHubState.tab}
        dataset={dataset}
        photographers={photographers}
        onClose={() => setDataHubState((s) => ({ ...s, open: false }))}
        onImported={handleImported}
        onResetDefault={handleResetDefault}
        onCreatePhotographer={handleCreatePhotographer}
        onToast={showToast}
      />

      <MobileBottomNav
        activeSection={filters.onlyBookmarked ? 'bookmarks' : 'board'}
        compareCount={compareIds.length}
        bookmarkCount={bookmarkCount}
        onSelectBoard={() =>
          setFilters((f) => ({ ...f, onlyBookmarked: false }))
        }
        onSelectBookmarks={() =>
          setFilters((f) => ({ ...f, onlyBookmarked: true }))
        }
        onOpenCompare={() => setCompareOpen(true)}
        onOpenDataHub={() => setDataHubState({ open: true, tab: 'submit' })}
      />

      <ImageLightbox
        photos={lightbox.photos}
        index={lightbox.index}
        onChangeIndex={(next) => setLightbox((prev) => ({ ...prev, index: next }))}
        onClose={() => setLightbox({ photos: [], index: null })}
      />

      <ToastBanner toast={toast} />
    </div>
  );
}
