import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Radio, Clock, Trophy, Zap, Lock } from 'lucide-react';
import type { Match } from '@/lib/types';

function formatTime(seconds: number): string {
  if (seconds < 0) seconds = 0;
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

interface LiveMatchProps {
  match: Match | null;
  onApply: (match: Match) => void;
  registrationFrozen: boolean;
}

export function LiveMatchCard({ match, onApply, registrationFrozen }: LiveMatchProps) {
  const [remaining, setRemaining] = useState(0);

  useEffect(() => {
    if (!match) return;
    const endTime = new Date(match.match_time).getTime() + match.duration_minutes * 60 * 1000;
    const tick = () => setRemaining(Math.floor((endTime - Date.now()) / 1000));
    tick();
    const iv = setInterval(tick, 1000);
    return () => clearInterval(iv);
  }, [match]);

  if (!match) {
    return (
      <div className="glass-red rounded-2xl p-5 text-center">
        <Radio className="w-8 h-8 text-neon-red mx-auto mb-2" />
        <p className="text-white/70 font-semibold">No live match right now</p>
        <p className="text-white/40 text-sm">Check upcoming matches below</p>
      </div>
    );
  }

  const isPaid = match.type === 'PAID';
  const fee = isPaid ? `₹${match.entry_fee}` : 'FREE';

  return (
    <motion.div
      initial={{ opacity: 0, y: -20 }}
      animate={{ opacity: 1, y: 0 }}
      className="glass-red rounded-2xl p-4 sm:p-5 relative overflow-hidden"
    >
      {/* Pulsing red glow */}
      <div className="absolute -top-20 -right-20 w-40 h-40 bg-neon-red/20 rounded-full blur-3xl" />

      <div className="flex items-center justify-between mb-3 relative">
        <div className="flex items-center gap-2">
          <span className="live-dot" />
          <span className="font-display font-bold text-neon-red text-glow-red text-sm tracking-widest">LIVE</span>
        </div>
        <span className="text-xs font-semibold text-white/50 bg-white/5 px-2 py-1 rounded-full">{match.match_id}</span>
      </div>

      <h2 className="font-display font-bold text-xl sm:text-2xl text-white mb-3 leading-tight">{match.title}</h2>

      <div className="grid grid-cols-3 gap-2 mb-4">
        <div className="bg-black/20 rounded-xl p-2.5 text-center">
          <Trophy className="w-4 h-4 text-neon-green mx-auto mb-1" />
          <p className="text-[10px] text-white/50 uppercase tracking-wide">Prize</p>
          <p className="text-sm font-bold text-neon-green truncate">{match.winner_prize || 'TBD'}</p>
        </div>
        <div className="bg-black/20 rounded-xl p-2.5 text-center">
          <Zap className="w-4 h-4 text-neon-amber mx-auto mb-1" />
          <p className="text-[10px] text-white/50 uppercase tracking-wide">Entry</p>
          <p className="text-sm font-bold text-neon-amber truncate">{fee}</p>
        </div>
        <div className="bg-black/20 rounded-xl p-2.5 text-center">
          <Clock className="w-4 h-4 text-neon-red mx-auto mb-1" />
          <p className="text-[10px] text-white/50 uppercase tracking-wide">Time Left</p>
          <p className="text-sm font-bold text-neon-red font-mono">{formatTime(remaining)}</p>
        </div>
      </div>

      <div className="flex items-center gap-2">
        {registrationFrozen ? (
          <button disabled className="flex-1 py-3 rounded-xl bg-white/10 text-white/40 font-bold flex items-center justify-center gap-2">
            <Lock className="w-4 h-4" /> Registration Frozen
          </button>
        ) : (
          <button
            onClick={() => onApply(match)}
            className="neon-btn flex-1 py-3 rounded-xl font-display flex items-center justify-center gap-2"
          >
            {isPaid ? `Apply for ₹${match.entry_fee}` : 'Join FREE Match'}
          </button>
        )}
        <span className="text-xs text-white/40 px-2">{match.prize_type === 'PER_KILL' ? 'Per Kill' : 'Winner Only'}</span>
      </div>
    </motion.div>
  );
}
