#!/usr/bin/env python3
"""What the crew say, spoken and put through a radio.

    python3 tools/build-voices.py --models DIR           what is new or gone
    python3 tools/build-voices.py --models DIR --all     every line again
    python3 tools/build-voices.py --models DIR --all --only jester

A browser's own speech was what did this. It has the voice the phone happens to have, a woman's as often as
not, and no page can put it through a radio: it never passes through Web Audio. So the lines are spoken here,
once, by a computer voice, squeezed into the band of a radio and saved as assets/voice/<hash>.mp3, with
src/core/radio-lines.js to say which is which. The hiss and the clicks round a call are made by the page.

A line is any 'Jester: …', 'WSO: …', 'Pilot: …', 'Ground: …' or 'Deck: …' written out whole in a jet's systems.js.

The voices are Piper's, from recordings that are in the public domain or CC0: see VOICES and CREDITS.md. Nobody
from any game, and nobody imitated. DIR holds <model>.onnx and <model>.onnx.json, from
https://huggingface.co/rhasspy/piper-voices (en/en_US/<name>/medium). Wants piper-tts, numpy, scipy, ffmpeg.
"""
import argparse, hashlib, io, json, pathlib, re, subprocess, wave

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT, LIST = ROOT / 'assets/voice', ROOT / 'src/core/radio-lines.js'
LINE = re.compile(r"""(['"`])((?:Jester|WSO|Pilot|Ground|Deck)\s*:\s*[^'"`]+)\1""", re.I)

# Everybody a man, and no two the same one. `pace` over 1 is slower; `pitch` over 1 is higher.
VOICES = {
    'jester': dict(model='joe', pace=1.02, pitch=1.07),         # back seat, busier
    'wso':    dict(model='john', pace=.98, pitch=1.05),        # another back seat, another man
    'pilot':  dict(model='norman', pace=1.06, pitch=.98),       # front seat, steadier
    'ground': dict(model='john', pace=1.02, pitch=1.0),
    'deck':   dict(model='john', pace=.98, pitch=1.04),
}

# How aircrew say things, versus how a synthesiser reads them. Without this,
# "AWG-9" comes out as "awg minus nine" and "AIM-54" as "aim fifty four".
SPOKEN = [
    (r'\bAWG-?9\b', 'A W G nine'), (r'\bAIM-?54\b', 'AIM fifty four'), (r'\bAIM-?7\b', 'AIM seven'), (r'\bAIM-?9\b', 'AIM nine'),
    (r'\bICS\b', 'I C S'), (r'\bA/G\b', 'air to ground'), (r'\bA/A\b', 'air to air'), (r'\bINS\b', 'I N S'), (r'\bTID\b', 'T I D'), (r'\bWCS\b', 'W C S'), (r'\bRWS\b', 'R W S'), (r'\bTWS\b', 'T W S'),
    (r'\bPD\b', 'P D'), (r'\bLSO\b', 'L S O'), (r'\bRIO\b', 'Rio'), (r'\bWSO\b', 'Wizzo'), (r'\bMSL\b', 'missile'), (r'\bSTBY\b', 'standby'),
    (r'\bAoA\b', 'angle of attack'), (r'\bkt\b', 'knots'), (r'\bft\b', 'feet'), (r'(\d)°', r'\1 degrees'),
    (r'\bNORM\b', 'norm'), (r'\bBATH\b', 'bath'), (r'\bNOW\b', 'now'), (r'\bCOARSE\b', 'coarse'), (r'\bMIN\b', 'minimum'), (r'\bFINE\b', 'fine'),
    (r'\bI C S comm check', 'I C S, comm check'),
]


def spoken(s):
    s = re.sub('[“”"]', '', s)
    for a, b in SPOKEN:
        s = re.sub(a, b, s)
    # a comma before a trailing clause: somewhere to breathe
    s = re.sub(r'\s+', ' ', re.sub(r' - |\s*—\s*', ', ', s)).strip()
    return s[0].upper() + s[1:]


def lines():
    """{ jet: [(who, text as the page has it)] }"""
    out = {}
    for f in sorted((ROOT / 'src/aircraft').glob('*/systems.js')):
        found = [re.split(r'\s*:\s*', m.group(2), maxsplit=1) for m in LINE.finditer(f.read_text())]
        if found:
            out[f.parent.name] = sorted({(w.lower(), t.strip()) for w, t in found})
    return out


