let ctx: AudioContext | null = null;

type Kind = 'coin' | 'firework' | 'gacha' | 'levelup' | 'notify';

function getCtx(): AudioContext | null {
  try {
    if (!ctx) ctx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function tone(c: AudioContext, freq: number, start: number, dur: number, gain: number, type: OscillatorType = 'sine') {
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, c.currentTime + start);
  g.gain.setValueAtTime(0.0001, c.currentTime + start);
  g.gain.exponentialRampToValueAtTime(gain, c.currentTime + start + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + start + dur);
  osc.connect(g).connect(c.destination);
  osc.start(c.currentTime + start);
  osc.stop(c.currentTime + start + dur + 0.05);
}

/** 効果音はユーザー操作時のみ AudioContext を生成する（自動再生警告対策） */
export function playSound(kind: Kind): void {
  const c = getCtx();
  if (!c) return;
  try {
    switch (kind) {
      case 'coin':
        tone(c, 880, 0, 0.08, 0.12, 'square');
        tone(c, 1320, 0.06, 0.1, 0.1, 'square');
        break;
      case 'firework':
        for (let i = 0; i < 5; i++) tone(c, 200 + Math.random() * 600, i * 0.08, 0.15, 0.06, 'triangle');
        break;
      case 'gacha':
        tone(c, 523, 0, 0.1, 0.1, 'triangle');
        tone(c, 659, 0.1, 0.1, 0.1, 'triangle');
        tone(c, 784, 0.2, 0.18, 0.12, 'triangle');
        break;
      case 'levelup':
        [523, 659, 784, 1047].forEach((f, i) => tone(c, f, i * 0.09, 0.16, 0.1, 'square'));
        break;
      case 'notify':
        tone(c, 660, 0, 0.12, 0.08);
        tone(c, 550, 0.14, 0.14, 0.07);
        break;
    }
  } catch {
    // noop
  }
}
