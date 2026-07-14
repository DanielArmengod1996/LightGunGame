// Compact procedural audio keeps every sound original and available offline.
export class AudioSystem {
  constructor() {
    this.context = null;
    this.master = null;
    this.music = null;
    this.ambience = null;
    this.muted = false;
  }

  async init() {
    if (this.context) {
      if (this.context.state === 'suspended') await this.context.resume();
      return;
    }
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    this.context = new AudioContext();
    this.master = this.context.createGain();
    this.master.gain.value = .42;
    this.master.connect(this.context.destination);
    this.startAmbience();
    this.startMusic();
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.master && this.context) this.master.gain.setTargetAtTime(muted ? 0 : .42, this.context.currentTime, .03);
  }

  toggleMute() { this.setMuted(!this.muted); return this.muted; }

  tone({ frequency = 220, endFrequency = frequency, type = 'square', duration = .1, volume = .12, attack = .002, delay = 0 } = {}) {
    if (!this.context || !this.master) return;
    const t = this.context.currentTime + delay;
    const oscillator = this.context.createOscillator();
    const gain = this.context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(Math.max(10, frequency), t);
    oscillator.frequency.exponentialRampToValueAtTime(Math.max(10, endFrequency), t + duration);
    gain.gain.setValueAtTime(.0001, t);
    gain.gain.exponentialRampToValueAtTime(volume, t + attack);
    gain.gain.exponentialRampToValueAtTime(.0001, t + duration);
    oscillator.connect(gain).connect(this.master);
    oscillator.start(t); oscillator.stop(t + duration + .02);
  }

  noise(duration = .1, volume = .1, cutoff = 800, delay = 0) {
    if (!this.context || !this.master) return;
    const length = Math.floor(this.context.sampleRate * duration);
    const buffer = this.context.createBuffer(1, length, this.context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = this.context.createBufferSource();
    const filter = this.context.createBiquadFilter();
    const gain = this.context.createGain();
    filter.type = 'lowpass'; filter.frequency.value = cutoff;
    gain.gain.value = volume;
    source.buffer = buffer;
    source.connect(filter).connect(gain).connect(this.master);
    source.start(this.context.currentTime + delay);
  }

  shot() { this.noise(.09, .4, 1900); this.tone({ frequency: 145, endFrequency: 52, duration: .12, volume: .22 }); }
  empty() { this.tone({ frequency: 310, endFrequency: 230, duration: .06, volume: .16 }); }
  reload() {
    this.noise(.06, .12, 2600); this.tone({ frequency: 480, endFrequency: 260, duration: .07, volume: .08 });
    this.tone({ frequency: 180, endFrequency: 420, duration: .08, volume: .12, delay: .48 });
  }
  impact(headshot = false) { this.noise(.07, .16, headshot ? 2100 : 900); this.tone({ frequency: headshot ? 620 : 180, endFrequency: 90, duration: .08, volume: .09 }); }
  monster() { this.tone({ frequency: 82, endFrequency: 38, type: 'sawtooth', duration: .34, volume: .1 }); }
  hurt() { this.tone({ frequency: 95, endFrequency: 44, type: 'sawtooth', duration: .27, volume: .18 }); }
  civilian() { this.tone({ frequency: 520, endFrequency: 280, duration: .25, volume: .08 }); }
  door() { this.noise(.45, .07, 220); this.tone({ frequency: 54, endFrequency: 30, duration: .5, volume: .09 }); }
  pickup() { [0, .07, .14].forEach((delay, i) => this.tone({ frequency: 400 + i * 180, duration: .1, volume: .07, delay })); }
  alarm() { this.tone({ frequency: 660, endFrequency: 520, duration: .4, volume: .06 }); }
  explosion() { this.noise(.7, .45, 500); this.tone({ frequency: 82, endFrequency: 22, type: 'sawtooth', duration: .75, volume: .22 }); }
  boss() { this.tone({ frequency: 45, endFrequency: 31, type: 'sawtooth', duration: 1.2, volume: .18 }); }

  startAmbience() {
    if (!this.context || this.ambience) return;
    const hum = this.context.createOscillator();
    const wobble = this.context.createOscillator();
    const wobbleGain = this.context.createGain();
    const gain = this.context.createGain();
    hum.type = 'sawtooth'; hum.frequency.value = 43;
    wobble.frequency.value = .13; wobbleGain.gain.value = 4;
    wobble.connect(wobbleGain).connect(hum.frequency);
    gain.gain.value = .018;
    hum.connect(gain).connect(this.master); hum.start(); wobble.start();
    this.ambience = { hum, wobble, gain };
  }

  startMusic() {
    if (!this.context || this.music) return;
    const gain = this.context.createGain(); gain.gain.value = .045; gain.connect(this.master);
    const bass = this.context.createOscillator(); bass.type = 'square'; bass.frequency.value = 55; bass.connect(gain); bass.start();
    const pulse = this.context.createOscillator(); const pulseGain = this.context.createGain();
    pulse.frequency.value = 2.75; pulseGain.gain.value = .025; pulse.connect(pulseGain).connect(gain.gain); pulse.start();
    this.music = { bass, pulse, gain };
  }

  setIntensity(value) {
    if (!this.music || !this.context) return;
    this.music.gain.gain.setTargetAtTime(.025 + value * .06, this.context.currentTime, .2);
    this.music.bass.frequency.setTargetAtTime(48 + value * 24, this.context.currentTime, .25);
  }
}