def speak(model, text, v):
    from piper_tts import SynthesisConfig
    import numpy as np
    from scipy.signal import resample_poly
    b = io.BytesIO()
    with wave.open(b, 'wb') as w:
        model.synthesize_wav(text, w, syn_config=SynthesisConfig(length_scale=v['pace'] * v['pitch'], noise_scale=.55, noise_w_scale=.6))
    b.seek(0)
    with wave.open(b) as w:
        rate, x = w.getframerate(), np.frombuffer(w.readframes(w.getnframes()), '<i2') / 32768
    return rate, resample_poly(x, 100, round(100 * v['pitch']))        # played a little faster: higher, and `pace` allows for it


def radio(x, rate):
    """A microphone in a mask, a speech processor that squeezes everything to one loudness, and a headset."""
    import numpy as np
    from scipy.signal import butter, sosfilt, lfilter
    band = lambda y, lo, hi, n: sosfilt(butter(n, [lo, hi], 'band', fs=rate, output='sos'), y)
    loud = np.abs(x) > .006 * np.abs(x).max()                          # an L or a B starts softly: it must not be cut off
    a, z = np.argmax(loud), len(x) - np.argmax(loud[::-1])
    x = np.pad(x[max(0, a - int(.04 * rate)):z + int(.04 * rate)], (0, int(.03 * rate)))
    x = band(x, 300, 3000, 2)
    x = x + 1.1 * band(x, 1300, 2400, 1)                                # the honk of a small microphone
    env, e, up, down = np.empty_like(x), 0., np.exp(-1 / (.004 * rate)), np.exp(-1 / (.09 * rate))
    for i, v in enumerate(np.abs(x)):
        k = up if v > e else down
        e = env[i] = k * e + (1 - k) * v
    top = np.percentile(env, 95)
    x = x / np.maximum(env, .08 * top) ** .72                           # 4 to 1, and quiet ends of words come up
    x = np.tanh(1.5 * x / np.percentile(np.abs(x), 98))                 # driven until it rasps a little
    x = band(x, 320, 3000, 3)
    x = lfilter(*butter(1, 3000, fs=rate), x)
    said = np.convolve(x ** 2, np.ones(int(.05 * rate)) / int(.05 * rate), 'same')
    x = x * 10 ** (-20 / 20) / np.sqrt(said[said > .05 * said.max()].mean())      # every line as loud as the next: -20 dB RMS while he talks
    n = int(.008 * rate)
    x[:n] *= np.linspace(0, 1, n); x[-n:] *= np.linspace(1, 0, n)
    assert np.abs(x).max() < .7, 'a peak of %.2f' % np.abs(x).max()
    return x


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--models', type=pathlib.Path, required=True)
    ap.add_argument('--all', action='store_true')
    ap.add_argument('--only', choices=VOICES)
    o = ap.parse_args()
    import numpy as np
    from piper_tts import PiperVoice
    old = json.loads(re.search(r'LINES = (\{.*\});', LIST.read_text(), re.S).group(1)) if LIST.exists() else {}
    have = {k: f for jet in old.values() for k, f in jet.items() if (ROOT / f).exists()}
    OUT.mkdir(parents=True, exist_ok=True)
    models, made, new = {}, {}, {}
    for jet, said in lines().items():
        for who, text in said:
            key = who + '|' + text
            if key not in made:
                if key in have and not (o.all and o.only in (None, who)):
                    made[key] = have[key]
                else:
                    v = VOICES[who]
                    m = models.setdefault(v['model'], None) or models.__setitem__(v['model'], PiperVoice.load(o.models / (v['model'] + '.onnx'))) or models[v['model']]
                    rate, x = speak(m, spoken(text), v)
                    pcm = (radio(x, rate) * 32767).astype('<i2').tobytes()
                    mp3 = subprocess.run(['ffmpeg', '-v', 'error', '-f', 's16le', '-ar', str(rate), '-ac', '1', '-i', '-', '-map_metadata', '-1', '-b:a', '32k', '-f', 'mp3', '-'],
                                         input=pcm, capture_output=True, check=True).stdout
                    f = 'assets/voice/%s.mp3' % hashlib.sha1(mp3).hexdigest()[:10]
                    (ROOT / f).write_bytes(mp3)
                    made[key] = f
                    print('  %-7s %4.1f s  %s' % (who, len(pcm) / 2 / rate, spoken(text)))
            new.setdefault(jet, {})[key] = made[key]
    for f in OUT.glob('*.mp3'):
        if f.relative_to(ROOT).as_posix() not in made.values():
            f.unlink()
    LIST.write_text('/* Written by tools/build-voices.py. Do not edit. What the crew of each jet say, and the file it is spoken in. */\n'
                    'export const LINES = ' + json.dumps(new, indent=1, ensure_ascii=False) + ';\n')
    print('%d lines, %.0f KB' % (len(made), sum(f.stat().st_size for f in OUT.glob('*.mp3')) / 1000))


if __name__ == '__main__':
    main()
