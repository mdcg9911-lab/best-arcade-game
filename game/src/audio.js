// Sound, synthesized live with WebAudio: no audio files, nothing to download.
// Every effect is a few oscillators through one master gain. Audio stays off
// until the player's first gesture (browsers require it) and in screenshot or
// self-test runs it is never started at all.

export function createAudio() {
  let context = null;
  let master = null;
  let muted = false;

  function ensure() {
    if (context) return true;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return false;
      context = new AudioContext();
      master = context.createGain();
      master.gain.value = 0.16;
      master.connect(context.destination);
      return true;
    } catch {
      return false;
    }
  }

  /** Call from a real user gesture (key or click) to unlock sound. */
  function unlock() {
    if (!ensure()) return;
    if (context.state === 'suspended') context.resume().catch(() => {});
  }

  function tone({ frequency, endFrequency, duration, type = 'sine', volume = 1, when = 0 }) {
    if (!context || !master || muted) return;
    const start = context.currentTime + when;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, start);
    if (endFrequency !== undefined) {
      oscillator.frequency.exponentialRampToValueAtTime(Math.max(1, endFrequency), start + duration);
    }
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    oscillator.connect(gain);
    gain.connect(master);
    oscillator.start(start);
    oscillator.stop(start + duration + 0.05);
  }

  function noise({ duration, volume = 1, lowpass = 1200 }) {
    if (!context || !master || muted) return;
    const start = context.currentTime;
    const length = Math.max(1, Math.floor(context.sampleRate * duration));
    const buffer = context.createBuffer(1, length, context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = context.createBufferSource();
    source.buffer = buffer;
    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const gain = context.createGain();
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    source.start(start);
  }

  return {
    unlock,
    get muted() {
      return muted;
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    /** Pickup blip: pitch climbs with the combo multiplier. */
    pickup(multiplier) {
      const base = 520 * Math.pow(1.059463, Math.min(12, multiplier - 1) * 2);
      tone({ frequency: base, endFrequency: base * 1.5, duration: 0.12, type: 'sine', volume: 0.9 });
      tone({ frequency: base * 2, duration: 0.07, type: 'triangle', volume: 0.35 });
    },
    /** Near-miss dare: a quick rising whoosh. */
    dare() {
      tone({ frequency: 300, endFrequency: 980, duration: 0.16, type: 'sawtooth', volume: 0.28 });
    },
    /** Hull hit: noise burst plus a low thud. */
    explosion() {
      noise({ duration: 0.5, volume: 1, lowpass: 900 });
      tone({ frequency: 160, endFrequency: 42, duration: 0.45, type: 'sine', volume: 1 });
    },
    /** Wave clear: a short rising arpeggio. */
    waveClear() {
      [523, 659, 784, 1047].forEach((frequency, i) => {
        tone({ frequency, duration: 0.16, type: 'triangle', volume: 0.7, when: i * 0.09 });
      });
    },
    /** Menu click / launch. */
    click() {
      tone({ frequency: 660, endFrequency: 880, duration: 0.08, type: 'square', volume: 0.25 });
    },
  };
}
