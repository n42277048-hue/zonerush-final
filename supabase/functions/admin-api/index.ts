import { createClient } from 'npm:@supabase/supabase-js@2.57.4';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Client-Info, Apikey',
};

if (Deno.env.get('DENO_REGION')) {
  // warm
}

const url = Deno.env.get('SUPABASE_URL')!;
const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const supabase = createClient(url, serviceKey);

interface AdminRequest {
  action: string;
  admin_password?: string;
  match?: Record<string, any>;
  match_id?: string;
  registration_id?: string;
  status?: string;
  config?: Record<string, any>;
  secrets?: Record<string, any>;
  broadcast?: Record<string, any>;
  ff_uid?: string;
  match_ids?: string[];
}

async function verifyPassword(pw: string): Promise<boolean> {
  const { data } = await supabase.from('admin_secrets').select('admin_password').eq('id', 1).maybeSingle();
  return data?.admin_password === pw;
}

async function sendTelegram(message: string): Promise<void> {
  const { data } = await supabase.from('admin_secrets').select('telegram_bot_token, telegram_chat_id').eq('id', 1).maybeSingle();
  if (!data?.telegram_bot_token || !data?.telegram_chat_id) return;
  try {
    await fetch(`https://api.telegram.org/bot${data.telegram_bot_token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: data.telegram_chat_id, text: message, parse_mode: 'HTML' }),
    });
  } catch { /* best-effort */ }
}

async function forwardToSocials(message: string): Promise<void> {
  const { data: cfg } = await supabase.from('app_config').select('social_links').eq('id', 1).maybeSingle();
  if (!cfg?.social_links) return;
  const links = cfg.social_links as Record<string, string>;
  // Telegram channel forward
  if (links.telegram) {
    try {
      const { data: sec } = await supabase.from('admin_secrets').select('telegram_bot_token, telegram_chat_id').eq('id', 1).maybeSingle();
      if (sec?.telegram_bot_token) {
        await fetch(`https://api.telegram.org/bot${sec.telegram_bot_token}/sendMessage`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ chat_id: sec.telegram_chat_id, text: message, parse_mode: 'HTML' }),
        });
      }
    } catch { /* best-effort */ }
  }
}

