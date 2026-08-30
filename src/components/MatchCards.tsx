import { motion } from 'framer-motion';
import { Clock, Trophy, Zap, Lock } from 'lucide-react';
import type { Match } from '@/lib/types';

interface MatchCardProps {
  match: Match;
  onApply: (match: Match) => void;
  registrationFrozen: boolean;
  index: number;
}

export function UpcomingMatchCard({ match, onApply, registrationFrozen, index }: MatchCardProps) {
  const isPaid = match.type === 'PAID';
  const fee = isPaid ? `₹${match.entry_fee}` : 'FREE';
  const matchDate = new Date(match.match_time);
  const dateStr = matchDate.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
  const timeStr = matchDate.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05 }}
      whileHover={{ y: -3 }}
      className="glass rounded-2xl p-4 flex flex-col"
    >
      <div className="flex items-center justify-between mb-2">
        <span className="text-[10px] font-bold text-neon-green bg-neon-green/10 px-2 py-0.5 rounded-full border border-neon-green/30">
          UPCOMING
        </span>
        <span className="text-xs text-white/40 font-mono">{match.match_id}</span>
      </div>

      <h3 className="font-display font-bold text-base text-white mb-3 leading-snug">{match.title}</h3>

      <div className="space-y-1.5 mb-3 text-sm">
        <div className="flex items-center gap-2 text-white/70">
          <Clock className="w-3.5 h-3.5 text-cyan-300" />
          <span>{dateStr} · {timeStr}</span>
        </div>
        <div className="flex items-center gap-2 text-white/70">
          <Trophy className="w-3.5 h-3.5 text-neon-green" />
          <span className="truncate">{match.winner_prize || 'Prize TBD'}</span>
        </div>
        <div className="flex items-center gap-2 text-white/70">
          <Zap className="w-3.5 h-3.5 text-neon-amber" />
          <span>Entry: <span className="font-bold text-neon-amber">{fee}</span></span>
        </div>
      </div>

      <div className="mt-auto">
        {registrationFrozen ? (
          <button disabled className="w-full py-2.5 rounded-xl bg-white/10 text-white/40 font-bold text-sm flex items-center justify-center gap-1.5">
            <Lock className="w-3.5 h-3.5" /> Frozen
          </button>
        ) : (
          <button
            onClick={() => onApply(match)}
            className="neon-btn w-full py-2.5 rounded-xl font-display text-sm"
          >
            {isPaid ? `Apply for ₹${match.entry_fee}` : 'Join FREE Match'}
          </button>
        )}
      </div>
    </motion.div>
  );
}

interface ArchiveItemProps {
  match: Match;
  index: number;
}

export function ArchiveItem({ match, index }: ArchiveItemProps) {
  return (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: index * 0.04 }}
      className="glass rounded-xl p-3 flex items-center gap-3"
    >
      <div className="w-10 h-10 rounded-lg bg-neon-green/10 border border-neon-green/30 flex items-center justify-center shrink-0">
        <Trophy className="w-5 h-5 text-neon-green" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="font-bold text-white truncate text-sm">{match.winner_name || 'Unknown'}</p>
        <p className="text-xs text-white/50 truncate">{match.title} · {match.match_id}</p>
      </div>
      <div className="text-right shrink-0">
        <p className="text-sm font-bold text-neon-green">{match.prize_given || match.winner_prize || '-'}</p>
        <p className="text-[10px] text-white/40">{match.entry_type || match.type}</p>
      </div>
    </motion.div>
  );
}
