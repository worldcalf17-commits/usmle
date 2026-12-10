import { useMemo, useState } from 'react';
import { X, StickyNote } from 'lucide-react';
import { useApp } from '../lib/AppContext';
import type { PlayerId, StudyRecord } from '../types';
import { formatJstFull, formatJstTime, minutesToHM } from '../lib/jst';

const STAMPS = ['👍', '🔥', '🎉', '😮', '💪'];
const FUNNY = ['え、裏技使った?', '今日は早退な', 'AIが解いた説', '支配人かよ', '明日は本気出す'];

export function HistoryModal({ onClose }: { onClose: () => void }) {
  const { data, role, addReaction, nowMs } = useApp();
  const [filter, setFilter] = useState<PlayerId | 'ALL'>('ALL');
  const [commentDraft, setCommentDraft] = useState<Record<string, string>>({});
  const isViewer = role === 'VIEWER';

  const records = useMemo(
    () => [...data.records].sort((a, b) => b.startMs - a.startMs).filter((r) => filter === 'ALL' || r.playerId === filter),
    [data.records, filter]
  );

  const reactionsFor = (recordId: string) => data.reactions.filter((r) => r.recordId === recordId);

  return (
    <div className="fixed inset-0 z-40 flex items-end sm:items-center justify-center bg-black/40 p-4" onClick={onClose}>
      <div className="bg-white rounded-2xl w-full max-w-xl max-h-[80vh] flex flex-col shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between p-5 border-b border-gray-100">
          <h3 className="text-lg font-bold text-gray-800 flex items-center gap-2"><StickyNote className="w-5 h-5 text-sky-500" /> 学習履歴</h3>
          <button onClick={onClose} className="p-1 rounded hover:bg-gray-100"><X className="w-5 h-5 text-gray-500" /></button>
        </div>
        <div className="px-5 pt-3 flex gap-2">
          {(['ALL', 'A', 'B'] as const).map((f) => (
            <button key={f} onClick={() => setFilter(f)}
              className={`px-3 py-1 rounded-full text-xs font-semibold ${filter === f ? 'bg-sky-500 text-white' : 'bg-gray-100 text-gray-600'}`}>
              {f === 'ALL' ? '全員' : f === 'A' ? data.settings.nameA : data.settings.nameB}
            </button>
          ))}
        </div>
        <div className="flex-1 overflow-y-auto p-5 space-y-3">
          {records.length === 0 && <p className="text-sm text-gray-400 text-center py-8">まだ学習記録がありません</p>}
          {records.map((rec) => {
            const name = rec.playerId === 'A' ? data.settings.nameA : data.settings.nameB;
            const mins = Math.round((rec.endMs - rec.startMs) / 60000);
            const rx = reactionsFor(rec.id);
            return (
              <div key={rec.id} className="p-4 rounded-xl border border-gray-200">
                <div className="flex items-center justify-between">
                  <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${rec.playerId === 'A' ? 'bg-blue-50 text-blue-600' : 'bg-rose-50 text-rose-600'}`}>{name}</span>
                  <span className="text-[11px] text-gray-400">{formatJstFull(new Date(rec.startMs))} {formatJstTime(new Date(rec.startMs))}–{formatJstTime(new Date(rec.endMs))}</span>
                </div>
                <div className="mt-2 flex gap-4 text-sm">
                  <span className="font-bold text-sky-600">{rec.problemCount}問</span>
                  <span className="text-gray-600">{minutesToHM(mins)}</span>
                </div>
                {rec.memo && <p className="mt-1 text-sm text-gray-600">{rec.memo}</p>}
                {rx.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1">
                    {rx.map((r) => (
                      <span key={r.id} className="text-[11px] px-2 py-0.5 bg-amber-50 text-amber-700 rounded-full">{r.stamp || '💬'} {r.comment}</span>
                    ))}
                  </div>
                )}
                {!isViewer && (
                  <div className="mt-3 pt-3 border-t border-gray-100">
                    <div className="flex gap-1">
                      {STAMPS.map((st) => (
                        <button key={st} onClick={() => addReaction(rec, st, '')}
                          className="w-8 h-8 rounded-lg bg-gray-50 hover:bg-amber-100 text-base">{st}</button>
                      ))}
                    </div>
                    <div className="mt-2 flex gap-1 flex-wrap">
                      {FUNNY.map((f) => (
                        <button key={f} onClick={() => addReaction(rec, null, f)}
                          className="px-2 py-1 rounded-full bg-gray-50 text-[11px] text-gray-600 hover:bg-sky-50">{f}</button>
                      ))}
                    </div>
                    <div className="mt-2 flex gap-2">
                      <input
                        placeholder="コメント…" value={commentDraft[rec.id] ?? ''}
                        onChange={(e) => setCommentDraft((d) => ({ ...d, [rec.id]: e.target.value }))}
                        className="flex-1 px-3 py-1.5 rounded-lg border border-gray-200 text-sm outline-none focus:border-sky-400"
                      />
                      <button onClick={() => { if (commentDraft[rec.id]) { addReaction(rec, null, commentDraft[rec.id]); setCommentDraft((d) => ({ ...d, [rec.id]: '' })); } }}
                        className="px-3 py-1.5 rounded-lg bg-sky-500 text-white text-sm font-semibold">送信</button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
