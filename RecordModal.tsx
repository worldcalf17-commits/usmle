import { useState } from 'react';
import { X } from 'lucide-react';
import { useApp } from '../lib/AppContext';
import type { StudyRecord } from '../types';

interface Props {
  record: StudyRecord;
  onClose: () => void;
}

function normalizeCount(v: string): number {
  const n = Number(v);
  return Math.max(0, Number.isNaN(n) ? 0 : Math.floor(n));
}

export function RecordModal({ record, onClose }: Props) {
  const { data, role, upsertRecord, deleteRecord, nowMs } = useApp();
  const [count, setCount] = useState<string>(String(record.problemCount));
  const [memo, setMemo] = useState(record.memo);
  const isViewer = role === 'VIEWER';

  const save = () => {
    upsertRecord({ ...record, problemCount: normalizeCount(count), memo, updatedAtMs: nowMs });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-40 flex items-end sm:items-center justify-center bg-black/40 p-4" onClick={onClose}>
      <div className="bg-white rounded-2xl p-6 w-full max-w-md shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold text-gray-800">学習記録を編集</h3>
          <button onClick={onClose} className="p-1 rounded hover:bg-gray-100"><X className="w-5 h-5 text-gray-500" /></button>
        </div>
        <label className="block mt-4 text-xs font-semibold text-gray-500">解いた問題数</label>
        <div className="mt-1 flex gap-2 items-center">
          <button
            onClick={() => setCount(String(Math.max(0, (parseInt(count) || 0) - 1)))}
            className="w-10 h-10 rounded-lg bg-gray-100 text-xl font-bold text-gray-600 hover:bg-gray-200"
            disabled={isViewer}
          >−</button>
          <input
            type="text" inputMode="numeric" value={count}
            onChange={(e) => setCount(e.target.value.replace(/[^0-9]/g, ''))}
            className="flex-1 text-center text-2xl font-bold py-2 rounded-lg border-2 border-gray-200 focus:border-sky-400 outline-none"
            disabled={isViewer}
          />
          <button
            onClick={() => setCount(String((parseInt(count) || 0) + 1))}
            className="w-10 h-10 rounded-lg bg-gray-100 text-xl font-bold text-gray-600 hover:bg-gray-200"
            disabled={isViewer}
          >＋</button>
        </div>
        <label className="block mt-4 text-xs font-semibold text-gray-500">何を解いたか（自由メモ）</label>
        <textarea
          value={memo} onChange={(e) => setMemo(e.target.value)} disabled={isViewer}
          rows={3}
          className="mt-1 w-full rounded-lg border-2 border-gray-200 p-3 text-sm focus:border-sky-400 outline-none resize-none"
          placeholder="例: 第3章の二次関数を10問…"
        />
        <div className="mt-5 flex gap-2">
          {!isViewer && (
            <button
              onClick={() => { deleteRecord(record.id); onClose(); }}
              className="px-4 py-3 rounded-xl bg-rose-50 text-rose-600 font-semibold hover:bg-rose-100"
            >削除</button>
          )}
          <button onClick={onClose} className="flex-1 py-3 rounded-xl bg-gray-100 text-gray-600 font-semibold">閉じる</button>
          {!isViewer && (
            <button onClick={save} className="flex-1 py-3 rounded-xl bg-sky-500 text-white font-bold hover:bg-sky-600">保存</button>
          )}
        </div>
      </div>
    </div>
  );
}
