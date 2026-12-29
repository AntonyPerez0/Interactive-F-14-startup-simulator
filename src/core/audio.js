/* ============================================================
   CORE · AUDIO

   Everything here is synthesised in the browser but what the crew say, which is
   a computer's voice in small files of our own: tools/build-voices.py. Nothing is
   sampled from the game. This is the way out, the switches, the warnings and the
   crew's radio. The jet itself is in engine-sound.js.

   SAFETY, which shaped most of the decisions below:

   1. A limiter sits in front of the output. Whatever else goes wrong upstream,
      nothing reaches the ears above the ceiling.
   2. MAX_GAIN caps the master. The volume control moves within that, not past
      it, so there is no setting that is too loud.
   3. Every start and stop is ramped. An abrupt gain change is a click, and a
      click through headphones is the one thing here that could genuinely hurt.
   4. Sustained energy in the 2-5 kHz range is where ears fatigue fastest. The jet
      used to have none above 320 Hz. An engine without its whine is no engine, so
      now there is some, and this is how much: everything goes through a helmet that
      closes from 520 Hz up, and with an engine at idle and the canopy open, the worst
      there is, 2 to 5 kHz holds less than a tenth of the sound's power, 10 dB under
      the rest, and less than a hundredth above 5 kHz. The whine itself is at least
      8 dB under everything else, and no other thin line from 2 to 8 kHz stands clear of
      the noise round it. tests/sound.mjs measures that for every jet.
   5. It starts muted until asked for, and remembers the answer.

   Browsers will not let audio start before the user interacts with the page,
   which suits a trainer where everything is click-driven.
   ============================================================ */
import { createEngineSound } from './engine-sound.js';

const KEY_ON  = 'dcs-trainer-sound';
const KEY_VOICE = 'dcs-trainer-voice';
const KEY_VOL = 'dcs-trainer-volume';

const MAX_GAIN = 1.0;     // the slider spans the useful range; the limiter guards the top
/* The whole jet up or down, over the levels in its own profile. At 1 and the volume the page starts at, an idle is
   -28 to -34 dB RMS and full power in flight -24 to -28. The two sines and the noise that did this job before made
   -34 and -32, all of it under 320 Hz: weighted as an ear does, the engines are 6 to 14 dB louder than that at idle
   and 11 to 16 at full power. If that is too much for everybody, this is the one figure to turn. */
const AMBIENT  = 1;

const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : v; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, String(v)); } catch (e) { /* private mode */ } },
};

