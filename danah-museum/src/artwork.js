import * as THREE from 'three';
import { getDaysKnownStats, getBirthdayCountdown, formatNiceDate } from './milestones.js';

/**
 * Procedural CanvasTextures so the 3D museum looks like a refined,
 * real-world boutique gallery right out of the box — even before
 * the user uploads their real photos and videos.
 */

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

export function hasArabic(text) {
  return /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/.test(String(text || ''));
}

/** Warm light-oak gallery plank floor (color + subtle roughness map) */
export function createOakFloorTextures() {
  const w = 1024;
  const h = 1024;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');
  const rc = makeCanvas(w, h);
  const rctx = rc.getContext('2d');

  ctx.fillStyle = '#c8b296';
  ctx.fillRect(0, 0, w, h);
  rctx.fillStyle = '#8d8d8d';
  rctx.fillRect(0, 0, w, h);

  const planksY = 12;
  const plankH = h / planksY;

  for (let row = 0; row < planksY; row++) {
    const y = row * plankH;
    const cols = 3;
    const offset = ((row % 3) * 0.34) * w;
    for (let col = -1; col <= cols; col++) {
      const plankW = w / cols;
      const x = col * plankW + offset;
      const shade = ((Math.sin(row * 12.9 + col * 78.2) * 43758.54) % 1 + 1) % 1;
      const r = Math.round(196 + shade * 24 - 12);
      const g = Math.round(174 + shade * 22 - 11);
      const b = Math.round(145 + shade * 18 - 9);

      ctx.fillStyle = `rgb(${r},${g},${b})`;
      ctx.fillRect(x, y, plankW, plankH);

      // Subtle wood grain lines
      for (let gLine = 0; gLine < 18; gLine++) {
        const gy = y + (gLine / 18) * plankH + (shade - 0.5) * 3;
        ctx.strokeStyle = gLine % 2 === 0 ? 'rgba(130, 102, 72, 0.08)' : 'rgba(255, 246, 232, 0.07)';
        ctx.lineWidth = 1.2 + (gLine % 3) * 0.6;
        ctx.beginPath();
        ctx.moveTo(x, gy);
        ctx.bezierCurveTo(
          x + plankW * 0.35, gy + Math.sin(gLine + row) * 3,
          x + plankW * 0.65, gy - Math.cos(gLine + col) * 3,
          x + plankW, gy
        );
        ctx.stroke();
      }

      // Plank seams
      ctx.strokeStyle = 'rgba(105, 82, 58, 0.22)';
      ctx.lineWidth = 2;
      ctx.strokeRect(x, y, plankW, plankH);

      // Roughness variation per plank
      const roughVal = Math.round(115 + shade * 38);
      rctx.fillStyle = `rgb(${roughVal},${roughVal},${roughVal})`;
      rctx.fillRect(x + 1, y + 1, plankW - 2, plankH - 2);
    }
  }

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(4, 6);
  map.anisotropy = 8;

  const roughnessMap = new THREE.CanvasTexture(rc);
  roughnessMap.wrapS = roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(4, 6);

  return { map, roughnessMap };
}

/** Subtle architectural museum plaster wall texture */
export function createPlasterTexture() {
  const c = makeCanvas(512, 512);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#f2ede5';
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 4200; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const sz = 1 + Math.random() * 4;
    const dark = Math.random() > 0.5;
    ctx.fillStyle = dark ? 'rgba(180, 168, 152, 0.045)' : 'rgba(255, 255, 255, 0.06)';
    ctx.fillRect(x, y, sz, sz);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  return tex;
}

