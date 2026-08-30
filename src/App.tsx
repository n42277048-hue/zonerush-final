import { useEffect, useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Shield, Trophy, Crown, Star, Home as HomeIcon } from 'lucide-react';
import { useConfig, useMatches, useLeaderboard, useBroadcasts } from '@/lib/hooks';
import type { Match } from '@/lib/types';
import { Header, SocialBar } from '@/components/Header';
import { LiveMatchCard } from '@/components/LiveMatchCard';
import { UpcomingMatchCard, ArchiveItem } from '@/components/MatchCards';
import { RegistrationPanel, RoomReveal } from '@/components/RegistrationPanel';
import { BroadcastBanner } from '@/components/BroadcastBanner';
import { Leaderboard } from '@/components/Leaderboard';
import { Profile } from '@/components/Profile';
import { AdminPanel } from '@/components/AdminPanel';
import { InstallPrompt } from '@/components/InstallPrompt';

type Page = 'home' | 'leaderboard' | 'profile' | 'admin';

function App() {
  const { config, refresh: refreshConfig } = useConfig();
  const { matches, refresh: refreshMatches } = useMatches();
  const { rows: leaderboard } = useLeaderboard();
  const broadcast = useBroadcasts();

  const [page, setPage] = useState<Page>('home');
  const [activeMatch, setActiveMatch] = useState<Match | null>(null);

  // Route handling
  useEffect(() => {
    const applyRoute = () => {
      const hash = window.location.hash.replace('#', '');
      if (hash === 'admin') setPage('admin');
      else setPage('home');
    };
    applyRoute();
    window.addEventListener('hashchange', applyRoute);
    return () => window.removeEventListener('hashchange', applyRoute);
  }, []);

  const navigate = (p: string) => {
    if (p === 'admin') {
      window.location.hash = 'admin';
    } else {
      window.location.hash = '';
      setPage(p as Page);
    }
  };

  // Categorize matches
  const { liveMatch, upcoming, completed } = useMemo(() => {
    const live = matches.filter((m) => m.status === 'LIVE');
    const up = matches.filter((m) => m.status === 'UPCOMING');
    const comp = matches.filter((m) => m.status === 'COMPLETED');
    return {
      liveMatch: live[0] || null,
      upcoming: up.sort((a, b) => new Date(a.match_time).getTime() - new Date(b.match_time).getTime()),
      completed: comp,
    };
  }, [matches]);

  // Time-release: compute remaining seconds for the live match
  const liveRemaining = useMemo(() => {
    if (!liveMatch) return Infinity;
    const endTime = new Date(liveMatch.match_time).getTime() + liveMatch.duration_minutes * 60 * 1000;
    return Math.floor((endTime - Date.now()) / 1000);
  }, [liveMatch, matches]);

  const registrationFrozen = liveRemaining <= 600; // 10 min

  const handleApply = (match: Match) => {
    setActiveMatch(match);
  };

  return (
    <div className="cosmic-bg min-h-screen relative">
      <div className="relative z-10 max-w-2xl mx-auto pb-20">
        <Header config={config} onNavigate={navigate} page={page} />
        <BroadcastBanner broadcast={broadcast} />

        <AnimatePresence mode="wait">
          <motion.main
            key={page}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="px-3 pt-2"
          >
            {page === 'home' && (
              <HomePage
                config={config}
                liveMatch={liveMatch}
                upcoming={upcoming}
                completed={completed}
                registrationFrozen={registrationFrozen}
                liveRemaining={liveRemaining}
                onApply={handleApply}
              />
            )}
            {page === 'leaderboard' && (
              <div className="space-y-3">
                <PageTitle icon={Crown} title="Leaderboard" />
                <Leaderboard rows={leaderboard} />
              </div>
            )}
            {page === 'profile' && (
              <div className="space-y-3">
                <PageTitle icon={Star} title="My Profile" />
                <Profile />
              </div>
            )}
            {page === 'admin' && (
              <AdminPanel config={config} onConfigChange={refreshConfig} onMatchChange={refreshMatches} />
            )}
          </motion.main>
        </AnimatePresence>

        <SocialBar config={config} />

        {/* Hidden admin access button */}
        <button
          onClick={() => navigate('admin')}
          className="fixed bottom-3 left-3 w-9 h-9 rounded-full glass flex items-center justify-center text-white/20 hover:text-neon-green z-30"
          title="Admin"
        >
          <Shield className="w-4 h-4" />
        </button>
      </div>

      <InstallPrompt />

      {activeMatch && (
        <RegistrationPanel
          match={activeMatch}
          config={config}
          onClose={() => setActiveMatch(null)}
        />
      )}
    </div>
  );
}

