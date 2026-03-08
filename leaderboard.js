// =============================================
// leaderboard.js — Leaderboard page logic
// =============================================

import { getGlobalLeaderboard, getDailyLeaderboard, getCurrentUser } from './firebase.js';
import { IDOLS } from './ui.js';

let currentTab = 'all';

export function initLeaderboard() {
  setupParticles();
  setupTabs();
  loadBoard('all');

  document.getElementById('btnRefresh')?.addEventListener('click', () => {
    loadBoard(currentTab);
  });
}

function setupParticles() {
  const container = document.getElementById('bgParticles');
  if (!container) return;
  const COLORS = ['#ffaee0','#c0aaff','#a0e4ff','#ffd6a5','#b8f0d8'];
  for (let i = 0; i < 20; i++) {
    const p = document.createElement('div');
    p.className = 'particle';
    const size = 8 + Math.random() * 16;
    p.style.cssText = `
      width:${size}px; height:${size}px;
      left:${Math.random()*100}%;
      bottom:${-20 + Math.random()*10}%;
      background:${COLORS[Math.floor(Math.random()*COLORS.length)]};
      animation-duration:${8+Math.random()*12}s;
      animation-delay:${-Math.random()*12}s;
    `;
    container.appendChild(p);
  }
}

function setupTabs() {
  document.querySelectorAll('.lb-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.lb-tab').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      currentTab = tab.dataset.tab;
      loadBoard(currentTab);
    });
  });
}

async function loadBoard(tab) {
  const loading = document.getElementById('lbLoading');
  const board   = document.getElementById('lbBoard');
  const empty   = document.getElementById('lbEmpty');
  const myBanner = document.getElementById('myRankBanner');

  // Show loading
  loading?.classList.remove('hidden');
  board?.classList.add('hidden');
  myBanner?.classList.add('hidden');

  let rows = [];
  if (tab === 'all') {
    rows = await getGlobalLeaderboard(100);
  } else {
    rows = await getDailyLeaderboard(20);
  }

  loading?.classList.add('hidden');

  if (!rows || rows.length === 0) {
    board?.classList.remove('hidden');
    empty?.classList.remove('hidden');
    document.getElementById('lbPodium').innerHTML = '';
    document.getElementById('lbList').innerHTML = '';
    return;
  }

  empty?.classList.add('hidden');
  board?.classList.remove('hidden');

  renderBoard(rows, tab);
  renderMyRank(rows);
}

function renderBoard(rows, tab) {
  const podiumEl = document.getElementById('lbPodium');
  const listEl   = document.getElementById('lbList');
  podiumEl.innerHTML = '';
  listEl.innerHTML   = '';

  const myUid = getCurrentUser()?.uid;

  // ── Podium (top 3) ────────────────────────────────────────────────────────
  const top3 = rows.slice(0, 3);
  // Reorder: 2nd, 1st, 3rd for visual podium
  const podiumOrder = [top3[1], top3[0], top3[2]].filter(Boolean);
  const podiumRanks = top3.length >= 2 ? [2, 1, 3] : [1];
  const medals = ['🥈','🥇','🥉'];

  podiumOrder.forEach((row, i) => {
    const rank = podiumRanks[i];
    const idol = findIdolByChar(row.character_used || row.favorite_character);
    const item = document.createElement('div');
    item.className = 'podium-item';

    const isMe = row.player_id === myUid;
    const avatarHtml = buildAvatarHtml(idol, 'podium-avatar');

    item.innerHTML = `
      <div class="podium-rank-icon">${medals[i]}</div>
      ${avatarHtml}
      <div class="podium-name${isMe ? ' is-me' : ''}">${isMe ? 'You 👑' : (idol?.name || 'Player')}</div>
      <div class="podium-score">${row.best_score ?? row.score ?? 0}</div>
      <div class="podium-base"></div>
    `;
    podiumEl.appendChild(item);
  });

  // ── List (rows 4+) ─────────────────────────────────────────────────────────
  rows.slice(3).forEach((row, i) => {
    const rank  = i + 4;
    const idol  = findIdolByChar(row.character_used || row.favorite_character);
    const isMe  = row.player_id === myUid;
    const date  = formatDate(row.last_played_time || row.timestamp);
    const rowEl = document.createElement('div');
    rowEl.className = `lb-row${isMe ? ' is-me' : ''}`;

    const avatarHtml = buildAvatarHtml(idol, 'row-avatar');
    const charLabel  = isMe ? 'You 👑' : (idol?.name || 'Player');

    rowEl.innerHTML = `
      <div class="row-rank">#${rank}</div>
      ${avatarHtml}
      <div class="row-info">
        <div class="row-char">${charLabel}</div>
        <div class="row-date">${date}</div>
      </div>
      <div class="row-score">${row.best_score ?? row.score ?? 0}</div>
    `;
    listEl.appendChild(rowEl);
  });
}

function renderMyRank(rows) {
  const myUid = getCurrentUser()?.uid;
  const banner = document.getElementById('myRankBanner');
  if (!myUid || !banner) return;

  const idx = rows.findIndex(r => r.player_id === myUid);
  if (idx === -1) { banner.classList.add('hidden'); return; }

  const rank  = idx + 1;
  const score = rows[idx].best_score ?? rows[idx].score ?? 0;

  document.getElementById('myRankValue').textContent = `#${rank}`;
  document.getElementById('myRankScore').textContent = `Score: ${score}`;
  banner.classList.remove('hidden');
}

// ─── Helpers ──────────────────────────────────────────────────────────────────
function findIdolByChar(charId) {
  return IDOLS.find(i => i.id === charId) || null;
}

function buildAvatarHtml(idol, className) {
  if (!idol) {
    return `<div class="${className}"><div class="row-avatar-emoji podium-avatar-emoji">🐦</div></div>`;
  }
  return `
    <div class="${className}">
      <img src="${idol.image}" alt="${idol.name}"
           onerror="this.style.display='none';this.nextElementSibling.style.display='flex'" />
      <div class="${className === 'row-avatar' ? 'row-avatar-emoji' : 'podium-avatar-emoji'}"
           style="display:none">${idol.emoji}</div>
    </div>
  `;
}

function formatDate(ts) {
  if (!ts) return '—';
  try {
    const d = ts.toDate ? ts.toDate() : new Date(ts);
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  } catch {
    return '—';
  }
}
