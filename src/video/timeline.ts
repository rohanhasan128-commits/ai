export type SceneId = 1 | 2 | 3 | 4 | 5;

export interface SceneDefinition {
  id: SceneId;
  name: string;
  banglaLabel: string;
  start: number;
  end: number;
  voStart: number;
  voMaxEnd: number;
  voText: string;
}

export interface ContactDetails {
  pageName: string;
  whatsapp: string;
}

export const SCENE3_CLIP_DURATION = 16.634;

export const VIDEO_COLORS = {
  deepGreen: '#0B4A35',
  deepGreenDark: '#063223',
  deepGreenMid: '#116247',
  emeraldGlow: '#10B981',
  white: '#FFFFFF',
  warmYellow: '#F5C542',
  warmYellowBright: '#FCD34D',
  slateInk: '#0D1F18',
  mutedMint: '#A7D7C5',
} as const;

export const EXACT_SCREEN_TEXT = {
  calloutCatalog: 'লাইভ ক্যাটালগ',
  calloutPriceStock: 'দাম + স্টক',
  ctaHeadline: 'আজই যোগাযোগ করুন',
  brandName: 'Avado Tech',
  domainBadge: '.com',
  freeBadge: 'FREE',
} as const;

export const DEFAULT_CONTACT_DETAILS: ContactDetails = {
  pageName: 'Avado Tech',
  whatsapp: '+8801722371905',
};

interface SceneScriptTemplate {
  id: SceneId;
  name: string;
  banglaLabel: string;
  defaultVoDuration: number;
  leadIn: number;
  tailAfterVo: number;
  minSceneDuration: number;
  voText: string;
}

const SCENE_TEMPLATES: readonly SceneScriptTemplate[] = [
  {
    id: 1,
    name: 'Problem & Chatbot Intro',
    banglaLabel: 'সমস্যা ও সমাধান',
    defaultVoDuration: 8.65,
    leadIn: 0.15,
    tailAfterVo: 0.18,
    minSceneDuration: 6.0,
    voText:
      'ভাবুন তো, আপনার ওয়েবসাইটে যদি একটা চ্যাটবট থাকত — কাস্টমারকে আর প্রোডাক্ট খুঁজে বের করতে হতো না, কতক্ষণে ডেলিভারি হবে সেটাও এক মেসেজেই জানা যেত!',
  },
  {
    id: 2,
    name: 'Phone Reveal',
    banglaLabel: 'দেখুন কীভাবে কাজ করে',
    defaultVoDuration: 1.75,
    leadIn: 0.08,
    tailAfterVo: 0.14,
    minSceneDuration: 1.4,
    voText: 'দেখুন, কীভাবে কাজ করে!',
  },
  {
    id: 3,
    name: 'Live Catalog Demo',
    banglaLabel: 'লাইভ ডেমো',
    defaultVoDuration: 9.2,
    leadIn: 0.12,
    tailAfterVo: 0.25,
    minSceneDuration: 9.6,
    voText:
      'শুধু লিখুন — ২৫০০ টাকার মধ্যে কোন মাছ আছে? এআই সঙ্গে সঙ্গে লাইভ ক্যাটালগ থেকে দাম আর স্টকসহ সব অপশন দেখিয়ে দিচ্ছে!',
  },
  {
    id: 4,
    name: 'Stack & Free Bonuses',
    banglaLabel: 'ফিচার ও টেকনোলজি',
    defaultVoDuration: 21.5,
    leadIn: 0.12,
    tailAfterVo: 0.25,
    minSceneDuration: 10.0,
    voText:
      'Avado tech এআই চ্যাটবটসহ প্রফেশনাল ওয়েবসাইট। আপনি আপনার ইচ্ছামতো যেকোনো ডিজাইন ও ফিচার যুক্ত করে যেকোনো ক্যাটাগরির ওয়েবসাইট তৈরি করে নিতে পারবেন। আমাদের ওয়েবসাইটগুলো Node.js এবং React দিয়ে তৈরি, তাই আপনার ওয়েবসাইট হবে সুপারফাস্ট ও স্মুথ। এছাড়াও, পাচ্ছেন ১ বছরের ফ্রি মেইনটেন্যান্স, একটি .com ডোমেইন এবং ওয়েব হোস্টিং সম্পূর্ণ ফ্রিতে!',
  },
  {
    id: 5,
    name: 'Growth & Contact CTA',
    banglaLabel: 'আজই যোগাযোগ করুন',
    defaultVoDuration: 5.4,
    leadIn: 0.12,
    tailAfterVo: 0.75,
    minSceneDuration: 5.0,
    voText:
      'আপনার ব্যবসার জন্য প্রফেশনাল ওয়েবসাইট তৈরি করতে এবং ব্যবসাকে অনলাইনে প্রতিষ্ঠিত করতে চাইলে আজই যোগাযোগ করুন Avado Tech-এর সাথে।',
  },
] as const;

