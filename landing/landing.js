const motion = matchMedia('(prefers-reduced-motion: reduce)');
const video = document.querySelector('#hero-loop');
const hero = document.querySelector('.hero');
const toggle = document.querySelector('.motion-toggle');
const connection = navigator.connection;
let heroVisible = true;
let preference = null;
let sourcesAdded = false;
let lastAttempt = 0;

function updateToggle() {
  const playing = !video.paused && !video.ended;
  toggle.toggleAttribute('data-playing', playing);
  toggle.setAttribute('aria-label', playing ? 'Pause background video' : 'Play background video');
}

function setVideo() {
  const conservative = motion.matches || connection?.saveData || /^(slow-)?2g$|^3g$/.test(connection?.effectiveType);
  const active = heroVisible && !document.hidden && (preference ?? !conservative);
  const attempt = ++lastAttempt;
  if (!active) {
    video.pause();
    return;
  }
  if (!sourcesAdded) {
    sourcesAdded = true;
    let failures = 0;
    for (const type of ['webm', 'mp4']) {
      const source = document.createElement('source');
      source.src = video.dataset[type];
      source.type = 'video/' + type;
      source.addEventListener('error', () => {
        if (++failures === 2) video.removeAttribute('data-visible');
      });
      video.append(source);
    }
  }
  video.muted = true;
  video.play().catch(() => {
    if (attempt !== lastAttempt) return;
    video.removeAttribute('data-visible');
    updateToggle();
  });
}

toggle.hidden = false;
toggle.addEventListener('click', () => {
  preference = video.paused;
  setVideo();
});
video.addEventListener('playing', () => {
  video.setAttribute('data-visible', '');
  updateToggle();
});
video.addEventListener('pause', updateToggle);
video.addEventListener('error', () => video.removeAttribute('data-visible'));
motion.addEventListener('change', () => {
  if (motion.matches) {
    preference = null;
    video.removeAttribute('data-visible');
  }
  setVideo();
});
connection?.addEventListener('change', setVideo);
document.addEventListener('visibilitychange', setVideo);
const heroObserver = new IntersectionObserver(([entry]) => {
  heroVisible = entry.isIntersecting;
  if (!entry.isIntersecting || document.readyState === 'complete') setVideo();
}, {threshold: .12});
heroObserver.observe(hero);

const poster = document.querySelector('.hero-media img');
poster.decode().catch(() => {}).then(() => {
  requestAnimationFrame(() => requestAnimationFrame(setVideo));
});

document.querySelectorAll('[data-launch]').forEach(link => link.addEventListener('click', event => {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button) return;
  preference = false;
  ++lastAttempt;
  video.pause();
  if (sourcesAdded) {
    video.replaceChildren();
    sourcesAdded = false;
    video.load();
    video.removeAttribute('data-visible');
  }
}));

const picker = document.querySelector('.scene-picker');
const scene = document.querySelector('.scene-media');
const chapter = document.querySelector('#scene-chapter');
const title = document.querySelector('#scene-title');
const description = document.querySelector('#scene-copy');
const choices = [...picker.querySelectorAll('button')];
let activeImage = document.querySelector('#scene-image');
let pending = 0;

picker.hidden = false;
choices.forEach(button => button.addEventListener('click', async () => {
  const request = ++pending;
  if (button.getAttribute('aria-pressed') === 'true') return;
  const image = new Image(1120, 630);
  const {scene: name, alt, chapter: number, title: label, copy} = button.dataset;
  image.alt = alt;
  image.src = 'landing/' + name + '.webp';
  try { await image.decode(); } catch { return; }
  if (request !== pending) return;
  choices.forEach(choice => choice.setAttribute('aria-pressed', String(choice === button)));
  chapter.textContent = number;
  title.textContent = label;
  description.textContent = copy;
  activeImage.removeAttribute('id');
  image.id = 'scene-image';
  const previous = activeImage;
  activeImage = image;
  scene.append(image);
  if (motion.matches) previous.remove();
  else {
    const fade = image.animate([{opacity: 0}, {opacity: 1}], {duration: 380, easing: 'ease-out'});
    fade.finished.then(() => previous.remove(), () => previous.remove());
  }
}));

const reveals = new IntersectionObserver(entries => {
  for (const {isIntersecting,target} of entries) {
    if (!isIntersecting) continue;
    reveals.unobserve(target);
    if (!motion.matches) target.animate([
      {opacity: .68, transform: 'translateY(14px)'},
      {opacity: 1, transform: 'translateY(0)'}
    ], {duration: 580, easing: 'cubic-bezier(.22,.74,.24,1)'});
  }
}, {threshold: .15});
document.querySelectorAll('[data-enter]').forEach(section => reveals.observe(section));
