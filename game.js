// =============================================
// game.js — Flappy Idol game engine (Canvas)
// =============================================

import { getPlayerData, submitScore, getPlayerRank, getCurrentUser }
  from './firebase.js';
import { getSessionChar } from './ui.js';

// ─── Constants ────────────────────────────────────────────────────────────────
const GRAVITY          = 0.42;
const JUMP_FORCE       = -8.5;
const PIPE_WIDTH       = 60;
const PIPE_GAP         = 155;
const PIPE_SPEED_INIT  = 2.6;
const PIPE_SPEED_MAX   = 5.2;
const PIPE_SPAWN_DIST  = 280;
const BIRD_RADIUS      = 24;
const BIRD_X_POS       = 0.25; // fraction of canvas width

// ─── State ────────────────────────────────────────────────────────────────────
let canvas, ctx;
let gameState  = 'idle'; // idle | running | paused | dead
let score      = 0;
let personalBest = 0;
let frameId    = null;

let bird, pipes, particles, ground;
let pipeSpeed  = PIPE_SPEED_INIT;
let lastPipeX  = 0;
let frameCount = 0;
let lastScorePipeId = -1;
let pipeIdCounter = 0;

// Validated score tracking (anti-cheat)
let expectedScore = 0;
let pipesPassed   = [];

// Character
let charImg = null;
let charEmoji = '⭐';
let charId = '';
let charName = '';

// ─── Init ─────────────────────────────────────────────────────────────────────
export function initGame() {
  canvas = document.getElementById('gameCanvas');
  ctx    = canvas.getContext('2d');

  resizeCanvas();
  window.addEventListener('resize', resizeCanvas);

  const char = getSessionChar();
  charId    = char.id;
  charName  = char.name;
  charEmoji = char.emoji || '⭐';

  // Preload character image
  charImg = new Image();
  charImg.src = char.image;
  charImg.onerror = () => { charImg = null; };

  // Load personal best
  getPlayerData().then(data => {
    if (data?.best_score) {
      personalBest = data.best_score;
      updateHudBest(personalBest);
    }
  });

  populateGameHud(char);
  populateStartOverlay(char);
  populateGameoverIdol(char);

  setupInputs();
  setupOverlayButtons();

  showOverlay('overlayStart');
  resetGame();
  renderFrame(); // Draw static first frame
}

// ─── Canvas resize ────────────────────────────────────────────────────────────
function resizeCanvas() {
  canvas.width  = canvas.offsetWidth  || window.innerWidth;
  canvas.height = canvas.offsetHeight || window.innerHeight;
  if (bird) {
    bird.x = Math.floor(canvas.width * BIRD_X_POS);
  }
}

// ─── Game Reset ───────────────────────────────────────────────────────────────
function resetGame() {
  score         = 0;
  pipeSpeed     = PIPE_SPEED_INIT;
  frameCount    = 0;
  lastScorePipeId = -1;
  pipeIdCounter   = 0;
  expectedScore   = 0;
  pipesPassed     = [];

  bird = {
    x:       Math.floor(canvas.width * BIRD_X_POS),
    y:       canvas.height / 2,
    vy:      0,
    angle:   0,
  };

  pipes      = [];
  particles  = [];
  ground     = { y: canvas.height - 60, h: 60 };

  lastPipeX  = canvas.width + 50;

  updateHudScore(0);
  updateHudBest(personalBest);
}

// ─── Input ────────────────────────────────────────────────────────────────────
function setupInputs() {
  // Keyboard
  document.addEventListener('keydown', (e) => {
    if (e.code === 'Space' || e.code === 'ArrowUp') {
      e.preventDefault();
      handleJump();
    }
    if (e.code === 'Escape' || e.code === 'KeyP') {
      handlePause();
    }
  });

  // Touch / click
  canvas.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    handleJump();
  });

  // Pause button
  document.getElementById('pauseBtn')?.addEventListener('click', handlePause);
}

function handleJump() {
  if (gameState === 'idle') {
    startGame();
    return;
  }
  if (gameState === 'running') {
    bird.vy = JUMP_FORCE;
    bird.angle = -0.45;
    spawnJumpParticles();
  }
}

function handlePause() {
  if (gameState === 'running') {
    gameState = 'paused';
    showOverlay('overlayPause');
    cancelAnimationFrame(frameId);
  } else if (gameState === 'paused') {
    resumeGame();
  }
}

