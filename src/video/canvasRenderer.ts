import {
  ContactDetails,
  DEFAULT_TIMELINE,
  EXACT_SCREEN_TEXT,
  SceneDefinition,
  TimelineConfig,
  VIDEO_COLORS,
  clamp01,
  easeInOutCubic,
  easeOutCubic,
  getActiveSubtitle,
  getCalloutStates,
  getScene4BeatStates,
  springPop,
} from './timeline';

export const LOGICAL_WIDTH = 1080;
export const LOGICAL_HEIGHT = 1920;

export interface RenderFrameInput {
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  time: number;
  videoEl: HTMLVideoElement | null;
  contact: ContactDetails;
  timeline?: TimelineConfig;
}

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawBackdrop(ctx: CanvasRenderingContext2D, time: number): void {
  // Base deep green gradient (#0B4A35 -> #063223)
  const bg = ctx.createLinearGradient(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
  bg.addColorStop(0, VIDEO_COLORS.deepGreen);
  bg.addColorStop(0.55, '#093E2C');
  bg.addColorStop(1, VIDEO_COLORS.deepGreenDark);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

  // Subtle ambient radial glow
  const glowX = LOGICAL_WIDTH * 0.5 + Math.sin(time * 0.4) * 60;
  const glowY = LOGICAL_HEIGHT * 0.42 + Math.cos(time * 0.35) * 45;
  const radial = ctx.createRadialGradient(glowX, glowY, 60, glowX, glowY, 760);
  radial.addColorStop(0, 'rgba(16, 185, 129, 0.16)');
  radial.addColorStop(0.5, 'rgba(245, 197, 66, 0.05)');
  radial.addColorStop(1, 'rgba(6, 50, 35, 0)');
  ctx.fillStyle = radial;
  ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

  // Clean subtle geometric dot grid
  ctx.fillStyle = 'rgba(255, 255, 255, 0.045)';
  const step = 90;
  for (let gx = 45; gx < LOGICAL_WIDTH; gx += step) {
    for (let gy = 60; gy < LOGICAL_HEIGHT; gy += step) {
      ctx.beginPath();
      ctx.arc(gx, gy, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawClockIcon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  time: number,
): void {
  ctx.save();
  ctx.translate(cx, cy);

  // Soft shadow disc
  ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
  ctx.beginPath();
  ctx.arc(0, 10, radius, 0, Math.PI * 2);
  ctx.fill();

  // Outer warm yellow ring
  ctx.fillStyle = VIDEO_COLORS.warmYellow;
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.fill();

  // Inner white clock face
  ctx.fillStyle = VIDEO_COLORS.white;
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.82, 0, Math.PI * 2);
  ctx.fill();

  // Tick marks
  ctx.strokeStyle = VIDEO_COLORS.deepGreen;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * radius * 0.58, Math.sin(a) * radius * 0.58);
    ctx.lineTo(Math.cos(a) * radius * 0.72, Math.sin(a) * radius * 0.72);
    ctx.stroke();
  }

  // Animated hands
  const minAngle = time * 1.4 - Math.PI / 2;
  const hourAngle = time * 0.35 - Math.PI / 4;

  ctx.strokeStyle = VIDEO_COLORS.deepGreen;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(Math.cos(hourAngle) * radius * 0.4, Math.sin(hourAngle) * radius * 0.4);
  ctx.stroke();

  ctx.strokeStyle = '#D97706';
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(Math.cos(minAngle) * radius * 0.62, Math.sin(minAngle) * radius * 0.62);
  ctx.stroke();

  ctx.fillStyle = VIDEO_COLORS.deepGreen;
  ctx.beginPath();
  ctx.arc(0, 0, 6, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawDeliveryTruckIcon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number,
  time: number,
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  // Badge backing circle
  ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
  ctx.beginPath();
  ctx.arc(0, 0, 74, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(245, 197, 66, 0.45)';
  ctx.lineWidth = 3;
  ctx.stroke();

  const bounce = Math.sin(time * 8) * 2.2;
  ctx.translate(0, bounce);

  // Speed lines
  ctx.strokeStyle = VIDEO_COLORS.warmYellow;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  const lineShift = (time * 30) % 14;
  ctx.beginPath();
  ctx.moveTo(-58 - lineShift * 0.3, -12);
  ctx.lineTo(-42 - lineShift * 0.3, -12);
  ctx.moveTo(-64 - lineShift * 0.2, 4);
  ctx.lineTo(-45 - lineShift * 0.2, 4);
  ctx.stroke();

  // Cargo box
  ctx.fillStyle = VIDEO_COLORS.white;
  roundRectPath(ctx, -38, -24, 48, 36, 6);
  ctx.fill();

  // Warm yellow stripe on truck
  ctx.fillStyle = VIDEO_COLORS.warmYellow;
  ctx.fillRect(-38, -8, 48, 7);

  // Cab
  ctx.fillStyle = '#E2F5ED';
  ctx.beginPath();
  ctx.moveTo(12, -14);
  ctx.lineTo(32, -14);
  ctx.lineTo(42, 0);
  ctx.lineTo(42, 12);
  ctx.lineTo(12, 12);
  ctx.closePath();
  ctx.fill();

  // Cab window
  ctx.fillStyle = VIDEO_COLORS.deepGreen;
  ctx.beginPath();
  ctx.moveTo(17, -9);
  ctx.lineTo(29, -9);
  ctx.lineTo(36, 0);
  ctx.lineTo(17, 0);
  ctx.closePath();
  ctx.fill();

  // Wheels
  for (const wx of [-20, 26]) {
    ctx.fillStyle = VIDEO_COLORS.deepGreenDark;
    ctx.beginPath();
    ctx.arc(wx, 15, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = VIDEO_COLORS.warmYellow;
    ctx.beginPath();
    ctx.arc(wx, 15, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawConfusedCustomer(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  time: number,
  chatbotAppeared: boolean,
): void {
  ctx.save();
  ctx.translate(cx, cy);

  const sway = Math.sin(time * 2.2) * 0.04;
  ctx.rotate(sway);

  // Shoulders / torso
  ctx.fillStyle = VIDEO_COLORS.warmYellow;
  roundRectPath(ctx, -78, 48, 156, 130, 52);
  ctx.fill();

  // Shirt collar detail
  ctx.fillStyle = VIDEO_COLORS.white;
  ctx.beginPath();
  ctx.moveTo(-26, 48);
  ctx.lineTo(0, 78);
  ctx.lineTo(26, 48);
  ctx.closePath();
  ctx.fill();

  // Head
  ctx.fillStyle = '#FCD9B6';
  ctx.beginPath();
  ctx.arc(0, 0, 56, 0, Math.PI * 2);
  ctx.fill();

  // Hair
  ctx.fillStyle = '#132A20';
  ctx.beginPath();
  ctx.arc(0, -14, 57, Math.PI * 0.95, Math.PI * 2.05);
  ctx.quadraticCurveTo(36, -34, 0, -24);
  ctx.quadraticCurveTo(-36, -34, -56, -10);
  ctx.fill();

  // Facial expression: confused brows before chatbot, relieved smile after
  ctx.strokeStyle = '#132A20';
  ctx.lineWidth = 4.5;
  ctx.lineCap = 'round';
  ctx.fillStyle = '#132A20';

  // Eyes looking toward the grocery card on the right
  ctx.beginPath();
  ctx.arc(14, -4, 4.5, 0, Math.PI * 2);
  ctx.arc(-14, -4, 4.5, 0, Math.PI * 2);
  ctx.fill();

  if (!chatbotAppeared) {
    // Furrowed brows
    ctx.beginPath();
    ctx.moveTo(-24, -18);
    ctx.lineTo(-6, -13);
    ctx.moveTo(6, -15);
    ctx.lineTo(24, -20);
    ctx.stroke();

    // Wavy uncertain mouth
    ctx.beginPath();
    ctx.moveTo(-12, 22);
    ctx.quadraticCurveTo(-4, 17, 0, 22);
    ctx.quadraticCurveTo(4, 27, 14, 21);
    ctx.stroke();

    // Hand scratching head
    const handBob = Math.sin(time * 5.2) * 5;
    ctx.save();
    ctx.translate(-54, -28 + handBob);
    ctx.fillStyle = '#FCD9B6';
    ctx.beginPath();
    ctx.arc(0, 0, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Floating question marks
    const q1 = Math.sin(time * 3.5) * 8;
    const q2 = Math.cos(time * 3.1) * 7;
    ctx.font = '700 48px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = VIDEO_COLORS.warmYellow;
    ctx.textAlign = 'center';
    ctx.fillText('?', -66, -72 + q1);
    ctx.font = '700 34px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.fillText('?', 58, -76 + q2);
  } else {
    // Relieved eyebrows & happy smile
    ctx.beginPath();
    ctx.moveTo(-24, -18);
    ctx.quadraticCurveTo(-15, -24, -6, -18);
    ctx.moveTo(6, -18);
    ctx.quadraticCurveTo(15, -24, 24, -18);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 16, 15, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
  }

  ctx.restore();
}

function drawScene1(
  ctx: CanvasRenderingContext2D,
  time: number,
  scene1: SceneDefinition,
  fadeOut: number,
): void {
  ctx.save();
  ctx.globalAlpha = 1 - fadeOut;
  const enter = easeOutCubic(clamp01(time / 0.65));
  const sceneDur = Math.max(2, scene1.end - scene1.start);
  const chatbotAt = sceneDur * 0.68;

  // Floating clock (top left) & delivery truck (top right)
  const clockX = 215 + Math.sin(time * 1.1) * 18;
  const clockY = 340 + Math.cos(time * 1.4) * 22;
  ctx.save();
  ctx.translate(clockX, clockY);
  const clockScale = springPop(clamp01((time - 0.35) / 0.5));
  ctx.scale(clockScale, clockScale);
  drawClockIcon(ctx, 0, 0, 74, time);
  ctx.restore();

  const truckX = 855 + Math.cos(time * 1.2) * 20;
  const truckY = 385 + Math.sin(time * 1.5) * 24;
  const truckScale = springPop(clamp01((time - 0.65) / 0.5));
  drawDeliveryTruckIcon(ctx, truckX, truckY, truckScale * 1.05, time);

  // Long scrolling grocery website card in center-right
  const cardX = 335;
  const cardY = 470 + (1 - enter) * 120;
  const cardW = 590;
  const cardH = 880;

  ctx.save();
  // Card shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
  roundRectPath(ctx, cardX + 12, cardY + 22, cardW, cardH, 38);
  ctx.fill();

  // Card body
  ctx.fillStyle = VIDEO_COLORS.white;
  roundRectPath(ctx, cardX, cardY, cardW, cardH, 38);
  ctx.fill();

  ctx.save();
  roundRectPath(ctx, cardX, cardY, cardW, cardH, 38);
  ctx.clip();

  // Website top green bar
  ctx.fillStyle = VIDEO_COLORS.deepGreen;
  ctx.fillRect(cardX, cardY, cardW, 92);

  // Brand dots & search bar inside website mockup
  ctx.fillStyle = VIDEO_COLORS.white;
  roundRectPath(ctx, cardX + 28, cardY + 24, 150, 44, 12);
  ctx.fill();
  ctx.fillStyle = VIDEO_COLORS.deepGreen;
  ctx.font = '700 22px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Grocery', cardX + 103, cardY + 53);

  // Search bar
  ctx.fillStyle = '#F1F5F3';
  roundRectPath(ctx, cardX + 28, cardY + 112, cardW - 56, 62, 16);
  ctx.fill();
  ctx.strokeStyle = '#D1DFD8';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Animated search magnifier scanning inside search bar
  const scanX = cardX + 74 + Math.sin(time * 3.1) * 14;
  const scanY = cardY + 143 + Math.cos(time * 3.1) * 3;
  ctx.strokeStyle = VIDEO_COLORS.deepGreen;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(scanX, scanY, 13, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(scanX + 9, scanY + 9);
  ctx.lineTo(scanX + 19, scanY + 19);
  ctx.stroke();

  // Search placeholder lines
  ctx.fillStyle = '#9CB5AA';
  roundRectPath(ctx, cardX + 115, cardY + 135, 250, 14, 7);
  ctx.fill();

  // Endless scrolling product grid inside the website mockup
  const scrollOffset = (time * 165) % 440;
  ctx.save();
  ctx.beginPath();
  ctx.rect(cardX + 20, cardY + 190, cardW - 40, cardH - 210);
  ctx.clip();

  const itemColors = ['#DCFCE7', '#FEF3C7', '#E0F2FE', '#FCE7F3', '#EDE9FE', '#ECFDF5'];
  for (let row = -1; row < 5; row++) {
    for (let col = 0; col < 2; col++) {
      const ix = cardX + 32 + col * 272;
      const iy = cardY + 204 + row * 220 - scrollOffset;
      const idx = Math.abs(row * 2 + col) % itemColors.length;

      ctx.fillStyle = '#F8FAF9';
      roundRectPath(ctx, ix, iy, 250, 198, 22);
      ctx.fill();
      ctx.strokeStyle = '#E5EDE9';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Product image placeholder block (abstract grocery shape)
      ctx.fillStyle = itemColors[idx];
      roundRectPath(ctx, ix + 16, iy + 16, 218, 96, 14);
      ctx.fill();

      // Abstract produce icon inside tile
      ctx.fillStyle = VIDEO_COLORS.deepGreenMid;
      ctx.beginPath();
      ctx.arc(ix + 125, iy + 64, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = VIDEO_COLORS.warmYellow;
      ctx.beginPath();
      ctx.arc(ix + 137, iy + 54, 10, 0, Math.PI * 2);
      ctx.fill();

      // Text skeleton bars
      ctx.fillStyle = '#CBD9D2';
      roundRectPath(ctx, ix + 18, iy + 128, 175, 14, 7);
      ctx.fill();
      ctx.fillStyle = '#E2ECE7';
      roundRectPath(ctx, ix + 18, iy + 152, 110, 12, 6);
      ctx.fill();

      // Plus button
      ctx.fillStyle = VIDEO_COLORS.deepGreen;
      ctx.beginPath();
      ctx.arc(ix + 212, iy + 162, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = VIDEO_COLORS.white;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(ix + 205, iy + 162);
      ctx.lineTo(ix + 219, iy + 162);
      ctx.moveTo(ix + 212, iy + 155);
      ctx.lineTo(ix + 212, iy + 169);
      ctx.stroke();
    }
  }
  ctx.restore();

  // Scrollbar thumb indicator on right edge
  const thumbY = cardY + 210 + ((time * 95) % 420);
  ctx.fillStyle = 'rgba(11, 74, 53, 0.35)';
  roundRectPath(ctx, cardX + cardW - 18, thumbY, 8, 90, 4);
  ctx.fill();

  ctx.restore(); // end card clip

  // Animated Chatbot icon pops up on cue!
  const chatPop = springPop(clamp01((time - chatbotAt) / 0.55));
  if (chatPop > 0.01) {
    const botX = cardX + cardW - 84;
    const botY = cardY + cardH - 84;

    // Expanding ripple ring
    const ripple = clamp01((time - chatbotAt) / 1.1);
    if (ripple < 1) {
      ctx.strokeStyle = `rgba(245, 197, 66, ${(1 - ripple) * 0.9})`;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(botX, botY, 56 + ripple * 76, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.save();
    ctx.translate(botX, botY);
    ctx.scale(chatPop, chatPop);

    // Glow behind chatbot button
    ctx.fillStyle = 'rgba(16, 185, 129, 0.32)';
    ctx.beginPath();
    ctx.arc(0, 0, 74, 0, Math.PI * 2);
    ctx.fill();

    // Chatbot circular badge
    ctx.fillStyle = VIDEO_COLORS.deepGreen;
    ctx.beginPath();
    ctx.arc(0, 0, 58, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = VIDEO_COLORS.warmYellow;
    ctx.lineWidth = 5;
    ctx.stroke();

    // Speech bubble + bot eyes
    ctx.fillStyle = VIDEO_COLORS.white;
    roundRectPath(ctx, -28, -22, 56, 40, 14);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-12, 16);
    ctx.lineTo(-22, 28);
    ctx.lineTo(2, 16);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = VIDEO_COLORS.deepGreen;
    ctx.beginPath();
    ctx.arc(-11, -3, 5, 0, Math.PI * 2);
    ctx.arc(11, -3, 5, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  ctx.restore(); // end website card

  // Confused customer anchored at bottom-left overlapping foreground
  const custEnter = easeOutCubic(clamp01(time / 0.7));
  drawConfusedCustomer(
    ctx,
    240 - (1 - custEnter) * 140,
    1335,
    time,
    time >= chatbotAt + 0.3,
  );

  ctx.restore();
}

function drawPhoneWithContent(
  ctx: CanvasRenderingContext2D,
  centerX: number,
  centerY: number,
  scale: number,
  glowStrength: number,
  videoEl: HTMLVideoElement | null,
  showPlaceholderPreview: boolean,
): { screenX: number; screenY: number; screenW: number; screenH: number } {
  const screenW = 642;
  const screenH = 1318;
  const bezelPad = 22;
  const phoneW = screenW + bezelPad * 2;
  const phoneH = screenH + bezelPad * 2;

  ctx.save();
  ctx.translate(centerX, centerY);
  ctx.scale(scale, scale);

  // Glowing green halo around phone
  if (glowStrength > 0.01) {
    const halo = ctx.createRadialGradient(0, 0, 180, 0, 0, 680);
    halo.addColorStop(0, `rgba(16, 185, 129, ${0.42 * glowStrength})`);
    halo.addColorStop(0.55, `rgba(11, 74, 53, ${0.28 * glowStrength})`);
    halo.addColorStop(1, 'rgba(11, 74, 53, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, 0, 680, 0, Math.PI * 2);
    ctx.fill();
  }

  // Soft elevation shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
  roundRectPath(ctx, -phoneW / 2 + 12, -phoneH / 2 + 24, phoneW, phoneH, 68);
  ctx.fill();

  // Phone outer chassis
  ctx.fillStyle = '#0F251C';
  roundRectPath(ctx, -phoneW / 2, -phoneH / 2, phoneW, phoneH, 66);
  ctx.fill();

  // Crisp glowing rim border
  ctx.strokeStyle =
    glowStrength > 0.3
      ? `rgba(52, 211, 153, ${0.55 + glowStrength * 0.35})`
      : 'rgba(255, 255, 255, 0.24)';
  ctx.lineWidth = 5;
  ctx.stroke();

  // Clipped phone screen viewport
  ctx.save();
  roundRectPath(ctx, -screenW / 2, -screenH / 2, screenW, screenH, 46);
  ctx.clip();

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(-screenW / 2, -screenH / 2, screenW, screenH);

  if (videoEl && videoEl.readyState >= 2) {
    // Draw reference recording unchanged inside the exact 642:1318 screen viewport
    ctx.drawImage(videoEl, -screenW / 2, -screenH / 2, screenW, screenH);
  } else if (showPlaceholderPreview) {
    // Clean initial frame matching Avado Grocery AI while video buffers
    ctx.fillStyle = '#F7FAF8';
    ctx.fillRect(-screenW / 2, -screenH / 2, screenW, screenH);
    ctx.fillStyle = VIDEO_COLORS.deepGreen;
    ctx.fillRect(-screenW / 2, -screenH / 2 + 70, screenW, 84);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 28px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Avado AI Assistant', 0, -screenH / 2 + 122);
  }

  ctx.restore(); // end screen clip
  ctx.restore();

  return {
    screenX: centerX - (screenW * scale) / 2,
    screenY: centerY - (screenH * scale) / 2,
    screenW: screenW * scale,
    screenH: screenH * scale,
  };
}

function drawCalloutTag(
  ctx: CanvasRenderingContext2D,
  text: string,
  boxX: number,
  boxY: number,
  targetX: number,
  targetY: number,
  progress: number,
  accent: 'yellow' | 'green',
): void {
  if (progress <= 0.01) return;
  ctx.save();
  ctx.globalAlpha = clamp01(progress);

  // Connector line + target pulse dot
  const lineEndX = boxX + (targetX > boxX ? 280 : 0);
  const lineEndY = boxY + 42;

  ctx.strokeStyle = VIDEO_COLORS.warmYellow;
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(lineEndX, lineEndY);
  ctx.lineTo((lineEndX + targetX) * 0.5, targetY);
  ctx.lineTo(targetX, targetY);
  ctx.stroke();

  ctx.fillStyle = VIDEO_COLORS.warmYellow;
  ctx.beginPath();
  ctx.arc(targetX, targetY, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = VIDEO_COLORS.white;
  ctx.lineWidth = 3;
  ctx.stroke();

  // Animated pop badge
  const w = 290;
  const h = 84;
  ctx.translate(boxX + w / 2, boxY + h / 2);
  const s = 0.75 + 0.25 * progress;
  ctx.scale(s, s);
  ctx.translate(-w / 2, -h / 2);

  // Drop shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.34)';
  roundRectPath(ctx, 4, 10, w, h, 20);
  ctx.fill();

  ctx.fillStyle =
    accent === 'yellow' ? VIDEO_COLORS.warmYellow : VIDEO_COLORS.white;
  roundRectPath(ctx, 0, 0, w, h, 20);
  ctx.fill();

  ctx.strokeStyle =
    accent === 'yellow' ? VIDEO_COLORS.white : VIDEO_COLORS.warmYellow;
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.fillStyle = VIDEO_COLORS.deepGreenDark;
  ctx.font = '700 34px "Hind Siliguri", "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, w / 2, h / 2 + 2);

  ctx.restore();
}

function drawScene2And3(
  ctx: CanvasRenderingContext2D,
  time: number,
  timeline: TimelineConfig,
  videoEl: HTMLVideoElement | null,
): void {
  const scene2 = timeline.scenes[1];
  const scene3 = timeline.scenes[2];
  const scene4 = timeline.scenes[3];

  let scale = 1;
  let offsetY = 0;
  let glow = 1;

  if (time < scene3.start) {
    const slideDur = Math.max(0.45, Math.min(0.75, (scene2.end - scene2.start) * 0.65));
    const enter = easeOutCubic(clamp01((time - scene2.start) / slideDur));
    offsetY = (1 - enter) * 620;
    scale = 0.88 + enter * 0.12;
    glow = 0.65 + 0.35 * Math.sin((time - scene2.start) * 4);
  } else if (time < scene4.start) {
    scale = 1;
    offsetY = 0;
    glow = 0.35;
  } else {
    // Shrink away smoothly at start of Scene 4
    const shrink = easeInOutCubic(clamp01((time - scene4.start) / 0.45));
    scale = 1 - shrink;
    offsetY = -shrink * 120;
    glow = 0.2 * (1 - shrink);
  }

  if (scale <= 0.01) return;

  const phoneCenterY = LOGICAL_HEIGHT * 0.5 + offsetY;
  const rect = drawPhoneWithContent(
    ctx,
    LOGICAL_WIDTH * 0.5,
    phoneCenterY,
    scale,
    glow,
    videoEl,
    true,
  );

  // Scene 3 Callouts
  if (time >= scene3.start && time < scene3.end) {
    const callouts = getCalloutStates(time, timeline);

    if (callouts.liveCatalogVisible) {
      drawCalloutTag(
        ctx,
        EXACT_SCREEN_TEXT.calloutCatalog,
        66,
        rect.screenY + 465,
        rect.screenX + 115,
        rect.screenY + 655,
        callouts.liveCatalogProgress,
        'yellow',
      );
    }

    if (callouts.priceStockVisible) {
      drawCalloutTag(
        ctx,
        EXACT_SCREEN_TEXT.calloutPriceStock,
        718,
        rect.screenY + 690,
        rect.screenX + 165,
        rect.screenY + 995,
        callouts.priceStockProgress,
        'green',
      );
    }
  }
}

function drawFeatureCardShell(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  pop: number,
  options: { dark?: boolean; activeGlow?: boolean } = {},
): void {
  const { dark = false, activeGlow = false } = options;
  ctx.save();
  ctx.translate(x + w / 2, y + h / 2);
  ctx.scale(pop, pop);
  ctx.translate(-w / 2, -h / 2);

  if (activeGlow) {
    ctx.fillStyle = 'rgba(245, 197, 66, 0.18)';
    roundRectPath(ctx, -8, -8, w + 16, h + 16, 38);
    ctx.fill();
  }

  ctx.fillStyle = 'rgba(0, 0, 0, 0.24)';
  roundRectPath(ctx, 6, 12, w, h, 30);
  ctx.fill();

  ctx.fillStyle = dark ? '#0D5940' : 'rgba(255, 255, 255, 0.97)';
  roundRectPath(ctx, 0, 0, w, h, 30);
  ctx.fill();

  ctx.strokeStyle = activeGlow
    ? VIDEO_COLORS.warmYellow
    : dark
      ? 'rgba(245, 197, 66, 0.55)'
      : 'rgba(255, 255, 255, 0.45)';
  ctx.lineWidth = activeGlow ? 5 : 3.5;
  ctx.stroke();
  ctx.restore();
}

function drawNodeLogo(ctx: CanvasRenderingContext2D, cx: number, cy: number): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = '#3C873A';
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const angle = (Math.PI / 3) * i - Math.PI / 6;
    const px = Math.cos(angle) * 44;
    const py = Math.sin(angle) * 44;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = VIDEO_COLORS.white;
  ctx.font = '800 24px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('JS', 0, 2);
  ctx.restore();
}

function drawReactLogo(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  time: number,
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = '#38BDF8';
  ctx.lineWidth = 4;
  for (let i = 0; i < 3; i++) {
    ctx.save();
    ctx.rotate((Math.PI / 3) * i + time * 0.9);
    ctx.beginPath();
    ctx.ellipse(0, 0, 42, 16, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  ctx.fillStyle = '#38BDF8';
  ctx.beginPath();
  ctx.arc(0, 0, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawFreeRibbon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = VIDEO_COLORS.warmYellow;
  roundRectPath(ctx, -60, -20, 120, 40, 13);
  ctx.fill();
  ctx.fillStyle = VIDEO_COLORS.deepGreenDark;
  ctx.font = '800 22px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(EXACT_SCREEN_TEXT.freeBadge, 0, 1);
  ctx.restore();
}

function drawMaintenanceIcon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  time: number,
): void {
  ctx.save();
  ctx.translate(cx, cy);

  // Shield shape
  ctx.fillStyle = VIDEO_COLORS.deepGreen;
  ctx.beginPath();
  ctx.moveTo(0, -48);
  ctx.lineTo(42, -32);
  ctx.lineTo(42, 4);
  ctx.quadraticCurveTo(42, 38, 0, 54);
  ctx.quadraticCurveTo(-42, 38, -42, 4);
  ctx.lineTo(-42, -32);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = VIDEO_COLORS.warmYellow;
  ctx.lineWidth = 4;
  ctx.stroke();

  // Animated pulse ring inside shield
  const pulse = 1 + Math.sin(time * 5) * 0.06;
  ctx.scale(pulse, pulse);

  // Crisp checkmark
  ctx.strokeStyle = '#34D399';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(-16, 2);
  ctx.lineTo(-4, 15);
  ctx.lineTo(18, -12);
  ctx.stroke();

  ctx.restore();
}

function drawScene4(
  ctx: CanvasRenderingContext2D,
  time: number,
  timeline: TimelineConfig,
): void {
  const scene4 = timeline.scenes[3];
  const local = time - scene4.start;
  const fadeOutStart = scene4.end - 0.4;
  const fadeOut =
    time > fadeOutStart
      ? easeInOutCubic(clamp01((time - fadeOutStart) / 0.4))
      : 0;

  const beats = getScene4BeatStates(time, timeline);

  ctx.save();
  ctx.globalAlpha = 1 - fadeOut;

  // Top Header Pill (y = 148..224)
  const headerEnter = easeOutCubic(clamp01(local / 0.4));
  ctx.save();
  ctx.globalAlpha *= headerEnter;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
  roundRectPath(ctx, 210, 148, 660, 74, 37);
  ctx.fill();
  ctx.strokeStyle = 'rgba(245, 197, 66, 0.55)';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  ctx.fillStyle = VIDEO_COLORS.warmYellow;
  ctx.font = '800 28px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('AVADO TECH · ALL-IN-ONE WEBSITE', LOGICAL_WIDTH / 2, 186);
  ctx.restore();

  // ROW 1 (Beat 1): AI Chatbot + Professional Website (y = 250..514, h = 264)
  const beat1Active = beats.voProgress < 0.16;
  if (beats.introPop > 0.01) {
    // Card 1A: AI Chatbot
    const x1 = 110;
    const y1 = 250;
    drawFeatureCardShell(ctx, x1, y1, 415, 264, beats.introPop, {
      activeGlow: beat1Active,
    });
    ctx.save();
    ctx.globalAlpha *= clamp01(beats.introPop);
    ctx.translate(x1 + 207, y1 + 106);
    ctx.fillStyle = VIDEO_COLORS.deepGreen;
    ctx.beginPath();
    ctx.arc(0, 0, 56, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = VIDEO_COLORS.white;
    roundRectPath(ctx, -28, -21, 56, 38, 13);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-10, 15);
    ctx.lineTo(-20, 28);
    ctx.lineTo(4, 15);
    ctx.fill();
    ctx.fillStyle = VIDEO_COLORS.deepGreen;
    ctx.beginPath();
    ctx.arc(-11, -2, 5, 0, Math.PI * 2);
    ctx.arc(11, -2, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = VIDEO_COLORS.deepGreenDark;
    ctx.font = '700 30px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('AI Chatbot', 0, 102);
    ctx.restore();

    // Card 1B: Pro Website
    const x2 = 555;
    drawFeatureCardShell(ctx, x2, y1, 415, 264, beats.introPop, {
      activeGlow: beat1Active,
    });
    ctx.save();
    ctx.globalAlpha *= clamp01(beats.introPop);
    ctx.translate(x2 + 207, y1 + 106);
    ctx.fillStyle = '#E6F2ED';
    roundRectPath(ctx, -68, -48, 136, 98, 16);
    ctx.fill();
    ctx.strokeStyle = VIDEO_COLORS.deepGreen;
    ctx.lineWidth = 4.5;
    ctx.stroke();
    ctx.fillStyle = VIDEO_COLORS.deepGreen;
    ctx.fillRect(-68, -48, 136, 26);
    ctx.fillStyle = VIDEO_COLORS.warmYellow;
    roundRectPath(ctx, -50, -10, 46, 42, 7);
    ctx.fill();
    ctx.fillStyle = VIDEO_COLORS.deepGreenMid;
    roundRectPath(ctx, 8, -10, 44, 16, 5);
    ctx.fill();
    roundRectPath(ctx, 8, 14, 44, 16, 5);
    ctx.fill();
    ctx.fillStyle = VIDEO_COLORS.deepGreenDark;
    ctx.font = '700 30px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Pro Website', 0, 102);
    ctx.restore();
  }

  // ROW 2 (Beat 2): Custom Design, Features & Any Category (y = 542..852, h = 310)
  if (beats.customDesignPop > 0.01) {
    const x = 110;
    const y = 542;
    const w = 860;
    const h = 310;
    drawFeatureCardShell(ctx, x, y, w, h, beats.customDesignPop, {
      activeGlow: beats.customDesignActive,
    });

    ctx.save();
    ctx.globalAlpha *= clamp01(beats.customDesignPop);

    // Left mini layout morphing wireframe (x+36 .. x+300)
    const wx = x + 38;
    const wy = y + 36;
    const ww = 258;
    const wh = 238;
    ctx.fillStyle = '#F0F7F4';
    roundRectPath(ctx, wx, wy, ww, wh, 20);
    ctx.fill();
    ctx.strokeStyle = '#CBE0D6';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Animated layout swap phase (3 design presets cycling smoothly)
    const preset = Math.floor(time * 1.4) % 3;
    const themeColors = [
      VIDEO_COLORS.deepGreen,
      '#0F766E',
      '#B45309',
    ];
    const activeTheme = themeColors[preset];

    // Mini header
    ctx.fillStyle = activeTheme;
    roundRectPath(ctx, wx + 16, wy + 16, ww - 32, 38, 10);
    ctx.fill();

    // Mini modular blocks animating into position
    const blockShift = Math.sin(time * 3.5) * 4;
    ctx.fillStyle = VIDEO_COLORS.warmYellow;
    roundRectPath(
      ctx,
      wx + 16,
      wy + 68 + (preset === 1 ? blockShift : 0),
      106,
      74,
      12,
    );
    ctx.fill();

    ctx.fillStyle = '#B7DDD0';
    roundRectPath(ctx, wx + 134, wy + 68, 108, 32, 8);
    ctx.fill();
    ctx.fillStyle = '#D5EBE2';
    roundRectPath(ctx, wx + 134, wy + 110, 108, 32, 8);
    ctx.fill();

    // Mini feature bar at bottom
    ctx.fillStyle = activeTheme;
    roundRectPath(ctx, wx + 16, wy + 158, 66, 62, 10);
    ctx.fill();
    ctx.fillStyle = '#10B981';
    roundRectPath(ctx, wx + 94, wy + 158, 66, 62, 10);
    ctx.fill();
    ctx.fillStyle = VIDEO_COLORS.warmYellow;
    roundRectPath(ctx, wx + 172, wy + 158, 70, 62, 10);
    ctx.fill();

    // Right side copy & animated Category Grid
    const rx = x + 330;
    ctx.fillStyle = VIDEO_COLORS.deepGreenDark;
    ctx.font = '700 34px "Hind Siliguri", "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('যেকোনো ডিজাইন ও ফিচার', rx, y + 36);

    ctx.fillStyle = '#3B5E4F';
    ctx.font = '600 24px "Hind Siliguri", "Plus Jakarta Sans", sans-serif';
    ctx.fillText('সব ক্যাটাগরির ওয়েবসাইট তৈরি করুন', rx, y + 84);

    const categories = [
      'E-Commerce',
      'Grocery',
      'Restaurant',
      'Healthcare',
      'Education',
      'Corporate',
    ];
    const activeCatIdx = Math.floor(time * 2.5) % categories.length;
    for (let i = 0; i < categories.length; i++) {
      const col = i % 3;
      const row = Math.floor(i / 3);
      const cx = rx + col * 168;
      const cy = y + 136 + row * 68;
      const isLit = beats.customDesignActive && i === activeCatIdx;

      ctx.fillStyle = isLit ? VIDEO_COLORS.deepGreen : '#EDF5F1';
      roundRectPath(ctx, cx, cy, 154, 52, 14);
      ctx.fill();
      if (isLit) {
        ctx.strokeStyle = VIDEO_COLORS.warmYellow;
        ctx.lineWidth = 3;
        ctx.stroke();
      }

      ctx.fillStyle = isLit ? VIDEO_COLORS.white : VIDEO_COLORS.deepGreenDark;
      ctx.font = '700 21px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(categories[i], cx + 77, cy + 27);
    }

    ctx.restore();
  }

  // ROW 3 (Beat 3): Node.js + React — Superfast & Smooth (y = 880..1202, h = 322)
  if (beats.stackPop > 0.01) {
    const x = 110;
    const y = 880;
    const w = 860;
    const h = 322;
    drawFeatureCardShell(ctx, x, y, w, h, beats.stackPop, {
      dark: true,
      activeGlow: beats.stackActive,
    });
    ctx.save();
    ctx.globalAlpha *= clamp01(beats.stackPop);

    // Animated horizontal speed streaks
    const streakOffset = (time * 420) % 240;
    ctx.strokeStyle = 'rgba(245, 197, 66, 0.32)';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    for (let i = 0; i < 4; i++) {
      const sy = y + 60 + i * 56;
      const sx = x + 55 + ((streakOffset + i * 95) % 630);
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + 88, sy);
      ctx.stroke();
    }

    drawNodeLogo(ctx, x + 210, y + 114);
    ctx.fillStyle = VIDEO_COLORS.white;
    ctx.font = '700 28px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Node.js', x + 210, y + 188);

    // Center pulsing lightning bolt
    const boltPulse = 1 + Math.sin(time * 10) * 0.08;
    ctx.save();
    ctx.translate(x + 430, y + 114);
    ctx.scale(boltPulse, boltPulse);
    ctx.fillStyle = VIDEO_COLORS.warmYellow;
    ctx.beginPath();
    ctx.moveTo(13, -48);
    ctx.lineTo(-24, 5);
    ctx.lineTo(2, 5);
    ctx.lineTo(-13, 50);
    ctx.lineTo(26, -5);
    ctx.lineTo(0, -5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    drawReactLogo(ctx, x + 650, y + 114, time);
    ctx.fillStyle = VIDEO_COLORS.white;
    ctx.font = '700 28px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('React', x + 650, y + 188);

    // Superfast & Smooth Speed Meter Bar at bottom of Row 3
    const speedFill = clamp01((beats.voProgress - 0.45) / 0.22);
    const barW = 700;
    const barX = x + 80;
    const barY = y + 230;

    ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
    roundRectPath(ctx, barX, barY, barW, 20, 10);
    ctx.fill();

    if (speedFill > 0.01) {
      const grad = ctx.createLinearGradient(barX, barY, barX + barW, barY);
      grad.addColorStop(0, '#34D399');
      grad.addColorStop(1, VIDEO_COLORS.warmYellow);
      ctx.fillStyle = grad;
      roundRectPath(ctx, barX, barY, Math.max(24, barW * speedFill), 20, 10);
      ctx.fill();
    }

    ctx.fillStyle = VIDEO_COLORS.warmYellow;
    ctx.font = '700 26px "Hind Siliguri", "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('সুপারফাস্ট ও স্মুথ পারফরম্যান্স · 100% Optimized', x + w / 2, y + 278);

    ctx.restore();
  }

  // ROW 4 (Beat 4): 3 Free Bonus Cards (y = 1230..1575, h = 345)
  // 4A: 1 Year Free Maintenance
  if (beats.maintenancePop > 0.01) {
    const x = 110;
    const y = 1230;
    const w = 270;
    const h = 345;
    drawFeatureCardShell(ctx, x, y, w, h, beats.maintenancePop, {
      activeGlow: beats.bonusesActive,
    });
    ctx.save();
    ctx.globalAlpha *= clamp01(beats.maintenancePop);
    ctx.translate(x + w / 2, y + 98);
    drawMaintenanceIcon(ctx, 0, 0, time);
    ctx.fillStyle = VIDEO_COLORS.deepGreenDark;
    ctx.font = '700 28px "Hind Siliguri", "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('১ বছরের', 0, 86);
    ctx.font = '700 24px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('Maintenance', 0, 118);
    drawFreeRibbon(ctx, 0, 182);
    ctx.restore();
  }

  // 4B: .com Domain FREE
  if (beats.domainPop > 0.01) {
    const x = 405;
    const y = 1230;
    const w = 270;
    const h = 345;
    drawFeatureCardShell(ctx, x, y, w, h, beats.domainPop, {
      activeGlow: beats.bonusesActive,
    });
    ctx.save();
    ctx.globalAlpha *= clamp01(beats.domainPop);
    ctx.translate(x + w / 2, y + 98);
    ctx.fillStyle = VIDEO_COLORS.deepGreen;
    roundRectPath(ctx, -86, -46, 172, 92, 22);
    ctx.fill();
    ctx.fillStyle = VIDEO_COLORS.white;
    ctx.font = '800 48px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(EXACT_SCREEN_TEXT.domainBadge, 0, 2);
    ctx.fillStyle = VIDEO_COLORS.deepGreenDark;
    ctx.font = '700 26px "Hind Siliguri", "Plus Jakarta Sans", sans-serif';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText('ডোমেইন', 0, 102);
    drawFreeRibbon(ctx, 0, 182);
    ctx.restore();
  }

  // 4C: Web Hosting FREE
  if (beats.hostingPop > 0.01) {
    const x = 700;
    const y = 1230;
    const w = 270;
    const h = 345;
    drawFeatureCardShell(ctx, x, y, w, h, beats.hostingPop, {
      activeGlow: beats.bonusesActive,
    });
    ctx.save();
    ctx.globalAlpha *= clamp01(beats.hostingPop);
    ctx.translate(x + w / 2, y + 98);
    for (let r = -1; r <= 1; r++) {
      const ry = r * 34 - 14;
      ctx.fillStyle = VIDEO_COLORS.deepGreen;
      roundRectPath(ctx, -70, ry, 140, 26, 7);
      ctx.fill();
      ctx.fillStyle =
        Math.floor(time * 4 + r) % 2 === 0
          ? VIDEO_COLORS.warmYellow
          : '#34D399';
      ctx.beginPath();
      ctx.arc(-48, ry + 13, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#34D399';
      roundRectPath(ctx, -30, ry + 9, 82, 7, 3.5);
      ctx.fill();
    }
    ctx.fillStyle = VIDEO_COLORS.deepGreenDark;
    ctx.font = '700 26px "Hind Siliguri", "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('ওয়েব হোস্টিং', 0, 102);
    drawFreeRibbon(ctx, 0, 182);
    ctx.restore();
  }

  ctx.restore();
}

function drawAvadoLogoMark(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number,
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  // Geometric rounded emerald square emblem
  ctx.fillStyle = VIDEO_COLORS.white;
  roundRectPath(ctx, -58, -58, 116, 116, 28);
  ctx.fill();

  // Stylized geometric 'A' + upward growth spark
  ctx.fillStyle = VIDEO_COLORS.deepGreen;
  ctx.beginPath();
  ctx.moveTo(0, -34);
  ctx.lineTo(34, 34);
  ctx.lineTo(14, 34);
  ctx.lineTo(0, 4);
  ctx.lineTo(-14, 34);
  ctx.lineTo(-34, 34);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = VIDEO_COLORS.warmYellow;
  ctx.beginPath();
  ctx.arc(0, 22, 10, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawFacebookIcon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
): void {
  const half = size / 2;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = '#1877F2';
  roundRectPath(ctx, -half, -half, size, size, size * 0.26);
  ctx.fill();

  ctx.fillStyle = '#FFFFFF';
  ctx.font = `800 ${Math.round(size * 0.78)}px "Plus Jakarta Sans", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('f', 1, 3);
  ctx.restore();
}

function drawInstagramIcon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
): void {
  const half = size / 2;
  ctx.save();
  ctx.translate(cx, cy);
  const grad = ctx.createLinearGradient(-half, half, half, -half);
  grad.addColorStop(0, '#F58529');
  grad.addColorStop(0.5, '#DD2A7B');
  grad.addColorStop(1, '#8134AF');
  ctx.fillStyle = grad;
  roundRectPath(ctx, -half, -half, size, size, size * 0.28);
  ctx.fill();

  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = Math.max(2.5, size * 0.085);
  const inner = size * 0.62;
  roundRectPath(ctx, -inner / 2, -inner / 2, inner, inner, size * 0.18);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(0, 0, size * 0.15, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(size * 0.19, -size * 0.19, size * 0.048, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawWhatsAppIcon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
): void {
  const r = size / 2;
  ctx.save();
  ctx.translate(cx, cy);

  ctx.fillStyle = '#25D366';
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();

  // Speech bubble ring + tail
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = Math.max(2.5, size * 0.085);
  ctx.beginPath();
  ctx.arc(0, -1, r * 0.56, 0.25 * Math.PI, 2.05 * Math.PI);
  ctx.stroke();

  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.moveTo(-r * 0.42, r * 0.26);
  ctx.lineTo(-r * 0.56, r * 0.56);
  ctx.lineTo(-r * 0.18, r * 0.44);
  ctx.closePath();
  ctx.fill();

  // Handset receiver arc inside
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = Math.max(2.5, size * 0.095);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(0, -1, r * 0.26, 0.2 * Math.PI, 0.9 * Math.PI);
  ctx.stroke();

  ctx.restore();
}

function drawScene5(
  ctx: CanvasRenderingContext2D,
  time: number,
  timeline: TimelineConfig,
  contact: ContactDetails,
): void {
  const scene5 = timeline.scenes[4];
  const local = Math.max(0, time - scene5.start);
  const fadeIn = easeOutCubic(clamp01(local / 0.3));
  ctx.save();
  ctx.globalAlpha = fadeIn;

  // Phase A (0..1.4s): Rising growth chart animation at top/center
  const chartEnter = easeOutCubic(clamp01(local / 1.1));
  const bars = [0.28, 0.45, 0.64, 0.85, 1.0];
  const chartBaseY = 635;
  const barW = 72;
  const gap = 36;
  const startX = LOGICAL_WIDTH / 2 - (bars.length * barW + (bars.length - 1) * gap) / 2;

  ctx.save();
  for (let i = 0; i < bars.length; i++) {
    const barProg = easeOutCubic(clamp01((local - i * 0.12) / 0.65));
    const maxH = 260 * bars[i];
    const h = maxH * barProg;
    const bx = startX + i * (barW + gap);
    const by = chartBaseY - h;

    ctx.fillStyle =
      i === bars.length - 1
        ? VIDEO_COLORS.warmYellow
        : 'rgba(255, 255, 255, 0.25)';
    roundRectPath(ctx, bx, by, barW, h, 14);
    ctx.fill();
  }

  // Trend arrow line above bars
  if (chartEnter > 0.05) {
    ctx.strokeStyle = VIDEO_COLORS.warmYellow;
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(startX + 20, chartBaseY - 90);
    ctx.lineTo(
      startX + 20 + (480 * chartEnter),
      chartBaseY - 90 - 220 * chartEnter,
    );
    ctx.stroke();

    if (chartEnter > 0.75) {
      const tipX = startX + 20 + 480 * chartEnter;
      const tipY = chartBaseY - 90 - 220 * chartEnter;
      ctx.fillStyle = VIDEO_COLORS.warmYellow;
      ctx.beginPath();
      ctx.arc(tipX, tipY, 12, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();

  // Phase B (0.65s..4.0s): Avado Tech Logo + "আজই যোগাযোগ করুন" + Contact Details (FB/IG + WhatsApp only)
  const logoPop = springPop(clamp01((local - 0.65) / 0.6));
  const ctaEnter = easeOutCubic(clamp01((local - 0.95) / 0.6));

  if (logoPop > 0.01) {
    drawAvadoLogoMark(ctx, LOGICAL_WIDTH / 2, 800, logoPop * 1.18);

    ctx.save();
    ctx.globalAlpha = clamp01(logoPop);
    ctx.fillStyle = VIDEO_COLORS.white;
    ctx.font = '800 72px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(EXACT_SCREEN_TEXT.brandName, LOGICAL_WIDTH / 2, 955);
    ctx.restore();
  }

  if (ctaEnter > 0.01) {
    ctx.save();
    ctx.globalAlpha = ctaEnter;
    const slideY = (1 - ctaEnter) * 40;

    // Exact Bangla CTA headline
    ctx.fillStyle = VIDEO_COLORS.warmYellow;
    ctx.font = '700 66px "Hind Siliguri", "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(EXACT_SCREEN_TEXT.ctaHeadline, LOGICAL_WIDTH / 2, 1085 + slideY);

    // Accent divider line
    ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
    roundRectPath(ctx, LOGICAL_WIDTH / 2 - 140, 1126 + slideY, 280, 5, 3);
    ctx.fill();

    // Clean Contact Details Panel: ONLY FB + IG Page Name and WhatsApp Number
    const boxW = 820;
    const boxH = 240;
    const boxX = (LOGICAL_WIDTH - boxW) / 2;
    const boxY = 1190 + slideY;

    ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
    roundRectPath(ctx, boxX, boxY, boxW, boxH, 32);
    ctx.fill();
    ctx.strokeStyle = 'rgba(245, 197, 66, 0.45)';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Row 1: Facebook + Instagram icons + Page Name
    const row1Y = boxY + 68;
    drawFacebookIcon(ctx, boxX + 76, row1Y - 6, 48);
    drawInstagramIcon(ctx, boxX + 138, row1Y - 6, 48);

    ctx.fillStyle = VIDEO_COLORS.warmYellow;
    ctx.font = '700 26px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('FB / IG Page', boxX + 184, row1Y - 4);

    ctx.fillStyle = VIDEO_COLORS.white;
    ctx.font = '700 38px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(contact.pageName || 'Avado Tech', boxX + boxW - 56, row1Y - 4);

    // Divider
    ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.fillRect(boxX + 52, boxY + 120, boxW - 104, 2);

    // Row 2: WhatsApp icon + Number
    const row2Y = boxY + 174;
    drawWhatsAppIcon(ctx, boxX + 76, row2Y - 2, 48);

    ctx.fillStyle = VIDEO_COLORS.warmYellow;
    ctx.font = '700 26px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('WhatsApp', boxX + 122, row2Y);

    ctx.fillStyle = VIDEO_COLORS.white;
    ctx.font = '700 38px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(contact.whatsapp || '+8801722371905', boxX + boxW - 56, row2Y);

    ctx.restore();
  }

  ctx.restore();
}

function wrapSubtitleLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width > maxWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = candidate;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function drawSubtitleOverlay(
  ctx: CanvasRenderingContext2D,
  time: number,
  timeline: TimelineConfig,
): void {
  const sub = getActiveSubtitle(time, timeline);
  if (!sub.visible || sub.alpha <= 0.01 || !sub.text) return;

  ctx.save();
  ctx.globalAlpha = clamp01(sub.alpha);
  ctx.font = '600 34px "Hind Siliguri", "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const maxTextWidth = 860;
  const lines = wrapSubtitleLines(ctx, sub.text, maxTextWidth);
  const lineHeight = 48;
  const padX = 36;
  const padY = 20;

  let widest = 0;
  for (const line of lines) {
    widest = Math.max(widest, ctx.measureText(line).width);
  }

  const boxW = Math.min(960, Math.max(260, widest + padX * 2));
  const boxH = lines.length * lineHeight + padY * 2;
  const boxX = (LOGICAL_WIDTH - boxW) / 2;
  // Safe bottom zone below phone frame (y = 1641) and Scene 4/5 panels
  const boxY = 1835 - boxH;

  // Soft shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.38)';
  roundRectPath(ctx, boxX + 3, boxY + 6, boxW, boxH, 24);
  ctx.fill();

  // Translucent dark emerald pill
  ctx.fillStyle = 'rgba(6, 32, 23, 0.88)';
  roundRectPath(ctx, boxX, boxY, boxW, boxH, 24);
  ctx.fill();

  ctx.strokeStyle = 'rgba(245, 197, 66, 0.42)';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  ctx.fillStyle = VIDEO_COLORS.white;
  lines.forEach((line, idx) => {
    const ty = boxY + padY + lineHeight * (idx + 0.5);
    ctx.fillText(line, LOGICAL_WIDTH / 2, ty);
  });

  ctx.restore();
}

export function renderPromoFrame({
  ctx,
  width,
  height,
  time,
  videoEl,
  contact,
  timeline = DEFAULT_TIMELINE,
}: RenderFrameInput): void {
  ctx.save();
  const scaleX = width / LOGICAL_WIDTH;
  const scaleY = height / LOGICAL_HEIGHT;
  ctx.setTransform(scaleX, 0, 0, scaleY, 0, 0);

  drawBackdrop(ctx, time);

  const [scene1, scene2, , scene4, scene5] = timeline.scenes;

  if (time < scene1.end) {
    const fadeOut =
      time > scene1.end - 0.35
        ? easeInOutCubic((time - (scene1.end - 0.35)) / 0.35)
        : 0;
    drawScene1(ctx, time, scene1, fadeOut);
  }

  if (time >= scene2.start - 0.2 && time < scene4.start + 0.5) {
    drawScene2And3(ctx, time, timeline, videoEl);
  }

  if (time >= scene4.start && time < scene5.start + 0.1) {
    drawScene4(ctx, time, timeline);
  }

  if (time >= scene5.start - 0.15) {
    drawScene5(ctx, time, timeline, contact);
  }

  drawSubtitleOverlay(ctx, time, timeline);

  ctx.restore();
}