/* `profile` is what this jet sounds like: see engine-profile.js. `lines` is what its crew say: see radio-lines.js. */
export function createAudio(profile, lines = {}) {
  let ctx = null, master = null, limiter = null, bedGain = null, jet = null;
  let on = store.get(KEY_ON, '0') === '1';
  const savedVol = parseFloat(store.get(KEY_VOL, '0.7'));       // 0 is a real setting
  let vol = Number.isFinite(savedVol) ? Math.min(1, Math.max(0, savedVol)) : 0.7;

  /* ---------- one-time graph ---------- */
  function boot() {
    if (ctx) return true;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    try { ctx = new AC(); } catch (e) { return false; }

    /* The limiter is a safety net, not a tone control. Set too low it squashes
       everything and the whole mix goes quiet, which is exactly what happened
       the first time: a -18 dB threshold meant nothing ever got above a
       whisper. It sits near the top now and only catches genuine peaks. */
    limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -6;
    limiter.knee.value = 4;
    limiter.ratio.value = 12;
    limiter.attack.value = 0.003;
    limiter.release.value = 0.25;

    /* stopped from outside, by a call or by the browser: the next touch starts it again */
    ctx.onstatechange = () => { if (on && ctx.state !== 'running') armFirstGesture(); };

    master = ctx.createGain();
    master.gain.value = 0;
    master.connect(limiter).connect(ctx.destination);

    buildNoise();

    bedGain = ctx.createGain();
    bedGain.gain.value = AMBIENT;
    bedGain.connect(master);
    jet = createEngineSound(ctx, bedGain, profile);
    return true;
  }

  /* ---------- mechanical voices ----------
     Real switchgear is a broadband transient with a resonance, not a tone. So
     these are all short bursts of noise through a tight bandpass: the filter
     frequency is what makes one sound like a toggle and another like a detent. */
  let noiseBuf = null;
  function buildNoise() {
    noiseBuf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.4), ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }

  /* One transient: noise, a resonant band, and a fast decay. */
  function hit({ freq = 2000, q = 6, dur = 0.03, peak = 0.25, delay = 0, sweep = null }) {
    if (!on || !ctx || !noiseBuf) return;
    const t0 = now() + delay;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    src.playbackRate.value = 0.8 + Math.random() * 0.4;   // never twice the same

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(freq, t0);
    if (sweep) bp.frequency.exponentialRampToValueAtTime(sweep, t0 + dur);
    bp.Q.value = q;

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t0 + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

    src.connect(bp).connect(g).connect(master);
    src.start(t0);
    src.stop(t0 + dur + 0.05);
  }

  /* On and off, `chop` times a second, between 0 and 1. A stage of its own: added to the
     gain that swells, it would open that one half way in no time. */
  function chopper(chop) {
    const lfo = ctx.createOscillator(), half = ctx.createGain(), gate = ctx.createGain();
    lfo.type = 'square';
    lfo.frequency.value = chop;
    half.gain.value = 0.5;
    gate.gain.value = 0.5;
    lfo.connect(half).connect(gate.gain);
    return { lfo, gate };
  }

  /* An annunciator buzzer: a sawtooth chopped by a square LFO and filtered, which
     is far closer to electromechanical than a clean sine beep. */
  function buzz({ freq = 400, chop = 42, dur = 0.3, peak = 0.26, delay = 0,
                  attack = 0.012, bright = 2.2 }) {
    if (!on || !ctx) return;
    const t0 = now() + delay;
    const o = ctx.createOscillator();
    const { lfo, gate } = chopper(chop);
    const bp = ctx.createBiquadFilter();
    const g = ctx.createGain();

    o.type = 'sawtooth';
    o.frequency.value = freq;
    bp.type = 'bandpass';
    bp.frequency.value = freq * bright;
    bp.Q.value = 2.4;

    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(peak, t0 + attack);
    g.gain.setValueAtTime(peak, t0 + Math.max(attack + 0.02, dur - 0.06));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

    o.connect(bp).connect(gate).connect(g).connect(master);
    o.start(t0); lfo.start(t0);
    o.stop(t0 + dur + 0.05); lfo.stop(t0 + dur + 0.05);
  }

  const now = () => ctx.currentTime;

  /* Ramp rather than jump: every gain change here is a ramp, which is what
     keeps clicks out of the output. Where the last one had got to is worked out
     here, because not every browser says so when it is asked in the middle. */
  const ramps = new WeakMap();
  function ramp(param, to, secs = 0.25) {
    const t = now(), r = ramps.get(param);
    const from = r ? r.from + (r.to - r.from) * Math.min(1, (t - r.t) / r.secs) : param.value;
    param.cancelScheduledValues(t);
    param.setValueAtTime(from, t);
    param.linearRampToValueAtTime(to, t + secs);
    ramps.set(param, { from, to, t, secs });
  }

  function applyMaster() {
    if (!ctx) return;
    ramp(master.gain, on ? MAX_GAIN * vol : 0, 0.3);
  }

  /* ---------- one-shot voices ---------- */
  function blip({ freq = 880, type = 'sine', dur = 0.18, peak = 0.5, sweep = null, delay = 0 }) {
    if (!on || !ctx) return;
    const t0 = now() + delay;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t0);
    if (sweep) o.frequency.linearRampToValueAtTime(sweep, t0 + dur);
    // a short attack and a proper tail: no edges anywhere
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g).connect(master);
    o.start(t0);
    o.stop(t0 + dur + 0.05);
  }

  /* What a Sidewinder's seeker says in the headset. Looking, it growls: rough noise, low. On
     something hot it sings: higher, smooth, hardly wavering. It goes on for as long as
     the seeker looks, half a minute at times, so it is under the engines' own level
     and steps back once it has been noticed. `held`: uncaged, the same tone shifted, for a jet whose guide says it does. */
  const SEEKER = { growl: 0.90, lock: 0.036, held: 0.036 };       // narrow noise needs far more than a tone to be as loud
  /* And a radar warning receiver, for a jet whose guide says how it beeps: twice for somebody new, on and on
     when he tracks you, faster when he guides a missile. Beeps a second; the pitch is ours. Or, for the ALR-46 of the Phantom, only once each: `three` beeps in a
     second and a half for somebody new, and `seven` in the same time, at 1 kHz, for a launch.
     The Mirage's, all at 1 kHz: half a second for somebody new, the same chopped 25 times a second when he locks you, and that again every second while he guides a missile. */
  const WARNS = { heard: 0, three: 0, seven: 0, tracks: 2.5, guides: 7, vcmNew: 0, vcmLock: 0, vcmShot: 25 }, ONCE = { heard: [2, .22, 1180, .13], three: [3, .5, 1180, .16], seven: [7, .21, 1000, .1], vcmNew: [1, 0, 1000, .5], vcmLock: [12, .04, 1000, .03] };      // how many, seconds from one to the next, Hz, how long each
  function startWarning(kind) {
    const g = ctx.createGain(), from = [];
    if (!WARNS[kind]) { const [n, gap, freq, dur] = ONCE[kind]; for (let i = 0; i < n; i++) blip({ freq, type: 'triangle', dur, peak: .1, delay: i * gap }); }
    else {
      const o = ctx.createOscillator(), { lfo, gate } = chopper(WARNS[kind]), halves = kind === 'vcmShot' ? chopper(1) : null;
      o.type = 'triangle'; o.frequency.value = halves ? 1000 : 1180; g.gain.value = 0;
      (halves ? o.connect(gate).connect(halves.gate) : o.connect(gate)).connect(g).connect(master);
      from.push(o, lfo, ...(halves ? [halves.lfo] : [])); from.forEach(n => n.start());
      ramp(g.gain, .05, .1);
    }
    growl = { kind, from, g };
  }
  let growl = null;
  function startGrowl(kind) {
    if (kind in WARNS) return startWarning(kind);
    const t = now(), lock = kind !== 'growl', pitch = kind === 'held' ? 780 : 640, g = ctx.createGain(), ease = ctx.createGain(), waver = ctx.createGain(), lp = ctx.createBiquadFilter();
    const tone = (type, freq) => { const o = ctx.createOscillator(); o.type = type; o.frequency.value = freq; return o; };
    lp.type = 'lowpass';
    lp.frequency.value = 1400;                // keep it out of the harsh band
    g.gain.value = 0;
    ease.gain.setValueAtTime(1, t + 2.5);
    ease.gain.linearRampToValueAtTime(0.5, t + 7);

    const wave = tone('sine', lock ? 11 : 27), depth = ctx.createGain();
    waver.gain.value = lock ? 0.9 : 0.6;
    depth.gain.value = lock ? 0.1 : 0.4;
    wave.connect(depth).connect(waver.gain);

    const from = [wave];
    if (lock) from.push(tone('triangle', pitch), tone('triangle', pitch + 4));
    else {
      const rasp = ctx.createBufferSource(), body = ctx.createBiquadFilter();
      rasp.buffer = noiseBuf; rasp.loop = true;
      body.type = 'bandpass'; body.frequency.value = 330; body.Q.value = 1.6;
      rasp.connect(body).connect(lp);
      from.push(rasp);
    }
    from.slice(1).forEach(n => { if (n.frequency) n.connect(lp); });
    lp.connect(waver).connect(ease).connect(g).connect(master);
    from.forEach(n => n.start());
    ramp(g.gain, SEEKER[kind], 0.3);
    growl = { kind, from, g };
  }
  function stopGrowl() {
    if (!growl) return;
    const { from, g } = growl;
    growl = null;
    ramp(g.gain, 0, 0.12);
    from.forEach(n => { try { n.stop(now() + 0.2); } catch (e) { /* already stopped */ } });
  }

  /* The gun, heard through the airframe: the rounds run together into a rasp at `rate` a second, over a rumble. */
  let gun = null;
  function startGun(rate) {
    const g = ctx.createGain(), beat = ctx.createOscillator(), lp = ctx.createBiquadFilter(), rasp = ctx.createBufferSource(), chop = ctx.createGain(), depth = ctx.createGain(), low = ctx.createBiquadFilter();
    beat.type = 'sawtooth'; beat.frequency.value = rate;
    lp.type = 'lowpass'; lp.frequency.value = 620; low.type = 'lowpass'; low.frequency.value = 900;
    rasp.buffer = noiseBuf; rasp.loop = true;
    chop.gain.value = .5; depth.gain.value = .5; beat.connect(depth).connect(chop.gain);
    const own = ctx.createGain(); own.gain.value = .22;
    beat.connect(lp).connect(own).connect(g); rasp.connect(low).connect(chop).connect(g); g.connect(master);
    g.gain.value = 0; beat.start(); rasp.start(); ramp(g.gain, .62, .05);
    gun = { rate, from: [beat, rasp], g };
  }
  function stopGun() {
    if (!gun) return;
    const { from, g } = gun; gun = null;
    ramp(g.gain, 0, .09); from.forEach(n => { try { n.stop(now() + .25); } catch (e) { /* already stopped */ } });
  }

  const voices = {
    /* A toggle is two events: the lever breaking over, then seating. */
    click:   () => { hit({ freq: 2400, q: 7, dur: 0.020, peak: 0.80 });
                     hit({ freq: 780,  q: 3, dur: 0.045, peak: 0.43, delay: 0.018 }); },
    /* A detent is one sharp, bright tick. */
    detent:  () => hit({ freq: 3200, q: 9, dur: 0.014, peak: 0.70 }),
    /* A button is a duller press with a bit of body. */
    push:    () => { hit({ freq: 1300, q: 4, dur: 0.028, peak: 0.80 });
                     hit({ freq: 420,  q: 2, dur: 0.060, peak: 0.40, delay: 0.014 }); },
    /* A guard has to be lifted before it can be thrown. */
    guard:   () => { hit({ freq: 1700, q: 3, dur: 0.070, peak: 0.43, sweep: 900 });
                     hit({ freq: 2400, q: 7, dur: 0.020, peak: 0.77, delay: 0.085 }); },
    /* A lever is heavier and slower than a switch. */
    lever:   () => { hit({ freq: 900, q: 2, dur: 0.090, peak: 0.54, sweep: 480 });
                     hit({ freq: 600, q: 3, dur: 0.050, peak: 0.43, delay: 0.075 }); },

    /* An advisory, not an alarm. */
    caution: () => { buzz({ freq: 300, chop: 26, dur: 0.30, peak: 0.50,
                            attack: 0.05, bright: 1.7 });
                     buzz({ freq: 300, chop: 26, dur: 0.30, peak: 0.50,
                            attack: 0.05, bright: 1.7, delay: 0.42 }); },

    /* This one is for "that was wrong", which is not an emergency and happens
       often while learning. Three things make a sound startling: a fast attack,
       energy in the 2-4 kHz band where hearing is most sensitive, and
       insistent repetition. This has none of them — a slow swell, kept low and
       dull, said twice and then finished with. */
    warning: () => { buzz({ freq: 230, chop: 19, dur: 0.34, peak: 0.39,
                            attack: 0.075, bright: 1.5 });
                     buzz({ freq: 195, chop: 17, dur: 0.42, peak: 0.36,
                            attack: 0.085, bright: 1.5, delay: 0.30 }); },
    /* Relays closing: the sound of something coming alive. */
    good:    () => { hit({ freq: 1100, q: 4, dur: 0.035, peak: 0.78 });
                     hit({ freq: 1600, q: 5, dur: 0.030, peak: 0.70, delay: 0.070 }); },
    /* A rail launch is a whoosh, not a beep. */
    launch:  () => hit({ freq: 2600, q: 1.2, dur: 0.60, peak: 0.58, sweep: 180 }),
    lock:    () => hit({ freq: 2800, q: 8, dur: 0.030, peak: 0.43 }),
    aoa:     () => hit({ freq: 1500, q: 6, dur: 0.040, peak: 0.35 }),
  };

  /* ---------- crew speech ----------
     Each line is a small file: a computer's voice, a man's, already squeezed into the band
     of a radio by tools/build-voices.py. The browser's own speech did this once. It has
     whichever voice the phone has, often a woman's, and goes round Web Audio, so it could
     be neither put through a radio nor held under the limiter.

     Round a line go a click, a hiss for as long as it lasts, and a click: the ear blames
     the channel for what it hears, and that is most of what makes it a radio. */
  let speaking = store.get(KEY_VOICE, '1') === '1';
  const RADIO = 0.62;              // the files are all -20 dB RMS while somebody talks
  const clips = {};                // file: its sound, once fetched, or null if it cannot be had
  let talk = null;                 // who is on the air

  function clip(file) {
    if (!ctx || !file) return Promise.resolve(null);
    return clips[file] = clips[file] || bytes(file)
      .then(b => new Promise((ok, no) => { const p = ctx.decodeAudioData(b, ok, no); if (p && p.catch) p.catch(no); }))
      .catch(() => { clips[file] = null; return null; });         // asked for again the next time it is wanted
  }
  /* the single file carries them inside itself, where not every browser lets fetch look */
  const bytes = file => /^data:/.test(file)
    ? Promise.resolve(Uint8Array.from(atob(file.slice(file.indexOf(',') + 1)), c => c.charCodeAt(0)).buffer)
    : fetch(file).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); });
  /* all this jet's lines, as soon as somebody wants to hear them: a radio call that comes late is a wrong one */
  const fetchLines = () => { if (on && ctx && speaking) Object.values(lines).forEach(clip); };

  function hangUp(click) {
    if (!talk) return;
    const { nodes, gains, timer } = talk;
    talk = null;
    clearTimeout(timer);
    gains.forEach(g => ramp(g.gain, 0, 0.05));
    nodes.forEach(n => { try { n.stop(now() + 0.1); } catch (e) { /* already over */ } });
    if (click) hit({ freq: 1200, q: 3, dur: 0.055, peak: 0.12, sweep: 600 });     // squelch out
    if (bedGain) ramp(bedGain.gain, AMBIENT, 0.5);
  }

  function say(who, text) {
    if (!on || !speaking || !ctx) return;
    const asked = now(), file = lines[who + '|' + text], turn = say.turn = (say.turn || 0) + 1;
    if (!file) return;
    clip(file).then(sound => {
      /* one voice at a time, and nothing said long after it was meant */
      if (!sound || !on || !speaking || turn !== say.turn || now() - asked > 2.5) return;
      hangUp(false);
      hit({ freq: 1800, q: 5, dur: 0.035, peak: 0.20 });                           // squelch in

      const t0 = now() + 0.09, end = t0 + sound.duration + 0.07;
      const voice = ctx.createBufferSource(), level = ctx.createGain();
      voice.buffer = sound; level.gain.value = RADIO;
      voice.connect(level).connect(master);

      // the carrier: noise in the classic comms band, roughly 300 Hz to 3 kHz
      const hiss = ctx.createBufferSource(), air = ctx.createGain();
      hiss.buffer = noiseBuf; hiss.loop = true;
      const hp = ctx.createBiquadFilter(), lp = ctx.createBiquadFilter();
      hp.type = 'highpass'; hp.frequency.value = 320;
      lp.type = 'lowpass'; lp.frequency.value = 2900;
      air.gain.value = 0;
      hiss.connect(hp).connect(lp).connect(air).connect(master);
      ramp(air.gain, 0.045, 0.05);

      voice.start(t0); hiss.start();
      // pull the cockpit down while someone is talking, as a headset would
      ramp(bedGain.gain, AMBIENT * 0.45, 0.12);

      const mine = talk = { nodes: [voice, hiss], gains: [level, air] };
      const over = () => { if (talk === mine) hangUp(true); };
      voice.onended = over;
      // a floor, in case onended never arrives: the carrier must not stay open
      mine.timer = setTimeout(over, (end - now()) * 1000 + 250);
    });
  }

  /* An iPhone calls it 'interrupted' after a call or Siri, not 'suspended'. Anything but running is woken. */
  const wake = () => { if (ctx && ctx.state !== 'running') ctx.resume().catch(() => {}); };

  /* A remembered "on" cannot start anything by itself: browsers refuse audio
     until the user interacts with the page. So if sound was left on, wait for
     the first gesture and start it there. Without this the chip reads SOUND
     while nothing plays, and only toggling it off and on again wakes it up. */
  const WAKE = ['pointerdown', 'keydown', 'touchstart'];
  function go() {
    WAKE.forEach(e => document.removeEventListener(e, go, true));
    if (!on) return;
    if (!boot()) { on = false; return; }
    wake();
    applyMaster();
    fetchLines();
  }
  function armFirstGesture() { WAKE.forEach(e => document.addEventListener(e, go, true)); }
  if (on) armFirstGesture();

  /* Mobile suspends the context when the tab goes away and does not always
     bring it back, which sounds exactly like the bug above. And a page nobody
     looks at stands still, so its engines sink away until you are back. */
  if (typeof document !== 'undefined' && document.addEventListener) {
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible' && on) wake();
      if (document.visibilityState === 'hidden' && jet) { jet.set(null); stopGrowl(); stopGun(); }
    });
  }

  return {
    get on() { return on; },
    /* True only when sound is on AND actually running. */
    get live() { return !!(on && ctx && ctx.state === 'running'); },
    get speaking() { return speaking; },
    /* whether this jet has anybody who says anything */
    get voiceReady() { return Object.keys(lines).length > 0; },
    setSpeaking(want) {
      speaking = want;
      store.set(KEY_VOICE, want ? '1' : '0');
      if (want) fetchLines(); else if (ctx) hangUp(false);
    },
    say,
    get volume() { return vol; },

    /* Must be called from a click, or the browser will refuse. */
    enable(want) {
      on = want;
      store.set(KEY_ON, want ? '1' : '0');
      if (want && !boot()) { on = false; return false; }
      if (want) wake();
      applyMaster();
      if (want) fetchLines();
      if (!want) { stopGrowl(); stopGun(); if (jet) jet.set(null); }
      if (!want && ctx) hangUp(false);
      return on;
    },

    setVolume(v) {
      vol = Math.min(1, Math.max(0, v));
      store.set(KEY_VOL, vol.toFixed(2));
      applyMaster();
    },

    /* What there is to hear in the jet, every frame: see sound-state.js. Nothing at all
       while it does not run, as behind the menu, and it sinks away. */
    engines(state) { if (on && ctx) jet.set(state); },

    play(name) { if (on && ctx && voices[name]) voices[name](); },
    /* 'growl', 'lock', 'held', a warning ('heard', 'three', 'seven', 'tracks', 'guides') or null, as often as you like: what it is now, not what has changed. So it
       comes back with the sound, and it can never be left on. */
    growl(kind) {
      if (!on || !ctx || (growl ? growl.kind : null) === (kind || null)) return;
      stopGrowl();
      if (kind) startGrowl(kind);
    },
    /* rounds a second while the gun fires, or 0: every frame, like the seeker */
    gun(rate) {
      if (!on || !ctx) { return; }
      if ((gun ? gun.rate : 0) === rate) return;
      stopGun();
      if (rate) startGun(rate);
    },
  };
}
