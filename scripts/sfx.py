"""Synthesised sound effects (numpy). bank(sr) -> {name: stereo float32}, each peak-normalised; LEVEL = mix gain."""
import numpy as np


def _t(d, sr):
    return np.arange(int(d * sr)) / sr


def _noise(n, seed):
    return np.random.default_rng(seed).standard_normal(n)


def _lp(x, a):
    # one-pole low-pass, vectorised via scipy
    from scipy.signal import lfilter
    return lfilter([a], [1, a - 1], x)


def _hp(x, a):
    return x - _lp(x, a)


def _sweep(f, sr):
    return np.sin(2 * np.pi * np.cumsum(f) / sr)


def impact(sr):  # title slam: sub drop + crack + short tail
    t = _t(1.4, sr)
    sub = _sweep(120 * np.exp(-t * 3.0) + 36, sr) * np.exp(-t * 2.6)
    crack = _lp(_noise(len(t), 1), 0.35) * np.exp(-t * 26)
    tail = _lp(_noise(len(t), 11), 0.04) * np.exp(-t * 3) * 0.25
    return sub + crack * 0.6 + tail


def boom(sr):  # 深水区: very low, slow
    t = _t(2.2, sr)
    sub = _sweep(70 * np.exp(-t * 1.5) + 28, sr) * np.exp(-t * 1.4)
    rumble = _lp(_noise(len(t), 2), 0.01) * np.exp(-t * 1.2) * 3
    return sub + rumble


def hit(sr):  # chapter title lands: soft low knock + air
    t = _t(0.5, sr)
    return _sweep(160 * np.exp(-t * 8) + 60, sr) * np.exp(-t * 9) + _hp(_noise(len(t), 3), 0.3) * np.exp(-t * 30) * 0.3


def whoosh(sr):
    t = _t(0.45, sr)
    n = _noise(len(t), 4)
    sweep = np.linspace(0.03, 0.45, len(t)) ** 2
    y = np.empty_like(n)
    v = 0.0
    for i in range(len(n)):
        v += sweep[i] * (n[i] - v)
        y[i] = v
    env = np.sin(np.pi * np.clip(t / 0.45, 0, 1)) ** 2
    return _hp(y, 0.02) * env


def send(sr):  # your bubble: rising blip
    t = _t(0.12, sr)
    return _sweep(700 + 1100 * t / 0.12, sr) * np.exp(-t * 30)


def recv(sr):  # their bubble: falling blip
    t = _t(0.14, sr)
    return _sweep(1300 - 600 * t / 0.14, sr) * np.exp(-t * 26)


def clank(sr):  # brush-off reply bouncing off the shield: metallic, short
    t = _t(0.5, sr)
    fs = [523, 1187, 1951, 2843]
    y = sum(np.sin(2 * np.pi * f * t) * np.exp(-t * (14 + i * 6)) / (i + 1) for i, f in enumerate(fs))
    return y + _hp(_noise(len(t), 5), 0.4) * np.exp(-t * 60) * 0.6


def shine(sr):  # real answer arrives: bright bell dyad
    t = _t(1.1, sr)
    y = np.zeros_like(t)
    for d, f in [(0, 1568), (0.06, 2349), (0.12, 3136)]:
        tt = np.clip(t - d, 0, None)
        y += (np.sin(2 * np.pi * f * tt) + 0.3 * np.sin(2 * np.pi * f * 2.01 * tt)) * np.exp(-tt * 5) * (t >= d)
    return y


def tick(sr):
    t = _t(0.08, sr)
    return np.sin(2 * np.pi * 2400 * t) * np.exp(-t * 80) + np.sin(2 * np.pi * 4800 * t) * np.exp(-t * 130) * 0.3


def warn(sr):  # two short low pulses
    t = _t(0.42, sr)
    y = np.zeros_like(t)
    for d in (0, 0.18):
        tt = np.clip(t - d, 0, None)
        y += np.sin(2 * np.pi * 330 * tt) * np.exp(-tt * 22) * (t >= d)
    return y


def crack(sr):  # shield cracks
    t = _t(0.3, sr)
    n = _hp(_noise(len(t), 6), 0.2)
    clicks = np.zeros_like(t)
    for j, d in enumerate([0, 0.03, 0.07, 0.12]):
        i = int(d * sr)
        clicks[i:i + 200] += np.exp(-np.arange(min(200, len(t) - i)) / 30) * (1 - j * 0.2)
    return n * np.exp(-t * 18) * 0.5 + clicks * _noise(len(t), 7) * 0.8


