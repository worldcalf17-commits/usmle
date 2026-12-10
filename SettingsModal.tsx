import { useState } from 'react';
import { X, Bell, BellOff, Volume2, VolumeX, Sparkles, KeyRound, Sun } from 'lucide-react';
import { useApp } from '../lib/AppContext';
import { ensureServiceWorker, notificationPermissionState, requestNotificationPermission, sendLocalNotification } from '../lib/notification';
import { generateLocalReview } from '../lib/reviewEngine';
import type { PlayerId } from '../types';

export function SettingsModal({ onClose }: { onClose: () => void }) {
  const { data, updateSettings, role } = useApp();
  const s = data.settings;
  const [perm, setPerm] = useState(notificationPermissionState());
  const [testReview, setTestReview] = useState<string | null>(null);
  const isViewer = role === 'VIEWER';

  const askPermission = async () => {
    if (isViewer) return;
    await ensureServiceWorker();
    const p = await requestNotificationPermission();
    setPerm(p);
  };

  const genTest = (target: PlayerId) => {
    const r = generateLocalReview(target, target === 'A' ? s.nameA : s.nameB, {
      totalProblems: 35, totalMinutes: 145, prevProblems: 22, prevMinutes: 120,
      problemsDelta: 13, minutesDelta: 25, gapToPartnerProblems: 6, gapToPartnerMinutes: 20,
      isCloseBattle: true, isDoubleAchievement: true,
    }, s.spiceLevel, s.toneInstruction);
    setTestReview(`【${r.title}】${r.text}`);
  };

  return (
    <div className="fixed inset-0 z-40 flex items-end sm:items-center justify-center bg-black/40 p-4 overflow-y-auto" onClick={onClose}>
      <div className="bg-white rounded-2xl p-6 w-full max-w-lg shadow-2xl my-8" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between sticky top-0">
          <h3 className="text-lg font-bold text-gray-800">設定</h3>
          <button onClick={onClose} className="p-1 rounded hover:bg-gray-100"><X className="w-5 h-5 text-gray-500" /></button>
        </div>

        <div className="mt-4 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-gray-500">プレイヤーAの名前</label>
              <input value={s.nameA} disabled={isViewer} onChange={(e) => updateSettings({ nameA: e.target.value })}
                className="mt-1 w-full px-3 py-2 rounded-lg border-2 border-gray-200 text-sm focus:border-sky-400 outline-none" />
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-500">プレイヤーBの名前</label>
              <input value={s.nameB} disabled={isViewer} onChange={(e) => updateSettings({ nameB: e.target.value })}
                className="mt-1 w-full px-3 py-2 rounded-lg border-2 border-gray-200 text-sm focus:border-sky-400 outline-none" />
            </div>
          </div>

          <div className="p-3 rounded-xl border border-gray-200">
            <div className="flex items-center gap-2 text-sm font-semibold text-gray-700">
              <Bell className="w-4 h-4" /> 通知
            </div>
            <p className="text-xs text-gray-500 mt-1">現在の権限: {perm === 'granted' ? '許可済み' : perm === 'denied' ? '拒否' : perm === 'unsupported' ? '非対応' : '未選択'}</p>
            <div className="mt-2 flex gap-2">
              <button onClick={askPermission} disabled={isViewer} className="flex-1 py-2 rounded-lg bg-sky-50 text-sky-600 text-sm font-semibold hover:bg-sky-100 disabled:opacity-40">通知を許可する</button>
              <button onClick={() => { sendLocalNotification('テスト通知', 'これはテスト送信です'); }} className="flex-1 py-2 rounded-lg bg-gray-100 text-gray-600 text-sm font-semibold hover:bg-gray-200">テスト通知送信</button>
            </div>
            <label className="mt-2 flex items-center gap-2 text-sm text-gray-600">
              <input type="checkbox" checked={s.notificationOn} disabled={isViewer}
                onChange={(e) => updateSettings({ notificationOn: e.target.checked })} />
              アプリ内通知を有効にする
            </label>
          </div>

          <div className="p-3 rounded-xl border border-gray-200">
            <div className="flex items-center gap-2 text-sm font-semibold text-gray-700">
              <Sun className="w-4 h-4" /> 週の解禁シミュレーション
            </div>
            <label className="mt-2 flex items-center gap-2 text-sm text-gray-600">
              <input type="checkbox" checked={s.weekUnlockSunDone} disabled={isViewer}
                onChange={(e) => updateSettings({ weekUnlockSunDone: e.target.checked })} />
              「日曜0:00解禁」をシミュレート済みにする
            </label>
          </div>

          <div className="p-3 rounded-xl border border-gray-200">
            <div className="flex items-center gap-2 text-sm font-semibold text-gray-700">
              <Sparkles className="w-4 h-4" /> 週次総評のカスタム
            </div>
            <label className="block mt-2 text-xs text-gray-500">辛口度: {s.spiceLevel}</label>
            <input type="range" min={1} max={5} value={s.spiceLevel} disabled={isViewer}
              onChange={(e) => updateSettings({ spiceLevel: Number(e.target.value) })}
              className="w-full accent-rose-500" />
            <label className="block mt-2 text-xs text-gray-500">口調カスタム指示</label>
            <textarea value={s.toneInstruction} disabled={isViewer} rows={2}
              onChange={(e) => updateSettings({ toneInstruction: e.target.value })}
              className="mt-1 w-full rounded-lg border-2 border-gray-200 p-2 text-sm focus:border-sky-400 outline-none resize-none"
              placeholder="例: もっと関西弁で" />
            <label className="block mt-2 text-xs text-gray-500">OpenAI APIキー（任意）</label>
            <div className="flex items-center gap-2 mt-1">
              <KeyRound className="w-4 h-4 text-gray-400" />
              <input type="password" value={s.openaiApiKey} disabled={isViewer}
                onChange={(e) => updateSettings({ openaiApiKey: e.target.value })}
                placeholder="未設定でもローカル生成で動作します"
                className="flex-1 px-3 py-2 rounded-lg border-2 border-gray-200 text-sm focus:border-sky-400 outline-none" />
            </div>
            <div className="mt-2 flex gap-2">
              <button onClick={() => genTest('A')} className="flex-1 py-2 rounded-lg bg-amber-50 text-amber-700 text-sm font-semibold hover:bg-amber-100">週次総評テスト生成</button>
              <button onClick={() => genTest('B')} className="flex-1 py-2 rounded-lg bg-emerald-50 text-emerald-700 text-sm font-semibold hover:bg-emerald-100">称号テスト生成</button>
            </div>
            {testReview && <p className="mt-2 p-3 rounded-lg bg-gray-50 text-xs text-gray-700 whitespace-pre-wrap">{testReview}</p>}
          </div>

          <div className="p-3 rounded-xl border border-gray-200 flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-semibold text-gray-700">
              {s.soundOn ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />} 効果音
            </div>
            <button onClick={() => updateSettings({ soundOn: !s.soundOn })} disabled={isViewer}
              className={`px-4 py-2 rounded-lg text-sm font-semibold ${s.soundOn ? 'bg-emerald-50 text-emerald-600' : 'bg-gray-100 text-gray-500'}`}>
              {s.soundOn ? 'ON' : 'OFF'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