export interface SubtitleCue {
  sceneId: SceneId;
  start: number;
  end: number;
  text: string;
}

export interface TimelineConfig {
  scenes: readonly SceneDefinition[];
  totalDuration: number;
  subtitles: readonly SubtitleCue[];
}

function splitSubtitlePhrases(text: string): string[] {
  // Split into natural clauses on punctuation while preserving ".com" / "Node.js"
  const rawParts = text
    .split(/(?<=[।!?—,])\s+/)
    .map((part) => part.trim())
    .filter(Boolean);

  const chunks: string[] = [];
  for (const part of rawParts) {
    if (part.length <= 54) {
      chunks.push(part);
      continue;
    }
    const words = part.split(/\s+/);
    let current = '';
    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (candidate.length > 50 && current) {
        chunks.push(current);
        current = word;
      } else {
        current = candidate;
      }
    }
    if (current) chunks.push(current);
  }
  return chunks;
}

function buildSubtitlesForScenes(
  scenes: readonly SceneDefinition[],
): SubtitleCue[] {
  return scenes.flatMap((scene) => {
    const phrases = splitSubtitlePhrases(scene.voText);
    if (phrases.length === 0) return [];

    const totalStart = scene.voStart;
    const totalEnd = scene.voMaxEnd;
    const totalSpan = Math.max(0.4, totalEnd - totalStart);
    const weights = phrases.map((p) =>
      Math.max(6, p.replace(/\s+/g, '').length),
    );
    const weightSum = weights.reduce((acc, w) => acc + w, 0);

    let cursor = totalStart;
    return phrases.map((phrase, idx) => {
      const dur =
        idx === phrases.length - 1
          ? totalEnd - cursor
          : (weights[idx] / weightSum) * totalSpan;
      const cue: SubtitleCue = {
        sceneId: scene.id,
        start: cursor,
        end: cursor + dur,
        text: phrase,
      };
      cursor += dur;
      return cue;
    });
  });
}

/**
 * Dynamically builds a gap-free, overlap-free timeline from actual TTS segment durations.
 * Every scene transitions almost immediately (~0.25s breath) after the prior voiceover ends.
 */
export function buildTimeline(
  segmentDurations?: Partial<Record<SceneId, number>>,
): TimelineConfig {
  let cursor = 0;
  const scenes: SceneDefinition[] = SCENE_TEMPLATES.map((tpl) => {
    const rawDur = segmentDurations?.[tpl.id];
    const voDur =
      typeof rawDur === 'number' && Number.isFinite(rawDur) && rawDur > 0.3
        ? rawDur
        : tpl.defaultVoDuration;

    const start = Number(cursor.toFixed(3));
    const voStart = Number((start + tpl.leadIn).toFixed(3));
    const voMaxEnd = Number((voStart + voDur).toFixed(3));
    const end = Number(
      Math.max(voMaxEnd + tpl.tailAfterVo, start + tpl.minSceneDuration).toFixed(
        3,
      ),
    );

    cursor = end;
    return {
      id: tpl.id,
      name: tpl.name,
      banglaLabel: tpl.banglaLabel,
      start,
      end,
      voStart,
      voMaxEnd,
      voText: tpl.voText,
    };
  });

  const totalDuration = scenes[scenes.length - 1].end;
  const subtitles = buildSubtitlesForScenes(scenes);

  return {
    scenes,
    totalDuration,
    subtitles,
  };
}

export const DEFAULT_TIMELINE: TimelineConfig = buildTimeline();
export const SCENES: readonly SceneDefinition[] = DEFAULT_TIMELINE.scenes;
export const TOTAL_DURATION = DEFAULT_TIMELINE.totalDuration;
export const SUBTITLE_CUES: readonly SubtitleCue[] = DEFAULT_TIMELINE.subtitles;

