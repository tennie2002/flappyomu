// =============================================
// ui.js — Index page UI & character selection
// =============================================

import { getPlayerData } from './firebase.js';

// ─── IDOL DATA ────────────────────────────────────────────────────────────────
// Edit names and image paths here after adding your idol images to /assets/
export const IDOLS = [
  { id: "idol1", name: "Idol 1", image: "assets/idol1.png", emoji: "⭐" },
  { id: "idol2", name: "Idol 2", image: "assets/idol2.png", emoji: "🌸" },
  { id: "idol3", name: "Idol 3", image: "assets/idol3.png", emoji: "💫" },
  { id: "idol4", name: "Idol 4", image: "assets/idol4.png", emoji: "🎀" },
  { id: "idol5", name: "Idol 5", image: "assets/idol5.png", emoji: "🌟" },
  { id: "idol6", name: "Idol 6", image: "assets/idol6.png", emoji: "💖" },
];

let selectedChar = null;

export function initUI() {
  setupParticles();
  loadPlayerInfo();
  setupHeroButtons();
  buildCharGrid();
}

// ─── Particles ────────────────────────────────────────────────────────────────
function setupParticles() {
  const container = document.getElementById('bgParticles');
  if (!container) return;
  const COLORS = ['#ffaee0','#c0aaff','#a0e4ff','#ffd6a5','#b8f0d8'];
  for (let i = 0; i < 25; i++) {
    const p = document.createElement('div');
    p.className = 'particle';
    const size = 8 + Math.random() * 18;
    p.style.cssText = `
      width:${size}px; height:${size}px;
      left:${Math.random()*100}%;
      bottom:${-20 + Math.random()*10}%;
      background:${COLORS[Math.floor(Math.random()*COLORS.length)]};
      animation-duration:${8+Math.random()*14}s;
      animation-delay:${-Math.random()*14}s;
    `;
    container.appendChild(p);
  }
}

// ─── Player info (hero screen) ────────────────────────────────────────────────
async function loadPlayerInfo() {
  const data = await getPlayerData();
  if (!data) return;
  const info   = document.getElementById('heroPlayerInfo');
  const best   = document.getElementById('heroBest');
  const games  = document.getElementById('heroGames');
  if (!info) return;
  if (data.best_score > 0) {
    best.textContent  = `Best: ${data.best_score}`;
    games.textContent = `Games: ${data.total_games_played}`;
    info.classList.remove('hidden');
  }
}

// ─── Hero screen navigation ───────────────────────────────────────────────────
function setupHeroButtons() {
  const btnSelect = document.getElementById('btnSelectChar');
  const btnBack   = document.getElementById('btnBackHero');
  if (btnSelect) btnSelect.addEventListener('click', () => showScreen('screenCharSelect'));
  if (btnBack)   btnBack.addEventListener('click',   () => showScreen('screenHero'));
}

function showScreen(id) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  const el = document.getElementById(id);
  if (el) el.classList.add('active');
}

// ─── Character grid ───────────────────────────────────────────────────────────
function buildCharGrid() {
  const grid    = document.getElementById('charGrid');
  const startBtn = document.getElementById('btnStartGame');
  if (!grid) return;

  IDOLS.forEach(idol => {
    const card = document.createElement('div');
    card.className = 'char-card';
    card.dataset.id = idol.id;

    card.innerHTML = `
      <div class="char-avatar-wrap">
        <img src="${idol.image}" alt="${idol.name}"
             onerror="this.style.display='none';this.nextElementSibling.style.display='flex';" />
        <div class="char-avatar-fallback" style="display:none">${idol.emoji}</div>
      </div>
      <div class="char-name">${idol.name}</div>
      <div class="char-select-btn">Select</div>
    `;

    card.addEventListener('click', () => {
      // Deselect all
      document.querySelectorAll('.char-card').forEach(c => c.classList.remove('selected'));
      card.classList.add('selected');
      selectedChar = idol;

      // Update preview
      const preview = document.getElementById('selectedPreview');
      if (preview) preview.innerHTML = `<span style="color:var(--pink2)">${idol.emoji}</span> <strong>${idol.name}</strong> selected!`;

      // Enable start
      if (startBtn) startBtn.disabled = false;
    });

    grid.appendChild(card);
  });

  // Start game button
  if (startBtn) {
    startBtn.addEventListener('click', () => {
      if (!selectedChar) return;
      sessionStorage.setItem('selectedCharId',    selectedChar.id);
      sessionStorage.setItem('selectedCharName',  selectedChar.name);
      sessionStorage.setItem('selectedCharImage', selectedChar.image);
      sessionStorage.setItem('selectedCharEmoji', selectedChar.emoji);
      window.location.href = 'game.html';
    });
  }
}

// ─── Utility: get selected idol from session ──────────────────────────────────
export function getSessionChar() {
  return {
    id:    sessionStorage.getItem('selectedCharId'),
    name:  sessionStorage.getItem('selectedCharName'),
    image: sessionStorage.getItem('selectedCharImage'),
    emoji: sessionStorage.getItem('selectedCharEmoji') || '⭐'
  };
}
