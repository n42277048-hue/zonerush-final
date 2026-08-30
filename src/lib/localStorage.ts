import type { ApprovalStatus } from './types';

const REG_KEY = 'zonerush_registrations';

export interface LocalRegistration {
  match_id: string;
  player_name: string;
  ff_uid: string;
  whatsapp: string;
  approval_status: ApprovalStatus;
  created_at: string;
}

export function getLocalRegistrations(): LocalRegistration[] {
  try {
    const raw = localStorage.getItem(REG_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function addLocalRegistration(reg: LocalRegistration) {
  const all = getLocalRegistrations();
  all.push(reg);
  localStorage.setItem(REG_KEY, JSON.stringify(all));
}

export function updateLocalStatus(match_id: string, ff_uid: string, status: ApprovalStatus) {
  const all = getLocalRegistrations();
  const idx = all.findIndex((r) => r.match_id === match_id && r.ff_uid === ff_uid);
  if (idx >= 0) {
    all[idx].approval_status = status;
    localStorage.setItem(REG_KEY, JSON.stringify(all));
  }
}

export function getLocalStatus(match_id: string, ff_uid: string): ApprovalStatus | null {
  const all = getLocalRegistrations();
  const found = all.find((r) => r.match_id === match_id && r.ff_uid === ff_uid);
  return found ? found.approval_status : null;
}
