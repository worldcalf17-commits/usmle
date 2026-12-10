import { useEffect, useRef } from 'react';
import { useApp } from './AppContext';
import { sendLocalNotification } from './notification';

/**
 * 通知・自動終了・15分未利用解放・予約1時間前リマインダを一元監視する。
 */
export function useSystemWatchdogs() {
  const {
    data, activePlayer, sessionStartMs, nowMs, clockOffsetMin,
    end, setToast, autoCancelReservation,
  } = useApp();

  const firedRef = useRef<Set<string>>(new Set());
  const endRef = useRef(end);
  const autoRef = useRef(autoCancelReservation);
  endRef.current = end;
  autoRef.current = autoCancelReservation;

  const notify = (title: string, body: string) => {
    setToast(`${title} — ${body}`);
    if (data.settings.notificationOn) sendLocalNotification(title, body);
  };

  // 90分確認 + 120分強制終了
  useEffect(() => {
    if (!activePlayer || sessionStartMs === null) return;
    const elapsed = nowMs - sessionStartMs;
    if (elapsed >= 90 * 60000 && !firedRef.current.has('90min')) {
      firedRef.current.add('90min');
      notify('まだ使用していますか？', '連続利用が90分に達しました。120分で自動終了します。');
    }
    if (elapsed >= 120 * 60000) {
      firedRef.current.clear();
      notify('2時間満了で自動終了', '連続使用が120分に達したため強制Endしました。空き時間なら再Startできます。');
      endRef.current(activePlayer);
    }
  }, [nowMs, activePlayer, sessionStartMs, notify]);

  // 予約関連の監視（1時間前リマインダ・15分未利用解放）
  useEffect(() => {
    for (const r of data.reservations) {
      if (r.autoCancelled || r.manuallyCancelled) continue;
      const k15 = `15min-${r.id}`;
      const grace = r.startMs + 15 * 60000;
      if (nowMs >= grace && !firedRef.current.has(k15)) {
        firedRef.current.add(k15);
        autoRef.current(r.id);
        notify('予約枠が自動解放されました', '開始15分以内にStartしなかったため、予約は無効になりました。');
        continue;
      }
      const k1h = `1h-${r.id}`;
      const oneHourBefore = r.startMs - 60 * 60000;
      if (nowMs >= oneHourBefore && nowMs < r.startMs && !firedRef.current.has(k1h)) {
        firedRef.current.add(k1h);
        notify('予約開始1時間前', 'まもなく予約した時間枠が始まります。');
      }
    }
  }, [nowMs, data.reservations, notify]);

  // clockOffsetMinを使って仮想時計の追随を明示
  useEffect(() => {
    firedRef.current.clear();
  }, [clockOffsetMin]);
}
