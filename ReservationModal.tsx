import { useMemo, useState } from 'react';
import { X } from 'lucide-react';
import { useApp } from '../lib/AppContext';
import {
  formatJstFull, formatJstTime, getJstParts, jstDateKeyFromMs,
  jstFieldsToMs, jstWeekStartMondayMs,
} from '../lib/jst';

interface Props {
  initialStartMs: number;
  onClose: () => void;
}

const HOUR_OPTIONS = Array.from({ length: 24 }, (_, i) => i);
const MINUTE_OPTIONS = Array.from({ length: 12 }, (_, i) => i * 5);

/** 予約モーダル（5分スナップ + 時分プルダウン・ステッパー微調整、同日重複確認ポップアップ込み） */
export function ReservationModal({ initialStartMs, onClose }: Props) {
  const { role, data, addReservation, replaceReservation, nowMs } = useApp();
  const [player, setPlayer] = useState<'A' | 'B'>(role === 'B' ? 'B' : 'A');
  const [startMs, setStartMs] = useState(initialStartMs);
  const [error, setError] = useState<string | null>(null);
  const [confirmOverlap, setConfirmOverlap] = useState<{ existingId: string; existingLabel: string } | null>(null);

  const parts = useMemo(() => getJstParts(startMs), [startMs]);
  const hour = parts.hour;
  const minute = Math.floor(parts.minute / 5) * 5;

  const updateTime = (newHour: number, newMinute: number) => {
    const h = ((newHour % 24) + 24) % 24;
    const m = ((newMinute % 60) + 60) % 60;
    setStartMs(jstFieldsToMs(parts.year, parts.month, parts.day, h, m, 0));
    setError(null);
  };

  const dateKey = useMemo(() => jstDateKeyFromMs(startMs), [startMs]);
  const endMs = startMs + 120 * 60000;
  const existingForPlayer = data.reservations.find(
    (r) => r.playerId === player && r.dateKey === dateKey && !r.manuallyCancelled && !r.autoCancelled
  );

  const validate = (excludeId?: string): string | null => {
    // 週解禁チェック（日曜0:00 JST になると翌月曜からの週が予約可能）
    const nowParts = getJstParts(nowMs);
    const thisMondayMs = jstWeekStartMondayMs(nowMs);
    const nextMondayMs = thisMondayMs + 7 * 24 * 3600 * 1000;
    const unlockedUntilMs =
      nowParts.dow === 0 || data.settings.weekUnlockSunDone
        ? nextMondayMs + 7 * 24 * 3600 * 1000
        : nextMondayMs;

    if (startMs >= unlockedUntilMs) {
      return 'この週の予約枠はまだ解禁されていません（毎週日曜 0:00 JST に翌週分が解禁されます）。';
    }

    const others = data.reservations.filter((r) => r.id !== excludeId && !r.manuallyCancelled && !r.autoCancelled);
    if (others.some((r) => startMs < r.endMs && endMs > r.startMs)) {
      return 'その時間帯はすでに別の予約が入っています。';
    }
    // 同一プレイヤー連続枠の禁止（終了直後・開始直前の連続予約）
    if (
      others.some(
        (r) =>
          r.playerId === player &&
          (Math.abs(startMs - r.endMs) < 60000 || Math.abs(r.startMs - endMs) < 60000)
      )
    ) {
      return '同じプレイヤーによる連続予約はできません。';
    }
    return null;
  };

  const submit = () => {
    const err = validate(existingForPlayer?.id);
    if (err) {
      setError(err);
      return;
    }
    if (existingForPlayer) {
      setConfirmOverlap({
        existingId: existingForPlayer.id,
        existingLabel: `${formatJstTime(existingForPlayer.startMs)}〜${formatJstTime(existingForPlayer.endMs)}`,
      });
      return;
    }
    addReservation(player, startMs);
    onClose();
  };

  const confirmReplace = () => {
    if (!confirmOverlap) return;
    const err = validate(confirmOverlap.existingId);
    if (err) {
      setError(err);
      setConfirmOverlap(null);
      return;
    }
    replaceReservation(confirmOverlap.existingId, player, startMs);
    setConfirmOverlap(null);
    onClose();
  };

  const label = (v: number) => String(v).padStart(2, '0');

  return (
    <div className="fixed inset-0 z-40 flex items-end sm:items-center justify-center bg-black/40 p-4" onClick={onClose}>
      <div className="bg-white rounded-2xl p-6 w-full max-w-md shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-bold text-gray-800">120分の予約</h3>
            <p className="text-xs text-gray-500 mt-0.5">{formatJstFull(startMs)} (JST)</p>
          </div>
          <button onClick={onClose} className="p-1 rounded hover:bg-gray-100">
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        <div className="mt-4 flex gap-2">
          {(['A', 'B'] as const).map((p) => (
            <button
              key={p}
              onClick={() => { setPlayer(p); setError(null); setConfirmOverlap(null); }}
              className={`flex-1 py-2 rounded-lg text-sm font-semibold border transition-colors ${
                player === p
                  ? 'bg-sky-500 text-white border-sky-500'
                  : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'
              }`}
              disabled={role === 'VIEWER'}
            >
              {p === 'A' ? data.settings.nameA : data.settings.nameB}
            </button>
          ))}
        </div>

        {/* 時・分の微調整（プルダウン ＋ 5分ステッパー） */}
        <div className="mt-4 flex items-center gap-2">
          <button
            type="button"
            onClick={() => updateTime(hour, minute - 5)}
            disabled={role === 'VIEWER'}
            className="px-2.5 py-2 rounded-lg bg-gray-100 hover:bg-gray-200 text-xs font-bold text-gray-700"
          >
            -5分
          </button>
          <select
            value={hour}
            onChange={(e) => updateTime(Number(e.target.value), minute)}
            className="flex-1 py-2 px-2.5 rounded-lg border border-gray-200 text-base font-semibold"
            disabled={role === 'VIEWER'}
          >
            {HOUR_OPTIONS.map((h) => (
              <option key={h} value={h}>{label(h)}時</option>
            ))}
          </select>
          <span className="font-bold text-gray-400">:</span>
          <select
            value={minute}
            onChange={(e) => updateTime(hour, Number(e.target.value))}
            className="flex-1 py-2 px-2.5 rounded-lg border border-gray-200 text-base font-semibold"
            disabled={role === 'VIEWER'}
          >
            {MINUTE_OPTIONS.map((m) => (
              <option key={m} value={m}>{label(m)}分</option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => updateTime(hour, minute + 5)}
            disabled={role === 'VIEWER'}
            className="px-2.5 py-2 rounded-lg bg-gray-100 hover:bg-gray-200 text-xs font-bold text-gray-700"
          >
            +5分
          </button>
        </div>

        <p className="mt-3 text-sm text-gray-600 font-medium">
          予約時間: <span className="text-sky-700 font-bold">{formatJstTime(startMs)} 〜 {formatJstTime(endMs)}</span>（120分固定）
        </p>

        {error && <p className="mt-2 text-sm text-rose-600 font-medium">{error}</p>}

        <button
          onClick={submit}
          disabled={role === 'VIEWER'}
          className="mt-5 w-full py-3 rounded-xl bg-sky-500 text-white font-bold hover:bg-sky-600 disabled:opacity-40 disabled:cursor-not-allowed"
        >
          予約を確定
        </button>

        {confirmOverlap && (
          <div className="mt-4 p-4 rounded-xl bg-amber-50 border border-amber-300">
            <p className="text-sm text-gray-800 leading-relaxed">
              すでに <b>{confirmOverlap.existingLabel}</b> に予約があります。<br />
              前の予約枠をキャンセルして、新しい時間（<b>{formatJstTime(startMs)}〜{formatJstTime(endMs)}</b>）に予約し直しますか？
            </p>
            <div className="mt-3 flex gap-2">
              <button
                onClick={() => setConfirmOverlap(null)}
                className="flex-1 py-2 rounded-lg bg-gray-100 text-gray-600 text-sm font-semibold"
              >
                やめる
              </button>
              <button
                onClick={confirmReplace}
                className="flex-1 py-2 rounded-lg bg-amber-500 text-white text-sm font-bold hover:bg-amber-600"
              >
                キャンセルして予約する
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