// ─── Overlay helpers ──────────────────────────────────────────────────────────
function showOverlay(id) {
  ['overlayStart','overlayPause','overlayGameOver'].forEach(oid => {
    const el = document.getElementById(oid);
    if (el) el.classList.toggle('hidden', oid !== id);
  });
}
function hideOverlays() {
  ['overlayStart','overlayPause','overlayGameOver'].forEach(oid => {
    document.getElementById(oid)?.classList.add('hidden');
  });
}

function setupOverlayButtons() {
  document.getElementById('btnOverlayStart')?.addEventListener('click', startGame);
  document.getElementById('btnResume')?.addEventListener('click', resumeGame);
  document.getElementById('btnPauseRestart')?.addEventListener('click', () => {
    gameState = 'idle';
    resetGame();
    hideOverlays();
    showOverlay('overlayStart');
  });
  document.getElementById('btnRetry')?.addEventListener('click', () => {
    gameState = 'idle';
    resetGame();
    hideOverlays();
    startGame();
  });
}

// ─── Game lifecycle ───────────────────────────────────────────────────────────
function startGame() {
  if (gameState === 'running') return;
  hideOverlays();
  gameState = 'running';
  bird.vy   = JUMP_FORCE;
  bird.angle = -0.45;
  loop();
}

function resumeGame() {
  if (gameState !== 'paused') return;
  gameState = 'running';
  hideOverlays();
  loop();
}

function triggerDeath() {
  gameState = 'dead';
  cancelAnimationFrame(frameId);
  spawnDeathParticles();

  setTimeout(() => showGameOver(), 900);
}

async function showGameOver() {
  // Calculate final rank
  const rank = await getPlayerRank(getCurrentUser()?.uid);

  // Submit score (with server-side validation via firebase rules)
  if (score > 0) {
    await submitScore(score, charId);
    if (score > personalBest) {
      personalBest = score;
      updateHudBest(personalBest);
    }
  }

  // Populate game over overlay
  document.getElementById('goScore').textContent = score;
  document.getElementById('goBest').textContent  = Math.max(score, personalBest);
  document.getElementById('goRank').textContent  = rank ? `#${rank}` : '#—';

  // Share text
  const shareEl = document.getElementById('shareText');
  if (shareEl) {
    shareEl.textContent = `I scored ${score} in Flappy Idol Fanclub playing as ${charName}! Can you beat me? 🐦✨`;
  }

  showOverlay('overlayGameOver');
}

// ─── Main loop ────────────────────────────────────────────────────────────────
function loop() {
  frameId = requestAnimationFrame(loop);
  update();
  renderFrame();
  frameCount++;
}

function renderFrame() {
  update_only_render();
}

// ─── Physics Update ───────────────────────────────────────────────────────────
function update() {
  if (gameState !== 'running') return;

  // Bird physics
  bird.vy += GRAVITY;
  bird.y  += bird.vy;

  // Tilt based on velocity
  const targetAngle = bird.vy > 0
    ? Math.min(bird.vy * 0.06, 1.1) // fall down
    : bird.angle * 0.88;             // recover on jump
  bird.angle += (targetAngle - bird.angle) * 0.18;

  // Speed scaling
  pipeSpeed = Math.min(PIPE_SPEED_INIT + score * 0.04, PIPE_SPEED_MAX);

  // Pipe spawning
  const rightmost = pipes.length > 0 ? pipes[pipes.length-1].x : -Infinity;
  if (rightmost < canvas.width - PIPE_SPAWN_DIST) {
    spawnPipe();
  }

  // Move & check pipes
  for (let i = pipes.length - 1; i >= 0; i--) {
    const p = pipes[i];
    p.x -= pipeSpeed;

    // Score detection (anti-duplicate guard)
    if (!p.passed && p.x + PIPE_WIDTH < bird.x) {
      p.passed = true;
      // Anti-cheat: score can only increment by exactly 1
      if (p.id === lastScorePipeId + 1 || lastScorePipeId === -1) {
        score++;
        expectedScore = score;
        lastScorePipeId = p.id;
        updateHudScore(score);
        spawnScoreParticles();
      }
    }

    // Remove off-screen
    if (p.x + PIPE_WIDTH < -10) {
      pipes.splice(i, 1);
      continue;
    }

    // Collision detection
    if (checkPipeCollision(p)) {
      triggerDeath();
      return;
    }
  }

  // Ground / ceiling
  if (bird.y + BIRD_RADIUS >= ground.y || bird.y - BIRD_RADIUS <= 0) {
    triggerDeath();
    return;
  }

  // Particles
  updateParticles();
}

