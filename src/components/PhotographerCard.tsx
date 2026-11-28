import { memo } from 'react';
import {
  Bookmark,
  Scale,
  Link2,
  MessageSquareText,
  AlertCircle,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  ChevronRight,
  Coins,
  Image as ImageIcon,
  Globe,
} from 'lucide-react';
import type { Photographer, PhotographerMedia, UserNote } from '../types';
import {
  BoardBadge,
  RegionChips,
  SocialCopyPill,
  type ThemeStyle,
} from './BadgeHelpers';

interface PhotographerCardProps {
  item: Photographer;
  media?: PhotographerMedia;
  note?: UserNote;
  themeStyle: ThemeStyle;
  isCompared: boolean;
  onSelect: () => void;
  onToggleBookmark: (e: React.MouseEvent) => void;
  onToggleCompare: (e: React.MouseEvent) => void;
  onCopied: (label: string, val: string) => void;
}

export const PhotographerCard = memo(function PhotographerCard({
  item,
  media,
  note,
  themeStyle,
  isCompared,
  onSelect,
  onToggleBookmark,
  onToggleCompare,
  onCopied,
}: PhotographerCardProps) {
  const isBookmarked = note && note.status !== 'none';
  const isMinimal = themeStyle === 'minimal';

  // Minimal: Green for Redlist (Good), Red for Blacklist (Warning), Neutral for Both
  const topBarClass = isMinimal
    ? item.board === 'red'
      ? 'bg-emerald-500'
      : item.board === 'black'
        ? 'bg-red-500'
        : 'bg-gradient-to-r from-emerald-500 to-red-500'
    : item.board === 'red'
      ? 'bg-gradient-to-r from-rose-500 to-pink-400'
      : item.board === 'black'
        ? 'bg-gradient-to-r from-amber-500 to-zinc-800'
        : 'bg-gradient-to-r from-rose-500 via-violet-500 to-amber-400';

  const avatarClass = isMinimal
    ? item.board === 'red'
      ? 'bg-emerald-600 text-white'
      : item.board === 'black'
        ? 'bg-red-600 text-white'
        : 'bg-zinc-800 text-white dark:bg-zinc-200 dark:text-zinc-900'
    : item.board === 'red'
      ? 'bg-gradient-to-br from-rose-500 to-pink-500 text-white'
      : item.board === 'black'
        ? 'bg-gradient-to-br from-amber-500 to-orange-600 text-white'
        : 'bg-gradient-to-br from-violet-600 to-indigo-600 text-white';

  const displayTags =
    item.board === 'both'
      ? [...item.blackTags.slice(0, 2), ...item.redTags.slice(0, 2)]
      : item.board === 'red'
        ? item.redTags.slice(0, 4)
        : item.blackTags.slice(0, 4);

  const photoCount = media?.photos?.length || 0;
  const profileLinkCount = media?.profileLinks?.length || 0;
  const initialChar = item.name.trim().slice(0, 1).toUpperCase();

  return (
    <article
      onClick={onSelect}
      className="liquid-window liquid-card-opt group relative flex flex-col justify-between overflow-hidden rounded-[22px] p-4 sm:p-4.5 cursor-pointer hover:-translate-y-0.5 active:scale-[0.988]"
    >
      {/* Clean 3px top status bar */}
      <div className={`pointer-events-none absolute inset-x-0 top-0 h-[3px] ${topBarClass}`} />

      <div className="relative z-10 space-y-3">
        {/* Header with Avatar */}
        <div className="flex items-start justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            {media?.avatar ? (
              <img
                src={media.avatar}
                alt={item.name}
                loading="lazy"
                decoding="async"
                className="h-10 w-10 shrink-0 rounded-2xl object-cover ring-1 ring-black/10 dark:ring-white/15"
              />
            ) : (
              <div
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl text-sm font-bold ${avatarClass}`}
              >
                {initialChar}
              </div>
            )}

            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h3 className="text-[15.5px] font-bold tracking-tight text-zinc-900 dark:text-white truncate max-w-[165px]">
                  {item.name}
                </h3>
                {item.isUserCreated && (
                  <span className="shrink-0 rounded-full bg-zinc-200 dark:bg-white/12 px-1.5 py-0.5 text-[9.5px] font-semibold text-zinc-600 dark:text-zinc-300">
                    投稿
                  </span>
                )}
              </div>
              {item.aliases.length > 0 ? (
                <p className="text-[11px] text-zinc-400 dark:text-zinc-500 truncate mt-0.5">
                  别名: {item.aliases.join(' / ')}
                </p>
              ) : (
                <div className="mt-0.5">
                  <RegionChips regions={item.regions} />
                </div>
              )}
            </div>
          </div>
          <BoardBadge board={item.board} compact themeStyle={themeStyle} />
        </div>

        {/* Region / Media count & Price (Clean neutral pills) */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          {item.aliases.length > 0 ? (
            <RegionChips regions={item.regions} />
          ) : (
            <div className="flex items-center gap-1.5 text-[11px] text-zinc-500 dark:text-zinc-400">
              {profileLinkCount > 0 && (
                <span className="inline-flex items-center gap-0.5 rounded-full bg-zinc-100 dark:bg-white/[0.07] px-2 py-0.5 font-medium">
                  <Globe className="h-3 w-3" />
                  {profileLinkCount} 主页
                </span>
              )}
              {photoCount > 0 && (
                <span className="inline-flex items-center gap-0.5 rounded-full bg-zinc-100 dark:bg-white/[0.07] px-2 py-0.5 font-medium">
                  <ImageIcon className="h-3 w-3" />
                  {photoCount} 图
                </span>
              )}
            </div>
          )}
          <span className="inline-flex items-center gap-1 rounded-full bg-zinc-100 dark:bg-white/[0.07] border border-zinc-200/80 dark:border-white/10 px-2.5 py-0.5 text-[11px] font-semibold text-zinc-700 dark:text-zinc-200 max-w-[180px] truncate">
            <Coins className="h-3 w-3 shrink-0 opacity-60" />
            <span className="truncate">{item.priceDisplay}</span>
          </span>
        </div>

        {/* Copyable Social Capsules */}
        {item.socials.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {item.socials.slice(0, 2).map((s, idx) => (
              <SocialCopyPill
                key={`${s.platform}-${s.value}-${idx}`}
                social={s}
                onCopied={onCopied}
              />
            ))}
            {item.socials.length > 2 && (
              <span className="self-center text-[11px] font-medium text-zinc-400">
                +{item.socials.length - 2}
              </span>
            )}
          </div>
        )}

        {/* Uploaded Evidence / Fail-Work Thumbnails Preview */}
        {media && media.photos.length > 0 && (
          <div className="flex items-center gap-1.5 overflow-hidden">
            {media.photos.slice(0, 3).map((ph) => (
              <div
                key={ph.id}
                className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-zinc-200 dark:border-white/15 bg-zinc-100 dark:bg-zinc-800"
              >
                <img
                  src={ph.src}
                  alt={ph.caption || '证据图'}
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-cover"
                />
                {ph.kind === 'fail' && (
                  <span className="absolute bottom-0.5 left-0.5 rounded bg-red-600/90 px-1 text-[9px] font-bold text-white">
                    翻车
                  </span>
                )}
              </div>
            ))}
            {media.photos.length > 3 && (
              <span className="text-[11px] font-semibold text-zinc-400 pl-1">
                +{media.photos.length - 3} 张
              </span>
            )}
          </div>
        )}

        {/* Smart Tags — Strictly 2 Semantic Colors in Minimal Mode: Green (Good) vs Red (Warning) */}
        {displayTags.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {displayTags.map((tag) => {
              const isBlackTag = item.blackTags.includes(tag);
              return (
                <span
                  key={tag}
                  className={`rounded-full px-2 py-0.5 text-[10.5px] font-medium ${
                    isBlackTag
                      ? isMinimal
                        ? 'bg-red-50 text-red-700 dark:bg-red-500/14 dark:text-red-300'
                        : 'bg-amber-50 text-amber-800 dark:bg-amber-500/14 dark:text-amber-200'
                      : isMinimal
                        ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/14 dark:text-emerald-300'
                        : 'bg-rose-50 text-rose-700 dark:bg-rose-500/14 dark:text-rose-200'
                  }`}
                >
                  #{tag}
                </span>
              );
            })}
          </div>
        )}

        {/* Review Quote Boxes */}
        <div className="space-y-1.5">
          {item.summaryRed && (
            <div
              className={`rounded-[14px] border px-3 py-2 ${
                isMinimal
                  ? 'bg-emerald-50/75 dark:bg-emerald-500/[0.09] border-emerald-200/75 dark:border-emerald-500/20'
                  : 'bg-rose-50/85 dark:bg-rose-500/[0.1] border-rose-200/75 dark:border-rose-400/20'
              }`}
            >
              <div className="flex items-start gap-1.5">
                {isMinimal ? (
                  <CheckCircle2 className="h-3.5 w-3.5 mt-0.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                ) : (
                  <Sparkles className="h-3.5 w-3.5 mt-0.5 shrink-0 text-rose-500 dark:text-rose-300" />
                )}
                <p className="text-[12.5px] leading-relaxed text-zinc-800 dark:text-zinc-100 line-clamp-3">
                  {item.summaryRed}
                </p>
              </div>
            </div>
          )}

          {item.summaryBlack && (
            <div
              className={`rounded-[14px] border px-3 py-2 ${
                isMinimal
                  ? 'bg-red-50/80 dark:bg-red-500/[0.09] border-red-200/75 dark:border-red-500/22'
                  : 'bg-amber-50/75 dark:bg-amber-500/[0.08] border-amber-200/75 dark:border-amber-400/20'
              }`}
            >
              <div className="flex items-start gap-1.5">
                {isMinimal ? (
                  <AlertCircle className="h-3.5 w-3.5 mt-0.5 shrink-0 text-red-600 dark:text-red-400" />
                ) : (
                  <AlertTriangle className="h-3.5 w-3.5 mt-0.5 shrink-0 text-amber-600 dark:text-amber-400" />
                )}
                <p className="text-[12.5px] leading-relaxed text-zinc-800 dark:text-zinc-100 line-clamp-3">
                  {item.summaryBlack}
                </p>
              </div>
            </div>
          )}

          {!item.summaryRed && !item.summaryBlack && (
            <p className="text-xs italic text-zinc-400 py-1 px-1">
              原表暂未填写详细测评，点击补充图文证据
            </p>
          )}
        </div>
      </div>

      {/* Footer Toolbar */}
      <div className="relative z-10 mt-3.5 pt-2.5 border-t border-zinc-100 dark:border-white/[0.07] flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
          <span className="inline-flex items-center gap-1">
            <MessageSquareText className="h-3.5 w-3.5 opacity-70" />
            {item.redComments.length + item.blackComments.length} 条
          </span>
          {item.evidenceLinks.length > 0 && (
            <span className="inline-flex items-center gap-0.5 rounded-full bg-red-50 dark:bg-red-500/15 px-2 py-0.5 font-semibold text-red-600 dark:text-red-300">
              <Link2 className="h-3 w-3" />
              {item.evidenceLinks.length} 证据
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onToggleCompare}
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold transition active:scale-95 ${
              isCompared
                ? 'bg-zinc-900 text-white dark:bg-white dark:text-zinc-900'
                : 'bg-zinc-100 dark:bg-white/[0.07] text-zinc-600 dark:text-zinc-300 hover:bg-zinc-200/80 dark:hover:bg-white/[0.14]'
            }`}
            title="加入对比"
          >
            <Scale className="h-3 w-3" />
            {isCompared ? '已选' : '对比'}
          </button>

          <button
            type="button"
            onClick={onToggleBookmark}
            className={`rounded-full p-1.5 transition active:scale-90 ${
              isBookmarked
                ? 'bg-zinc-900 text-white dark:bg-white dark:text-zinc-900'
                : 'bg-zinc-100 dark:bg-white/[0.06] text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200'
            }`}
            title={isBookmarked ? '已收藏' : '收藏/加入备忘'}
          >
            <Bookmark
              className="h-3.5 w-3.5"
              fill={isBookmarked ? 'currentColor' : 'none'}
            />
          </button>

          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-zinc-100 dark:bg-white/[0.06] text-zinc-400 group-hover:bg-zinc-900 group-hover:text-white dark:group-hover:bg-white dark:group-hover:text-zinc-900 transition-colors">
            <ChevronRight className="h-3.5 w-3.5" />
          </span>
        </div>
      </div>
    </article>
  );
});

