// =============================================
// share.js — Viral share system
// =============================================

export function initShare() {
  document.getElementById('btnCopyScore')?.addEventListener('click', copyScore);
  document.getElementById('btnShareLink')?.addEventListener('click', shareLink);
}

function getShareText() {
  const el = document.getElementById('shareText');
  return el?.textContent || 'I played Flappy Idol Fanclub!';
}

async function copyScore() {
  const text = getShareText();
  try {
    await navigator.clipboard.writeText(text);
    flashButton('btnCopyScore', '✅ Copied!');
  } catch {
    // Fallback
    const ta = document.createElement('textarea');
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    document.body.removeChild(ta);
    flashButton('btnCopyScore', '✅ Copied!');
  }
}

async function shareLink() {
  const text = getShareText();
  const url  = window.location.origin + (window.location.pathname.replace('game.html', 'index.html'));

  if (navigator.share) {
    try {
      await navigator.share({
        title: 'Flappy Idol Fanclub',
        text,
        url
      });
    } catch (err) {
      if (err.name !== 'AbortError') {
        fallbackShare(text, url);
      }
    }
  } else {
    fallbackShare(text, url);
  }
}

function fallbackShare(text, url) {
  const full = `${text}\n${url}`;
  navigator.clipboard?.writeText(full).then(() => {
    flashButton('btnShareLink', '✅ Link Copied!');
  }).catch(() => {
    alert(`Share this:\n\n${full}`);
  });
}

function flashButton(id, label) {
  const btn = document.getElementById(id);
  if (!btn) return;
  const original = btn.textContent;
  btn.textContent = label;
  setTimeout(() => { btn.textContent = original; }, 2000);
}