def glass(sr):  # shield shatters
    t = _t(1.2, sr)
    y = _hp(_noise(len(t), 8), 0.5) * np.exp(-t * 7) * 0.5
    rng = np.random.default_rng(9)
    for _ in range(26):
        d = rng.uniform(0, 0.6)
        f = rng.uniform(2500, 7500)
        tt = np.clip(t - d, 0, None)
        y += np.sin(2 * np.pi * f * tt) * np.exp(-tt * rng.uniform(25, 60)) * (t >= d) * rng.uniform(0.2, 0.6)
    y += _sweep(90 * np.exp(-t * 6) + 40, sr) * np.exp(-t * 7) * 0.8
    return y


def thud(sr):
    t = _t(0.7, sr)
    return _sweep(90 * np.exp(-t * 5) + 38, sr) * np.exp(-t * 5) + _lp(_noise(len(t), 10), 0.2) * np.exp(-t * 25) * 0.4


def stamp(sr):  # rubber stamp / dossier
    t = _t(0.4, sr)
    return _sweep(140 * np.exp(-t * 12) + 70, sr) * np.exp(-t * 14) + _lp(_noise(len(t), 12), 0.5) * np.exp(-t * 40) * 0.9


def pop2(sr):  # info chips popping
    t = _t(0.1, sr)
    return _sweep(900 + 1400 * t / 0.1, sr) * np.exp(-t * 35)


def pop(sr):
    t = _t(0.09, sr)
    return _sweep(520 + 900 * t / 0.09, sr) * np.exp(-t * 38)


def flip(sr):  # card flip: two quick paper snaps
    t = _t(0.25, sr)
    y = np.zeros_like(t)
    for d in (0, 0.07):
        tt = np.clip(t - d, 0, None)
        y += _hp(_noise(len(t), 13), 0.3) * np.exp(-tt * 70) * (t >= d)
    return y + shine(sr)[: len(t)] * 0.0


def riser(sr):  # build into the title
    t = _t(1.05, sr)
    n = _hp(_noise(len(t), 14), 0.08)
    tone = _sweep(200 + 1500 * (t / 1.05) ** 2, sr) * 0.25
    return (n * 0.6 + tone) * (t / 1.05) ** 2.2



def paper(sr):  # chat record slides onto the table: paper swish + soft tap
    t = _t(0.5, sr)
    n = _hp(_noise(len(t), 31), 0.15) * np.sin(np.pi * np.clip(t / 0.32, 0, 1)) ** 2 * (t < 0.32)
    tap = _lp(_noise(len(t), 32), 0.3) * np.exp(-np.clip(t - 0.3, 0, None) * 40) * (t >= 0.3)
    return n * 0.7 + tap


def slam(sr):  # hand slams the table: low body + wood knock
    t = _t(0.6, sr)
    body = _sweep(110 * np.exp(-t * 9) + 45, sr) * np.exp(-t * 8)
    knock = sum(np.sin(2 * np.pi * f * t) * np.exp(-t * d) for f, d in ((210, 30), (380, 45), (620, 60)))
    return body + knock * 0.5 + _lp(_noise(len(t), 33), 0.5) * np.exp(-t * 50) * 0.5


def snip(sr):  # scissors: two short metallic snaps
    t = _t(0.25, sr)
    y = np.zeros_like(t)
    for d in (0, 0.09):
        tt = np.clip(t - d, 0, None)
        y += (_hp(_noise(len(t), 34), 0.5) * 0.6 + np.sin(2 * np.pi * 4200 * tt)) * np.exp(-tt * 80) * (t >= d)
    return y

def rewind(sr):  # tape rewind: fast falling warble + hiss, ends in a click
    t = _t(0.42, sr)
    f = 1800 * np.exp(-t * 5) + 300 + 120 * np.sin(2 * np.pi * 38 * t)
    tone = _sweep(f, sr) * 0.5
    hiss = _hp(_noise(len(t), 41), 0.2) * 0.35
    env = np.clip(t / 0.03, 0, 1) * np.exp(-np.clip(t - 0.3, 0, None) * 30)
    click = _hp(_noise(len(t), 42), 0.5) * np.exp(-np.clip(t - 0.38, 0, None) * 120) * (t >= 0.38)
    return (tone + hiss) * env + click * 0.6


def up(sr):  # result doubles: three rising notes
    t = _t(0.5, sr)
    y = np.zeros_like(t)
    for j, fq in enumerate((660, 880, 1320)):
        d = 0.08 * j
        tt = np.clip(t - d, 0, None)
        y += (np.sin(2 * np.pi * fq * tt) + 0.3 * np.sin(4 * np.pi * fq * tt)) * np.exp(-tt * 9) * (t >= d)
    return y


