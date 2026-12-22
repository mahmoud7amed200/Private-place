import { createDefaultConfig, FINALE_PRESETS } from './memories.js';
import { loadConfig, saveConfig, saveMediaBlob, loadMediaBlob, deleteMediaBlob, clearAllStorage } from './storage.js';
import { galleryAudio } from './audio.js';
import { hasArabic } from './artwork.js';
import { getDaysKnownStats, getBirthdayCountdown, formatNiceDate } from './milestones.js';
import { MuseumEngine } from './museum.js';

// ============================================================
// STATE & DOM REFERENCES
// ============================================================
let config = loadConfig(createDefaultConfig());
let engine = null;
let currentLightboxId = null;
let currentUploadSlotId = null;
let visitedExhibits = new Set();
let tourActive = false;
let tourIndex = 0;
let noClicks = 0;
let toastTimer = null;

const $ = (id) => document.getElementById(id);

const landingEl = $('landing');
const loaderEl = $('loader');
const loaderBar = $('loader-bar');
const loaderStatus = $('loader-status');
const museumViewEl = $('museum-view');
const canvasEl = $('museum-canvas');

const labelDanah = $('label-danah');
const labelPartner = $('label-partner');
const speechBubble = $('speech-bubble');
const hoverTag = $('hover-tag');
const contextPrompt = $('context-prompt');
const contextLabel = $('context-label');
const sitBtnLabel = $('sit-btn-label');

const lightboxEl = $('lightbox');
const lightboxImg = $('lightbox-img');
const lightboxVideo = $('lightbox-video');

const finaleModal = $('finale-modal');
const finaleCardQ = $('finale-card-question');
const finaleCardYes = $('finale-card-yes');
const finaleBtnYes = $('finale-btn-yes');
const finaleBtnNo = $('finale-btn-no');
const finaleTease = $('finale-tease-text');

const studioDrawer = $('studio-drawer');
const hiddenMediaInput = $('hidden-media-input');
const hiddenMusicInput = $('hidden-music-input');
const hiddenImportInput = $('hidden-import-input');
const EDIT_MODE = new URLSearchParams(location.search).has('edit');
const BG_MUSIC_KEY = '__bg_music__';
let bgMusicObjectURL = null;

// ============================================================
// BRANDING & TEXT SYNC
// ============================================================
function setSmartText(el, text) {
  if (!el) return;
  const val = String(text ?? '');
  el.textContent = val;
  el.setAttribute('dir', 'auto');
  el.classList.toggle('has-arabic', hasArabic(val));
}

function syncBranding() {
  document.title = `${config.museumTitle} — For ${config.recipientName}`;
  setSmartText($('footer-recipient'), config.recipientName);
  setSmartText($('loader-title'), config.museumTitle);
  setSmartText($('loader-subtitle'), `From ${config.senderName} · To ${config.recipientName}`);
  setSmartText(labelDanah.querySelector('.tag-text'), config.recipientName);
  setSmartText(labelPartner.querySelector('.tag-text'), config.senderName);
  setSmartText(speechBubble, config.speechBubble);
  $('total-count').textContent = config.exhibits.length;
  setSmartText($('finale-question-text'), config.finale.question);
  setSmartText($('letter-heading'), config.finale.letterHeading);
  setSmartText($('letter-body'), config.finale.letterBody);
  setSmartText(
    $('letter-signature'),
    hasArabic(config.senderName) || hasArabic(config.finale.letterBody)
      ? `دايمًا لك، ${config.senderName}`
      : `Always yours, ${config.senderName}`
  );
  if (engine) engine.refreshBranding(config);
  updateMilestoneDashboard();
}

function pad2(n) {
  return String(n).padStart(2, '0');
}

