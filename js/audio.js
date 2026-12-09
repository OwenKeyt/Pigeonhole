/* PIGEON, PLEASE! — Procedural Web Audio API Sound Effects Engine */

const AudioEngine = (() => {
  let ctx = null;
  let isMuted = false;

  function initCtx() {
    if (!ctx) {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (ctx.state === 'suspended') {
      ctx.resume();
    }
  }

  function playSound(generator) {
    if (isMuted) return;
    initCtx();
    try {
      generator(ctx);
    } catch (e) {
      console.warn("Audio error:", e);
    }
  }

  return {
    toggleMute() {
      isMuted = !isMuted;
      return isMuted;
    },
    isMuted() { return isMuted; },

    playBell() {
      playSound((c) => {
        const now = c.currentTime;
        const osc1 = c.createOscillator();
        const osc2 = c.createOscillator();
        const gain = c.createGain();

        osc1.type = 'sine';
        osc1.frequency.setValueAtTime(1200, now);
        osc1.frequency.exponentialRampToValueAtTime(1050, now + 0.6);

        osc2.type = 'triangle';
        osc2.frequency.setValueAtTime(1850, now);
        osc2.frequency.exponentialRampToValueAtTime(1600, now + 0.4);

        gain.gain.setValueAtTime(0.35, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.8);

        const filter = c.createBiquadFilter();
        filter.type = 'highpass';
        filter.frequency.setValueAtTime(800, now);

        osc1.connect(gain);
        osc2.connect(gain);
        gain.connect(filter);
        filter.connect(c.destination);

        osc1.start(now);
        osc2.start(now);
        osc1.stop(now + 0.8);
        osc2.stop(now + 0.8);
      });
    },

    playStamp() {
      playSound((c) => {
        const now = c.currentTime;
        const bufferSize = c.sampleRate * 0.25;
        const buffer = c.createBuffer(1, bufferSize, c.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
          data[i] = Math.random() * 2 - 1;
        }

        const noise = c.createBufferSource();
        noise.buffer = buffer;

        const filter = c.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(140, now);
        filter.frequency.exponentialRampToValueAtTime(40, now + 0.15);

        const gainNoise = c.createGain();
        gainNoise.gain.setValueAtTime(0.8, now);
        gainNoise.gain.exponentialRampToValueAtTime(0.001, now + 0.18);

        const osc = c.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(85, now);
        osc.frequency.exponentialRampToValueAtTime(35, now + 0.12);

        const oscGain = c.createGain();
        oscGain.gain.setValueAtTime(0.6, now);
        oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);

        noise.connect(filter);
        filter.connect(gainNoise);
        gainNoise.connect(c.destination);

        osc.connect(oscGain);
        oscGain.connect(c.destination);

        noise.start(now);
        noise.stop(now + 0.25);
        osc.start(now);
        osc.stop(now + 0.25);
      });
    },

    playTube() {
      playSound((c) => {
        const now = c.currentTime;
        const duration = 0.6;
        const bufferSize = c.sampleRate * duration;
        const buffer = c.createBuffer(1, bufferSize, c.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
          data[i] = Math.random() * 2 - 1;
        }

        const noise = c.createBufferSource();
        noise.buffer = buffer;

        const filter = c.createBiquadFilter();
        filter.type = 'bandpass';
        filter.Q.setValueAtTime(3, now);
        filter.frequency.setValueAtTime(300, now);
        filter.frequency.exponentialRampToValueAtTime(1200, now + duration * 0.7);

        const gain = c.createGain();
        gain.gain.setValueAtTime(0.01, now);
        gain.gain.linearRampToValueAtTime(0.4, now + duration * 0.4);
        gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

        const popOsc = c.createOscillator();
        popOsc.type = 'triangle';
        popOsc.frequency.setValueAtTime(120, now + duration * 0.75);
        popOsc.frequency.exponentialRampToValueAtTime(40, now + duration);

        const popGain = c.createGain();
        popGain.gain.setValueAtTime(0, now);
        popGain.gain.setValueAtTime(0.5, now + duration * 0.75);
        popGain.gain.exponentialRampToValueAtTime(0.001, now + duration);

        noise.connect(filter);
        filter.connect(gain);
        gain.connect(c.destination);

        popOsc.connect(popGain);
        popGain.connect(c.destination);

        noise.start(now);
        noise.stop(now + duration);
        popOsc.start(now + duration * 0.75);
        popOsc.stop(now + duration);
      });
    },

    playPaper() {
      playSound((c) => {
        const now = c.currentTime;
        const duration = 0.35;
        const bufferSize = c.sampleRate * duration;
        const buffer = c.createBuffer(1, bufferSize, c.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
          data[i] = Math.random() * 2 - 1;
        }

        const noise = c.createBufferSource();
        noise.buffer = buffer;

        const filter = c.createBiquadFilter();
        filter.type = 'bandpass';
        filter.Q.setValueAtTime(1, now);
        filter.frequency.setValueAtTime(2000, now);
        filter.frequency.linearRampToValueAtTime(1000, now + duration);

        const gain = c.createGain();
        gain.gain.setValueAtTime(0.12, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

        noise.connect(filter);
        filter.connect(gain);
        gain.connect(c.destination);

        noise.start(now);
        noise.stop(now + duration);
      });
    },

    playCoo() {
      playSound((c) => {
        const now = c.currentTime;
        const osc = c.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(260, now);
        osc.frequency.linearRampToValueAtTime(290, now + 0.12);
        osc.frequency.linearRampToValueAtTime(240, now + 0.25);
        osc.frequency.linearRampToValueAtTime(270, now + 0.4);
        osc.frequency.linearRampToValueAtTime(220, now + 0.55);

        const gain = c.createGain();
        gain.gain.setValueAtTime(0.01, now);
        gain.gain.linearRampToValueAtTime(0.22, now + 0.1);
        gain.gain.linearRampToValueAtTime(0.15, now + 0.25);
        gain.gain.linearRampToValueAtTime(0.2, now + 0.4);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.6);

        osc.connect(gain);
        gain.connect(c.destination);

        osc.start(now);
        osc.stop(now + 0.6);
      });
    },

    playBonk() {
      playSound((c) => {
        const now = c.currentTime;
        const osc = c.createOscillator();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(180, now);
        osc.frequency.exponentialRampToValueAtTime(90, now + 0.12);

        const gain = c.createGain();
        gain.gain.setValueAtTime(0.35, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);

        osc.connect(gain);
        gain.connect(c.destination);

        osc.start(now);
        osc.stop(now + 0.16);
      });
    },

    playCoin() {
      playSound((c) => {
        const now = c.currentTime;
        const osc = c.createOscillator();
        osc.type = 'sine';
        const pitch = 2200 + Math.random() * 800;
        osc.frequency.setValueAtTime(pitch, now);
        osc.frequency.exponentialRampToValueAtTime(pitch * 0.9, now + 0.15);

        const gain = c.createGain();
        gain.gain.setValueAtTime(0.25, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);

        osc.connect(gain);
        gain.connect(c.destination);

        osc.start(now);
        osc.stop(now + 0.2);
      });
    },

    playLock() {
      playSound((c) => {
        const now = c.currentTime;
        const osc1 = c.createOscillator();
        osc1.type = 'triangle';
        osc1.frequency.setValueAtTime(450, now);
        osc1.frequency.exponentialRampToValueAtTime(150, now + 0.08);

        const gain1 = c.createGain();
        gain1.gain.setValueAtTime(0.35, now);
        gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.08);

        const osc2 = c.createOscillator();
        osc2.type = 'sine';
        osc2.frequency.setValueAtTime(1200, now + 0.02);
        osc2.frequency.exponentialRampToValueAtTime(800, now + 0.08);

        const gain2 = c.createGain();
        gain2.gain.setValueAtTime(0, now);
        gain2.gain.setValueAtTime(0.25, now + 0.02);
        gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.08);

        osc1.connect(gain1);
        gain1.connect(c.destination);

        osc2.connect(gain2);
        gain2.connect(c.destination);

        osc1.start(now);
        osc1.stop(now + 0.1);
        osc2.start(now + 0.02);
        osc2.stop(now + 0.1);
      });
    },

    playCitationHiss() {
      playSound((c) => {
        const now = c.currentTime;
        const duration = 0.5;
        const bufferSize = c.sampleRate * duration;
        const buffer = c.createBuffer(1, bufferSize, c.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
          data[i] = Math.random() * 2 - 1;
        }

        const noise = c.createBufferSource();
        noise.buffer = buffer;

        const filter = c.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(350, now);
        filter.Q.setValueAtTime(2, now);

        const gain = c.createGain();
        gain.gain.setValueAtTime(0.3, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

        const osc = c.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(110, now);

        const oscGain = c.createGain();
        oscGain.gain.setValueAtTime(0.25, now);
        oscGain.gain.exponentialRampToValueAtTime(0.001, now + duration);

        noise.connect(filter);
        filter.connect(gain);
        gain.connect(c.destination);

        osc.connect(oscGain);
        oscGain.connect(c.destination);

        noise.start(now);
        noise.stop(now + duration);
        osc.start(now);
        osc.stop(now + duration);
      });
    }
  };
})();
