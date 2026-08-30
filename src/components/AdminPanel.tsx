import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Lock, Plus, CheckCircle, XCircle, Megaphone, Settings, LogOut,
  Trophy, Upload, Link as LinkIcon, Send, Eye, EyeOff,
} from 'lucide-react';
import { EDGE_URL, edgeHeaders } from '@/lib/supabase';
import type { AppConfig, SocialLinks, Match } from '@/lib/types';

interface AdminPanelProps {
  config: AppConfig;
  onConfigChange: () => void;
  onMatchChange: () => void;
}

type Tab = 'matches' | 'approvals' | 'broadcast' | 'config';

interface PendingReg {
  id: string;
  match_id: string;
  player_name: string;
  ff_uid: string;
  whatsapp: string;
  payment_image_link: string;
  approval_status: string;
  created_at: string;
  matches: { match_id: string; title: string };
}

export function AdminPanel({ config, onConfigChange, onMatchChange }: AdminPanelProps) {
  const [authed, setAuthed] = useState(false);
  const [pw, setPw] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [loginErr, setLoginErr] = useState('');
  const [tab, setTab] = useState<Tab>('matches');

  const login = async () => {
    setLoginErr('');
    try {
      const res = await fetch(`${EDGE_URL}/admin-api`, {
        method: 'POST',
        headers: edgeHeaders(),
        body: JSON.stringify({ action: 'verify', admin_password: pw }),
      });
      if (res.ok) {
        setAuthed(true);
        sessionStorage.setItem('zr_admin', pw);
      } else {
        setLoginErr('Wrong password');
      }
    } catch {
      setLoginErr('Connection error');
    }
  };

  useEffect(() => {
    const saved = sessionStorage.getItem('zr_admin');
    if (saved) {
      setPw(saved);
      setAuthed(true);
    }
  }, []);

  if (!authed) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center px-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="glass rounded-2xl p-6 w-full max-w-sm"
        >
          <div className="w-14 h-14 rounded-2xl bg-neon-green/10 border border-neon-green/40 flex items-center justify-center mx-auto mb-4">
            <Lock className="w-7 h-7 text-neon-green" />
          </div>
          <h2 className="font-display font-bold text-xl text-white text-center mb-1">Admin Access</h2>
          <p className="text-sm text-white/50 text-center mb-5">Enter your admin password</p>
          <div className="relative">
            <input
              type={showPw ? 'text' : 'password'}
              value={pw}
              onChange={(e) => setPw(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && login()}
              className="w-full bg-black/30 rounded-xl px-3 py-3 pr-10 text-white border border-white/10 focus:border-neon-green/50 outline-none"
              placeholder="Password"
            />
            <button onClick={() => setShowPw(!showPw)} className="absolute right-3 top-1/2 -translate-y-1/2 text-white/40">
              {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
          {loginErr && <p className="text-neon-red text-sm mt-2 font-semibold">{loginErr}</p>}
          <button onClick={login} className="neon-btn w-full py-3 rounded-xl font-display mt-4">Login</button>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="font-display font-bold text-xl text-white">Admin Panel</h2>
        <button
          onClick={() => { setAuthed(false); sessionStorage.removeItem('zr_admin'); }}
          className="text-white/50 hover:text-neon-red flex items-center gap-1 text-sm"
        >
          <LogOut className="w-4 h-4" /> Logout
        </button>
      </div>

      <div className="flex gap-1 overflow-x-auto no-scrollbar">
        {([
          { id: 'matches', label: 'Matches', icon: Trophy },
          { id: 'approvals', label: 'Approvals', icon: CheckCircle },
          { id: 'broadcast', label: 'Broadcast', icon: Megaphone },
          { id: 'config', label: 'Config', icon: Settings },
        ] as { id: Tab; label: string; icon: any }[]).map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`px-3 py-2 rounded-lg text-sm font-semibold whitespace-nowrap flex items-center gap-1.5 ${
                active ? 'bg-neon-green/10 text-neon-green border border-neon-green/40' : 'text-white/50 border border-white/10'
              }`}
            >
              <Icon className="w-4 h-4" /> {t.label}
            </button>
          );
        })}
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={tab}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
        >
          {tab === 'matches' && <MatchManager adminPw={pw} onChanged={onMatchChange} />}
          {tab === 'approvals' && <ApprovalTerminal adminPw={pw} />}
          {tab === 'broadcast' && <BroadcastTerminal adminPw={pw} />}
          {tab === 'config' && <ConfigEditor config={config} adminPw={pw} onChanged={onConfigChange} />}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