function spawnPipe() {
  const minY  = 80;
  const maxY  = canvas.height - ground.h - PIPE_GAP - 80;
  const gapY  = minY + Math.random() * (maxY - minY);

  pipes.push({
    id:     pipeIdCounter++,
    x:      canvas.width + 10,
    gapTop: gapY,
    gapBot: gapY + PIPE_GAP,
    passed: false
  });
}

function checkPipeCollision(p) {
  const bx = bird.x, by = bird.y, r = BIRD_RADIUS - 4; // slight forgiveness
  const left = p.x, right = p.x + PIPE_WIDTH;

  if (bx + r < left || bx - r > right) return false; // not in X range

  // Top pipe: 0 → gapTop
  if (by - r < p.gapTop) return true;
  // Bottom pipe: gapBot → canvas.height
  if (by + r > p.gapBot) return true;

  return false;
}

// ─── Particles ────────────────────────────────────────────────────────────────
function spawnJumpParticles() {
  for (let i = 0; i < 5; i++) {
    particles.push({
      x: bird.x - 10, y: bird.y + 10,
      vx: -2 + Math.random() * 1,
      vy: 1 + Math.random() * 2,
      life: 1, decay: 0.06 + Math.random() * 0.04,
      r: 3 + Math.random() * 4,
      color: '#ffe0f8'
    });
  }
}

function spawnScoreParticles() {
  for (let i = 0; i < 10; i++) {
    const angle = (Math.PI * 2 * i) / 10;
    particles.push({
      x: bird.x, y: bird.y,
      vx: Math.cos(angle) * (2 + Math.random() * 3),
      vy: Math.sin(angle) * (2 + Math.random() * 3),
      life: 1, decay: 0.04 + Math.random() * 0.03,
      r: 3 + Math.random() * 4,
      color: `hsl(${320 + Math.random() * 60}, 90%, 70%)`
    });
  }
}

function spawnDeathParticles() {
  for (let i = 0; i < 20; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 3 + Math.random() * 5;
    particles.push({
      x: bird.x, y: bird.y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 2,
      life: 1, decay: 0.025 + Math.random() * 0.025,
      r: 4 + Math.random() * 8,
      color: `hsl(${Math.random() * 60 + 300}, 80%, 65%)`
    });
  }
}

function updateParticles() {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.x += p.vx; p.y += p.vy; p.vy += 0.15;
    p.life -= p.decay;
    if (p.life <= 0) particles.splice(i, 1);
  }
}

// ─── Render ───────────────────────────────────────────────────────────────────
function update_only_render() {
  const W = canvas.width, H = canvas.height;

  // Sky gradient
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0,   '#c8e8ff');
  sky.addColorStop(0.5, '#f5d8ff');
  sky.addColorStop(1,   '#ffe8c8');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  // Background clouds (simple ellipses)
  drawClouds(W, H);

  // Pipes
  drawPipes(W, H);

  // Ground
  drawGround(W, H);

  // Particles
  drawParticles();

  // Bird / Idol
  if (gameState !== 'idle') {
    drawBird();
  }
}

