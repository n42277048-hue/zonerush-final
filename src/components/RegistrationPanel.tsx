import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Download, Upload, CheckCircle, Clock, ShieldAlert } from 'lucide-react';
import type { Match, AppConfig, ApprovalStatus } from '@/lib/types';
import { supabase, EDGE_URL, edgeHeaders } from '@/lib/supabase';
import { addLocalRegistration, getLocalStatus } from '@/lib/localStorage';

interface RegistrationPanelProps {
  match: Match;
  config: AppConfig;
  onClose: () => void;
}

export function RegistrationPanel({ match, config, onClose }: RegistrationPanelProps) {
  const [playerName, setPlayerName] = useState('');
  const [ffUid, setFfUid] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [paymentImage, setPaymentImage] = useState<string>('');
  const [status, setStatus] = useState<ApprovalStatus | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const isPaid = match.type === 'PAID';
  const showQR = !!config.qr_url;
  const showUpi = !!config.upi_id;
  const hasPaymentMethod = showQR || showUpi;

  const handleSubmit = async () => {
    setError('');
    if (!playerName.trim() || !ffUid.trim()) {
      setError('Player Name and Free Fire UID are required');
      return;
    }
    if (isPaid && !paymentImage) {
      setError('Payment screenshot is required');
      return;
    }

    setSubmitting(true);
    const regStatus: ApprovalStatus = isPaid ? 'PENDING' : 'APPROVED';

    const { error: insertError } = await supabase.from('registrations').insert({
      match_id: match.match_id,
      player_name: playerName.trim(),
      ff_uid: ffUid.trim(),
      whatsapp: whatsapp.trim(),
      payment_image_link: paymentImage,
      approval_status: regStatus,
    });

    if (insertError) {
      setError('Failed to submit. Please try again.');
      setSubmitting(false);
      return;
    }

    addLocalRegistration({
      match_id: match.match_id,
      player_name: playerName.trim(),
      ff_uid: ffUid.trim(),
      whatsapp: whatsapp.trim(),
      approval_status: regStatus,
      created_at: new Date().toISOString(),
    });

    setStatus(regStatus);
    setSubmitting(false);
  };

  const downloadQR = () => {
    if (!config.qr_url) return;
    const a = document.createElement('a');
    a.href = config.qr_url;
    a.download = 'bharatpe-qr.png';
    a.target = '_blank';
    a.click();
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setPaymentImage(reader.result as string);
    reader.readAsDataURL(file);
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex justify-end"
      >
        <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
        <motion.div
          initial={{ x: '100%' }}
          animate={{ x: 0 }}
          exit={{ x: '100%' }}
          transition={{ type: 'spring', damping: 28, stiffness: 280 }}
          className="relative w-full max-w-md h-full glass overflow-y-auto no-scrollbar p-5"
        >
          <button onClick={onClose} className="absolute top-4 right-4 w-9 h-9 rounded-full bg-white/10 flex items-center justify-center text-white/60 hover:text-white">
            <X className="w-5 h-5" />
          </button>

          <h2 className="font-display font-bold text-xl text-white mb-1 pr-8">{isPaid ? 'Apply for Match' : 'Join Match'}</h2>
          <p className="text-sm text-white/50 mb-5">{match.title}</p>

          {status ? (
            <StatusDisplay status={status} isPaid={isPaid} />
          ) : (
            <>
              {isPaid && (
                <div className="mb-5">
                  {hasPaymentMethod ? (
                    <>
                      <div className="bg-black/20 rounded-xl p-3 mb-3">
                        <p className="text-xs text-white/50 mb-1">Merchant</p>
                        <p className="font-bold text-white">{config.merchant_name || 'MR NAND KISHOR'}</p>
                        <p className="text-xs text-white/50 mt-1">Amount</p>
                        <p className="font-bold text-neon-green text-lg">₹{match.entry_fee}</p>
                      </div>

                      {showQR && (
                        <div className="text-center mb-3">
                          <div className="inline-block bg-white rounded-xl p-3">
                            <img src={config.qr_url} alt="BharatPe QR" className="w-44 h-44 object-contain" />
                          </div>
                          <button onClick={downloadQR} className="mt-2 text-sm text-neon-green flex items-center gap-1.5 mx-auto font-semibold">
                            <Download className="w-4 h-4" /> Download QR
                          </button>
                        </div>
                      )}

                      {showUpi && (
                        <div className="bg-black/20 rounded-xl p-3 mb-3">
                          <p className="text-xs text-white/50 mb-1">UPI ID</p>
                          <p className="font-mono font-bold text-neon-green text-sm break-all">{config.upi_id}</p>
                        </div>
                      )}
                    </>
                  ) : (
                    <div className="glass-red rounded-xl p-4 text-center mb-3">
                      <ShieldAlert className="w-6 h-6 text-neon-amber mx-auto mb-1" />
                      <p className="text-sm text-white/70">Admin hasn't configured payment yet. Please contact admin.</p>
                    </div>
                  )}
                </div>
              )}

              <div className="space-y-3">
                <Field label="Player Name" required>
                  <input
                    value={playerName}
                    onChange={(e) => setPlayerName(e.target.value)}
                    className="w-full bg-black/30 rounded-xl px-3 py-2.5 text-white border border-white/10 focus:border-neon-green/50 outline-none"
                    placeholder="Your in-game name"
                  />
                </Field>
                <Field label="Free Fire UID" required>
                  <input
                    value={ffUid}
                    onChange={(e) => setFfUid(e.target.value)}
                    className="w-full bg-black/30 rounded-xl px-3 py-2.5 text-white border border-white/10 focus:border-neon-green/50 outline-none"
                    placeholder="Your FF UID"
                  />
                </Field>
                {!isPaid || true ? (
                  <Field label="WhatsApp Number" optional>
                    <input
                      value={whatsapp}
                      onChange={(e) => setWhatsapp(e.target.value)}
                      className="w-full bg-black/30 rounded-xl px-3 py-2.5 text-white border border-white/10 focus:border-neon-green/50 outline-none"
                      placeholder="10-digit number"
                    />
                  </Field>
                ) : null}

                {isPaid && (
                  <Field label="Payment Screenshot" required>
                    <label className="block w-full cursor-pointer">
                      <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
                      <div className="bg-black/30 rounded-xl px-3 py-3 border border-white/10 hover:border-neon-green/50 flex items-center gap-2 text-white/60">
                        <Upload className="w-4 h-4" />
                        <span className="text-sm">{paymentImage ? 'Screenshot uploaded' : 'Upload screenshot'}</span>
                      </div>
                      {paymentImage && (
                        <img src={paymentImage} alt="preview" className="mt-2 rounded-lg max-h-32 object-contain" />
                      )}
                    </label>
                  </Field>
                )}
              </div>

              {error && <p className="text-neon-red text-sm mt-3 font-semibold">{error}</p>}

              <button
                onClick={handleSubmit}
                disabled={submitting}
                className="neon-btn w-full py-3 rounded-xl font-display mt-4"
              >
                {submitting ? 'Sending...' : isPaid ? 'Send Application' : 'Join Now'}
              </button>
            </>
          )}
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

function Field({ label, required, optional, children }: { label: string; required?: boolean; optional?: boolean; children: React.ReactNode }) {
  return (
    <div>
      <label className="text-xs font-semibold text-white/60 mb-1 block">
        {label}
        {required && <span className="text-neon-red ml-1">*</span>}
        {optional && <span className="text-white/30 ml-1">(optional)</span>}
      </label>
      {children}
    </div>
  );
}

function StatusDisplay({ status, isPaid }: { status: ApprovalStatus; isPaid: boolean }) {
  if (status === 'APPROVED' && !isPaid) {
    return (
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="glass rounded-2xl p-6 text-center"
      >
        <CheckCircle className="w-14 h-14 text-neon-green mx-auto mb-3 animate-pulse-slow" />
        <p className="font-display font-bold text-lg text-neon-green text-glow-green">SLOT CONFIRMED</p>
        <p className="text-sm text-white/70 mt-1">Successful join! See you in the match.</p>
      </motion.div>
    );
  }
  return (
    <motion.div
      initial={{ scale: 0.9, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      className="glass rounded-2xl p-6 text-center"
    >
      <Clock className="w-14 h-14 text-neon-amber mx-auto mb-3 animate-pulse-slow" />
      <p className="font-display font-bold text-lg text-neon-amber text-glow-amber animate-pulse-slow">STATUS: PENDING</p>
      <p className="text-sm text-white/70 mt-1">Waiting for Admin Verification</p>
    </motion.div>
  );
}

export function RoomReveal({ match, ffUid, approved }: { match: Match; ffUid: string; approved: boolean }) {
  const [room, setRoom] = useState<{ room_id: string; room_password: string } | null>(null);
  const [loading, setLoading] = useState(false);
  const [denied, setDenied] = useState(false);

  const reveal = async () => {
    setLoading(true);
    setDenied(false);
    try {
      const res = await fetch(`${EDGE_URL}/admin-api`, {
        method: 'POST',
        headers: edgeHeaders(),
        body: JSON.stringify({ action: 'reveal_room', match_id: match.match_id, ff_uid: ffUid }),
      });
      const data = await res.json();
      if (res.ok && data.room) {
        setRoom(data.room);
      } else {
        setDenied(true);
      }
    } catch {
      setDenied(true);
    }
    setLoading(false);
  };

  if (!approved) {
    return (
      <div className="glass-red rounded-xl p-4 text-center">
        <p className="font-display font-bold text-neon-red animate-glitch">ACCESS DENIED</p>
        <p className="text-xs text-white/50 mt-1">Only approved players can view room credentials</p>
      </div>
    );
  }

  if (denied) {
    return (
      <div className="glass-red rounded-xl p-4 text-center">
        <p className="font-display font-bold text-neon-red animate-glitch">ACCESS DENIED</p>
        <p className="text-xs text-white/50 mt-1">Your registration is not approved for this match</p>
      </div>
    );
  }

  if (room) {
    return (
      <div className="glass rounded-xl p-4">
        <p className="text-xs text-white/50 mb-1">Room ID</p>
        <p className="font-mono font-bold text-neon-green text-lg mb-3">{room.room_id}</p>
        <p className="text-xs text-white/50 mb-1">Password</p>
        <p className="font-mono font-bold text-neon-green text-lg">{room.room_password}</p>
      </div>
    );
  }

  return (
    <button onClick={reveal} disabled={loading} className="neon-btn w-full py-2.5 rounded-xl font-display text-sm">
      {loading ? 'Checking...' : 'Reveal Room Credentials'}
    </button>
  );
}
