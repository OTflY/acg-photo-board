import { Compass, Scale, Bookmark, FileSpreadsheet } from 'lucide-react';
import { motion } from 'motion/react';

interface MobileBottomNavProps {
  activeSection: 'board' | 'bookmarks';
  compareCount: number;
  bookmarkCount: number;
  onSelectBoard: () => void;
  onSelectBookmarks: () => void;
  onOpenCompare: () => void;
  onOpenDataHub: () => void;
}

export function MobileBottomNav({
  activeSection,
  compareCount,
  bookmarkCount,
  onSelectBoard,
  onSelectBookmarks,
  onOpenCompare,
  onOpenDataHub,
}: MobileBottomNavProps) {
  const items = [
    {
      id: 'board',
      label: '榜单',
      icon: Compass,
      active: activeSection === 'board',
      badge: 0,
      badgeClass: '',
      onClick: onSelectBoard,
    },
    {
      id: 'compare',
      label: '对比',
      icon: Scale,
      active: false,
      badge: compareCount,
      badgeClass: 'bg-violet-600 text-white',
      onClick: onOpenCompare,
    },
    {
      id: 'bookmarks',
      label: '收藏本',
      icon: Bookmark,
      active: activeSection === 'bookmarks',
      badge: bookmarkCount,
      badgeClass: 'bg-rose-500 text-white',
      onClick: onSelectBookmarks,
    },
    {
      id: 'data',
      label: '导入',
      icon: FileSpreadsheet,
      active: false,
      badge: 0,
      badgeClass: '',
      onClick: onOpenDataHub,
    },
  ];

  return (
    <div className="md:hidden pointer-events-none fixed inset-x-0 bottom-0 z-40 pb-safe px-4 pb-3">
      <nav className="pointer-events-auto liquid-dock mx-auto max-w-sm rounded-full p-1.5">
        <div className="grid grid-cols-4 gap-1">
          {items.map((item) => {
            const Icon = item.icon;
            return (
              <motion.button
                whileTap={{ scale: 0.92 }}
                key={item.id}
                type="button"
                onClick={item.onClick}
                className={`relative flex flex-col items-center justify-center gap-0.5 rounded-full py-2 text-[10.5px] font-semibold transition-colors ${
                  item.active
                    ? 'text-rose-600 dark:text-rose-300'
                    : 'text-zinc-600 dark:text-zinc-400'
                }`}
              >
                {item.active && (
                  <motion.span
                    layoutId="iosMobileDockPill"
                    transition={{ type: 'spring', stiffness: 450, damping: 32 }}
                    className="absolute inset-0 rounded-full bg-white/85 dark:bg-white/14 shadow-[0_4px_14px_-4px_rgba(15,23,42,0.2),inset_0_1px_0_rgba(255,255,255,0.9)] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.18)]"
                  />
                )}
                <div className="relative z-10">
                  <Icon className="h-[19px] w-[19px]" />
                  {item.badge > 0 && (
                    <span
                      className={`absolute -right-2.5 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[9.5px] font-bold shadow-xs ${item.badgeClass}`}
                    >
                      {item.badge}
                    </span>
                  )}
                </div>
                <span className="relative z-10">{item.label}</span>
              </motion.button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