function drawClouds(W, H) {
  ctx.save();
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  const clouds = [
    { x: W * 0.15, y: H * 0.12, rx: 55, ry: 24 },
    { x: W * 0.55, y: H * 0.08, rx: 70, ry: 28 },
    { x: W * 0.8,  y: H * 0.18, rx: 50, ry: 22 },
    { x: W * 0.35, y: H * 0.22, rx: 40, ry: 18 },
  ];
  clouds.forEach(c => {
    ctx.beginPath();
    ctx.ellipse(c.x, c.y, c.rx, c.ry, 0, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.restore();
}

function drawPipes(W, H) {
  for (const p of pipes) {
    const capH = 20, capExtra = 4;

    // Pipe color gradient
    const pGrad = ctx.createLinearGradient(p.x, 0, p.x + PIPE_WIDTH, 0);
    pGrad.addColorStop(0,   '#72d96a');
    pGrad.addColorStop(0.4, '#8aea82');
    pGrad.addColorStop(1,   '#4bab44');

    // Top pipe body
    ctx.fillStyle = pGrad;
    ctx.beginPath();
    ctx.roundRect(p.x + 4, 0, PIPE_WIDTH - 8, p.gapTop - capH, [0,0,4,4]);
    ctx.fill();

    // Top pipe cap
    ctx.fillStyle = '#5dc956';
    ctx.beginPath();
    ctx.roundRect(p.x, p.gapTop - capH, PIPE_WIDTH, capH, [6,6,0,0]);
    ctx.fill();

    // Bottom pipe body
    ctx.fillStyle = pGrad;
    ctx.beginPath();
    ctx.roundRect(p.x + 4, p.gapBot + capH, PIPE_WIDTH - 8, H - p.gapBot - capH, [4,4,0,0]);
    ctx.fill();

    // Bottom pipe cap
    ctx.fillStyle = '#5dc956';
    ctx.beginPath();
    ctx.roundRect(p.x, p.gapBot, PIPE_WIDTH, capH, [0,0,6,6]);
    ctx.fill();

    // Highlight stripe
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.fillRect(p.x + 8, 0, 10, p.gapTop - capH);
    ctx.fillRect(p.x + 8, p.gapBot + capH, 10, H - p.gapBot - capH);
  }
}

function drawGround(W, H) {
  const gy = ground.y;
  // Ground base
  const gGrad = ctx.createLinearGradient(0, gy, 0, H);
  gGrad.addColorStop(0,   '#a0d858');
  gGrad.addColorStop(0.3, '#7cc040');
  gGrad.addColorStop(1,   '#5a9a30');
  ctx.fillStyle = gGrad;
  ctx.fillRect(0, gy, W, ground.h);

  // Ground top line
  ctx.fillStyle = '#c8ee78';
  ctx.fillRect(0, gy, W, 5);
}

function drawParticles() {
  for (const p of particles) {
    ctx.save();
    ctx.globalAlpha = p.life;
    ctx.fillStyle   = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawBird() {
  const r = BIRD_RADIUS;
  ctx.save();
  ctx.translate(bird.x, bird.y);
  ctx.rotate(bird.angle);

  // Glow
  const grd = ctx.createRadialGradient(0, 0, r * 0.5, 0, 0, r * 2);
  grd.addColorStop(0,   'rgba(255,180,230,0.5)');
  grd.addColorStop(1,   'rgba(255,180,230,0)');
  ctx.fillStyle = grd;
  ctx.beginPath();
  ctx.arc(0, 0, r * 2, 0, Math.PI * 2);
  ctx.fill();

  // Clip to circle
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.clip();

  if (charImg && charImg.complete && charImg.naturalWidth > 0) {
    ctx.drawImage(charImg, -r, -r, r * 2, r * 2);
  } else {
    // Fallback: colored circle with emoji
    ctx.fillStyle = 'linear-gradient(135deg, #ffd6f5, #c8e8ff)';
    ctx.fillStyle = '#ffd6f5';
    ctx.fill();
    ctx.restore();
    ctx.save();
    ctx.font = `${r * 1.1}px serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(charEmoji, 0, 2);
  }

  ctx.restore();

  // Circle border
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.stroke();

  ctx.restore();
}

// ─── HUD helpers ─────────────────────────────────────────────────────────────
function updateHudScore(s) {
  const el = document.getElementById('hudScore');
  if (el) el.textContent = s;
}
function updateHudBest(s) {
  const el = document.getElementById('hudBest');
  if (el) el.textContent = s;
}

function populateGameHud(char) {
  const avatar = document.getElementById('hudCharAvatar');
  const name   = document.getElementById('hudCharName');
  if (avatar) {
    avatar.innerHTML = `<img src="${char.image}" alt="${char.name}"
      onerror="this.style.display='none'" />`;
  }
  if (name) name.textContent = char.name;
}

function populateStartOverlay(char) {
  const preview = document.getElementById('startCharPreview');
  if (preview) {
    preview.innerHTML = `<img src="${char.image}" alt="${char.name}"
      onerror="this.style.display='none'" />`;
  }
}

function populateGameoverIdol(char) {
  const el = document.getElementById('gameoverIdol');
  if (el) {
    el.innerHTML = `<img src="${char.image}" alt="${char.name}"
      onerror="this.parentNode.innerHTML='<span style=font-size:2rem>${char.emoji}</span>'" />`;
  }
}