def group(sr):  # someone pulls you into a group chat: two soft bells, a fifth apart
    t = _t(0.7, sr)
    y = np.zeros_like(t)
    for d, fq in ((0, 988), (0.12, 1480)):
        tt = np.clip(t - d, 0, None)
        y += (np.sin(2 * np.pi * fq * tt) + 0.25 * np.sin(2 * np.pi * 2.01 * fq * tt)) * np.exp(-tt * 6) * (t >= d)
    return y


def strike(sr):  # pen strikes through a word: short scratchy band-passed noise sweep
    t = _t(0.22, sr)
    n = _noise(len(t), 51)
    y = _hp(_lp(n, 0.35), 0.06) * (1 + 0.6 * np.sin(2 * np.pi * 70 * t))
    env = np.clip(t / 0.01, 0, 1) * np.exp(-np.clip(t - 0.12, 0, None) * 40)
    return y * env


def slap(sr):  # phone slapped face-down on the table: sharp crack + wood body
    t = _t(0.55, sr)
    crack = _hp(_noise(len(t), 52), 0.35) * np.exp(-t * 90)
    body = _sweep(150 * np.exp(-t * 14) + 70, sr) * np.exp(-t * 11)
    knock = sum(np.sin(2 * np.pi * f * t) * np.exp(-t * d) for f, d in ((240, 34), (430, 48), (760, 70)))
    return crack * 1.2 + body + knock * 0.4


def cup(sr):  # cup set back on the table: small ceramic tick + soft knock
    t = _t(0.35, sr)
    tick_ = sum(np.sin(2 * np.pi * f * t) * np.exp(-t * d) for f, d in ((2150, 55), (3420, 70), (5100, 90)))
    knock = _sweep(220 * np.exp(-t * 20) + 120, sr) * np.exp(-t * 30)
    return tick_ * 0.6 + knock * 0.5


def clink(sr):  # two glasses: bright inharmonic ring
    t = _t(1.0, sr)
    y = np.zeros_like(t)
    for d, fs in ((0, (2637, 3951, 5274)), (0.035, (2793, 4186, 5588))):
        tt = np.clip(t - d, 0, None)
        y += sum(np.sin(2 * np.pi * f * tt) * np.exp(-tt * (6 + 3 * i)) / (i + 1) for i, f in enumerate(fs)) * (t >= d)
    return y + _hp(_noise(len(t), 53), 0.5) * np.exp(-t * 120) * 0.4


def splash(sr):  # coffee spills: low-passed splash + a few drips
    t = _t(0.6, sr)
    y = _lp(_noise(len(t), 54), 0.25) * np.exp(-t * 9) * np.clip(t / 0.015, 0, 1)
    for d, f in ((0.18, 900), (0.3, 1200), (0.42, 760)):
        tt = np.clip(t - d, 0, None)
        y += _sweep(f + 900 * np.exp(-tt * 60), sr) * np.exp(-tt * 45) * (t >= d) * 0.35
    return y


def anchor(sr):  # anchor pin drops on the price axis: heavy metallic thunk + ring
    t = _t(1.1, sr)
    sub = _sweep(85 * np.exp(-t * 6) + 40, sr) * np.exp(-t * 4.5)
    ring = sum(np.sin(2 * np.pi * f * t) * np.exp(-t * d) / (i + 1) for i, (f, d) in enumerate(((310, 5), (742, 7), (1290, 10))))
    return sub + ring * 0.5 + _lp(_noise(len(t), 55), 0.4) * np.exp(-t * 40) * 0.5


def ambience(sr, dur):  # restaurant room tone: low murmur + rare distant cutlery (not peak-normalised; mixed by layout.py)
    t = _t(dur, sr)
    m = _lp(_noise(len(t), 61), 0.008) * 18
    m += _lp(_hp(_noise(len(t), 62), 0.02), 0.06) * 2.2 * (0.7 + 0.3 * np.sin(2 * np.pi * 0.37 * t))
    rng = np.random.default_rng(63)
    for _ in range(int(dur * 0.9)):
        d = rng.uniform(0.2, dur - 0.4)
        f = rng.uniform(2600, 5200)
        tt = np.clip(t - d, 0, None)
        m += np.sin(2 * np.pi * f * tt) * np.exp(-tt * 70) * (t >= d) * rng.uniform(0.05, 0.12)
    m = m / (np.abs(m).max() + 1e-9)
    fade = np.clip(t / 0.05, 0, 1) * np.clip((dur - t) / 0.4, 0, 1)
    return (m * fade).astype(np.float32)


