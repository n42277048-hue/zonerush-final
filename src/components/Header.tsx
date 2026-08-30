import { motion } from 'framer-motion';
import { Trophy, Crown, Star, Gem } from 'lucide-react';
import type { AppConfig } from '@/lib/types';

interface HeaderProps {
  config: AppConfig;
  onNavigate: (page: string) => void;
  page: string;
}

export function Header({ config, onNavigate, page }: HeaderProps) {
  const appName = config.app_name || 'ZoneRush';
  const logo = config.logo_url;

  return (
    <header className="sticky top-0 z-40 px-3 pt-3 pb-2">
      <div className="glass rounded-2xl px-3 py-2.5 flex items-center justify-between gap-2">
        {/* Left logo */}
        <button onClick={() => onNavigate('home')} className="flex items-center gap-2 min-w-0">
          <div className="relative w-10 h-10 rounded-xl bg-cosmic-start/60 border border-neon-green/40 flex items-center justify-center shadow-neonGreen overflow-hidden shrink-0">
            {logo ? (
              <img src={logo} alt="logo" className="w-full h-full object-contain" />
            ) : (
              <span className="font-display font-black text-2xl text-neon-green text-glow-green">Z</span>
            )}
          </div>
          <span className="font-display font-bold text-lg sm:text-xl text-white truncate hidden sm:block">{appName}</span>
        </button>

        {/* Center nav */}
        <nav className="flex items-center gap-1">
          {[
            { id: 'home', label: 'Home', icon: Trophy },
            { id: 'leaderboard', label: 'Ranks', icon: Crown },
            { id: 'profile', label: 'Profile', icon: Star },
          ].map((item) => {
            const Icon = item.icon;
            const active = page === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onNavigate(item.id)}
                className={`relative px-2.5 sm:px-3 py-1.5 rounded-lg text-sm font-semibold transition-colors ${
                  active ? 'text-neon-green' : 'text-white/60 hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 inline sm:hidden" />
                <span className="hidden sm:inline">{item.label}</span>
                {active && (
                  <motion.div layoutId="nav-pill" className="absolute inset-0 rounded-lg bg-neon-green/10 border border-neon-green/40" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Right logo */}
        <div className="relative w-10 h-10 rounded-xl bg-cosmic-start/60 border border-neon-green/40 flex items-center justify-center shadow-neonGreen overflow-hidden shrink-0">
          {logo ? (
            <img src={logo} alt="logo" className="w-full h-full object-contain" />
          ) : (
            <span className="font-display font-black text-2xl text-neon-green text-glow-green">Z</span>
          )}
        </div>
      </div>
    </header>
  );
}

export function SocialBar({ config }: { config: AppConfig }) {
  const links = config.social_links || {};
  const items: { key: string; url: string; label: string; emoji: string }[] = [
    { key: 'whatsapp', url: links.whatsapp || '', label: 'WhatsApp', emoji: '💬' },
    { key: 'telegram', url: links.telegram || '', label: 'Telegram', emoji: '✈️' },
    { key: 'youtube', url: links.youtube || '', label: 'YouTube', emoji: '▶️' },
    { key: 'facebook', url: links.facebook || '', label: 'Facebook', emoji: '📘' },
    { key: 'instagram', url: links.instagram || '', label: 'Instagram', emoji: '📷' },
  ].filter((i) => i.url);

  if (items.length === 0) return null;

  return (
    <div className="flex items-center justify-center gap-3 flex-wrap px-4 py-3">
      {items.map((item) => (
        <a
          key={item.key}
          href={item.url}
          target="_blank"
          rel="noopener noreferrer"
          className="glass rounded-full px-3 py-1.5 text-sm font-semibold text-white/80 hover:text-neon-green hover:border-neon-green/50 transition-colors flex items-center gap-1.5"
        >
          <span>{item.emoji}</span>
          {item.label}
        </a>
      ))}
    </div>
  );
}

export function RankBadge({ badge }: { badge: string }) {
  const isKing = badge === '👑';
  const isLegend = badge === '💎';
  const isPro = badge === '⭐';
  const color = isKing ? 'text-yellow-400 text-glow-amber' : isLegend ? 'text-cyan-300' : isPro ? 'text-neon-green text-glow-green' : 'text-white/70';
  return (
    <span className={`text-lg ${color}`} title={isKing ? 'King' : isLegend ? 'Legend' : isPro ? 'Pro' : ''}>
      {badge || '⭐'}
    </span>
  );
}

export function GemIcon() {
  return <Gem className="w-4 h-4 text-cyan-300" />;
}