export function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(1, value));
}

export function clampTime(
  t: number,
  totalDuration: number = DEFAULT_TIMELINE.totalDuration,
): number {
  if (!Number.isFinite(t)) return 0;
  return Math.max(0, Math.min(totalDuration, t));
}

export function easeOutCubic(x: number): number {
  const c = clamp01(x);
  return 1 - Math.pow(1 - c, 3);
}

export function easeInOutCubic(x: number): number {
  const c = clamp01(x);
  return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
}

export function springPop(x: number): number {
  const c = clamp01(x);
  if (c === 0) return 0;
  if (c === 1) return 1;
  const c4 = (2 * Math.PI) / 3;
  return Math.pow(2, -9 * c) * Math.sin((c * 10 - 0.75) * c4) + 1;
}

export interface ActiveSceneState {
  scene: SceneDefinition;
  localTime: number;
  progress: number;
}

export function getSceneAtTime(
  t: number,
  timeline: TimelineConfig = DEFAULT_TIMELINE,
): ActiveSceneState {
  const clamped = clampTime(t, timeline.totalDuration);
  const { scenes } = timeline;
  for (let i = 0; i < scenes.length; i++) {
    const s = scenes[i];
    const isLast = i === scenes.length - 1;
    if (clamped >= s.start && (clamped < s.end || (isLast && clamped <= s.end))) {
      const duration = Math.max(0.001, s.end - s.start);
      const localTime = clamped - s.start;
      return {
        scene: s,
        localTime,
        progress: clamp01(localTime / duration),
      };
    }
  }
  const fallback = scenes[0];
  return { scene: fallback, localTime: 0, progress: 0 };
}

/**
 * Maps master timeline t to the retimed Scene 3 H.264 clip (0..16.634s).
 * Plays seamlessly across Scene 3's exact dynamic duration with zero dead air.
 */
export function mapMasterTimeToClipTime(
  t: number,
  timeline: TimelineConfig = DEFAULT_TIMELINE,
): {
  isActive: boolean;
  clipTime: number;
  playbackRate: number;
  phase: 'idle' | 'typing-1x' | 'typing-loading-3x' | 'results-1x';
} {
  const clamped = clampTime(t, timeline.totalDuration);
  const scene3 = timeline.scenes[2];
  if (!scene3 || clamped < scene3.start || clamped >= scene3.end) {
    return { isActive: false, clipTime: 0, playbackRate: 1, phase: 'idle' };
  }
  const scene3Duration = Math.max(0.1, scene3.end - scene3.start);
  const local = clamped - scene3.start;
  const usableClipSpan = SCENE3_CLIP_DURATION - 0.04;
  const clipElapsed = Math.max(
    0,
    Math.min(SCENE3_CLIP_DURATION - 0.02, (local / scene3Duration) * usableClipSpan),
  );
  const playbackRate = Math.max(
    0.5,
    Math.min(2.5, usableClipSpan / scene3Duration),
  );

  let phase: 'typing-1x' | 'typing-loading-3x' | 'results-1x' = 'typing-1x';
  if (clipElapsed >= 6.667) {
    phase = 'results-1x';
  } else if (clipElapsed >= 3.0) {
    phase = 'typing-loading-3x';
  }
  return {
    isActive: true,
    clipTime: clipElapsed,
    playbackRate,
    phase,
  };
}

export interface CalloutVisualState {
  liveCatalogVisible: boolean;
  liveCatalogProgress: number;
  priceStockVisible: boolean;
  priceStockProgress: number;
}

/**
 * Computes exact animation state for Scene 3 callouts locked to clipTime:
 * - "লাইভ ক্যাটালগ" appears when "Checking live catalog..." is visible (~4.75s..6.85s in clip)
 * - "দাম + স্টক" appears when the fish results list appears (~6.75s..15.6s in clip)
 */