function MatchManager({ adminPw, onChanged }: { adminPw: string; onChanged: () => void }) {
  const [form, setForm] = useState({
    match_id: '', title: '', status: 'UPCOMING', type: 'FREE',
    entry_fee: 0, winner_prize: '', prize_type: 'WINNER_ONLY',
    match_time: '', duration_minutes: 60, room_id: '', room_password: '',
  });
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');

  const submit = async () => {
    if (!form.match_id || !form.match_time) { setMsg('Match ID and time are required'); return; }
    setSaving(true);
    setMsg('');
    try {
      const res = await fetch(`${EDGE_URL}/admin-api`, {
        method: 'POST',
        headers: edgeHeaders(),
        body: JSON.stringify({ action: 'create_match', admin_password: adminPw, match: form }),
      });
      const data = await res.json();
      if (res.ok) {
        setMsg('Match created!');
        setForm({ ...form, match_id: '', title: '', room_id: '', room_password: '' });
        onChanged();
      } else {
        setMsg(data.error || 'Failed');
      }
    } catch { setMsg('Connection error'); }
    setSaving(false);
  };

  return (
    <div className="glass rounded-2xl p-4 space-y-3">
      <h3 className="font-display font-bold text-white flex items-center gap-2"><Plus className="w-4 h-4 text-neon-green" /> Create Match</h3>
      <div className="grid grid-cols-2 gap-3">
        <Input label="Match ID" value={form.match_id} onChange={(v) => setForm({ ...form, match_id: v })} />
        <Input label="Title" value={form.title} onChange={(v) => setForm({ ...form, title: v })} />
        <Select label="Status" value={form.status} options={['UPCOMING', 'LIVE', 'COMPLETED']} onChange={(v) => setForm({ ...form, status: v })} />
        <Select label="Type" value={form.type} options={['FREE', 'PAID']} onChange={(v) => setForm({ ...form, type: v })} />
        <Input label="Entry Fee ₹" type="number" value={String(form.entry_fee)} onChange={(v) => setForm({ ...form, entry_fee: Number(v) })} />
        <Input label="Winner Prize" value={form.winner_prize} onChange={(v) => setForm({ ...form, winner_prize: v })} />
        <Select label="Prize Type" value={form.prize_type} options={['WINNER_ONLY', 'PER_KILL']} onChange={(v) => setForm({ ...form, prize_type: v })} />
        <Input label="Duration (min)" type="number" value={String(form.duration_minutes)} onChange={(v) => setForm({ ...form, duration_minutes: Number(v) })} />
        <Input label="Match Time" type="datetime-local" value={form.match_time} onChange={(v) => setForm({ ...form, match_time: v })} />
        <Input label="Room ID" value={form.room_id} onChange={(v) => setForm({ ...form, room_id: v })} />
        <Input label="Room Password" value={form.room_password} onChange={(v) => setForm({ ...form, room_password: v })} />
      </div>
      {msg && <p className={`text-sm font-semibold ${msg.includes('created') ? 'text-neon-green' : 'text-neon-red'}`}>{msg}</p>}
      <button onClick={submit} disabled={saving} className="neon-btn w-full py-3 rounded-xl font-display">
        {saving ? 'Creating...' : 'Create Match'}
      </button>
    </div>
  );
}