function updateMilestoneDashboard() {
  const dates = config.dates || {};
  const stats = getDaysKnownStats(dates.metDate);
  const herBday = getBirthdayCountdown(dates.recipientBirthday);
  const myBday = getBirthdayCountdown(dates.senderBirthday);

  if (stats.valid) {
    $('ms-days-eyebrow').textContent = stats.isFuture
      ? 'Counting down to the day we meet'
      : 'Days we’ve known each other';
    $('ms-days-total').textContent = stats.totalDays.toLocaleString('en-US');
    $('ms-ymd').textContent = `${stats.years} yrs · ${stats.months} mos · ${stats.days} days`;
    $('ms-clock').textContent = `${pad2(stats.hours)}:${pad2(stats.minutes)}:${pad2(stats.seconds)}`;
  } else {
    $('ms-days-total').textContent = '—';
    $('ms-ymd').textContent = 'Set the day we met';
    $('ms-clock').textContent = '00:00:00';
  }

  $('ms-met-date').textContent = formatNiceDate(dates.metDate);
  $('ms-met-sub').textContent = stats.valid ? 'Where our story began' : 'Tap Edit dates';

  const recAr = hasArabic(config.recipientName);
  $('ms-her-bday-title').textContent = recAr ? 'Her Birthday' : `${config.recipientName}’s Birthday`;
  $('ms-her-bday-date').textContent = herBday.dateText || 'Set date';
  $('ms-her-bday-sub').textContent = herBday.label;

  const senAr = hasArabic(config.senderName);
  $('ms-my-bday-title').textContent = senAr || config.senderName === 'Me' ? 'My Birthday' : `${config.senderName}’s Birthday`;
  $('ms-my-bday-date').textContent = myBday.dateText || 'Set date';
  $('ms-my-bday-sub').textContent = myBday.label;

  $('ms-placeholder-hint').classList.toggle('hidden', !dates.isPlaceholder);
}