export function getCalloutStates(
  t: number,
  timeline: TimelineConfig = DEFAULT_TIMELINE,
): CalloutVisualState {
  const mapping = mapMasterTimeToClipTime(t, timeline);
  if (!mapping.isActive) {
    return {
      liveCatalogVisible: false,
      liveCatalogProgress: 0,
      priceStockVisible: false,
      priceStockProgress: 0,
    };
  }

  const ct = mapping.clipTime;

  const catStart = 4.75;
  const catEnd = 6.85;
  let liveCatalogProgress = 0;
  const liveCatalogVisible = ct >= catStart && ct <= catEnd;
  if (liveCatalogVisible) {
    if (ct < catStart + 0.35) {
      liveCatalogProgress = springPop((ct - catStart) / 0.35);
    } else if (ct > catEnd - 0.3) {
      liveCatalogProgress = clamp01((catEnd - ct) / 0.3);
    } else {
      liveCatalogProgress = 1;
    }
  }

  const priceStart = 6.75;
  const priceEnd = 15.6;
  let priceStockProgress = 0;
  const priceStockVisible = ct >= priceStart && ct <= priceEnd;
  if (priceStockVisible) {
    if (ct < priceStart + 0.45) {
      priceStockProgress = springPop((ct - priceStart) / 0.45);
    } else if (ct > priceEnd - 0.45) {
      priceStockProgress = clamp01((priceEnd - ct) / 0.45);
    } else {
      priceStockProgress = 1;
    }
  }

  return {
    liveCatalogVisible,
    liveCatalogProgress,
    priceStockVisible,
    priceStockProgress,
  };
}

export interface Scene4BeatStates {
  voProgress: number;
  introPop: number;
  customDesignPop: number;
  customDesignActive: boolean;
  stackPop: number;
  stackActive: boolean;
  maintenancePop: number;
  domainPop: number;
  hostingPop: number;
  bonusesActive: boolean;
}

/**
 * Synchronizes Scene 4's 4 spoken beats (Chatbot+Web, Custom Design & Categories,
 * Node.js+React Superfast, 1-Yr Maintenance + .com + Hosting Free) to actual VO progress.
 */
export function getScene4BeatStates(
  t: number,
  timeline: TimelineConfig = DEFAULT_TIMELINE,
): Scene4BeatStates {
  const scene4 = timeline.scenes[3];
  const voSpan = Math.max(0.5, scene4.voMaxEnd - scene4.voStart);
  const voProgress = clamp01((t - scene4.voStart) / voSpan);
  const local = Math.max(0, t - scene4.start);

  // Beat 1 (~0.00..0.16): AI Chatbot + Pro Website
  const introPop = springPop(clamp01((local - 0.08) / 0.55));

  // Beat 2 (~0.15..0.48): Custom Design, Features & Any Category
  const customDesignPop = springPop(clamp01((voProgress - 0.14) / 0.07));
  const customDesignActive = voProgress >= 0.15 && voProgress < 0.47;

  // Beat 3 (~0.46..0.74): Node.js + React Superfast & Smooth
  const stackPop = springPop(clamp01((voProgress - 0.45) / 0.07));
  const stackActive = voProgress >= 0.46 && voProgress < 0.73;

  // Beat 4 (~0.72..1.00): 1 Year Maintenance Free + .com Domain Free + Hosting Free
  const maintenancePop = springPop(clamp01((voProgress - 0.72) / 0.06));
  const domainPop = springPop(clamp01((voProgress - 0.80) / 0.06));
  const hostingPop = springPop(clamp01((voProgress - 0.88) / 0.06));
  const bonusesActive = voProgress >= 0.73;

  return {
    voProgress,
    introPop,
    customDesignPop,
    customDesignActive,
    stackPop,
    stackActive,
    maintenancePop,
    domainPop,
    hostingPop,
    bonusesActive,
  };
}

export function getActiveSubtitle(
  t: number,
  timeline: TimelineConfig = DEFAULT_TIMELINE,
): {
  visible: boolean;
  text: string;
  alpha: number;
} {
  const clamped = clampTime(t, timeline.totalDuration);
  for (const cue of timeline.subtitles) {
    if (clamped >= cue.start && clamped <= cue.end) {
      const fadeIn = clamp01((clamped - cue.start) / 0.12);
      const fadeOut = clamp01((cue.end - clamped) / 0.12);
      return {
        visible: true,
        text: cue.text,
        alpha: Math.min(fadeIn, fadeOut),
      };
    }
  }
  return { visible: false, text: '', alpha: 0 };
}

export function formatTimecode(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}
