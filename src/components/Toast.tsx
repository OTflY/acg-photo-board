import { CheckCircle2, Info, AlertTriangle } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';

export interface ToastMessage {
  id: number;
  text: string;
  tone?: 'success' | 'info' | 'warning';
}

export function ToastBanner({ toast }: { toast: ToastMessage | null }) {
  const Icon =
    toast?.tone === 'warning'
      ? AlertTriangle
      : toast?.tone === 'info'
        ? Info
        : CheckCircle2;

  const iconTint =
    toast?.tone === 'warning'
      ? 'text-amber-400'
      : toast?.tone === 'info'
        ? 'text-sky-400'
        : 'text-emerald-400';

  return (
    <div className="pointer-events-none fixed inset-x-0 top-4 sm:top-5 z-[90] flex justify-center px-4 pt-safe">
      <AnimatePresence mode="wait">
        {toast && (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: -22, scale: 0.88 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -16, scale: 0.92 }}
            transition={{ type: 'spring', stiffness: 460, damping: 32, mass: 0.8 }}
            className="flex items-center gap-2.5 rounded-full border border-white/20 bg-zinc-950/88 dark:bg-zinc-900/90 px-4.5 py-2.5 text-xs sm:text-sm font-medium text-white shadow-[0_14px_38px_-8px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.2)] backdrop-blur-2xl"
          >
            <Icon className={`h-4 w-4 shrink-0 ${iconTint}`} />
            <span>{toast.text}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
