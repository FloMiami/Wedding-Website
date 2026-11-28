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
