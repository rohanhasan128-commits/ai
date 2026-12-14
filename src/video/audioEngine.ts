import {
  DEFAULT_TIMELINE,
  SceneId,
  TOTAL_DURATION,
  TimelineConfig,
  buildTimeline,
} from './timeline';

export interface VoiceoverSegmentData {
  sceneId: number;
  voStart?: number;
  durationSec: number;
  audioBase64: string;
}

interface DecodedSegment {
  sceneId: SceneId;
  voStart: number;
  buffer: AudioBuffer;
}

function base64ToArrayBuffer(base64: string): ArrayBuffer {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

/**
 * Web Audio Engine:
 * - Synthesizes soft upbeat marimba/pad background music (108 BPM, kept low under voice)
 * - Schedules single-voice Bangla TTS segments aligned cleanly with zero overlap
 * - Provides mixed MediaStreamAudioDestinationNode for MP4/WebM export
 */
export class PromoAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private bgmGain: GainNode | null = null;
  private voGain: GainNode | null = null;
  private exportDest: MediaStreamAudioDestinationNode | null = null;
  private decodedSegments: DecodedSegment[] = [];
  private activeNodes: AudioNode[] = [];
  private bgmInterval: number | null = null;
  private nextStepTime = 0;
  private stepIndex = 0;
  private playbackStartCtxTime = 0;
  private playbackStartTimeline = 0;
  private totalDuration = TOTAL_DURATION;
  private isRunning = false;

  private bgmMuted = false;
  private voMuted = false;

  private ensureContext(): AudioContext {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 1;

      this.bgmGain = this.ctx.createGain();
      this.bgmGain.gain.value = this.bgmMuted ? 0 : 0.16;

      this.voGain = this.ctx.createGain();
      this.voGain.gain.value = this.voMuted ? 0 : 1.0;

      this.exportDest = this.ctx.createMediaStreamDestination();

      this.bgmGain.connect(this.masterGain);
      this.voGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);
      this.masterGain.connect(this.exportDest);
    }
    return this.ctx;
  }

  public async loadVoiceoverSegments(
    segments: VoiceoverSegmentData[],
  ): Promise<TimelineConfig> {
    const ctx = this.ensureContext();
    const rawDecoded: Array<{ sceneId: SceneId; buffer: AudioBuffer }> = [];
    const durationMap: Partial<Record<SceneId, number>> = {};

    for (const seg of segments) {
      const ab = base64ToArrayBuffer(seg.audioBase64);
      const audioBuffer = await ctx.decodeAudioData(ab);
      const sceneId = seg.sceneId as SceneId;
      rawDecoded.push({ sceneId, buffer: audioBuffer });
      durationMap[sceneId] = audioBuffer.duration;
    }

    const timeline = buildTimeline(durationMap);
    this.totalDuration = timeline.totalDuration;

    this.decodedSegments = rawDecoded.map((item) => {
      const scene =
        timeline.scenes.find((s) => s.id === item.sceneId) ??
        DEFAULT_TIMELINE.scenes[0];
      return {
        sceneId: item.sceneId,
        voStart: scene.voStart,
        buffer: item.buffer,
      };
    });

    return timeline;
  }

  public setTotalDuration(totalDuration: number): void {
    if (Number.isFinite(totalDuration) && totalDuration > 1) {
      this.totalDuration = totalDuration;
    }
  }

  public setMuted(options: { bgmMuted?: boolean; voMuted?: boolean }): void {
    if (typeof options.bgmMuted === 'boolean') {
      this.bgmMuted = options.bgmMuted;
      if (this.bgmGain && this.ctx) {
        this.bgmGain.gain.setTargetAtTime(
          this.bgmMuted ? 0 : 0.16,
          this.ctx.currentTime,
          0.05,
        );
      }
    }
    if (typeof options.voMuted === 'boolean') {
      this.voMuted = options.voMuted;
      if (this.voGain && this.ctx) {
        this.voGain.gain.setTargetAtTime(
          this.voMuted ? 0 : 1.0,
          this.ctx.currentTime,
          0.05,
        );
      }
    }
  }

  public getExportAudioStream(): MediaStream | null {
    this.ensureContext();
    return this.exportDest ? this.exportDest.stream : null;
  }

  public unlock(): void {
    const ctx = this.ensureContext();
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
  }

  public async startAt(timelineSeconds: number): Promise<void> {
    this.stop();
    const ctx = this.ensureContext();
    if (ctx.state === 'suspended') {
      await ctx.resume();
    }

    this.isRunning = true;
    const now = ctx.currentTime + 0.04;
    this.playbackStartCtxTime = now;
    this.playbackStartTimeline = timelineSeconds;

    // Schedule Bangla Voiceover segments with guaranteed non-overlapping timestamps
    if (this.voGain) {
      for (const seg of this.decodedSegments) {
        const segEnd = seg.voStart + seg.buffer.duration;
        if (segEnd <= timelineSeconds) continue;

        const src = ctx.createBufferSource();
        src.buffer = seg.buffer;
        src.connect(this.voGain);

        if (seg.voStart >= timelineSeconds) {
          const delay = seg.voStart - timelineSeconds;
          src.start(now + delay);
        } else {
          const offset = timelineSeconds - seg.voStart;
          src.start(now, offset);
        }
        this.activeNodes.push(src);
      }
    }

    // Start soft upbeat BGM scheduler (108 BPM = 0.2777s per 8th note)
    this.nextStepTime = now;
    this.stepIndex = Math.floor(timelineSeconds / 0.2777);
    this.scheduleBgmLookahead();
    this.bgmInterval = window.setInterval(() => {
      if (this.isRunning) {
        this.scheduleBgmLookahead();
      }
    }, 100);
  }

  private scheduleBgmLookahead(): void {
    if (!this.ctx || !this.bgmGain) return;
    const stepDur = 60 / 108 / 2; // 8th note at 108 BPM (~0.278s)
    const lookahead = 0.35;

    while (this.nextStepTime < this.ctx.currentTime + lookahead) {
      const currentTimeline =
        this.playbackStartTimeline +
        (this.nextStepTime - this.playbackStartCtxTime);
      if (currentTimeline >= this.totalDuration) break;

      // Soft ducking under voiceover segments
      const isVoiceActive = this.decodedSegments.some(
        (seg) =>
          currentTimeline >= seg.voStart - 0.1 &&
          currentTimeline <= seg.voStart + seg.buffer.duration + 0.12,
      );
      const targetBgmLevel = this.bgmMuted ? 0 : isVoiceActive ? 0.11 : 0.22;
      this.bgmGain.gain.setTargetAtTime(targetBgmLevel, this.nextStepTime, 0.08);

      this.playBgmStep(this.stepIndex, this.nextStepTime, currentTimeline);
      this.nextStepTime += stepDur;
      this.stepIndex++;
    }
  }

  private playBgmStep(
    step: number,
    when: number,
    timelineSec: number,
  ): void {
    if (!this.ctx || !this.bgmGain) return;

    // Gentle fade-out in final 1.2s
    const endFade =
      timelineSec > this.totalDuration - 1.2
        ? Math.max(0.05, (this.totalDuration - timelineSec) / 1.2)
        : 1;

    // Uplifting major progression in F major / D minor feel (bright & warm)
    const bar = Math.floor(step / 8) % 4;
    const arpStep = step % 8;

    const chordRoots = [174.61, 164.81, 146.83, 116.54]; // F3, E3, D3, Bb2
    const chordArps = [
      [349.23, 440.0, 523.25, 659.25, 523.25, 440.0, 587.33, 523.25], // Fmaj7
      [329.63, 392.0, 523.25, 659.25, 523.25, 392.0, 587.33, 523.25], // C/E
      [293.66, 349.23, 440.0, 523.25, 440.0, 349.23, 523.25, 440.0], // Dm7
      [233.08, 349.23, 440.0, 587.33, 440.0, 349.23, 523.25, 440.0], // Bbmaj7
    ];

    const freq = chordArps[bar][arpStep];
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, when);

    const accent = arpStep === 0 || arpStep === 3 || arpStep === 6 ? 0.24 : 0.14;
    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.linearRampToValueAtTime(accent * endFade, when + 0.014);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + 0.24);

    osc.connect(gain);
    gain.connect(this.bgmGain);
    osc.start(when);
    osc.stop(when + 0.26);

    if (arpStep === 0 || arpStep === 4) {
      const bassOsc = this.ctx.createOscillator();
      const bassGain = this.ctx.createGain();
      bassOsc.type = 'sine';
      bassOsc.frequency.setValueAtTime(chordRoots[bar] * 0.5, when);

      bassGain.gain.setValueAtTime(0.0001, when);
      bassGain.gain.linearRampToValueAtTime(0.32 * endFade, when + 0.025);
      bassGain.gain.exponentialRampToValueAtTime(0.0001, when + 0.45);

      bassOsc.connect(bassGain);
      bassGain.connect(this.bgmGain);
      bassOsc.start(when);
      bassOsc.stop(when + 0.48);
    }

    if (arpStep % 2 === 1) {
      const tickOsc = this.ctx.createOscillator();
      const tickGain = this.ctx.createGain();
      tickOsc.type = 'sine';
      tickOsc.frequency.setValueAtTime(3200, when);
      tickOsc.frequency.exponentialRampToValueAtTime(900, when + 0.03);
      tickGain.gain.setValueAtTime(0.035 * endFade, when);
      tickGain.gain.exponentialRampToValueAtTime(0.0001, when + 0.035);
      tickOsc.connect(tickGain);
      tickGain.connect(this.bgmGain);
      tickOsc.start(when);
      tickOsc.stop(when + 0.04);
    }
  }

  public stop(): void {
    this.isRunning = false;
    if (this.bgmInterval !== null) {
      window.clearInterval(this.bgmInterval);
      this.bgmInterval = null;
    }
    for (const node of this.activeNodes) {
      try {
        if ('stop' in node && typeof (node as AudioBufferSourceNode).stop === 'function') {
          (node as AudioBufferSourceNode).stop();
        }
        node.disconnect();
      } catch {
        // Ignore already stopped nodes
      }
    }
    this.activeNodes = [];
  }

  public dispose(): void {
    this.stop();
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}
