import { useEffect, useState, useCallback } from 'react';
import { supabase } from './supabase';
import type { AppConfig, Match, LeaderboardEntry, Broadcast } from './types';

const DEFAULT_CONFIG: AppConfig = {
  app_name: 'ZoneRush',
  logo_url: '',
  qr_url: '',
  upi_id: '',
  merchant_name: 'MR NAND KISHOR',
  social_links: {},
  sheet_webhook_url: '',
};

export function useConfig() {
  const [config, setConfig] = useState<AppConfig>(DEFAULT_CONFIG);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    const { data } = await supabase
      .from('app_config')
      .select('app_name, logo_url, qr_url, upi_id, merchant_name, social_links, sheet_webhook_url')
      .eq('id', 1)
      .maybeSingle();
    if (data) setConfig(data as AppConfig);
    setLoading(false);
  }, []);

  useEffect(() => {
    refresh();
    const channel = supabase
      .channel('app_config_changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'app_config' }, () => refresh())
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [refresh]);

  return { config, loading, refresh };
}

export function useMatches() {
  const [matches, setMatches] = useState<Match[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    const { data } = await supabase
      .from('matches')
      .select('*')
      .order('match_time', { ascending: false });
    setMatches((data ?? []) as Match[]);
    setLoading(false);
  }, []);

  useEffect(() => {
    refresh();
    const channel = supabase
      .channel('matches_changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'matches' }, () => refresh())
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [refresh]);

  return { matches, loading, refresh };
}

export function useLeaderboard() {
  const [rows, setRows] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    const { data } = await supabase
      .from('leaderboard')
      .select('*')
      .order('total_earnings', { ascending: false })
      .limit(50);
    setRows((data ?? []) as LeaderboardEntry[]);
    setLoading(false);
  }, []);

  useEffect(() => {
    refresh();
    const channel = supabase
      .channel('leaderboard_changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'leaderboard' }, () => refresh())
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [refresh]);

  return { rows, loading, refresh };
}

export function useBroadcasts() {
  const [broadcast, setBroadcast] = useState<Broadcast | null>(null);

  useEffect(() => {
    let mounted = true;
    const fetchLatest = async () => {
      const { data } = await supabase
        .from('broadcasts')
        .select('*')
        .eq('active', true)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();
      if (mounted && data) {
        const b = data as Broadcast;
        const age = Date.now() - new Date(b.created_at).getTime();
        if (age < b.duration_seconds * 1000) {
          setBroadcast(b);
        } else {
          setBroadcast(null);
        }
      }
    };
    fetchLatest();
    const channel = supabase
      .channel('broadcasts_changes')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'broadcasts' }, () => fetchLatest())
      .subscribe();
    return () => { mounted = false; supabase.removeChannel(channel); };
  }, []);

  return broadcast;
}