/** Soft circular floor glow decal under each wall spotlight */
export function createSoftGlowTexture(color = '255, 232, 186') {
  const c = makeCanvas(256, 256);
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(128, 128, 8, 128, 128, 124);
  g.addColorStop(0, `rgba(${color}, 0.38)`);
  g.addColorStop(0.5, `rgba(${color}, 0.14)`);
  g.addColorStop(1, `rgba(${color}, 0)`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Subtle engraved museum wall plaque texture */
export function createPlaqueTexture(exhibit) {
  const c = makeCanvas(512, 220);
  const ctx = c.getContext('2d');
  const titleAr = hasArabic(exhibit.title);
  const dateAr = hasArabic(exhibit.date);

  ctx.fillStyle = '#faf6f0';
  ctx.fillRect(0, 0, 512, 220);
  ctx.strokeStyle = 'rgba(130, 108, 84, 0.3)';
  ctx.lineWidth = 4;
  ctx.strokeRect(10, 10, 492, 200);

  ctx.direction = 'ltr';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#9e6b43';
  ctx.font = '600 22px Inter, Cairo, sans-serif';
  ctx.fillText(
    exhibit.kind === 'video' ? `EXHIBIT ${exhibit.number}  ·  VIDEO` : `EXHIBIT ${exhibit.number}`,
    34,
    56
  );

  ctx.fillStyle = '#241b17';
  if (titleAr) {
    ctx.direction = 'rtl';
    ctx.textAlign = 'right';
    ctx.font = '700 40px Amiri, Georgia, serif';
    ctx.fillText(exhibit.title.slice(0, 28), 478, 118);
  } else {
    ctx.direction = 'ltr';
    ctx.textAlign = 'left';
    ctx.font = '600 38px Georgia, serif';
    ctx.fillText(exhibit.title.slice(0, 26), 34, 114);
  }

  ctx.fillStyle = '#6c5a50';
  if (dateAr) {
    ctx.direction = 'rtl';
    ctx.textAlign = 'right';
    ctx.font = '500 24px Cairo, Inter, sans-serif';
    ctx.fillText(exhibit.date.slice(0, 34), 478, 166);
  } else {
    ctx.direction = 'ltr';
    ctx.textAlign = 'left';
    ctx.font = '400 22px Inter, sans-serif';
    ctx.fillText(exhibit.date.slice(0, 34), 34, 162);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/** Museum wing sign mounted above the wooden double entrance doors */
export function createWingSignTexture(title, recipient) {
  const c = makeCanvas(1024, 240);
  const ctx = c.getContext('2d');
  const titleStr = title || 'Our Museum';
  const recStr = recipient || 'Danah';
  const titleAr = hasArabic(titleStr);
  const recAr = hasArabic(recStr);

  ctx.clearRect(0, 0, 1024, 240);
  ctx.fillStyle = '#231b18';
  ctx.fillRect(0, 0, 1024, 240);
  ctx.strokeStyle = '#c8a368';
  ctx.lineWidth = 5;
  ctx.strokeRect(14, 14, 996, 212);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#d9b57a';
  if (recAr) {
    ctx.direction = 'rtl';
    ctx.font = '600 26px Cairo, Inter, sans-serif';
    ctx.fillText(`مجموعة خاصة · لـ ${recStr}`, 512, 82);
  } else {
    ctx.direction = 'ltr';
    ctx.font = '500 24px Inter, sans-serif';
    ctx.fillText(`PRIVATE COLLECTION  ·  FOR ${recStr.toUpperCase()}`, 512, 82);
  }

  ctx.fillStyle = '#fff9f2';
  ctx.direction = titleAr ? 'rtl' : 'ltr';
  ctx.font = titleAr ? '700 80px Amiri, Georgia, serif' : '600 76px Georgia, serif';
  ctx.fillText(titleStr, 512, 170);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/** Freestanding Entrance Milestone Dashboard plaque inside the 3D museum */
export function createMilestoneBoardTexture(config) {
  const c = makeCanvas(1024, 1280);
  const ctx = c.getContext('2d');
  const dates = config.dates || {};
  const stats = getDaysKnownStats(dates.metDate);
  const herBday = getBirthdayCountdown(dates.recipientBirthday);
  const myBday = getBirthdayCountdown(dates.senderBirthday);
  const recName = config.recipientName || 'Danah';
  const senderName = config.senderName || 'Me';

  // Deep museum velvet-plum backdrop with subtle radial warmth
  const bg = ctx.createRadialGradient(512, 380, 60, 512, 640, 820);
  bg.addColorStop(0, '#3a2238');
  bg.addColorStop(0.55, '#1f1522');
  bg.addColorStop(1, '#140e17');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1024, 1280);

  // Elegant gold double hairline frame
  ctx.strokeStyle = 'rgba(217, 181, 122, 0.55)';
  ctx.lineWidth = 4;
  ctx.strokeRect(36, 36, 952, 1208);
  ctx.strokeStyle = 'rgba(217, 181, 122, 0.22)';
  ctx.lineWidth = 2;
  ctx.strokeRect(52, 52, 920, 1176);

  ctx.textAlign = 'center';
  ctx.direction = 'ltr';

  // Header
  ctx.fillStyle = '#d9b57a';
  ctx.font = '600 24px Inter, Cairo, sans-serif';
  ctx.fillText('OUR TIMELINE  ·  WELCOME IN', 512, 134);

  const recAr = hasArabic(recName);
  ctx.direction = recAr ? 'rtl' : 'ltr';
  ctx.fillStyle = '#fff9f2';
  ctx.font = recAr ? '700 58px Amiri, Georgia, serif' : 'italic 500 54px Georgia, serif';
  ctx.fillText(recAr ? `${recName} و ${senderName}` : `${recName} & ${senderName}`, 512, 212);
  ctx.direction = 'ltr';

  // Divider
  ctx.fillStyle = 'rgba(217, 181, 122, 0.45)';
  ctx.fillRect(422, 250, 180, 2);

  // Hero Counter
  ctx.fillStyle = 'rgba(247, 238, 228, 0.72)';
  ctx.font = '500 26px Inter, sans-serif';
  ctx.fillText('DAYS WE HAVE KNOWN EACH OTHER', 512, 340);

  ctx.fillStyle = '#fff8ee';
  ctx.font = '600 186px Georgia, serif';
  ctx.fillText(stats.valid ? stats.totalDays.toLocaleString('en-US') : '—', 512, 520);

  ctx.fillStyle = '#e7c68b';
  ctx.font = 'italic 500 40px Georgia, serif';
  ctx.fillText(
    stats.valid
      ? `${stats.years} yrs  ·  ${stats.months} mos  ·  ${stats.days} days`
      : 'Edit dates in Curate Studio',
    512,
    586
  );

  // 3 clean milestone cards
  const drawRow = (y, icon, title, value, sub, accent = false) => {
    ctx.fillStyle = accent ? 'rgba(168, 60, 87, 0.24)' : 'rgba(255, 250, 244, 0.06)';
    roundRect(ctx, 110, y, 804, 152, 22);
    ctx.fill();
    ctx.strokeStyle = accent ? 'rgba(242, 162, 180, 0.4)' : 'rgba(217, 181, 122, 0.25)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.direction = 'ltr';
    ctx.font = '46px serif';
    ctx.fillText(icon, 154, y + 92);

    ctx.fillStyle = accent ? '#ffcbd6' : '#d9b57a';
    ctx.font = '600 21px Inter, Cairo, sans-serif';
    ctx.fillText(title.toUpperCase(), 234, y + 54);

    ctx.fillStyle = '#fffaf5';
    ctx.font = '600 42px Georgia, serif';
    ctx.fillText(value, 234, y + 108);

    ctx.textAlign = 'right';
    ctx.fillStyle = accent ? '#ffd6df' : 'rgba(247, 232, 206, 0.78)';
    ctx.font = '500 24px Inter, sans-serif';
    ctx.fillText(sub, 876, y + 86);
  };

  drawRow(660, '✨', 'The Day We Met', formatNiceDate(dates.metDate), 'Beginning');
  drawRow(840, '🎂', `${recAr ? 'Her' : recName + "'s"} Birthday`, herBday.dateText || 'Set date', herBday.label, true);
  drawRow(1020, '🎈', `${hasArabic(senderName) ? 'My' : senderName + "'s"} Birthday`, myBday.dateText || 'Set date', myBday.label);

  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(217, 181, 122, 0.65)';
  ctx.font = '500 20px Inter, sans-serif';
  ctx.fillText('CLICK TO EDIT DATES', 512, 1212);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/** Inviting Cinema Finale Screen texture mounted above the proposal bench */
export function createFinaleScreenTexture(recipientName, questionText) {
  const c = makeCanvas(1280, 720);
  const ctx = c.getContext('2d');

  // Warm museum parchment canvas
  const bg = ctx.createRadialGradient(640, 320, 40, 640, 360, 740);
  bg.addColorStop(0, '#fffaf2');
  bg.addColorStop(1, '#e8dccb');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1280, 720);

  // Delicate inner border
  ctx.strokeStyle = 'rgba(168, 60, 87, 0.22)';
  ctx.lineWidth = 4;
  ctx.strokeRect(38, 38, 1204, 644);

  // Cute minimalist mascot sketch (matches the interactive modal)
  ctx.save();
  ctx.translate(640, 198);
  ctx.lineWidth = 6;
  ctx.strokeStyle = '#5c4742';
  ctx.fillStyle = '#fffaf5';
  // Ears
  ctx.beginPath(); ctx.moveTo(-48, -10); ctx.lineTo(-58, -60); ctx.lineTo(-16, -34); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(48, -10); ctx.lineTo(58, -60); ctx.lineTo(16, -34); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#f5b2bf';
  ctx.beginPath(); ctx.moveTo(-44, -18); ctx.lineTo(-50, -48); ctx.lineTo(-24, -31); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(44, -18); ctx.lineTo(50, -48); ctx.lineTo(24, -31); ctx.closePath(); ctx.fill();
  // Head
  ctx.fillStyle = '#fffaf5';
  ctx.beginPath(); ctx.ellipse(0, 8, 56, 46, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  // Blush
  ctx.fillStyle = 'rgba(245, 160, 178, 0.65)';
  ctx.beginPath(); ctx.ellipse(-34, 18, 11, 6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(34, 18, 11, 6, 0, 0, Math.PI * 2); ctx.fill();
  // Eyes
  ctx.fillStyle = '#3a2a26';
  ctx.beginPath(); ctx.arc(-22, 2, 7, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(22, 2, 7, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(-24, -1, 2.5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(20, -1, 2.5, 0, Math.PI * 2); ctx.fill();
  // Smile
  ctx.beginPath(); ctx.moveTo(-10, 18); ctx.quadraticCurveTo(0, 28, 10, 18); ctx.stroke();
  // Heart
  ctx.fillStyle = '#d94869';
  ctx.beginPath();
  ctx.moveTo(0, 74);
  ctx.bezierCurveTo(-24, 58, -30, 42, -16, 36);
  ctx.bezierCurveTo(-8, 32, -2, 38, 0, 42);
  ctx.bezierCurveTo(2, 38, 8, 32, 16, 36);
  ctx.bezierCurveTo(30, 42, 24, 58, 0, 74);
  ctx.fill();
  ctx.restore();

  // Headline
  ctx.textAlign = 'center';
  ctx.fillStyle = '#2b201c';
  const cleanedQ = (questionText || '').replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, '').trim();
  const line = cleanedQ && cleanedQ.length <= 54
    ? cleanedQ
    : `One last question for you, ${recipientName || 'Danah'}…`;
  const lineAr = hasArabic(line);
  ctx.direction = lineAr ? 'rtl' : 'ltr';
  ctx.font = lineAr ? '700 58px Amiri, Georgia, serif' : '600 58px Georgia, serif';
  wrapCenteredText(ctx, line, 640, 396, 1040, 68);

  ctx.direction = 'ltr';
  ctx.fillStyle = '#8b5e4c';
  ctx.font = '500 28px Inter, Cairo, sans-serif';
  ctx.fillText('A final surprise awaits right here', 640, 470);

  // Decorative Yes / No pill preview
  ctx.fillStyle = '#a83c57';
  roundRect(ctx, 430, 520, 195, 76, 38);
  ctx.fill();
  ctx.fillStyle = '#fffaf5';
  ctx.font = '600 32px Inter, sans-serif';
  ctx.fillText('Yes', 527, 569);

  ctx.fillStyle = '#ffffff';
  roundRect(ctx, 655, 520, 195, 76, 38);
  ctx.fill();
  ctx.strokeStyle = 'rgba(43, 32, 28, 0.16)';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#3d312c';
  ctx.fillText('No', 752, 569);

  ctx.fillStyle = 'rgba(92, 71, 66, 0.6)';
  ctx.font = '500 20px Inter, sans-serif';
  ctx.fillText('CLICK SCREEN TO OPEN', 640, 646);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

/**
 * Generates a high-craft painted placeholder canvas (also exported as dataURL
 * for the Lightbox view when no photo/video has been uploaded yet!).
 */
const THEMES = {
  dawn: ['#2a1d32', '#9c5c6e', '#e9b98c'],
  amber: ['#3c261d', '#b86d42', '#f3cf93'],
  linen: ['#6e7c82', '#c8b49d', '#f2e6d5'],
  film: ['#1c1820', '#4a3044', '#a85f70'],
  midnight: ['#13182a', '#2b3a5f', '#8e7ca3'],
  rose: ['#472133', '#b35c73', '#f4c7bc'],
  sunset: ['#4d2336', '#d66d5e', '#f7cf86'],
  reel: ['#181c24', '#394857', '#d9b57a'],
  signature: ['#241522', '#8f3f58', '#ecc18c'],
  ocean: ['#193447', '#4e7d8f', '#d9b693'],
};

export function createPlaceholderArtworkDataURL(exhibit) {
  const isWide = exhibit.wall === 'north-left';
  const w = isWide ? 1024 : 800;
  const h = isWide ? 600 : 1000;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');

  const colors = THEMES[exhibit.theme] || THEMES.signature;
  const grad = ctx.createLinearGradient(0, 0, w * 0.4, h);
  grad.addColorStop(0, colors[0]);
  grad.addColorStop(0.55, colors[1]);
  grad.addColorStop(1, colors[2]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Soft painterly sun / moon orb
  const orbX = exhibit.theme === 'midnight' ? w * 0.68 : w * 0.5;
  const orbY = exhibit.theme === 'signature' ? h * 0.4 : h * 0.44;
  const orbR = Math.min(w, h) * (exhibit.theme === 'midnight' ? 0.14 : 0.22);
  const og = ctx.createRadialGradient(orbX, orbY, orbR * 0.1, orbX, orbY, orbR * 2.1);
  og.addColorStop(0, 'rgba(255, 245, 218, 0.95)');
  og.addColorStop(0.35, 'rgba(255, 224, 178, 0.42)');
  og.addColorStop(1, 'rgba(255, 224, 178, 0)');
  ctx.fillStyle = og;
  ctx.beginPath();
  ctx.arc(orbX, orbY, orbR * 2.1, 0, Math.PI * 2);
  ctx.fill();

  // Horizon silhouette hills or stars depending on theme
  if (exhibit.theme === 'midnight') {
    for (let i = 0; i < 60; i++) {
      const sx = ((Math.sin(i * 19.3) * 43758) % 1 + 1) % 1 * w;
      const sy = ((Math.cos(i * 41.7) * 43758) % 1 + 1) % 1 * h * 0.7;
      const sr = 1 + (i % 3) * 1.1;
      ctx.fillStyle = 'rgba(255, 248, 225, 0.78)';
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // Layered minimalist hills / water bands
    ctx.fillStyle = 'rgba(20, 14, 20, 0.26)';
    ctx.beginPath();
    ctx.moveTo(0, h * 0.7);
    ctx.quadraticCurveTo(w * 0.3, h * 0.59, w * 0.58, h * 0.68);
    ctx.quadraticCurveTo(w * 0.82, h * 0.74, w, h * 0.64);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = 'rgba(18, 12, 18, 0.42)';
    ctx.beginPath();
    ctx.moveTo(0, h * 0.78);
    ctx.quadraticCurveTo(w * 0.42, h * 0.71, w, h * 0.81);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();
  }

  // Video play badge if this slot is designed for a video memory
  if (exhibit.kind === 'video') {
    ctx.fillStyle = 'rgba(255, 250, 242, 0.22)';
    ctx.beginPath();
    ctx.arc(w * 0.5, h * 0.46, 56, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 250, 242, 0.75)';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = '#fffaf2';
    ctx.beginPath();
    ctx.moveTo(w * 0.5 - 16, h * 0.46 - 24);
    ctx.lineTo(w * 0.5 + 26, h * 0.46);
    ctx.lineTo(w * 0.5 - 16, h * 0.46 + 24);
    ctx.closePath();
    ctx.fill();
  }

  // Minimal museum card typography
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(255, 248, 236, 0.78)';
  ctx.font = '600 22px Inter, sans-serif';
  ctx.fillText(
    exhibit.kind === 'video' ? `VIDEO SLOT  ·  ${exhibit.number}` : `MEMORY SLOT  ·  ${exhibit.number}`,
    w / 2,
    h * 0.14
  );

  ctx.fillStyle = '#fffaf4';
  const titleAr = hasArabic(exhibit.title);
  ctx.direction = titleAr ? 'rtl' : 'ltr';
  ctx.font = titleAr
    ? `700 ${isWide ? 58 : 56}px Amiri, Georgia, serif`
    : `italic 600 ${isWide ? 54 : 52}px Georgia, serif`;
  wrapCenteredText(ctx, exhibit.title, w / 2, h * 0.79, w * 0.8, titleAr ? 68 : 60);
  ctx.direction = 'ltr';

  ctx.fillStyle = 'rgba(255, 245, 232, 0.78)';
  ctx.font = '400 22px Inter, sans-serif';
  ctx.fillText(
    exhibit.kind === 'video' ? 'Upload a video in Curate studio' : 'Upload a photo in Curate studio',
    w / 2,
    h * 0.91
  );

  // Subtle fine border inside artwork
  ctx.strokeStyle = 'rgba(255, 248, 236, 0.28)';
  ctx.lineWidth = 2;
  ctx.strokeRect(26, 26, w - 52, h - 52);

  return c.toDataURL('image/jpeg', 0.9);
}

function wrapCenteredText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = text.split(' ');
  let line = '';
  const lines = [];
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  const startY = y - ((lines.length - 1) * lineHeight) / 2;
  lines.forEach((l, i) => ctx.fillText(l, x, startY + i * lineHeight));
}

export function createPlaceholderTexture(exhibit) {
  const url = createPlaceholderArtworkDataURL(exhibit);
  const img = new Image();
  const tex = new THREE.Texture(img);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  img.onload = () => {
    tex.needsUpdate = true;
  };
  img.src = url;
  return { texture: tex, dataURL: url };
}
