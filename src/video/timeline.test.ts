import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_CONTACT_DETAILS,
  DEFAULT_TIMELINE,
  EXACT_SCREEN_TEXT,
  SCENES,
  SUBTITLE_CUES,
  buildTimeline,
  formatTimecode,
  getActiveSubtitle,
  getCalloutStates,
  getScene4BeatStates,
  getSceneAtTime,
  mapMasterTimeToClipTime,
} from './timeline';

test('default timeline spans all 5 scenes cleanly with zero gaps or overlaps', () => {
  assert.equal(SCENES.length, 5);
  assert.equal(SCENES[0].start, 0);
  assert.equal(SCENES[SCENES.length - 1].end, DEFAULT_TIMELINE.totalDuration);

  for (let i = 1; i < SCENES.length; i++) {
    assert.equal(SCENES[i].start, SCENES[i - 1].end);
    // Voiceover must never overlap previous scene's voiceover
    assert.ok(SCENES[i].voStart >= SCENES[i - 1].voMaxEnd);
    // Consecutive voiceovers transition near-instantly (under 0.5s)
    const gap = SCENES[i].voStart - SCENES[i - 1].voMaxEnd;
    assert.ok(gap >= 0.15 && gap <= 0.5, `unexpected gap ${gap} before scene ${SCENES[i].id}`);
  }
});

test('dynamic buildTimeline prevents Scene 4 long VO from overlapping Scene 5', () => {
  const custom = buildTimeline({
    1: 8.65,
    2: 1.71,
    3: 9.17,
    4: 22.8,
    5: 5.38,
  });

  const s4 = custom.scenes[3];
  const s5 = custom.scenes[4];

  assert.ok(s4.voMaxEnd - s4.voStart >= 22.79);
  assert.ok(s5.start > s4.voMaxEnd);
  assert.ok(s5.voStart > s4.voMaxEnd);
  assert.ok(s5.voStart - s4.voMaxEnd < 0.5);
  assert.ok(custom.totalDuration > s5.voMaxEnd);
});

test('getSceneAtTime resolves every scene boundary accurately', () => {
  for (const scene of SCENES) {
    assert.equal(getSceneAtTime(scene.start).scene.id, scene.id);
    assert.equal(getSceneAtTime(scene.end - 0.01).scene.id, scene.id);
  }
  assert.equal(getSceneAtTime(DEFAULT_TIMELINE.totalDuration).scene.id, 5);
});

test('mapMasterTimeToClipTime activates immediately in Scene 3 and spans the full clip', () => {
  const s2 = SCENES[1];
  const s3 = SCENES[2];
  const s4 = SCENES[3];

  assert.equal(mapMasterTimeToClipTime(s2.start + 0.2).isActive, false);

  const startPhase = mapMasterTimeToClipTime(s3.start + 0.1);
  assert.equal(startPhase.isActive, true);
  assert.equal(startPhase.phase, 'typing-1x');

  const midTime = s3.start + (s3.end - s3.start) * 0.3;
  const fastPhase = mapMasterTimeToClipTime(midTime);
  assert.equal(fastPhase.isActive, true);
  assert.equal(fastPhase.phase, 'typing-loading-3x');

  const lateTime = s3.start + (s3.end - s3.start) * 0.65;
  const resultsPhase = mapMasterTimeToClipTime(lateTime);
  assert.equal(resultsPhase.isActive, true);
  assert.equal(resultsPhase.phase, 'results-1x');

  assert.equal(mapMasterTimeToClipTime(s4.start + 0.1).isActive, false);
});

test('getCalloutStates shows Bangla callouts at catalog check and results windows', () => {
  const s3 = SCENES[2];
  const s3Dur = s3.end - s3.start;

  const before = getCalloutStates(s3.start + s3Dur * 0.1);
  assert.equal(before.liveCatalogVisible, false);
  assert.equal(before.priceStockVisible, false);

  // ~5.5s in clip (~33% of clip)
  const duringCatalog = getCalloutStates(s3.start + s3Dur * 0.34);
  assert.equal(duringCatalog.liveCatalogVisible, true);
  assert.ok(duringCatalog.liveCatalogProgress > 0.5);

  // ~10s in clip (~60% of clip)
  const duringResults = getCalloutStates(s3.start + s3Dur * 0.6);
  assert.equal(duringResults.liveCatalogVisible, false);
  assert.equal(duringResults.priceStockVisible, true);
  assert.ok(duringResults.priceStockProgress > 0.5);
});

test('getScene4BeatStates activates all 4 visual beats across Scene 4 VO', () => {
  const s4 = SCENES[3];
  const voDur = s4.voMaxEnd - s4.voStart;

  const beat1 = getScene4BeatStates(s4.voStart + voDur * 0.05);
  assert.ok(beat1.introPop > 0.2);
  assert.equal(beat1.customDesignActive, false);

  const beat2 = getScene4BeatStates(s4.voStart + voDur * 0.3);
  assert.ok(beat2.customDesignPop > 0.5);
  assert.equal(beat2.customDesignActive, true);

  const beat3 = getScene4BeatStates(s4.voStart + voDur * 0.6);
  assert.ok(beat3.stackPop > 0.5);
  assert.equal(beat3.stackActive, true);

  const beat4 = getScene4BeatStates(s4.voStart + voDur * 0.96);
  assert.ok(beat4.maintenancePop > 0.5);
  assert.ok(beat4.domainPop > 0.5);
  assert.ok(beat4.hostingPop > 0.5);
  assert.equal(beat4.bonusesActive, true);
});

test('Bangla on-screen strings and Scene 4, 5, and contact details match requirements', () => {
  assert.equal(EXACT_SCREEN_TEXT.calloutCatalog, 'লাইভ ক্যাটালগ');
  assert.equal(EXACT_SCREEN_TEXT.calloutPriceStock, 'দাম + স্টক');
  assert.equal(EXACT_SCREEN_TEXT.ctaHeadline, 'আজই যোগাযোগ করুন');
  assert.match(SCENES[3].voText, /১ বছরের ফ্রি মেইনটেন্যান্স/);
  assert.match(SCENES[4].voText, /Avado Tech-এর সাথে/);
  assert.equal(DEFAULT_CONTACT_DETAILS.pageName, 'Avado Tech');
  assert.equal(DEFAULT_CONTACT_DETAILS.whatsapp, '+8801722371905');
});

test('subtitles cover every scene across the full dynamic timeline', () => {
  for (const scene of SCENES) {
    const sceneCues = SUBTITLE_CUES.filter((c) => c.sceneId === scene.id);
    assert.ok(sceneCues.length >= 1);
    const mid = (scene.voStart + scene.voMaxEnd) / 2;
    const sub = getActiveSubtitle(mid);
    assert.equal(sub.visible, true);
    assert.ok(sub.text.length > 0);
  }
});

test('formatTimecode formats mm:ss cleanly', () => {
  assert.equal(formatTimecode(0), '00:00');
  assert.equal(formatTimecode(9), '00:09');
  assert.equal(formatTimecode(48), '00:48');
});