def key(sr):  # clause lands: soft keyboard tick
    t = _t(0.06, sr)
    return _hp(_noise(len(t), 71), 0.3) * np.exp(-t * 140) * 0.7 + np.sin(2 * np.pi * 1850 * t) * np.exp(-t * 110) * 0.5


def hat(sr):  # closed hi-hat
    t = _t(0.09, sr)
    return _hp(_hp(_noise(len(t), 72), 0.6), 0.6) * np.exp(-t * 70)


def clap(sr):  # hand clap: three quick noise bursts + short room
    t = _t(0.3, sr)
    n = _hp(_lp(_noise(len(t), 73), 0.5), 0.08)
    env = np.zeros_like(t)
    for d in (0, 0.011, 0.022):
        tt = np.clip(t - d, 0, None)
        env += np.exp(-tt * 180) * (t >= d)
    env += np.exp(-np.clip(t - 0.03, 0, None) * 22) * 0.35 * (t >= 0.03)
    return n * env


def thump(sr):  # low kick-like thump on the downbeat
    t = _t(0.4, sr)
    return _sweep(110 * np.exp(-t * 22) + 45, sr) * np.exp(-t * 9) + _lp(_noise(len(t), 74), 0.3) * np.exp(-t * 80) * 0.3


def swell(sr):  # reverse swell into a card / phrase: rises over 1.05 s and stops dead on the slam
    t = _t(1.05, sr)
    raw = _noise(len(t), 75)
    x = (t / 1.05) ** 2  # opens up: dark noise -> bright noise
    n = _hp(_lp(raw, 0.06) * (1 - x) * 3 + _lp(raw, 0.45) * x, 0.02)
    tone = _sweep(300 + 900 * (t / 1.05) ** 3, sr) * 0.2
    return (n + tone) * (t / 1.05) ** 3


def decode(sr):  # 解码条 slides out: soft airy swipe + a fast rising shimmer of ticks, ends in a clean bell
    t = _t(0.9, sr)
    sw = _hp(_lp(_noise(len(t), 81), 0.3), 0.05) * np.exp(-((t - 0.12) / 0.09) ** 2) * 0.5
    ticks = np.zeros_like(t)
    for j in range(7):
        d = 0.04 + j * 0.032
        tt = np.clip(t - d, 0, None)
        ticks += np.sin(2 * np.pi * (1500 + 260 * j) * tt) * np.exp(-tt * 90) * (t >= d) * 0.45
    tb = np.clip(t - 0.27, 0, None)
    bell = (np.sin(2 * np.pi * 1568 * tb) + 0.5 * np.sin(2 * np.pi * 2349 * tb)) * np.exp(-tb * 6) * (t >= 0.27) * 0.6
    return sw + ticks + bell


SOUNDS = dict(decode=decode, key=key, hat=hat, clap=clap, thump=thump, swell=swell, strike=strike, slap=slap, cup=cup, clink=clink, splash=splash, anchor=anchor, impact=impact, boom=boom, hit=hit, whoosh=whoosh, send=send, recv=recv, clank=clank, shine=shine,
              tick=tick, warn=warn, crack=crack, glass=glass, thud=thud, stamp=stamp, pop2=pop2, pop=pop, flip=flip,
              riser=riser, paper=paper, slam=slam, snip=snip, rewind=rewind, up=up, group=group)
# mix gains (BGM sits at 0.82); quiet enough to sit under the music, loud enough to mark the hit
LEVEL = dict(decode=0.24, key=0.12, hat=1.0, clap=1.0, thump=1.0, swell=0.3, strike=0.22, slap=0.62, cup=0.3, clink=0.2, splash=0.26, anchor=0.5, impact=0.62, boom=0.7, hit=0.32, whoosh=0.2, send=0.16, recv=0.16, clank=0.3, shine=0.17, tick=0.2,
             warn=0.26, crack=0.34, glass=0.36, thud=0.42, stamp=0.42, pop2=0.17, pop=0.2, flip=0.3, riser=0.26,
             paper=0.3, slam=0.5, snip=0.18, rewind=0.3, up=0.2, group=0.2)


def bank(sr):
    out = {}
    for name, fn in SOUNDS.items():
        x = np.asarray(fn(sr), np.float64)
        x = x / (np.abs(x).max() + 1e-9)
        fade = np.minimum(1, (len(x) - np.arange(len(x))) / (0.01 * sr))
        x = (x * fade).astype(np.float32)
        out[name] = np.stack([x, x], 1)
    return out


def bank_one(name, sr):
    """One peak-normalised mono sound (for the percussion bus)."""
    x = np.asarray(SOUNDS[name](sr), np.float64)
    return (x / (np.abs(x).max() + 1e-9)).astype(np.float32)
