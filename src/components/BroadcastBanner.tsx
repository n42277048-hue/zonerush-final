import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Megaphone, X } from 'lucide-react';
import type { Broadcast } from '@/lib/types';

export function BroadcastBanner({ broadcast }: { broadcast: Broadcast | null }) {
  const [visible, setVisible] = useState(false);
  const [current, setCurrent] = useState<Broadcast | null>(null);

  useEffect(() => {
    if (broadcast && broadcast.id !== current?.id) {
      setCurrent(broadcast);
      setVisible(true);
      const timer = setTimeout(() => setVisible(false), broadcast.duration_seconds * 1000);
      return () => clearTimeout(timer);
    }
  }, [broadcast, current]);

  return (
    <AnimatePresence>
      {visible && current && (
        <motion.div
          initial={{ y: -100, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: -100, opacity: 0 }}
          transition={{ type: 'spring', damping: 25, stiffness: 200 }}
          className="fixed top-16 left-3 right-3 z-50"
        >
          <div className="glass rounded-2xl p-3 flex items-center gap-3 border-neon-amber/40">
            <Megaphone className="w-5 h-5 text-neon-amber shrink-0 animate-pulse" />
            <p className="flex-1 text-sm font-semibold text-white">{current.message}</p>
            <button onClick={() => setVisible(false)} className="text-white/40 hover:text-white shrink-0">
              <X className="w-4 h-4" />
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
