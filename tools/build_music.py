"""把 audio_src/ 的原曲剪成可以無縫循環的一段,輸出到 audio/。
做法:在整首歌裡找前後最像的兩個地方當接點,接點用交叉淡化疊起來,最後統一音量。
用法:python tools/build_music.py [曲名 ...]"""
import os, subprocess, sys
import numpy as np
from scipy.signal import stft

R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BPM = dict(   # 請 Gemini 做的速度,只用來印出小節數對照
    title=126, s0=150, s1=154, s2=158, s3=162, s4=168, boss=176, final=184)
SR = 44100
LO, HI = 55, 85     # 循環長度(秒)。太短會膩,太長手機要多下載
LUFS = -15


def read(p):
    b = subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'], capture_output=True, check=True).stdout
    return np.frombuffer(b, np.float32).reshape(-1, 2).copy()


def feats(x):
    m = x.mean(1)[: len(x) // 2 * 2].reshape(-1, 2).mean(1)
    f, _, Z = stft(m, SR // 2, nperseg=1024, noverlap=1024 - 256, padded=False, boundary=None)
    e = np.geomspace(60, 9000, 41)
    S = np.stack([np.abs(Z[(f >= a) & (f < b)]).mean(0) if ((f >= a) & (f < b)).any() else np.zeros(Z.shape[1]) for a, b in zip(e, e[1:])])
    return np.log1p(200 * S), SR / 2 / 256


def loop(L, fps):
    """找 a、b 兩個時間點:前後各 3 秒聽起來最像。鼓點不對齊就不會像,所以自然落在整數小節"""
    N = L - np.stack([np.convolve(r, np.ones(173) / 173, 'same') for r in L])   # 只看起伏,不看整體大小聲
    N = (N / (np.sqrt((N ** 2).sum(0, keepdims=True)) + 1e-6)).astype(np.float32)
    w, n, best = int(6 * fps), N.shape[1], (-9,)
    for lag in range(int(LO * fps), min(int(HI * fps), n - w - int(12 * fps))):
        c = np.cumsum(np.einsum('ij,ij->j', N[:, :n - lag], N[:, lag:]))
        v = (c[w:] - c[:-w]) / w
        p, q = int(4 * fps), n - lag - w - int(6 * fps)      # 避開開頭和結尾
        if q <= p: continue
        k = p + int(np.argmax(v[p:q]))
        if v[k] > best[0]: best = (float(v[k]), (k + w / 2) / fps, (k + w / 2 + lag) / fps)
    return best


def build(n):
    x = read(f'{R}/audio_src/{n}.mp3')
    L, fps = feats(x)
    s, a, b = loop(L, fps)
    ia, ib = round(a * SR), round(b * SR)
    # 樣本層級再對齊一次,交叉淡化時鼓聲才不會糊
    h, r = SR, 2200
    p = x[ia - h:ia + h].mean(1); q = x[ib - h - r:ib + h + r].mean(1)
    c = np.fft.irfft(np.fft.rfft(q, 2 ** 18) * np.conj(np.fft.rfft(p, 2 ** 18)))[:2 * r + 1]
    ib += int(np.argmax(c)) - r
    F = int(.06 * SR)   # 交叉淡化 0.06 秒,放在接點之前
    y = x[ia:ib].copy()
    k = np.linspace(0, 1, F)[:, None]
    y[-F:] = y[-F:] * np.cos(k * np.pi / 2) + x[ia - F:ia] * np.sin(k * np.pi / 2)
    os.makedirs(f'{R}/audio', exist_ok=True)
    raw = y.astype('<f4').tobytes()
    inp = ['ffmpeg', '-hide_banner', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-']
    out = subprocess.run(inp + ['-af', 'ebur128', '-f', 'null', '-'], input=raw, capture_output=True).stderr.decode(errors='ignore')
    g = LUFS - float(out.rsplit('I:', 1)[1].split('LUFS')[0])
    # 前後各多錄 0.25 秒:MP3 會在頭尾塞空白,遊戲從中間循環就聽不到
    P = SR // 4
    z = np.concatenate([y[-P:], y, y[:P]]) * 10 ** (g / 20)
    z = np.tanh(z * .9) / .9 if np.abs(z).max() > .99 else z
    f = f'{R}/audio/{n}.mp3'
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-map_metadata', '-1', '-c:a', 'libmp3lame', '-b:a', '112k', f], input=z.astype('<f4').tobytes(), check=True)
    print(f"{n}: 相似{s:.3f} {a:.2f}->{b:.2f}s 循環 {len(y) / SR:.4f}s 約 {len(y) / SR * BPM[n] / 240:.2f} 小節 增益{g:+.1f}dB {os.path.getsize(f) // 1024}KB", flush=True)


for n in sys.argv[1:] or [k for k in BPM if os.path.exists(f'{R}/audio_src/{k}.mp3')]:
    build(n)