function showToast(msg) {
  const t = $('toast');
  t.textContent = msg;
  t.classList.add('visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('visible'), 2800);
}

// ============================================================
// ENTER MUSEUM (Doors Reveal Loader)
// ============================================================
async function enterMuseum() {
  // Phones: go full screen and turn sideways where the browser allows it (Android)
  if (matchMedia('(pointer: coarse)').matches) {
    document.documentElement
      .requestFullscreen?.()
      .then(() => screen.orientation?.lock?.('landscape'))
      .catch(() => {});
  }
  // Start the song on her click (browsers block autoplay without one)
  if (!galleryAudio.enabled) $('btn-audio').click();
  landingEl.classList.remove('active');
  loaderEl.classList.add('active');
  loaderEl.classList.remove('opening');
  loaderBar.style.width = '18%';
  loaderStatus.textContent = 'Hanging the memories…';

  museumViewEl.classList.add('active');

  if (!engine) {
    try {
      engine = new MuseumEngine(canvasEl, config, {
        onExhibitClick: (id) => openLightbox(id),
        onFinaleClick: () => openFinale(),
        onMilestonesClick: () => {
          if (!EDIT_MODE) return;
          openStudio('settings');
          setTimeout(() => $('input-met-date')?.focus(), 250);
        },
        onPartnerClick: () => {
          galleryAudio.playChime(659.25, 0.04, 0.7);
        },
        onSitChange: (sitting) => {
          sitBtnLabel.textContent = sitting ? 'Stand' : 'Sit';
          $('btn-toggle-sit').classList.toggle('active', sitting);
        },
        onContextKey: () => triggerContextAction(),
        onFrameHUD: (hud) => updateHUD(hud),
      });
    } catch (err) {
      console.error(err);
      loaderStatus.textContent = 'WebGL could not start — please check hardware acceleration or internet connection for Three.js.';
      return;
    }
    loaderBar.style.width = '55%';
    loaderStatus.textContent = 'Loading your photos & videos…';
    await restoreSavedMedia();
    if (document.fonts?.ready) {
      document.fonts.ready.then(() => {
        if (!engine) return;
        engine.refreshBranding(config);
        config.exhibits.forEach((ex) => {
          const entry = engine.exhibitMeshes.get(ex.id);
          if (!entry?.liveURL) engine.updateExhibit(ex, null, null);
        });
      });
    }
  }

  loaderBar.style.width = '88%';
  loaderStatus.textContent = `Dimming the gallery lights for ${config.recipientName}…`;
  engine.start();

  setTimeout(() => {
    loaderBar.style.width = '100%';
    loaderStatus.textContent = 'Welcome in.';
  }, 420);

  setTimeout(() => {
    loaderEl.classList.add('opening');
  }, 700);

  setTimeout(() => {
    loaderEl.classList.remove('active', 'opening');
    showToast(`Welcome to ${config.museumTitle}, ${config.recipientName} ✨`);
  }, 1780);
}

async function restoreSavedMusic() {
  galleryAudio.setVolume(config.musicVolume ?? 0.45);
  if (config.musicSrc) galleryAudio.setCustomTrack(config.musicSrc, 'Perfect');
  const saved = await loadMediaBlob(BG_MUSIC_KEY);
  if (saved && saved.blob) {
    if (bgMusicObjectURL) URL.revokeObjectURL(bgMusicObjectURL);
    bgMusicObjectURL = URL.createObjectURL(saved.blob);
    galleryAudio.setCustomTrack(bgMusicObjectURL, saved.name || 'Custom song');
  } else if (!config.musicSrc) {
    galleryAudio.clearCustomTrack();
  }
  const nameEl = $('music-track-name');
  if (nameEl) nameEl.textContent = galleryAudio.getTrackLabel();
}

async function restoreSavedMedia() {
  for (const ex of config.exhibits) {
    const saved = await loadMediaBlob(ex.id);
    if (saved && saved.blob) {
      const url = URL.createObjectURL(saved.blob);
      engine.updateExhibit(ex, url, saved.mime);
    } else if (ex.mediaSrc) {
      engine.updateExhibit(ex, ex.mediaSrc, ex.kind === 'video' ? 'video/mp4' : 'image/jpeg');
    }
  }
}

function goHome() {
  exitTour();
  closeLightbox();
  closeFinale();
  museumViewEl.classList.remove('active');
  landingEl.classList.add('active');
  if (engine) engine.stop();
}

// ============================================================
// PROJECTED 3D HUD & CONTEXT ACTIONS
// ============================================================
let activeContextAction = null;

function updateHUD(hud) {
  if (hud.danahLabel.visible) {
    labelDanah.style.left = `${hud.danahLabel.x}px`;
    labelDanah.style.top = `${hud.danahLabel.y}px`;
    labelDanah.style.opacity = '1';
  } else {
    labelDanah.style.opacity = '0';
  }

  if (hud.partnerLabel.visible) {
    labelPartner.style.left = `${hud.partnerLabel.x}px`;
    labelPartner.style.top = `${hud.partnerLabel.y}px`;
    labelPartner.style.opacity = '1';
  } else {
    labelPartner.style.opacity = '0';
  }

  if (hud.showSpeech && hud.partnerLabel.visible) {
    setSmartText(speechBubble, hud.speechText || config.speechBubble);
    speechBubble.style.left = `${hud.partnerLabel.x}px`;
    speechBubble.style.top = `${hud.partnerLabel.y - 34}px`;
    speechBubble.classList.add('visible');
  } else {
    speechBubble.classList.remove('visible');
  }

  if (hud.hoverInfo && hud.hoverInfo.screen.visible && !lightboxEl.classList.contains('active') && !finaleModal.classList.contains('active')) {
    setSmartText(hoverTag.querySelector('.hover-tag-title'), hud.hoverInfo.title);
    hoverTag.querySelector('.hover-tag-hint').textContent = hud.hoverInfo.hint;
    hoverTag.style.left = `${hud.hoverInfo.screen.x}px`;
    hoverTag.style.top = `${hud.hoverInfo.screen.y}px`;
    hoverTag.classList.add('visible');
  } else {
    hoverTag.classList.remove('visible');
  }

  activeContextAction = hud.contextAction;
  if (activeContextAction && !lightboxEl.classList.contains('active') && !finaleModal.classList.contains('active') && !tourActive) {
    contextLabel.textContent = activeContextAction.label;
    contextPrompt.classList.add('visible');
  } else {
    contextPrompt.classList.remove('visible');
  }
}

function triggerContextAction() {
  if (!activeContextAction || !engine) return;
  if (activeContextAction.type === 'sit') engine.trySitNearest();
  else if (activeContextAction.type === 'stand') engine.standUp();
  else if (activeContextAction.type === 'finale') openFinale();
}

// ============================================================
// LIGHTBOX MODAL (Inspect Photos & Videos)
// ============================================================
function openLightbox(exhibitId) {
  const idx = config.exhibits.findIndex((e) => e.id === exhibitId);
  if (idx === -1) return;
  currentLightboxId = exhibitId;
  const ex = config.exhibits[idx];

  visitedExhibits.add(exhibitId);
  $('visited-count').textContent = visitedExhibits.size;

  setSmartText($('lightbox-note'), ex.note);
  $('lightbox-index').textContent = `${String(idx + 1).padStart(2, '0')} / ${String(config.exhibits.length).padStart(2, '0')}`;

  const media = engine.getExhibitMedia(exhibitId);
  if (media.type === 'video' && media.url) {
    lightboxImg.classList.add('hidden');
    lightboxVideo.classList.remove('hidden');
    lightboxVideo.src = media.url;
    galleryAudio.duck(true);
    lightboxVideo.play().catch(() => {});
  } else {
    galleryAudio.duck(false);
    lightboxVideo.pause();
    lightboxVideo.classList.add('hidden');
    lightboxImg.classList.remove('hidden');
    lightboxImg.src = media.url || '';
    lightboxImg.alt = ex.title;
  }

  engine.focusExhibit(exhibitId);
  lightboxEl.classList.add('active');
  galleryAudio.playChime(587.33, 0.04, 0.7);
}

function closeLightbox() {
  lightboxEl.classList.remove('active');
  lightboxVideo.pause();
  galleryAudio.duck(false);
  currentLightboxId = null;
  if (engine && !tourActive && !finaleModal.classList.contains('active')) {
    engine.clearCameraOverride();
  }
}

function stepLightbox(dir) {
  if (!currentLightboxId) return;
  const idx = config.exhibits.findIndex((e) => e.id === currentLightboxId);
  const nextIdx = (idx + dir + config.exhibits.length) % config.exhibits.length;
  openLightbox(config.exhibits[nextIdx].id);
}

// ============================================================
// GUIDED TOUR
// ============================================================
function startTour() {
  tourActive = true;
  tourIndex = 0;
  $('tour-bar').classList.add('visible');
  goToTourStop(0);
}

function goToTourStop(i) {
  const total = config.exhibits.length + 1;
  tourIndex = (i + total) % total;
  if (tourIndex < config.exhibits.length) {
    const ex = config.exhibits[tourIndex];
    $('tour-step').textContent = `${String(tourIndex + 1).padStart(2, '0')} / ${total}`;
    setSmartText($('tour-name'), ex.title);
    engine.focusExhibit(ex.id);
    visitedExhibits.add(ex.id);
    $('visited-count').textContent = visitedExhibits.size;
  } else {
    $('tour-step').textContent = `FINALE`;
    $('tour-name').textContent = `A Question for ${config.recipientName}`;
    engine.focusFinale();
  }
  galleryAudio.playChime(659.25, 0.03, 0.6);
}

function exitTour() {
  tourActive = false;
  $('tour-bar').classList.remove('visible');
  if (engine) engine.clearCameraOverride();
}

// ============================================================
// INTERACTIVE FINALE (Video 2 inspired — shrinking No / growing Yes!)
// ============================================================
function openFinale() {
  exitTour();
  closeLightbox();
  noClicks = 0;
  finaleCardQ.classList.remove('hidden');
  finaleCardYes.classList.add('hidden');
  finaleTease.textContent = '';
  finaleBtnYes.style.transform = '';
  finaleBtnYes.style.fontSize = '';
  finaleBtnYes.style.padding = '';
  finaleBtnYes.style.flex = '';
  finaleBtnNo.style.display = '';
  finaleBtnNo.style.transform = '';
  finaleBtnNo.style.opacity = '';

  if (engine) {
    engine.focusFinale();
  }
  finaleModal.classList.add('active');
  galleryAudio.playChime(523.25, 0.045, 0.9);
}

function closeFinale() {
  finaleModal.classList.remove('active');
  if (engine && !tourActive) engine.clearCameraOverride();
}

function handleFinaleNo() {
  noClicks++;
  galleryAudio.playNoPop();
  const teases = config.finale.teases || FINALE_PRESETS.memories.teases;
  setSmartText(finaleTease, teases[Math.min(noClicks - 1, teases.length - 1)]);

  finaleCardQ.classList.remove('wobble');
  void finaleCardQ.offsetWidth;
  finaleCardQ.classList.add('wobble');

  // Kneel companion in the background scene after the 1st/2nd playful "No"!
  if (noClicks === 2 && engine && !engine.isKneeling) {
    engine.triggerEmote('kneel');
  }

  // Grow Yes progressively and shrink No until Yes takes over the card!
  const grow = Math.min(noClicks, 4);
  if (grow >= 4) {
    finaleBtnNo.style.display = 'none';
    finaleBtnYes.style.flex = '1';
    finaleBtnYes.style.fontSize = '1.65rem';
    finaleBtnYes.style.padding = '18px 36px';
  } else {
    finaleBtnYes.style.fontSize = `${1.05 + grow * 0.22}rem`;
    finaleBtnYes.style.padding = `${14 + grow * 4}px ${36 + grow * 22}px`;
    const noScale = Math.max(0.56, 1 - grow * 0.16);
    finaleBtnNo.style.transform = `scale(${noScale})`;
    finaleBtnNo.style.opacity = `${Math.max(0.5, 1 - grow * 0.16)}`;
  }
}

function handleFinaleYes() {
  galleryAudio.playCelebrate();
  finaleCardQ.classList.add('hidden');
  finaleCardYes.classList.remove('hidden');
  if (engine) engine.celebrateYes();
  launchConfetti();
}

// ============================================================
// 2D HEART & GOLD CONFETTI CELEBRATION
// ============================================================
let confettiRAF = null;
function launchConfetti() {
  const c = $('confetti-canvas');
  const ctx = c.getContext('2d');
  c.width = window.innerWidth;
  c.height = window.innerHeight;
  const palette = ['#e05272', '#f7b2c4', '#f0cf8c', '#fff4e0', '#a83c57'];
  const pieces = Array.from({ length: 130 }, () => ({
    x: c.width * 0.5 + (Math.random() - 0.5) * 160,
    y: c.height * 0.45,
    vx: (Math.random() - 0.5) * 14,
    vy: -6 - Math.random() * 11,
    size: 6 + Math.random() * 8,
    rot: Math.random() * Math.PI * 2,
    vrot: (Math.random() - 0.5) * 0.24,
    color: palette[Math.floor(Math.random() * palette.length)],
    heart: Math.random() > 0.55,
    life: 1,
  }));

  cancelAnimationFrame(confettiRAF);
  const draw = () => {
    ctx.clearRect(0, 0, c.width, c.height);
    let alive = 0;
    for (const p of pieces) {
      p.vy += 0.24;
      p.vx *= 0.99;
      p.x += p.vx;
      p.y += p.vy;
      p.rot += p.vrot;
      p.life -= 0.0065;
      if (p.life <= 0) continue;
      alive++;
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      if (p.heart) {
        const s = p.size * 0.65;
        ctx.beginPath();
        ctx.moveTo(0, s * 0.4);
        ctx.bezierCurveTo(s, -s * 0.3, s, -s, 0, -s * 0.35);
        ctx.bezierCurveTo(-s, -s, -s, -s * 0.3, 0, s * 0.4);
        ctx.fill();
      } else {
        ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
      }
      ctx.restore();
    }
    if (alive > 0) confettiRAF = requestAnimationFrame(draw);
    else ctx.clearRect(0, 0, c.width, c.height);
  };
  draw();
}

// ============================================================
// CURATOR STUDIO DRAWER (Live Editing & Media Uploads)
// ============================================================
function openStudio(tabName = 'exhibits') {
  populateStudio();
  switchStudioTab(tabName);
  studioDrawer.classList.add('open');
}

function closeStudio() {
  studioDrawer.classList.remove('open');
}

function switchStudioTab(name) {
  document.querySelectorAll('.studio-tab').forEach((t) => t.classList.toggle('active', t.dataset.tab === name));
  document.querySelectorAll('.studio-pane').forEach((p) => p.classList.toggle('active', p.id === `tab-${name}`));
}

function populateStudio() {
  $('input-recipient').value = config.recipientName;
  $('input-sender').value = config.senderName;
  $('input-museum-title').value = config.museumTitle;
  $('input-landing-sub').value = config.landingSubtitle;
  $('input-speech').value = config.speechBubble;
  $('input-met-date').value = config.dates?.metDate || '';
  $('input-her-bday').value = config.dates?.recipientBirthday || '';
  $('input-my-bday').value = config.dates?.senderBirthday || '';
  $('input-music-volume').value = config.musicVolume ?? 0.45;
  $('music-track-name').textContent = galleryAudio.getTrackLabel();

  $('input-finale-question').value = config.finale.question;
  $('input-finale-teases').value = (config.finale.teases || []).join('\n');
  $('input-letter-heading').value = config.finale.letterHeading;
  $('input-letter-body').value = config.finale.letterBody;

  const list = $('studio-exhibit-list');
  list.innerHTML = '';
  for (const ex of config.exhibits) {
    const item = document.createElement('div');
    item.className = 'exhibit-item';
    item.innerHTML = `
      <div class="exhibit-item-top">
        <span class="exhibit-badge">Frame ${ex.number} · ${ex.wall}</span>
        <span class="exhibit-media-tag">${ex.kind === 'video' ? 'Video' : 'Photo'}</span>
      </div>
      <textarea rows="3" dir="auto" data-field="note" placeholder="اكتب رسالتك لدانه هنا…">${escapeHtml(ex.note)}</textarea>
      <div class="exhibit-item-actions">
        <button class="btn-upload-slot" type="button">Upload Photo / Video</button>
        <button class="btn-jump-slot" type="button" title="Jump camera to this frame">View</button>
        <button class="btn-clear-slot" type="button" title="Reset to default artwork">Clear</button>
      </div>
    `;

    // Live edit metadata
    item.querySelectorAll('input, textarea').forEach((inp) => {
      inp.addEventListener('change', () => {
        ex[inp.dataset.field] = inp.value;
        saveConfig(config);
        if (engine) engine.updateExhibit(ex, engine.exhibitMeshes.get(ex.id)?.liveURL, engine.exhibitMeshes.get(ex.id)?.liveType);
        showToast(`Saved "${ex.title}"`);
      });
    });

    item.querySelector('.btn-upload-slot').addEventListener('click', () => {
      currentUploadSlotId = ex.id;
      hiddenMediaInput.click();
    });

    item.querySelector('.btn-jump-slot').addEventListener('click', () => {
      if (!museumViewEl.classList.contains('active')) {
        enterMuseum().then(() => setTimeout(() => engine?.jumpToExhibit(ex.id), 850));
      } else {
        engine?.jumpToExhibit(ex.id);
      }
      closeStudio();
    });

    item.querySelector('.btn-clear-slot').addEventListener('click', async () => {
      await deleteMediaBlob(ex.id);
      ex.mediaSrc = null;
      saveConfig(config);
      if (engine) engine.updateExhibit(ex, null, null);
      showToast(`Reset Exhibit ${ex.number}`);
    });

    list.appendChild(item);
  }
}

async function handleMediaUpload(file) {
  if (!file || !currentUploadSlotId) return;
  const ex = config.exhibits.find((e) => e.id === currentUploadSlotId);
  if (!ex) return;

  const isVideo = file.type.startsWith('video');
  ex.kind = isVideo ? 'video' : 'image';
  await saveMediaBlob(ex.id, file);
  saveConfig(config);

  const url = URL.createObjectURL(file);
  if (engine) engine.updateExhibit(ex, url, file.type);

  if (currentLightboxId === ex.id) openLightbox(ex.id);
  populateStudio();
  showToast(`Added ${isVideo ? 'video' : 'photo'} to "${ex.title}"!`);
}

function escapeHtml(s) {
  return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}
function escapeAttr(s) {
  return escapeHtml(s).replace(/"/g, '&quot;');
}

// ============================================================
// MOBILE VIRTUAL JOYSTICK
// ============================================================
function initJoystick() {
  const zone = $('mobile-joystick');
  const knob = $('joystick-knob');
  let activeId = null;
  let origin = { x: 0, y: 0 };
  const maxR = 32;

  zone.addEventListener('pointerdown', (e) => {
    activeId = e.pointerId;
    const rect = zone.getBoundingClientRect();
    origin = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    zone.setPointerCapture(activeId);
  });

  zone.addEventListener('pointermove', (e) => {
    if (e.pointerId !== activeId) return;
    const dx = e.clientX - origin.x;
    const dy = e.clientY - origin.y;
    const d = Math.hypot(dx, dy);
    const clamped = Math.min(maxR, d);
    const angle = Math.atan2(dy, dx);
    const kx = Math.cos(angle) * clamped;
    const ky = Math.sin(angle) * clamped;
    knob.style.transform = `translate(${kx}px, ${ky}px)`;
    engine?.setJoystick(kx / maxR, ky / maxR);
  });

  const end = () => {
    activeId = null;
    knob.style.transform = '';
    engine?.setJoystick(0, 0);
  };
  zone.addEventListener('pointerup', end);
  zone.addEventListener('pointercancel', end);
}

// ============================================================
// EVENT WIRING
// ============================================================
function bindUI() {
  $('rotate-skip').addEventListener('click', () => $('rotate-hint').remove());
  // Editing tools are for the curator only: open the page with ?edit to see them
  if (!EDIT_MODE) {
    ['btn-open-studio-nav', 'btn-open-studio-hud', 'btn-edit-dates'].forEach((id) => $(id).classList.add('hidden'));
  }
  $('btn-enter-museum').addEventListener('click', enterMuseum);
  $('btn-open-studio-nav').addEventListener('click', () => openStudio('exhibits'));
  $('btn-open-studio-hud').addEventListener('click', () => openStudio('exhibits'));
  $('btn-edit-dates').addEventListener('click', () => {
    openStudio('settings');
    setTimeout(() => $('input-met-date')?.focus(), 250);
  });
  $('btn-close-studio').addEventListener('click', closeStudio);

  $('btn-back-home').addEventListener('click', goHome);
  $('btn-context-action').addEventListener('click', triggerContextAction);

  $('btn-fav').addEventListener('click', () => {
    if (!engine) return;
    if (tourActive) exitTour();
    $('btn-fav-text').textContent = engine.toggleFavRoom() ? 'Main Hall' : 'Fav Moments';
  });
  $('btn-tour').addEventListener('click', () => (tourActive ? exitTour() : startTour()));
  $('tour-prev').addEventListener('click', () => goToTourStop(tourIndex - 1));
  $('tour-next').addEventListener('click', () => goToTourStop(tourIndex + 1));
  $('tour-exit').addEventListener('click', exitTour);

  $('btn-audio').addEventListener('click', () => {
    const on = galleryAudio.toggle();
    $('icon-sound-on').classList.toggle('hidden', !on);
    $('icon-sound-off').classList.toggle('hidden', on);
    showToast(on ? `Playing: ${galleryAudio.getTrackLabel()} ♪` : 'Audio muted');
  });

  $('btn-lighting').addEventListener('click', () => {
    if (!engine) return;
    const moodName = engine.cycleMood();
    showToast(`Lighting: ${moodName}`);
  });

  document.querySelectorAll('.emote-btn[data-emote]').forEach((btn) => {
    btn.addEventListener('click', () => engine?.triggerEmote(btn.dataset.emote));
  });
  $('btn-open-finale').addEventListener('click', openFinale);

  // Lightbox
  $('lightbox-close').addEventListener('click', closeLightbox);
  lightboxEl.addEventListener('click', (e) => { if (e.target === lightboxEl) closeLightbox(); });
  $('lightbox-prev').addEventListener('click', () => stepLightbox(-1));
  $('lightbox-next').addEventListener('click', () => stepLightbox(1));

  // Finale
  $('finale-close').addEventListener('click', closeFinale);
  finaleModal.addEventListener('click', (e) => { if (e.target === finaleModal) closeFinale(); });
  finaleBtnNo.addEventListener('click', handleFinaleNo);
  finaleBtnYes.addEventListener('click', handleFinaleYes);
  $('btn-keep-exploring').addEventListener('click', closeFinale);
  $('btn-replay-finale').addEventListener('click', openFinale);

  // Studio tabs & save
  document.querySelectorAll('.studio-tab').forEach((t) => {
    t.addEventListener('click', () => switchStudioTab(t.dataset.tab));
  });

  $('btn-save-settings').addEventListener('click', () => {
    config.recipientName = $('input-recipient').value.trim() || 'Danah';
    config.senderName = $('input-sender').value.trim() || 'Me';
    config.museumTitle = $('input-museum-title').value.trim() || 'Our Museum';
    config.landingSubtitle = $('input-landing-sub').value.trim();
    config.speechBubble = $('input-speech').value.trim() || 'better? 😅';
    config.dates = {
      metDate: $('input-met-date').value,
      recipientBirthday: $('input-her-bday').value,
      senderBirthday: $('input-my-bday').value,
      isPlaceholder: false,
    };
    saveConfig(config);
    syncBranding();
    showToast('Saved story, names & dates ✨');
  });

  document.querySelectorAll('.preset-chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      const p = FINALE_PRESETS[chip.dataset.preset];
      if (!p) return;
      $('input-finale-question').value = p.question;
      $('input-finale-teases').value = p.teases.join('\n');
      $('input-letter-heading').value = p.letterHeading;
      $('input-letter-body').value = p.letterBody;
    });
  });

  $('btn-save-finale').addEventListener('click', () => {
    config.finale.question = $('input-finale-question').value.trim();
    config.finale.teases = $('input-finale-teases').value.split('\n').map((s) => s.trim()).filter(Boolean);
    config.finale.letterHeading = $('input-letter-heading').value.trim();
    config.finale.letterBody = $('input-letter-body').value.trim();
    saveConfig(config);
    syncBranding();
    showToast('Saved finale surprise card ♥');
  });

  // Hidden media uploader
  hiddenMediaInput.addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (file) handleMediaUpload(file);
    e.target.value = '';
  });

  // Background music upload, volume & reset
  $('btn-upload-music').addEventListener('click', () => hiddenMusicInput.click());
  hiddenMusicInput.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    await saveMediaBlob(BG_MUSIC_KEY, file);
    if (bgMusicObjectURL) URL.revokeObjectURL(bgMusicObjectURL);
    bgMusicObjectURL = URL.createObjectURL(file);
    galleryAudio.setCustomTrack(bgMusicObjectURL, file.name);
    $('music-track-name').textContent = file.name;
    // Automatically start playing so he hears it right away
    if (!galleryAudio.enabled) {
      galleryAudio.toggle();
      $('icon-sound-on').classList.remove('hidden');
      $('icon-sound-off').classList.add('hidden');
    }
    showToast(`Music set: ${file.name} ♪`);
    e.target.value = '';
  });
  $('input-music-volume').addEventListener('input', (e) => {
    const vol = Number(e.target.value);
    config.musicVolume = vol;
    galleryAudio.setVolume(vol);
    saveConfig(config);
  });
  $('btn-clear-music').addEventListener('click', async () => {
    await deleteMediaBlob(BG_MUSIC_KEY);
    if (bgMusicObjectURL) {
      URL.revokeObjectURL(bgMusicObjectURL);
      bgMusicObjectURL = null;
    }
    config.musicSrc = null;
    saveConfig(config);
    galleryAudio.clearCustomTrack();
    $('music-track-name').textContent = galleryAudio.getTrackLabel();
    showToast('Switched back to built-in music box');
  });

  // Export / Import / Reset
  $('btn-export-config').addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(config, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'danah-museum-memories.json';
    a.click();
    showToast('Exported configuration JSON');
  });

  $('btn-import-config').addEventListener('click', () => hiddenImportInput.click());
  hiddenImportInput.addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    file.text().then((txt) => {
      config = JSON.parse(txt);
      saveConfig(config);
      syncBranding();
      populateStudio();
      showToast('Imported memories JSON ✨');
    }).catch(() => showToast('Invalid JSON file'));
    e.target.value = '';
  });

  $('btn-reset-all').addEventListener('click', async () => {
    await clearAllStorage();
    config = createDefaultConfig();
    syncBranding();
    populateStudio();
    if (engine) config.exhibits.forEach((ex) => engine.updateExhibit(ex, null, null));
    showToast('Reset museum to defaults');
  });

  // ESC closes open overlays cleanly
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (studioDrawer.classList.contains('open')) closeStudio();
      else if (lightboxEl.classList.contains('active')) closeLightbox();
      else if (finaleModal.classList.contains('active')) closeFinale();
      else if (tourActive) exitTour();
    }
  });

  initJoystick();
}

syncBranding();
bindUI();
restoreSavedMusic();
setInterval(updateMilestoneDashboard, 1000);
