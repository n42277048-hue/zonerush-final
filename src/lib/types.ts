export type MatchStatus = 'LIVE' | 'UPCOMING' | 'COMPLETED';
export type MatchType = 'PAID' | 'FREE';
export type PrizeType = 'PER_KILL' | 'WINNER_ONLY';
export type ApprovalStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface Match {
  id: string;
  match_id: string;
  title: string;
  status: MatchStatus;
  type: MatchType;
  entry_fee: number;
  winner_prize: string;
  prize_type: PrizeType;
  match_time: string;
  duration_minutes: number;
  winner_name: string;
  prize_given: string;
  entry_type: string;
  created_at: string;
}

export interface Registration {
  id: string;
  match_id: string;
  player_name: string;
  ff_uid: string;
  whatsapp: string;
  payment_image_link: string;
  approval_status: ApprovalStatus;
  created_at: string;
}

export interface LeaderboardEntry {
  id: string;
  player_name: string;
  total_wins: number;
  total_earnings: number;
  rank_badge: string;
}

export interface Broadcast {
  id: string;
  message: string;
  duration_seconds: number;
  active: boolean;
  created_at: string;
}

export interface SocialLinks {
  whatsapp?: string;
  telegram?: string;
  youtube?: string;
  facebook?: string;
  instagram?: string;
}

export interface AppConfig {
  app_name: string;
  logo_url: string;
  qr_url: string;
  upi_id: string;
  merchant_name: string;
  social_links: SocialLinks;
  sheet_webhook_url: string;
}

export interface RoomCredential {
  room_id: string;
  room_password: string;
}
