import { motion } from 'framer-motion';
import { Crown, TrendingUp, IndianRupee } from 'lucide-react';
import type { LeaderboardEntry } from '@/lib/types';
import { RankBadge } from './Header';

export function Leaderboard({ rows }: { rows: LeaderboardEntry[] }) {
  if (rows.length === 0) {
    return (
      <div className="glass rounded-2xl p-8 text-center">
        <Crown className="w-10 h-10 text-white/30 mx-auto mb-2" />
        <p className="text-white/50">No leaderboard data yet</p>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {rows.map((row, i) => (
        <motion.div
          key={row.id}
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: i * 0.04 }}
          className={`glass rounded-xl p-3 flex items-center gap-3 ${i < 3 ? 'border-neon-green/40' : ''}`}
        >
          <div className={`w-8 h-8 rounded-lg flex items-center justify-center font-display font-bold text-sm shrink-0 ${
            i === 0 ? 'bg-yellow-400/20 text-yellow-400' : i === 1 ? 'bg-gray-300/20 text-gray-200' : i === 2 ? 'bg-orange-700/20 text-orange-400' : 'bg-white/5 text-white/50'
          }`}>
            {i + 1}
          </div>
          <RankBadge badge={row.rank_badge} />
          <div className="flex-1 min-w-0">
            <p className="font-bold text-white truncate">{row.player_name}</p>
            <p className="text-xs text-white/40">{row.total_wins} wins</p>
          </div>
          <div className="text-right shrink-0">
            <p className="text-sm font-bold text-neon-green flex items-center gap-0.5">
              <IndianRupee className="w-3 h-3" />{row.total_earnings}
            </p>
            <TrendingUp className="w-3 h-3 text-white/30 ml-auto" />
          </div>
        </motion.div>
      ))}
    </div>
  );
}