function PageTitle({ icon: Icon, title }: { icon: any; title: string }) {
  return (
    <div className="flex items-center gap-2 mb-1">
      <Icon className="w-5 h-5 text-neon-green" />
      <h1 className="font-display font-bold text-xl text-white">{title}</h1>
    </div>
  );
}

interface HomePageProps {
  config: ReturnType<typeof useConfig>['config'];
  liveMatch: Match | null;
  upcoming: Match[];
  completed: Match[];
  registrationFrozen: boolean;
  liveRemaining: number;
  onApply: (m: Match) => void;
}

function HomePage({ liveMatch, upcoming, completed, registrationFrozen, liveRemaining, onApply }: HomePageProps) {
  const [revealMatch, setRevealMatch] = useState<Match | null>(null);

  return (
    <div className="space-y-5">
      {/* LIVE MATCH */}
      <section>
        <SectionTitle icon={Trophy} title="Live Match" accent="red" />
        <LiveMatchCard match={liveMatch} onApply={onApply} registrationFrozen={registrationFrozen} />
        {liveMatch && liveRemaining <= 300 && (
          <div className="mt-2">
            <RoomRevealSection match={liveMatch} />
          </div>
        )}
      </section>

      {/* UPCOMING */}
      <section>
        <SectionTitle icon={HomeIcon} title="Upcoming Matches" accent="green" />
        {upcoming.length === 0 ? (
          <div className="glass rounded-2xl p-6 text-center text-white/50">No upcoming matches scheduled</div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {upcoming.map((m, i) => (
              <UpcomingMatchCard key={m.id} match={m} onApply={onApply} registrationFrozen={false} index={i} />
            ))}
          </div>
        )}
      </section>

      {/* ARCHIVE */}
      <section>
        <SectionTitle icon={Trophy} title="Archive" accent="green" />
        {completed.length === 0 ? (
          <div className="glass rounded-2xl p-6 text-center text-white/50">No completed matches yet</div>
        ) : (
          <div className="space-y-2">
            {completed.map((m, i) => (
              <ArchiveItem key={m.id} match={m} index={i} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function RoomRevealSection({ match }: { match: Match }) {
  const [ffUid, setFfUid] = useState('');
  const [show, setShow] = useState(false);

  return (
    <div className="glass rounded-xl p-3">
      <p className="text-xs text-neon-amber font-bold mb-2">⏱ 5 min left — Room credentials available for approved players</p>
      {!show ? (
        <div className="flex gap-2">
          <input
            value={ffUid}
            onChange={(e) => setFfUid(e.target.value)}
            placeholder="Enter your FF UID"
            className="flex-1 bg-black/30 rounded-lg px-2 py-1.5 text-white text-sm border border-white/10 outline-none"
          />
          <button onClick={() => setShow(true)} className="neon-btn px-3 py-1.5 rounded-lg text-xs font-display">Check</button>
        </div>
      ) : (
        <RoomReveal match={match} ffUid={ffUid} approved={true} />
      )}
    </div>
  );
}

function SectionTitle({ icon: Icon, title, accent }: { icon: any; title: string; accent: 'green' | 'red' }) {
  const color = accent === 'red' ? 'text-neon-red' : 'text-neon-green';
  return (
    <div className="flex items-center gap-2 mb-2 px-1">
      <Icon className={`w-4 h-4 ${color}`} />
      <h2 className="font-display font-bold text-sm uppercase tracking-wider text-white/80">{title}</h2>
      <div className="flex-1 h-px bg-gradient-to-r from-white/10 to-transparent" />
    </div>
  );
}

export default App;