function ApprovalTerminal({ adminPw }: { adminPw: string }) {
  const [pending, setPending] = useState<PendingReg[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${EDGE_URL}/admin-api`, {
        method: 'POST',
        headers: edgeHeaders(),
        body: JSON.stringify({ action: 'list_pending', admin_password: adminPw }),
      });
      const data = await res.json();
      if (res.ok) setPending(data.registrations || []);
    } catch { /* ignore */ }
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const act = async (id: string, status: 'APPROVED' | 'REJECTED') => {
    try {
      await fetch(`${EDGE_URL}/admin-api`, {
        method: 'POST',
        headers: edgeHeaders(),
        body: JSON.stringify({ action: status === 'APPROVED' ? 'approve' : 'reject', admin_password: adminPw, registration_id: id }),
      });
      load();
    } catch { /* ignore */ }
  };

  if (loading) return <div className="glass rounded-2xl p-6 text-center text-white/50">Loading pending registrations...</div>;

  if (pending.length === 0) {
    return (
      <div className="glass rounded-2xl p-6 text-center">
        <CheckCircle className="w-10 h-10 text-neon-green/50 mx-auto mb-2" />
        <p className="text-white/50">No pending registrations</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {pending.map((reg) => (
        <div key={reg.id} className="glass rounded-xl p-3 flex gap-3">
          {reg.payment_image_link && (
            <img src={reg.payment_image_link} alt="payment" className="w-16 h-16 rounded-lg object-cover shrink-0" />
          )}
          <div className="flex-1 min-w-0">
            <p className="font-bold text-white truncate">{reg.player_name}</p>
            <p className="text-xs text-white/50">UID: {reg.ff_uid} · {reg.matches?.title || reg.match_id}</p>
            {reg.whatsapp && <p className="text-xs text-white/40">WhatsApp: {reg.whatsapp}</p>}
          </div>
          <div className="flex flex-col gap-1.5 shrink-0">
            <button onClick={() => act(reg.id, 'APPROVED')} className="px-3 py-1.5 rounded-lg bg-neon-green/15 text-neon-green text-xs font-bold border border-neon-green/40 flex items-center gap-1">
              <CheckCircle className="w-3 h-3" /> Approve
            </button>
            <button onClick={() => act(reg.id, 'REJECTED')} className="px-3 py-1.5 rounded-lg bg-neon-red/15 text-neon-red text-xs font-bold border border-neon-red/40 flex items-center gap-1">
              <XCircle className="w-3 h-3" /> Reject
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}

function BroadcastTerminal({ adminPw }: { adminPw: string }) {
  const [message, setMessage] = useState('');
  const [duration, setDuration] = useState(10);
  const [sending, setSending] = useState(false);
  const [msg, setMsg] = useState('');

  const send = async () => {
    if (!message.trim()) return;
    setSending(true);
    setMsg('');
    try {
      const res = await fetch(`${EDGE_URL}/admin-api`, {
        method: 'POST',
        headers: edgeHeaders(),
        body: JSON.stringify({ action: 'send_broadcast', admin_password: adminPw, broadcast: { message, duration_seconds: duration } }),
      });
      if (res.ok) {
        setMsg('Broadcast sent to all users!');
        setMessage('');
      } else {
        setMsg('Failed to send');
      }
    } catch { setMsg('Connection error'); }
    setSending(false);
  };

  return (
    <div className="glass rounded-2xl p-4 space-y-3">
      <h3 className="font-display font-bold text-white flex items-center gap-2"><Megaphone className="w-4 h-4 text-neon-amber" /> Broadcast Message</h3>
      <textarea
        value={message}
        onChange={(e) => setMessage(e.target.value)}
        rows={3}
        className="w-full bg-black/30 rounded-xl px-3 py-2.5 text-white border border-white/10 focus:border-neon-amber/50 outline-none resize-none"
        placeholder="Enter your message (Hindi supported)..."
      />
      <div className="flex items-center gap-3">
        <label className="text-sm text-white/60">Duration:</label>
        <input
          type="number"
          value={duration}
          onChange={(e) => setDuration(Number(e.target.value))}
          className="w-20 bg-black/30 rounded-lg px-2 py-1.5 text-white border border-white/10 outline-none"
        />
        <span className="text-sm text-white/40">seconds</span>
      </div>
      {msg && <p className={`text-sm font-semibold ${msg.includes('sent') ? 'text-neon-green' : 'text-neon-red'}`}>{msg}</p>}
      <button onClick={send} disabled={sending} className="neon-btn w-full py-3 rounded-xl font-display flex items-center justify-center gap-2">
        <Send className="w-4 h-4" /> {sending ? 'Sending...' : 'Broadcast to All'}
      </button>
    </div>
  );
}

function ConfigEditor({ config, adminPw, onChanged }: { config: AppConfig; adminPw: string; onChanged: () => void }) {
  const [form, setForm] = useState<AppConfig>(config);
  const [secrets, setSecrets] = useState({ admin_password: '', telegram_bot_token: '', telegram_chat_id: '' });
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');

  const updateSocial = (key: keyof SocialLinks, value: string) => {
    setForm({ ...form, social_links: { ...form.social_links, [key]: value } });
  };

  const save = async () => {
    setSaving(true);
    setMsg('');
    try {
      const [cfgRes, secRes] = await Promise.all([
        fetch(`${EDGE_URL}/admin-api`, {
          method: 'POST',
          headers: edgeHeaders(),
          body: JSON.stringify({ action: 'update_config', admin_password: adminPw, config: form }),
        }),
        secrets.admin_password || secrets.telegram_bot_token || secrets.telegram_chat_id
          ? fetch(`${EDGE_URL}/admin-api`, {
              method: 'POST',
              headers: edgeHeaders(),
              body: JSON.stringify({ action: 'update_secrets', admin_password: adminPw, secrets }),
            })
          : Promise.resolve({ ok: true } as Response),
      ]);
      if (cfgRes.ok && secRes.ok) {
        setMsg('Settings saved!');
        onChanged();
      } else {
        setMsg('Failed to save');
      }
    } catch { setMsg('Connection error'); }
    setSaving(false);
  };

  return (
    <div className="space-y-4">
      <div className="glass rounded-2xl p-4 space-y-3">
        <h3 className="font-display font-bold text-white flex items-center gap-2"><Settings className="w-4 h-4 text-neon-green" /> Branding</h3>
        <Input label="App Name" value={form.app_name} onChange={(v) => setForm({ ...form, app_name: v })} />
        <Input label="Logo URL" value={form.logo_url} onChange={(v) => setForm({ ...form, logo_url: v })} placeholder="[UPLOAD YOUR Z LOGO HERE]" />
        <Input label="BharatPe QR URL" value={form.qr_url} onChange={(v) => setForm({ ...form, qr_url: v })} placeholder="[UPLOAD YOUR BHARATPE QR HERE]" />
        <Input label="UPI ID" value={form.upi_id} onChange={(v) => setForm({ ...form, upi_id: v })} />
        <Input label="Merchant Name" value={form.merchant_name} onChange={(v) => setForm({ ...form, merchant_name: v })} />
        <Input label="Google Sheet Webhook URL" value={form.sheet_webhook_url} onChange={(v) => setForm({ ...form, sheet_webhook_url: v })} />
      </div>

      <div className="glass rounded-2xl p-4 space-y-3">
        <h3 className="font-display font-bold text-white flex items-center gap-2"><LinkIcon className="w-4 h-4 text-neon-green" /> Social Links</h3>
        <Input label="WhatsApp" value={form.social_links?.whatsapp || ''} onChange={(v) => updateSocial('whatsapp', v)} />
        <Input label="Telegram Channel" value={form.social_links?.telegram || ''} onChange={(v) => updateSocial('telegram', v)} />
        <Input label="YouTube" value={form.social_links?.youtube || ''} onChange={(v) => updateSocial('youtube', v)} />
        <Input label="Facebook" value={form.social_links?.facebook || ''} onChange={(v) => updateSocial('facebook', v)} />
        <Input label="Instagram" value={form.social_links?.instagram || ''} onChange={(v) => updateSocial('instagram', v)} />
      </div>

      <div className="glass rounded-2xl p-4 space-y-3">
        <h3 className="font-display font-bold text-white flex items-center gap-2"><Lock className="w-4 h-4 text-neon-red" /> Security & Integrations</h3>
        <Input label="New Admin Password" value={secrets.admin_password} onChange={(v) => setSecrets({ ...secrets, admin_password: v })} placeholder="Leave blank to keep" />
        <Input label="Telegram Bot Token" value={secrets.telegram_bot_token} onChange={(v) => setSecrets({ ...secrets, telegram_bot_token: v })} />
        <Input label="Telegram Chat ID" value={secrets.telegram_chat_id} onChange={(v) => setSecrets({ ...secrets, telegram_chat_id: v })} />
      </div>

      {msg && <p className={`text-sm font-semibold ${msg.includes('saved') ? 'text-neon-green' : 'text-neon-red'}`}>{msg}</p>}
      <button onClick={save} disabled={saving} className="neon-btn w-full py-3 rounded-xl font-display">
        {saving ? 'Saving...' : 'Save All Settings'}
      </button>
    </div>
  );
}

function Input({ label, value, onChange, type, placeholder }: { label: string; value: string; onChange: (v: string) => void; type?: string; placeholder?: string }) {
  return (
    <div>
      <label className="text-xs font-semibold text-white/60 mb-1 block">{label}</label>
      <input
        type={type || 'text'}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full bg-black/30 rounded-xl px-3 py-2.5 text-white border border-white/10 focus:border-neon-green/50 outline-none text-sm"
      />
    </div>
  );
}

function Select({ label, value, options, onChange }: { label: string; value: string; options: string[]; onChange: (v: string) => void }) {
  return (
    <div>
      <label className="text-xs font-semibold text-white/60 mb-1 block">{label}</label>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full bg-black/30 rounded-xl px-3 py-2.5 text-white border border-white/10 focus:border-neon-green/50 outline-none text-sm"
      >
        {options.map((o) => <option key={o} value={o} className="bg-cosmic-start">{o}</option>)}
      </select>
    </div>
  );
}
