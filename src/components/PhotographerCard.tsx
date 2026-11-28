import { memo } from 'react';
import {
  Bookmark,
  Scale,
  Link2,
  MessageSquareText,
  AlertTriangle,
  Sparkles,
  ChevronRight,
  Coins,
  Image as ImageIcon,
  Globe,
} from 'lucide-react';
import type { Photographer, PhotographerMedia, UserNote } from '../types';
import { BoardBadge, RegionChips, SocialCopyPill } from './BadgeHelpers';

interface PhotographerCardProps {
  item: Photographer;
  media?: PhotographerMedia;
  note?: UserNote;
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
  isCompared,
  onSelect,
  onToggleBookmark,
  onToggleCompare,
  onCopied,
}: PhotographerCardProps) {
  const isBookmarked = note && note.status !== 'none';

  const cardToneClass =
    item.board === 'red'
      ? 'card-red'
      : item.board === 'black'
        ? 'card-black'
        : 'card-both';

  const topStripClass =
    item.board === 'red'
      ? 'from-rose-500 via-pink-400 to-teal-400'
      : item.board === 'black'
        ? 'from-amber-500 via-orange-500 to-zinc-800'
        : 'from-rose-500 via-violet-500 to-amber-400';

  const avatarTint =
    item.board === 'red'
      ? 'from-rose-500 to-pink-500 text-white'
      : item.board === 'black'
        ? 'from-amber-500 to-orange-600 text-white'
        : 'from-violet-600 to-indigo-600 text-white';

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
      className={`liquid-window ${cardToneClass} liquid-card-opt group relative flex flex-col justify-between overflow-hidden rounded-[24px] p-4 sm:p-4.5 cursor-pointer hover:-translate-y-1 active:scale-[0.985]`}
    >
      {/* Crisp 3px Semantic Gradient Accent Bar */}
      <div
        className={`pointer-events-none absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r ${topStripClass} opacity-90`}
      />

      <div className="relative z-10 space-y-3">
        {/* Window Header with Avatar */}
        <div className="flex items-start justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            {media?.avatar ? (
              <img
                src={media.avatar}
                alt={item.name}
                loading="lazy"
                decoding="async"
                className="h-10 w-10 shrink-0 rounded-2xl object-cover ring-2 ring-white/80 dark:ring-white/15 shadow-xs"
              />
            ) : (
              <div
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br ${avatarTint} text-sm font-bold shadow-xs`}
              >
                {initialChar}
              </div>
            )}

            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h3 className="text-[15.5px] font-bold tracking-tight text-zinc-900 dark:text-white truncate max-w-[165px] group-hover:text-rose-600 dark:group-hover:text-rose-300 transition-colors">
                  {item.name}
                </h3>
                {item.isUserCreated && (
                  <span className="shrink-0 rounded-full bg-emerald-500/15 border border-emerald-500/25 px-1.5 py-0.5 text-[9.5px] font-semibold text-emerald-700 dark:text-emerald-300">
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
          <BoardBadge board={item.board} compact />
        </div>

        {/* Region (if alias took top slot) & Price Pill Strip */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          {item.aliases.length > 0 ? (
            <RegionChips regions={item.regions} />
          ) : (
            <div className="flex items-center gap-1.5 text-[11px] text-zinc-500 dark:text-zinc-400">
              {profileLinkCount > 0 && (
                <span className="inline-flex items-center gap-0.5 rounded-full bg-sky-500/12 px-2 py-0.5 font-medium text-sky-700 dark:text-sky-300">
                  <Globe className="h-3 w-3" />
                  {profileLinkCount} 主页
                </span>
              )}
              {photoCount > 0 && (
                <span className="inline-flex items-center gap-0.5 rounded-full bg-rose-500/12 px-2 py-0.5 font-medium text-rose-700 dark:text-rose-300">
                  <ImageIcon className="h-3 w-3" />
                  {photoCount} 图
                </span>
              )}
            </div>
          )}
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/10 dark:bg-amber-400/14 border border-amber-400/25 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800 dark:text-amber-200 max-w-[180px] truncate">
            <Coins className="h-3 w-3 shrink-0 opacity-75" />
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
                className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-white/60 dark:border-white/15 bg-zinc-200/60 dark:bg-zinc-800"
              >
                <img
                  src={ph.src}
                  alt={ph.caption || '证据图'}
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-cover"
                />
                {ph.kind === 'fail' && (
                  <span className="absolute bottom-0.5 left-0.5 rounded bg-black/75 px-1 text-[9px] font-bold text-amber-300">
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

        {/* Smart Tags — Distinct Teal (strengths) vs Orange-Red (warnings) */}
        {displayTags.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {displayTags.map((tag) => {
              const isBlackTag = item.blackTags.includes(tag);
              const isSevere = /未成年|骚扰|跑路/.test(tag);
              return (
                <span
                  key={tag}
                  className={`rounded-full px-2 py-0.5 text-[10.5px] font-semibold ${
                    isSevere
                      ? 'bg-red-50 text-red-700 border border-red-200/80 dark:bg-red-500/18 dark:text-red-200 dark:border-red-400/25'
                      : isBlackTag
                        ? 'bg-orange-50 text-orange-700 border border-orange-200/70 dark:bg-orange-500/14 dark:text-orange-200 dark:border-orange-400/20'
                        : 'bg-teal-50 text-teal-700 border border-teal-200/70 dark:bg-teal-500/14 dark:text-teal-200 dark:border-teal-400/20'
                  }`}
                >
                  #{tag}
                </span>
              );
            })}
          </div>
        )}

        {/* Distinct Semantic Quote Surfaces */}
        <div className="space-y-1.5">
          {item.summaryRed && (
            <div className="rounded-[15px] bg-rose-50/90 dark:bg-rose-500/[0.11] border border-rose-200/75 dark:border-rose-400/22 px-3 py-2">
              <div className="flex items-start gap-1.5">
                <Sparkles className="h-3.5 w-3.5 mt-0.5 shrink-0 text-rose-500 dark:text-rose-300" />
                <p className="text-[12.5px] leading-relaxed text-zinc-800 dark:text-zinc-100 line-clamp-3">
                  {item.summaryRed}
                </p>
              </div>
            </div>
          )}

          {item.summaryBlack && (
            <div className="rounded-[15px] bg-amber-50/80 dark:bg-amber-500/[0.09] border border-amber-200/80 dark:border-amber-400/22 px-3 py-2">
              <div className="flex items-start gap-1.5">
                <AlertTriangle className="h-3.5 w-3.5 mt-0.5 shrink-0 text-amber-600 dark:text-amber-400" />
                <p className="text-[12.5px] leading-relaxed text-zinc-800 dark:text-zinc-100 line-clamp-3">
                  {item.summaryBlack}
                </p>
              </div>
            </div>
          )}

          {!item.summaryRed && !item.summaryBlack && (
            <p className="text-xs italic text-zinc-400 py-1 px-1">
              原表暂未填写详细测评，点击预览窗口补充图文证据
            </p>
          )}
        </div>
      </div>

      {/* Preview Window Footer Toolbar */}
      <div className="relative z-10 mt-3.5 pt-2.5 border-t border-zinc-900/[0.06] dark:border-white/[0.08] flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
          <span className="inline-flex items-center gap-1">
            <MessageSquareText className="h-3.5 w-3.5 opacity-75" />
            {item.redComments.length + item.blackComments.length} 条
          </span>
          {item.evidenceLinks.length > 0 && (
            <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-500/12 px-2 py-0.5 font-semibold text-amber-700 dark:text-amber-300">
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
                ? 'bg-violet-600 text-white shadow-xs'
                : 'bg-zinc-900/[0.05] dark:bg-white/[0.07] text-zinc-600 dark:text-zinc-300 hover:bg-zinc-900/[0.1] dark:hover:bg-white/[0.14]'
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
                ? 'bg-rose-500/15 text-rose-600 dark:text-rose-300'
                : 'bg-zinc-900/[0.04] dark:bg-white/[0.06] text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200'
            }`}
            title={isBookmarked ? '已收藏' : '收藏/加入备忘'}
          >
            <Bookmark
              className="h-3.5 w-3.5"
              fill={isBookmarked ? 'currentColor' : 'none'}
            />
          </button>

          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-zinc-900/[0.04] dark:bg-white/[0.06] text-zinc-400 group-hover:bg-zinc-900 group-hover:text-white dark:group-hover:bg-white dark:group-hover:text-zinc-900 transition-colors">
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
  compareIds,
  onSelect,
  onToggleBookmark,
  onToggleCompare,
  onCopied,
}: {
  items: Photographer[];
  mediaMap: Record<string, PhotographerMedia>;
  notes: Record<string, UserNote>;
  compareIds: string[];
  onSelect: (p: Photographer) => void;
  onToggleBookmark: (id: string, e: React.MouseEvent) => void;
  onToggleCompare: (id: string, e: React.MouseEvent) => void;
  onCopied: (label: string, val: string) => void;
}) {
  return (
    <div className="liquid-window overflow-x-auto rounded-[28px]">
      <table className="w-full text-left text-xs">
        <thead className="border-b border-zinc-900/[0.07] dark:border-white/[0.08] bg-white/40 dark:bg-white/[0.03] text-zinc-500 dark:text-zinc-400">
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
        <tbody className="divide-y divide-zinc-900/[0.05] dark:divide-white/[0.06]">
          {items.map((item) => {
            const isBookmarked = notes[item.id] && notes[item.id].status !== 'none';
            const isCompared = compareIds.includes(item.id);
            const m = mediaMap[item.id];
            return (
              <tr
                key={item.id}
                onClick={() => onSelect(item)}
                className="hover:bg-white/60 dark:hover:bg-white/[0.04] cursor-pointer transition-colors"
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
                  <BoardBadge board={item.board} compact />
                </td>
                <td className="py-3.5 px-3">
                  <RegionChips regions={item.regions} />
                </td>
                <td className="py-3.5 px-3 max-w-[140px] truncate text-amber-800 dark:text-amber-300 font-semibold">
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
                          ? 'bg-violet-600 text-white'
                          : 'bg-zinc-900/[0.05] dark:bg-white/[0.07] text-zinc-600 dark:text-zinc-300 hover:bg-zinc-900/[0.1]'
                      }`}
                    >
                      对比
                    </button>
                    <button
                      type="button"
                      onClick={(e) => onToggleBookmark(item.id, e)}
                      className={`rounded-full p-1.5 transition ${
                        isBookmarked
                          ? 'text-rose-600 bg-rose-500/14'
                          : 'text-zinc-400 hover:bg-zinc-900/[0.06] dark:hover:bg-white/10'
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
