const menu = document.querySelector('.menu-toggle');
const nav = document.querySelector('#site-nav');
const mobile = matchMedia('(max-width: 46rem)');

function setMenu(open) {
  menu.setAttribute('aria-expanded', String(open));
  nav.hidden = mobile.matches && !open;
}

if (menu && nav) {
  menu.hidden = false;
  nav.dataset.enhanced = '';
  setMenu(false);
  mobile.addEventListener('change', () => setMenu(false));
  menu.addEventListener('click', () => setMenu(menu.getAttribute('aria-expanded') !== 'true'));
  nav.addEventListener('click', event => {
    const link = event.target.closest('a[href^="#"]');
    if (!link || !mobile.matches) return;
    const destination = document.querySelector(link.hash);
    if (destination) {
      destination.tabIndex = -1;
      destination.focus({ preventScroll: true });
    }
    setMenu(false);
  });
  document.querySelector('.header').addEventListener('keydown', event => {
    if (event.key !== 'Escape' || menu.getAttribute('aria-expanded') !== 'true') return;
    setMenu(false);
    menu.focus();
  });
}

const dialog = document.querySelector('#photo-dialog');
const photoLinks = [...document.querySelectorAll('[data-photo]')];
if (dialog?.showModal && photoLinks.length) {
  const preview = dialog.querySelector('img');
  const caption = dialog.querySelector('.photo-caption');
  const stepButtons = dialog.querySelectorAll('[data-step]');
  let index = 0;
  let opener;

  function showPhoto(next) {
    index = (next + photoLinks.length) % photoLinks.length;
    const photo = photoLinks[index].querySelector('img');
    preview.src = photoLinks[index].href;
    preview.alt = photo.alt;
    caption.textContent = `${index + 1} / ${photoLinks.length} · ${photo.alt}`;
  }

  photoLinks.forEach((link, position) => {
    link.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      opener = link;
      showPhoto(position);
      dialog.showModal();
    });
  });
  stepButtons.forEach(button => {
    button.hidden = photoLinks.length < 2;
    button.addEventListener('click', () => showPhoto(index + Number(button.dataset.step)));
  });
  dialog.querySelector('.dialog-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => opener?.focus());
  dialog.addEventListener('keydown', event => {
    if (photoLinks.length < 2) return;
    if (event.key === 'ArrowLeft') showPhoto(index - 1);
    if (event.key === 'ArrowRight') showPhoto(index + 1);
  });
}

const motion = matchMedia('(prefers-reduced-motion: reduce)');
const gate = document.querySelector('#invitation-gate');
const player = document.querySelector('#invitation-audio');
const gateSessionKey = `invitation-opened:${gate?.dataset.eventDate ?? ''}`;
let opened = false;
try {
  opened = sessionStorage.getItem(gateSessionKey) === 'yes';
} catch {
  // Browsers can restrict storage. The invitation still opens normally.
}

const replay = document.querySelector('.replay-gate');

if (gate?.showModal) {
  const root = document.documentElement;
  let revealTimer;
  const video = gate.querySelector('.canva-video');
  video?.addEventListener('ended', () => { if (gate.open) gate.close(); });
  video?.addEventListener('error', () => { if (gate.classList.contains('opening')) gate.close(); });
  const openMs = Number(gate.dataset.openMs) || 4200;
  function showEnvelope() {
    if (video) { video.pause(); try { video.currentTime = 0; } catch {} }
    clearTimeout(revealTimer);
    gate.classList.remove('opening');
    root.classList.remove('invitation-revealed');
    root.classList.add('gate-locked');
    // Force layout so replay restarts CSS animations from the closed pose.
    void gate.offsetWidth;
    gate.showModal();
  }

  if (!opened && !location.hash) showEnvelope();
  else root.classList.add('invitation-revealed');
  if (replay) {
    replay.hidden = false;
    replay.addEventListener('click', () => {
      player?.pause();
      window.scrollTo({ top: 0, behavior: 'instant' });
      showEnvelope();
    });
  }
  gate.querySelector('.gate-open').addEventListener('click', () => {
    if (gate.classList.contains('opening')) return;
    if (player) {
      player.volume = 1;
      player.play().catch(() => {});
    }
    if (motion.matches) {
      gate.close();
      return;
    }
    gate.classList.add('opening');
    if (video) {
      video.play().catch(() => gate.close());
      revealTimer = setTimeout(() => gate.close(), 30000);
    } else revealTimer = setTimeout(() => gate.close(), openMs);
  });
  gate.addEventListener('close', () => {
    video?.pause();
    clearTimeout(revealTimer);
    gate.classList.remove('opening');
    root.classList.remove('gate-locked');
    root.classList.add('invitation-revealed');
    document.querySelector('main').focus({ preventScroll: true });
    try {
      sessionStorage.setItem(gateSessionKey, 'yes');
    } catch {
      // Navigation remains usable without storage.
    }
  });
} else {
  document.documentElement.classList.add('invitation-revealed');
}

