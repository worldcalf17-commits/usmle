export type PlayerId = 'A' | 'B';
export type Role = PlayerId | 'VIEWER';

export interface Reservation {
  id: string;
  playerId: PlayerId;
  /** JST日付 YYYY-MM-DD */
  dateKey: string;
  /** 予約枠開始 JST epoch ms */
  startMs: number;
  /** 予約枠終了 JST epoch ms（start + 120分 固定） */
  endMs: number;
  /** 15分未利用で自動キャンセルされた場合 true */
  autoCancelled?: boolean;
  /** 予約者自身がキャンセルした場合 true */
  manuallyCancelled?: boolean;
  createdAtMs: number;
}

export interface StudyRecord {
  id: string;
  playerId: PlayerId;
  /** 開始 JST epoch ms */
  startMs: number;
  /** 終了 JST epoch ms */
  endMs: number;
  /** 解いた問題数（0以上の整数） */
  problemCount: number;
  /** 学習メモ（自由記述） */
  memo: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface Reaction {
  id: string;
  /** 誰がリアクションしたか */
  fromPlayerId: PlayerId;
  /** どの記録に対してか */
  recordId: string;
  stamp: string | null;
  comment: string;
  createdAtMs: number;
}

export type NotificationKind =
  | 'partner_start'
  | 'partner_end'
  | 'reservation_1h_before'
  | 'reservation_2h_force_end'
  | 'no_resv_90min_check'
  | 'reservation_15min_released';

export interface Settings {
  nameA: string;
  nameB: string;
  /** 辛口度 1〜5 */
  spiceLevel: number;
  toneInstruction: string;
  openaiApiKey: string;
  soundOn: boolean;
  notificationOn: boolean;
  /** 週の予約解禁を実施済みか（日曜0:00シミュレーションで使用） */
  weekUnlockSunDone: boolean;
}

export interface WeekReviewData {
  totalProblems: number;
  totalMinutes: number;
  prevProblems: number;
  prevMinutes: number;
  problemsDelta: number;
  minutesDelta: number;
  gapToPartnerProblems: number;
  gapToPartnerMinutes: number;
  isCloseBattle: boolean;
  isDoubleAchievement: boolean;
}

export interface WeekReview {
  id: string;
  weekStartKey: string;
  textA: string;
  textB: string;
  titleA: string;
  titleB: string;
  createdAtMs: number;
}
