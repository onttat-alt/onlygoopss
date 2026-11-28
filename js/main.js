const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const rand = (min, max) => min + Math.random() * (max - min);

// Blur + alpha threshold = blobs that melt into each other.
document.body.insertAdjacentHTML('afterbegin', `
  <svg class="sr-only" aria-hidden="true">
    <filter id="goo" x="-50%" y="-50%" width="200%" height="300%">
      <feGaussianBlur stdDeviation="5" />
      <feColorMatrix values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 20 -9" />
    </filter>
    <filter id="goo-splat" x="-20%" y="-20%" width="140%" height="140%">
      <feGaussianBlur stdDeviation="4" />
      <feColorMatrix values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 18 -7" />
    </filter>
  </svg>`);

function addDrips(btn) {
  const label = document.createElement('span');
  label.className = 'btn-label';
  label.append(...btn.childNodes);

  const goo = document.createElement('span');
  goo.className = 'goo';
  goo.setAttribute('aria-hidden', 'true');

  const count = btn.offsetWidth > 170 ? 4 : 3;
  for (let i = 0; i < count; i++) {
    const drop = document.createElement('i');
    drop.style.cssText = `--x:${rand(14, 86)}%; --s:${rand(10, 16)}px; --d:${rand(20, 38)}px;
      --t:${rand(1.1, 1.9)}s; --delay:${rand(0, 0.7)}s`;
    goo.append(drop);
  }
  btn.append(goo, label);
}

function splat(x, y, color) {
  const layer = document.createElement('div');
  layer.className = 'splat';
  layer.style.cssText = `left:${x - 200}px; top:${y - 200}px; --c:${color}`;

  const core = document.createElement('i');
  core.style.width = core.style.height = '34px';
  layer.append(core);
  core.animate([
    { transform: 'translate(-50%, -50%) scale(.3)' },
    { transform: 'translate(-50%, -50%) scale(1.5, 1.1)', offset: 0.25 },
    { transform: 'translate(-50%, -50%) scale(.9, 1.2)', offset: 0.5 },
    { transform: 'translate(-50%, -50%) translateY(40px) scale(0)' },
  ], { duration: 900, easing: 'ease-out', fill: 'forwards' });

  const drops = 12;
  for (let i = 0; i < drops; i++) {
    const drop = document.createElement('i');
    const size = rand(12, 26);
    const angle = (i / drops) * Math.PI * 2 + rand(-0.3, 0.3);
    const dist = rand(45, 120);
    const dx = Math.cos(angle) * dist;
    const dy = Math.sin(angle) * dist * 0.8 - 20;
    const at = (tx, ty, s) => `translate(-50%, -50%) translate(${tx}px, ${ty}px) scale(${s})`;

    drop.style.width = drop.style.height = `${size}px`;
    layer.append(drop);
    // opacity has to stay at 1 until the last frame, otherwise the
    // goo filter's alpha threshold makes the drops vanish early
    drop.animate([
      { transform: at(0, 0, 1), opacity: 1 },
      { transform: at(dx, dy, 1), opacity: 1, offset: 0.4 },
      { transform: at(dx * 1.1, dy + 30, '.85, 1.25'), opacity: 1, offset: 0.7 },
      { transform: at(dx * 1.15, dy + rand(90, 150), 0.15), opacity: 0 },
    ], { duration: rand(800, 1250), easing: 'cubic-bezier(.2, .7, .4, 1)', fill: 'forwards' });
  }

  document.body.append(layer);
  setTimeout(() => layer.remove(), 1400);
}

document.querySelectorAll('.btn').forEach(addDrips);

document.addEventListener('click', (e) => {
  const target = e.target.closest('.btn, .card:not(.card--still)');
  if (!target || reduceMotion) return;

  // keyboard "clicks" have no coordinates
  let { clientX: x, clientY: y } = e;
  if (e.detail === 0) {
    const r = target.getBoundingClientRect();
    x = r.left + r.width / 2;
    y = r.top + r.height / 2;
  }
  const color = getComputedStyle(target.closest('.btn') ?? document.documentElement)
    .getPropertyValue(target.closest('.btn') ? '--c' : '--goo').trim();
  splat(x, y, color);

  // hold same-tab navigation for a beat so the splat is visible
  const link = e.target.closest('a[href]');
  const sameTab = link && link.target !== '_blank' && !link.getAttribute('href').startsWith('#');
  if (sameTab && !e.metaKey && !e.ctrlKey && !e.shiftKey) {
    e.preventDefault();
    setTimeout(() => { location.href = link.href; }, 320);
  }
});


// PWA

const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
document.documentElement.classList.toggle('standalone', Boolean(standalone));

if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('sw.js');
}

const DISMISS_KEY = 'install-dismissed';
const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent)
  || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

function showInstallPrompt(promptEvent) {
  if (standalone || localStorage.getItem(DISMISS_KEY) || document.querySelector('.install')) return;

  const bar = document.createElement('div');
  bar.className = 'install';
  bar.innerHTML = `
    <img src="icons/icon-192.png" alt="">
    <p>${promptEvent ? 'Get the OnlyGoops app' : 'Install: tap Share, then Add to Home Screen'}</p>
    ${promptEvent ? '<button class="install-yes">Install</button>' : ''}
    <button class="install-no" aria-label="Dismiss">✕</button>`;

  bar.querySelector('.install-yes')?.addEventListener('click', async () => {
    promptEvent.prompt();
    await promptEvent.userChoice;
    bar.remove();
  });
  bar.querySelector('.install-no').addEventListener('click', () => {
    localStorage.setItem(DISMISS_KEY, '1');
    bar.remove();
  });

  document.body.append(bar);
  requestAnimationFrame(() => bar.classList.add('show'));
}

addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  showInstallPrompt(e);
});

// iOS never fires beforeinstallprompt, so just explain the manual way
if (isIOS && location.protocol === 'https:') setTimeout(showInstallPrompt, 2500);