const carousel = document.querySelector('.gallery-grid');
if (carousel) {
  let drag;
  let suppressClick = false;
  carousel.addEventListener('pointerdown', event => {
    if (event.pointerType !== 'mouse' || event.button !== 0 || carousel.scrollWidth <= carousel.clientWidth) return;
    suppressClick = false;
    drag = { id: event.pointerId, x: event.clientX, left: carousel.scrollLeft };
  });
  carousel.addEventListener('dragstart', event => event.preventDefault());
  carousel.addEventListener('pointermove', event => {
    if (event.pointerId !== drag?.id || event.buttons !== 1) return;
    const offset = event.clientX - drag.x;
    if (!suppressClick && Math.abs(offset) < 6) return;
    if (!suppressClick) carousel.setPointerCapture(event.pointerId);
    suppressClick = true;
    carousel.classList.add('dragging');
    carousel.scrollLeft = drag.left - offset;
  });
  const finishDrag = () => {
    drag = null;
    carousel.classList.remove('dragging');
  };
  window.addEventListener('pointerup', finishDrag);
  window.addEventListener('pointercancel', finishDrag);
  carousel.addEventListener('click', event => {
    if (suppressClick && event.detail > 0) {
      event.preventDefault();
      event.stopPropagation();
    }
    suppressClick = false;
  }, true);
}

const demoForm = document.querySelector('[data-rsvp-demo]');
if (demoForm) {
  const seats = demoForm.querySelector('[data-seats]');
  const guest = demoForm.querySelector('[data-guest]');
  const guestInput = guest.querySelector('input');
  const status = demoForm.querySelector('[role="status"]');
  const submit = demoForm.querySelector('[type="submit"]');

  function updateGuest() {
    const attending = demoForm.elements.attending.value === 'yes';
    const additionalGuest = attending && demoForm.elements.seats.value === '2';
    seats.hidden = seats.disabled = !attending;
    guest.hidden = guestInput.disabled = !additionalGuest;
    guestInput.required = additionalGuest;
    if (!additionalGuest) guestInput.value = '';
    status.hidden = true;
  }

  demoForm.addEventListener('change', updateGuest);
  demoForm.addEventListener('submit', event => {
    event.preventDefault();
    const attending = demoForm.elements.attending.value === 'yes';
    const count = demoForm.elements.seats.value;
    submit.disabled = true;
    submit.textContent = 'Previewing…';
    setTimeout(() => {
      status.textContent = attending
        ? `Preview: Joyfully accepts for ${count === '2' ? 'two guests' : 'one guest'}. Nothing was sent or saved.`
        : 'Preview: Regretfully declines. Nothing was sent or saved.';
      status.hidden = false;
      demoForm.reset();
      updateGuest();
      status.hidden = false;
      submit.disabled = false;
      submit.textContent = 'Preview RSVP';
    }, motion.matches ? 0 : 260);
  });
  demoForm.hidden = false;
}

const countdown = document.querySelector('[data-countdown]');
if (countdown) {
  const start = Date.parse(countdown.dataset.countdown);
  const units = countdown.querySelectorAll('[data-unit]');
  function renderCountdown() {
    const seconds = Math.max(0, Math.ceil((start - Date.now()) / 1000));
    const values = [Math.floor(seconds / 86400), Math.floor(seconds / 3600) % 24, Math.floor(seconds / 60) % 60, seconds % 60];
    units.forEach((unit, index) => { unit.textContent = String(values[index]).padStart(2, '0'); });
    countdown.hidden = false;
    if (seconds === 0) document.querySelector('[data-countdown-note]').textContent = 'This sample wedding date has passed.';
    return seconds > 0;
  }
  if (renderCountdown()) {
    const tick = setInterval(() => { if (!renderCountdown()) clearInterval(tick); }, 1000);
  }
}

if ('IntersectionObserver' in window && !motion.matches) {
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('in-view');
      observer.unobserve(entry.target);
    }
  }, { threshold: 0.18 });
  document.querySelectorAll('[data-reveal]').forEach(element => observer.observe(element));
}

if (!motion.matches) {
  const parallaxNodes = [...document.querySelectorAll('[data-parallax]')];
  if (parallaxNodes.length) {
    let frame = 0;
    const updateParallax = () => {
      frame = 0;
      const y = window.scrollY || 0;
      for (const node of parallaxNodes) {
        const depth = node.dataset.parallax === 'hero' ? 0.12 : 0.06;
        node.style.transform = `translate3d(0, ${y * depth * -0.35}px, 0)`;
      }
    };
    window.addEventListener('scroll', () => {
      if (frame) return;
      frame = requestAnimationFrame(updateParallax);
    }, { passive: true });
  }
}