export function PhotographerTable({
  items,
  mediaMap,
  notes,
  themeStyle,
  compareIds,
  onSelect,
  onToggleBookmark,
  onToggleCompare,
  onCopied,
}: {
  items: Photographer[];
  mediaMap: Record<string, PhotographerMedia>;
  notes: Record<string, UserNote>;
  themeStyle: ThemeStyle;
  compareIds: string[];
  onSelect: (p: Photographer) => void;
  onToggleBookmark: (id: string, e: React.MouseEvent) => void;
  onToggleCompare: (id: string, e: React.MouseEvent) => void;
  onCopied: (label: string, val: string) => void;
}) {
  return (
    <div className="liquid-window overflow-x-auto rounded-[24px]">
      <table className="w-full text-left text-xs">
        <thead className="border-b border-zinc-200/80 dark:border-white/[0.08] bg-zinc-50/80 dark:bg-white/[0.03] text-zinc-500 dark:text-zinc-400">
          <tr>
            <th className="py-3.5 pl-5 pr-3 font-semibold">摄影名字</th>
            <th className="py-3.5 px-3 font-semibold">榜单</th>
            <th className="py-3.5 px-3 font-semibold">地区 / IP</th>
            <th className="py-3.5 px-3 font-semibold">参考价格</th>
            <th className="py-3.5 px-3 font-semibold">平台账号</th>
            <th className="py-3.5 px-3 font-semibold">核心评价摘要</th>
            <th className="py-3.5 pl-3 pr-5 font-semibold text-right">操作</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-zinc-100 dark:divide-white/[0.06]">
          {items.map((item) => {
            const isBookmarked = notes[item.id] && notes[item.id].status !== 'none';
            const isCompared = compareIds.includes(item.id);
            const m = mediaMap[item.id];
            return (
              <tr
                key={item.id}
                onClick={() => onSelect(item)}
                className="hover:bg-zinc-50 dark:hover:bg-white/[0.04] cursor-pointer transition-colors"
              >
                <td className="py-3.5 pl-5 pr-3 font-bold text-zinc-900 dark:text-white whitespace-nowrap">
                  <div className="flex items-center gap-2">
                    {m?.avatar && (
                      <img
                        src={m.avatar}
                        alt=""
                        loading="lazy"
                        className="h-7 w-7 rounded-xl object-cover"
                      />
                    )}
                    <div>
                      {item.name}
                      <div className="text-[10px] font-normal text-zinc-400">
                        {item.redComments.length + item.blackComments.length} 条记录
                        {item.evidenceLinks.length > 0 &&
                          ` · ${item.evidenceLinks.length} 证据`}
                        {m?.photos?.length ? ` · ${m.photos.length} 图` : ''}
                      </div>
                    </div>
                  </div>
                </td>
                <td className="py-3.5 px-3 whitespace-nowrap">
                  <BoardBadge board={item.board} compact themeStyle={themeStyle} />
                </td>
                <td className="py-3.5 px-3">
                  <RegionChips regions={item.regions} />
                </td>
                <td className="py-3.5 px-3 max-w-[140px] truncate text-zinc-700 dark:text-zinc-200 font-medium">
                  {item.priceDisplay}
                </td>
                <td className="py-3.5 px-3">
                  <div className="flex flex-wrap gap-1 max-w-[200px]">
                    {item.socials.slice(0, 2).map((s, i) => (
                      <SocialCopyPill key={i} social={s} onCopied={onCopied} />
                    ))}
                  </div>
                </td>
                <td className="py-3.5 px-3 max-w-[320px]">
                  <p className="line-clamp-2 text-zinc-600 dark:text-zinc-300 leading-relaxed">
                    {item.summaryBlack || item.summaryRed || '暂无文字评价'}
                  </p>
                </td>
                <td className="py-3.5 pl-3 pr-5 text-right whitespace-nowrap">
                  <div className="inline-flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={(e) => onToggleCompare(item.id, e)}
                      className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
                        isCompared
                          ? 'bg-zinc-900 text-white dark:bg-white dark:text-zinc-900'
                          : 'bg-zinc-100 dark:bg-white/[0.07] text-zinc-600 dark:text-zinc-300'
                      }`}
                    >
                      对比
                    </button>
                    <button
                      type="button"
                      onClick={(e) => onToggleBookmark(item.id, e)}
                      className={`rounded-full p-1.5 transition ${
                        isBookmarked
                          ? 'bg-zinc-900 text-white dark:bg-white dark:text-zinc-900'
                          : 'text-zinc-400 hover:bg-zinc-100 dark:hover:bg-white/10'
                      }`}
                    >
                      <Bookmark
                        className="h-3.5 w-3.5"
                        fill={isBookmarked ? 'currentColor' : 'none'}
                      />
                    </button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
