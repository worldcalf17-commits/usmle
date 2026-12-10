import type { Reaction, Reservation, Settings, StudyRecord, WeekReview } from '../types';

export const DEFAULT_SETTINGS: Settings = {
  nameA: 'プレイヤーA',
  nameB: 'プレイヤーB',
  spiceLevel: 2,
  toneInstruction: '',
  openaiApiKey: '',
  soundOn: true,
  notificationOn: false,
  weekUnlockSunDone: false,
};

export interface AppData {
  reservations: Reservation[];
  records: StudyRecord[];
  reactions: Reaction[];
  reviews: WeekReview[];
  settings: Settings;
  /** localStorage書き込み形式のバージョン */
  version: number;
}

const STORAGE_KEY = 'problem-tracker-app-data-v1';
const DATA_VERSION = 1;

function emptyData(): AppData {
  return {
    reservations: [],
    records: [],
    reactions: [],
    reviews: [],
    settings: { ...DEFAULT_SETTINGS },
    version: DATA_VERSION,
  };
}

function sanitize(raw: unknown): AppData {
  const base = emptyData();
  if (!raw || typeof raw !== 'object') return base;
  const r = raw as Partial<AppData>;
  return {
    reservations: Array.isArray(r.reservations) ? r.reservations : [],
    records: Array.isArray(r.records) ? r.records : [],
    reactions: Array.isArray(r.reactions) ? r.reactions : [],
    reviews: Array.isArray(r.reviews) ? r.reviews : [],
    settings: { ...base.settings, ...(typeof r.settings === 'object' && r.settings ? r.settings : {}) },
    version: DATA_VERSION,
  };
}

/**
 * LocalStorage専用の永続化レイヤー。将来的にSupabaseへ差し替えやすいよう、
 * 読み書きは全てこのモジュール内に閉じる。try/catchで失敗時は初期値へフォールバック。
 */
export const storageService = {
  load(): AppData {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return emptyData();
      try {
        return sanitize(JSON.parse(raw));
      } catch {
        // JSONパース失敗時も初期状態へ
        return emptyData();
      }
    } catch {
      return emptyData();
    }
  },
  save(data: AppData): boolean {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      return true;
    } catch {
      // 容量超過などで失敗してもクラッシュさせない
      return false;
    }
  },
  clear(): void {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // noop
    }
  },
};
