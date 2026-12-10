import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { AppData } from './storageService';
import { DEFAULT_SETTINGS, storageService } from './storageService';
import type { PlayerId, Reservation, Role, Settings, StudyRecord, WeekReview } from '../types';
import { jstDateKeyFromMs, jstShifted } from './jst';
import { sendLocalNotification } from './notification';

const RES_MS = 120 * 60000;

export function useAppController() {
  const [data, setData] = useState<AppData>(() => storageService.load());
  const [role, setRole] = useState<Role>('A');
  const [clockOffsetMin, setClockOffsetMin] = useState(0);
  const [activePlayer, setActivePlayer] = useState<PlayerId | null>(null);
  const [sessionStartMs, setSessionStartMs] = useState<number | null>(null);
  const [activeReservationId, setActiveReservationId] = useState<string | null>(null);
  const [showCelebration, setShowCelebration] = useState<StudyRecord | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [tick, setTick] = useState(0);
  const tickRef = useRef(0);

  useEffect(() => {
    const i = setInterval(() => {
      tickRef.current += 1;
      setTick(tickRef.current);
    }, 1000);
    return () => clearInterval(i);
  }, []);

  useEffect(() => {
    storageService.save(data);
  }, [data]);

  // 正確なJST基準epoch ms（offset適用済み）
  const nowMs = useMemo(() => Date.now() + clockOffsetMin * 60000, [clockOffsetMin, tick]);

  const settings: Settings = data.settings ?? DEFAULT_SETTINGS;
  const isViewer = role === 'VIEWER';

  // JSTフィールドがローカルフィールドにマッピングされたDateオブジェクト（表示用）
  const now = useMemo(() => jstShifted(nowMs), [nowMs]);
  const todayKey = jstDateKeyFromMs(nowMs);

  const canStart = useCallback((p: PlayerId): boolean => {
    if (activePlayer) return false;
    const active = data.reservations.find(
      (r) => !r.autoCancelled && !r.manuallyCancelled && r.startMs <= nowMs && nowMs < r.endMs
    );
    if (active && active.playerId !== p) return false;
    return true;
  }, [activePlayer, data.reservations, nowMs]);

  const activeReservationFor = useCallback((p: PlayerId): Reservation | undefined => {
    return data.reservations.find(
      (r) => r.playerId === p && !r.autoCancelled && !r.manuallyCancelled && r.startMs <= nowMs && nowMs < r.endMs
    );
  }, [data.reservations, nowMs]);

  const start = useCallback((p: PlayerId) => {
    if (role === 'VIEWER') return;
    if (activePlayer) return;
    const myResv = data.reservations.find(
      (r) => r.playerId === p && !r.autoCancelled && !r.manuallyCancelled && r.startMs <= nowMs && nowMs < r.endMs
    );
    setActivePlayer(p);
    setSessionStartMs(nowMs);
    setActiveReservationId(myResv ? myResv.id : null);

    const pName = p === 'A' ? settings.nameA : settings.nameB;
    setToast(`${pName} が学習を開始しました`);
    if (settings.notificationOn) {
      sendLocalNotification('学習開始', `${pName} が問題集の使用を開始しました。`);
    }
  }, [role, activePlayer, data.reservations, nowMs, settings]);

  const end = useCallback((p: PlayerId) => {
    if (role === 'VIEWER') return;
    if (activePlayer !== p || sessionStartMs === null) return;
    const rec: StudyRecord = {
      id: crypto.randomUUID(),
      playerId: p,
      startMs: sessionStartMs,
      endMs: Math.max(sessionStartMs + 60000, nowMs), // 最低1分記録または実時間
      problemCount: 0,
      memo: '',
      createdAtMs: nowMs,
      updatedAtMs: nowMs,
    };
    // 予約枠の途中終了時は、終了時刻以降を空き時間へ解放（endMsを短縮）
    setData((d) => ({
      ...d,
      records: [...d.records, rec],
      reservations: activeReservationId
        ? d.reservations.map((r) =>
            r.id === activeReservationId ? { ...r, endMs: Math.min(r.endMs, nowMs) } : r
          )
        : d.reservations,
    }));
    setShowCelebration(rec);
    setActivePlayer(null);
    setSessionStartMs(null);
    setActiveReservationId(null);

    const pName = p === 'A' ? settings.nameA : settings.nameB;
    if (settings.notificationOn) {
      sendLocalNotification('学習終了', `${pName} が問題集の使用を終了しました。`);
    }
  }, [role, activePlayer, sessionStartMs, nowMs, activeReservationId, settings]);

  const addReservation = useCallback((p: PlayerId, startMs: number) => {
    if (role === 'VIEWER') return;
    const dateKey = jstDateKeyFromMs(startMs);
    const res: Reservation = {
      id: crypto.randomUUID(),
      playerId: p,
      dateKey,
      startMs,
      endMs: startMs + RES_MS,
      createdAtMs: nowMs,
    };
    setData((d) => ({ ...d, reservations: [...d.reservations, res] }));
  }, [role, nowMs]);

  const replaceReservation = useCallback((oldId: string, p: PlayerId, startMs: number) => {
    if (role === 'VIEWER') return;
    const dateKey = jstDateKeyFromMs(startMs);
    const res: Reservation = {
      id: crypto.randomUUID(),
      playerId: p,
      dateKey,
      startMs,
      endMs: startMs + RES_MS,
      createdAtMs: nowMs,
    };
    setData((d) => ({
      ...d,
      reservations: [
        ...d.reservations.map((r) => (r.id === oldId ? { ...r, manuallyCancelled: true } : r)),
        res,
      ],
    }));
  }, [role, nowMs]);

  const cancelReservation = useCallback((id: string) => {
    if (role === 'VIEWER') return;
    setData((d) => ({
      ...d,
      reservations: d.reservations.map((r) => (r.id === id ? { ...r, manuallyCancelled: true } : r)),
    }));
  }, [role]);

  const addReaction = useCallback((rec: StudyRecord, stamp: string | null, comment: string) => {
    if (role === 'VIEWER') return;
    const from: PlayerId = role === 'A' ? 'B' : 'A';
    setData((d) => ({
      ...d,
      reactions: [...d.reactions, {
        id: crypto.randomUUID(),
        fromPlayerId: from,
        recordId: rec.id,
        stamp,
        comment,
        createdAtMs: nowMs,
      }],
    }));
  }, [role, nowMs]);

  const autoCancelReservation = useCallback((id: string) => {
    setData((d) => ({
      ...d,
      reservations: d.reservations.map((r) => (r.id === id ? { ...r, autoCancelled: true } : r)),
    }));
  }, []);

  const upsertRecord = useCallback((rec: StudyRecord) => {
    if (role === 'VIEWER') return;
    setData((d) => ({
      ...d,
      records: d.records.map((r) => (r.id === rec.id ? { ...rec, updatedAtMs: nowMs } : r)),
    }));
  }, [role, nowMs]);

  const deleteRecord = useCallback((id: string) => {
    if (role === 'VIEWER') return;
    setData((d) => ({ ...d, records: d.records.filter((r) => r.id !== id) }));
  }, [role]);

  const updateSettings = useCallback((patch: Partial<Settings>) => {
    if (role === 'VIEWER') return;
    setData((d) => ({ ...d, settings: { ...d.settings, ...patch } }));
  }, [role]);

  const advanceClock = useCallback((min: number) => {
    setClockOffsetMin((v) => v + min);
  }, []);

  const resetClock = useCallback(() => setClockOffsetMin(0), []);

  const dismissCelebration = useCallback(() => setShowCelebration(null), []);

  const addWeekReview = useCallback((review: WeekReview) => {
    setData((d) => ({
      ...d,
      reviews: [...d.reviews.filter((r) => r.weekStartKey !== review.weekStartKey), review],
    }));
  }, []);

  return {
    data, role, setRole, isViewer, settings,
    activePlayer, sessionStartMs, activeReservationId, nowMs, now, todayKey,
    canStart, activeReservationFor,
    start, end, addReservation, replaceReservation, cancelReservation, autoCancelReservation,
    addReaction, upsertRecord, deleteRecord, updateSettings, addWeekReview,
    clockOffsetMin, advanceClock, resetClock,
    showCelebration, dismissCelebration,
    toast, setToast,
  };
}

export type AppController = ReturnType<typeof useAppController>;