async function pushToSheet(payload: Record<string, any>, sheet: string): Promise<void> {
  const { data: cfg } = await supabase.from('app_config').select('sheet_webhook_url').eq('id', 1).maybeSingle();
  if (!cfg?.sheet_webhook_url) return;
  try {
    await fetch(cfg.sheet_webhook_url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...payload, sheet }),
    });
  } catch { /* best-effort */ }
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const body: AdminRequest = await req.json();
    const { action, admin_password } = body;

    // Verify admin password for all admin actions
    if (!admin_password || !(await verifyPassword(admin_password))) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    switch (action) {
      case 'verify': {
        return new Response(JSON.stringify({ ok: true }), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      case 'create_match': {
        const m = body.match!;
        const { data, error } = await supabase.from('matches').insert({
          match_id: m.match_id,
          title: m.title || `${m.match_id}`,
          status: m.status || 'UPCOMING',
          type: m.type,
          entry_fee: m.entry_fee || 0,
          winner_prize: m.winner_prize || '',
          prize_type: m.prize_type || 'WINNER_ONLY',
          match_time: m.match_time,
          duration_minutes: m.duration_minutes || 60,
        }).select().single();
        if (error) throw error;
        // Save credentials
        if (m.room_id || m.room_password) {
          await supabase.from('match_credentials').upsert({
            match_id: m.match_id,
            room_id: m.room_id || '',
            room_password: m.room_password || '',
          });
        }
        if ((m.status || 'UPCOMING') === 'LIVE') {
          await sendTelegram(`🔴 <b>LIVE Match Started!</b>\n${data.title}\nJoin now on ZoneRush!`);
        }
        return new Response(JSON.stringify({ ok: true, match: data }), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      case 'update_match': {
        const m = body.match!;
        const { error } = await supabase.from('matches').update({
          title: m.title,
          status: m.status,
          type: m.type,
          entry_fee: m.entry_fee,
          winner_prize: m.winner_prize,
          prize_type: m.prize_type,
          match_time: m.match_time,
          duration_minutes: m.duration_minutes,
          winner_name: m.winner_name,
          prize_given: m.prize_given,
          entry_type: m.entry_type,
        }).eq('match_id', m.match_id);
        if (error) throw error;
        if (m.room_id !== undefined || m.room_password !== undefined) {
          await supabase.from('match_credentials').upsert({
            match_id: m.match_id,
            room_id: m.room_id || '',
            room_password: m.room_password || '',
          });
        }
        return new Response(JSON.stringify({ ok: true }), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      case 'delete_match': {
        const { error } = await supabase.from('matches').delete().eq('match_id', body.match_id!);
        if (error) throw error;
        return new Response(JSON.stringify({ ok: true }), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      case 'list_pending': {
        const { data, error } = await supabase
          .from('registrations')
          .select('*, matches!inner(match_id, title)')
          .eq('approval_status', 'PENDING')
          .order('created_at', { ascending: false });
        if (error) throw error;
        return new Response(JSON.stringify({ registrations: data }), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      case 'approve': {
        const { error } = await supabase.from('registrations')
          .update({ approval_status: 'APPROVED' }).eq('id', body.registration_id!);
        if (error) throw error;
        // Notify winner via Telegram
        await sendTelegram(`✅ <b>Registration Approved!</b>\nYour registration has been approved. Room credentials will be revealed 5 minutes before match time.`);
        return new Response(JSON.stringify({ ok: true }), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      case 'reject': {
        const { error } = await supabase.from('registrations')
          .update({ approval_status: 'REJECTED' }).eq('id', body.registration_id!);
        if (error) throw error;
        return new Response(JSON.stringify({ ok: true }), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      case 'reveal_room': {
        // Check if the ff_uid has an APPROVED registration for this match
        const { data: reg } = await supabase
          .from('registrations')
          .select('approval_status')
          .eq('match_id', body.match_id!)
          .eq('ff_uid', body.ff_uid!)
          .eq('approval_status', 'APPROVED')
          .maybeSingle();
        if (!reg) {
          return new Response(JSON.stringify({ error: 'ACCESS DENIED' }), {
            status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          });
        }
        const { data: cred } = await supabase
          .from('match_credentials')
          .select('room_id, room_password')
          .eq('match_id', body.match_id!)
          .maybeSingle();
        return new Response(JSON.stringify({ room: cred || null }), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      case 'update_config': {
        const c = body.config!;
        const { error } = await supabase.from('app_config').update({
          app_name: c.app_name,
          logo_url: c.logo_url,
          qr_url: c.qr_url,
          upi_id: c.upi_id,
          merchant_name: c.merchant_name,
          social_links: c.social_links,
          sheet_webhook_url: c.sheet_webhook_url,
        }).eq('id', 1);
        if (error) throw error;
        return new Response(JSON.stringify({ ok: true }), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      case 'update_secrets': {
        const s = body.secrets!;
        const update: Record<string, any> = {};
        if (s.admin_password !== undefined) update.admin_password = s.admin_password;
        if (s.telegram_bot_token !== undefined) update.telegram_bot_token = s.telegram_bot_token;
        if (s.telegram_chat_id !== undefined) update.telegram_chat_id = s.telegram_chat_id;
        if (Object.keys(update).length > 0) {
          const { error } = await supabase.from('admin_secrets').update(update).eq('id', 1);
          if (error) throw error;
        }
        return new Response(JSON.stringify({ ok: true }), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      case 'send_broadcast': {
        const b = body.broadcast!;
        const { data, error } = await supabase.from('broadcasts').insert({
          message: b.message,
          duration_seconds: b.duration_seconds || 10,
          active: true,
        }).select().single();
        if (error) throw error;
        await forwardToSocials(b.message);
        return new Response(JSON.stringify({ ok: true, broadcast: data }), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      case 'list_registrations': {
        const { data, error } = await supabase
          .from('registrations')
          .select('*, matches!inner(match_id, title)')
          .order('created_at', { ascending: false });
        if (error) throw error;
        return new Response(JSON.stringify({ registrations: data }), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      case 'update_leaderboard': {
        const entries = body.match_ids; // not used; placeholder
        return new Response(JSON.stringify({ ok: true }), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      default:
        return new Response(JSON.stringify({ error: 'Unknown action' }), {
          status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
    }
  } catch (err) {
    return new Response(JSON.stringify({ error: (err as Error).message }), {
      status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
