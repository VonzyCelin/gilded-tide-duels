// audio.js — fully synthesized WebAudio: card slaps, spell chimes, combat
// thuds, victory fanfare and a slow underwater ambience. No audio files.
'use strict';
var GT = window.GT;

GT.audio = (function () {
  let ctx = null, master = null, muted = false, ambienceOn = false;

  function ensure() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return true; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.5;
    master.connect(ctx.destination);
    return true;
  }

  function tone(freq, dur, type, vol, slideTo, delay) {
    if (!ensure()) return;
    const t0 = ctx.currentTime + (delay || 0);
    const osc = ctx.createOscillator(), gain = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    gain.gain.setValueAtTime(vol || 0.2, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain); gain.connect(master);
    osc.start(t0); osc.stop(t0 + dur + 0.02);
  }

  function noise(dur, vol, filterFreq, delay) {
    if (!ensure()) return;
    const t0 = ctx.currentTime + (delay || 0);
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource(); src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass'; filter.frequency.value = filterFreq || 1200;
    const gain = ctx.createGain(); gain.gain.value = vol || 0.25;
    src.connect(filter); filter.connect(gain); gain.connect(master);
    src.start(t0);
  }

  // A slow filtered-noise swell + distant bell, looped by re-scheduling.
  function ambience() {
    if (ambienceOn || !ensure()) return;
    ambienceOn = true;
    const swell = () => {
      if (!ambienceOn) return;
      noise(4.5, 0.035, 420);
      if (Math.random() < 0.6) tone(196 + Math.random() * 98, 2.2, 'sine', 0.025);
      setTimeout(swell, 4200);
    };
    swell();
  }

  const sounds = {
    click() { tone(660, 0.06, 'triangle', 0.12); },
    select() { tone(880, 0.08, 'triangle', 0.12, 1180); },
    summon() { noise(0.18, 0.2, 900); tone(196, 0.28, 'triangle', 0.22, 392); tone(523, 0.2, 'sine', 0.12, null, 0.06); },
    spell() { tone(1046, 0.3, 'sine', 0.16, 1568); tone(784, 0.34, 'sine', 0.12, 1175, 0.07); noise(0.25, 0.06, 3200); },
    attack() { noise(0.14, 0.3, 700); tone(140, 0.2, 'sawtooth', 0.16, 60); },
    hurt() { tone(220, 0.18, 'square', 0.1, 110); },
    draw() { noise(0.1, 0.08, 2400); },
    turn() { tone(523, 0.16, 'triangle', 0.16); tone(784, 0.22, 'triangle', 0.16, null, 0.12); },
    error() { tone(160, 0.16, 'square', 0.1, 120); },
    boss() { tone(98, 0.9, 'sawtooth', 0.22, 65); tone(147, 0.9, 'sawtooth', 0.14, 98, 0.1); noise(0.7, 0.12, 500); },
    win() { [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, 0.45, 'triangle', 0.2, null, i * 0.13)); },
    lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.5, 'triangle', 0.18, null, i * 0.17)); },
    coin() { tone(1568, 0.12, 'square', 0.08); tone(2093, 0.22, 'square', 0.08, null, 0.08); },
    draft() { tone(740, 0.14, 'triangle', 0.14); tone(988, 0.2, 'triangle', 0.14, null, 0.09); },
  };

  return {
    play(name) { if (!muted && sounds[name]) { try { sounds[name](); } catch (e) { /* no audio */ } } },
    startAmbience() { if (!muted) { try { ambience(); } catch (e) { /* no audio */ } } },
    setMuted(value) {
      muted = !!value;
      if (master) master.gain.value = muted ? 0 : 0.5;
      if (muted) ambienceOn = false;
    },
    isMuted() { return muted; },
    unlock() { try { ensure(); } catch (e) { /* no audio */ } },
  };
})();
