import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { User, Gamepad2, Trophy, Clock, CheckCircle, XCircle } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import type { Registration, Match } from '@/lib/types';
import { getLocalRegistrations } from '@/lib/localStorage';

export function Profile() {
  const [regs, setRegs] = useState<Registration[]>([]);
  const [matches, setMatches] = useState<Map<string, Match>>(new Map());
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const local = getLocalRegistrations();
    const uids = [...new Set(local.map((r) => r.ff_uid))];
    if (uids.length === 0) {
      setLoading(false);
      return;
    }
    (async () => {
      const [{ data: regData }, { data: matchData }] = await Promise.all([
        supabase.from('registrations').select('*').in('ff_uid', uids).order('created_at', { ascending: false }),
        supabase.from('matches').select('*'),
      ]);
      setRegs((regData ?? []) as Registration[]);
      const m = new Map<string, Match>();
      (matchData ?? []).forEach((mt) => m.set((mt as Match).match_id, mt as Match));
      setMatches(m);
      setLoading(false);
    })();
  }, []);

  const totalWins = regs.filter((r) => r.approval_status === 'APPROVED').length;
  const pending = regs.filter((r) => r.approval_status === 'PENDING').length;

  if (loading) {
    return <div className="glass rounded-2xl p-8 text-center text-white/50">Loading your profile...</div>;
  }

  if (regs.length === 0) {
    return (
      <div className="glass rounded-2xl p-8 text-center">
        <User className="w-10 h-10 text-white/30 mx-auto mb-2" />
        <p className="text-white/50">You haven't joined any matches yet</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <div className="glass rounded-xl p-4 text-center">
          <Trophy className="w-6 h-6 text-neon-green mx-auto mb-1" />
          <p className="text-2xl font-display font-bold text-neon-green">{totalWins}</p>
          <p className="text-xs text-white/50">Approved</p>
        </div>
        <div className="glass rounded-xl p-4 text-center">
          <Clock className="w-6 h-6 text-neon-amber mx-auto mb-1" />
          <p className="text-2xl font-display font-bold text-neon-amber">{pending}</p>
          <p className="text-xs text-white/50">Pending</p>
        </div>
      </div>

      <h3 className="font-display font-bold text-white px-1">My Matches</h3>
      <div className="space-y-2">
        {regs.map((reg, i) => {
          const match = matches.get(reg.match_id);
          const statusColor = reg.approval_status === 'APPROVED' ? 'text-neon-green' : reg.approval_status === 'REJECTED' ? 'text-neon-red' : 'text-neon-amber';
          const StatusIcon = reg.approval_status === 'APPROVED' ? CheckCircle : reg.approval_status === 'REJECTED' ? XCircle : Clock;
          return (
            <motion.div
              key={reg.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              className="glass rounded-xl p-3 flex items-center gap-3"
            >
              <Gamepad2 className="w-8 h-8 text-white/40 shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="font-bold text-white truncate text-sm">{match?.title || reg.match_id}</p>
                <p className="text-xs text-white/40">{reg.player_name} · {reg.ff_uid}</p>
              </div>
              <div className="text-right shrink-0">
                <StatusIcon className={`w-4 h-4 mx-auto ${statusColor}`} />
                <p className={`text-[10px] font-bold ${statusColor}`}>{reg.approval_status}</p>
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
