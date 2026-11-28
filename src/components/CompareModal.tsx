import { X, Scale, Trash2, Sparkles, ShieldAlert } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import type { Photographer } from '../types';
import { BoardBadge, RegionChips, SocialCopyPill } from './BadgeHelpers';

interface CompareModalProps {
  open: boolean;
  items: Photographer[];
  onClose: () => void;
  onRemove: (id: string) => void;
  onClear: () => void;
  onSelect: (p: Photographer) => void;
  onCopied: (label: string, val: string) => void;
}

export function CompareModal({
  open,
  items,
  onClose,
  onRemove,
  onClear,
  onSelect,
  onCopied,
}: CompareModalProps) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="compare-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/42 dark:bg-black/65 backdrop-blur-md p-0 sm:p-5"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, y: 36, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.95 }}
            transition={{ type: 'spring', stiffness: 380, damping: 30 }}
            onClick={(e) => e.stopPropagation()}
            className="liquid-sheet w-full max-w-5xl max-h-[90dvh] flex flex-col rounded-t-[34px] sm:rounded-[32px] overflow-hidden"
          >
            <div className="sm:hidden flex justify-center pt-2.5 pb-1">
              <div className="h-1.5 w-11 rounded-full bg-zinc-400/45 dark:bg-white/25" />
            </div>

            <div className="flex items-center justify-between border-b border-zinc-900/[0.07] dark:border-white/[0.08] px-5 sm:px-6 py-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-violet-500/15 text-violet-600 dark:text-violet-300">
                  <Scale className="h-4 w-4" />
                </div>
                <h2 className="text-base sm:text-lg font-bold tracking-tight">
                  摄影师横向对比 ({items.length}/3)
                </h2>
              </div>
              <div className="flex items-center gap-2">
                {items.length > 0 && (
                  <button
                    type="button"
                    onClick={onClear}
                    className="inline-flex items-center gap-1 rounded-full bg-zinc-900/[0.05] dark:bg-white/[0.08] px-3 py-1.5 text-xs font-semibold text-zinc-600 dark:text-zinc-300 hover:text-rose-600 transition"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    清空
                  </button>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-zinc-900/[0.06] dark:bg-white/[0.1] text-zinc-500 dark:text-zinc-300 hover:bg-zinc-900/[0.12] transition"
                >
                  <X className="h-4.5 w-4.5" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-auto p-5 sm:p-6 pb-safe">
              {items.length === 0 ? (
                <div className="py-16 text-center space-y-2">
                  <Scale className="mx-auto h-10 w-10 text-zinc-300 dark:text-zinc-600" />
                  <p className="text-sm font-semibold text-zinc-700 dark:text-zinc-200">
                    还没有选择要对比的摄影师
                  </p>
                  <p className="text-xs text-zinc-400">
                    在预览窗点击「对比」，最多同时横向比较 3 位摄影师的口碑、价格与雷点
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {items.map((p) => (
                    <div
                      key={p.id}
                      className="liquid-inset flex flex-col rounded-[24px] p-4 space-y-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <button
                            type="button"
                            onClick={() => {
                              onClose();
                              onSelect(p);
                            }}
                            className="text-left text-base font-bold text-zinc-900 dark:text-white hover:text-rose-500 transition"
                          >
                            {p.name}
                          </button>
                          <div className="mt-1.5">
                            <BoardBadge board={p.board} compact />
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onRemove(p.id)}
                          className="rounded-full p-1.5 text-zinc-400 hover:bg-zinc-900/10 dark:hover:bg-white/10"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>

                      <div className="space-y-2 text-xs">
                        <div className="flex items-center justify-between py-1.5 border-b border-zinc-900/[0.06] dark:border-white/[0.08]">
                          <span className="text-zinc-400">地区 / IP</span>
                          <RegionChips regions={p.regions} />
                        </div>
                        <div className="flex items-center justify-between py-1.5 border-b border-zinc-900/[0.06] dark:border-white/[0.08]">
                          <span className="text-zinc-400">参考价格</span>
                          <span className="font-semibold text-amber-700 dark:text-amber-300">
                            {p.priceDisplay}
                          </span>
                        </div>
                        <div className="flex items-center justify-between py-1.5 border-b border-zinc-900/[0.06] dark:border-white/[0.08]">
                          <span className="text-zinc-400">讨论声量</span>
                          <span className="font-semibold">
                            红 {p.redComments.length} · 黑 {p.blackComments.length}
                          </span>
                        </div>
                      </div>

                      {p.socials.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {p.socials.map((s, i) => (
                            <SocialCopyPill key={i} social={s} onCopied={onCopied} />
                          ))}
                        </div>
                      )}

                      <div className="flex flex-wrap gap-1">
                        {p.redTags.map((t) => (
                          <span
                            key={t}
                            className="rounded-full bg-rose-500/12 px-2 py-0.5 text-[10.5px] font-medium text-rose-700 dark:text-rose-200"
                          >
                            ✨ {t}
                          </span>
                        ))}
                        {p.blackTags.map((t) => (
                          <span
                            key={t}
                            className="rounded-full bg-amber-500/14 px-2 py-0.5 text-[10.5px] font-medium text-amber-800 dark:text-amber-200"
                          >
                            ⚠️ {t}
                          </span>
                        ))}
                      </div>

                      {p.summaryRed && (
                        <div className="rounded-[18px] bg-rose-500/[0.08] border border-rose-400/20 p-3 text-xs text-zinc-700 dark:text-zinc-200">
                          <div className="mb-1 flex items-center gap-1 font-semibold text-rose-600 dark:text-rose-300">
                            <Sparkles className="h-3 w-3" /> 红榜代表评价
                          </div>
                          <p className="line-clamp-4 leading-relaxed">{p.summaryRed}</p>
                        </div>
                      )}

                      {p.summaryBlack && (
                        <div className="rounded-[18px] bg-zinc-900/[0.05] dark:bg-white/[0.06] border border-zinc-900/[0.06] dark:border-white/[0.08] p-3 text-xs text-zinc-700 dark:text-zinc-200">
                          <div className="mb-1 flex items-center gap-1 font-semibold text-amber-700 dark:text-amber-300">
                            <ShieldAlert className="h-3 w-3" /> 黑榜核心槽点
                          </div>
                          <p className="line-clamp-4 leading-relaxed">{p.summaryBlack}</p>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
