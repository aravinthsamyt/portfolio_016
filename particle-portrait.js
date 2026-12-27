import { ParticleEngine } from './aravinth-particle-portrait/src/particle/ParticleEngine.js';
import { analyseImage, loadImage } from './aravinth-particle-portrait/src/particle/imageProcessing.js';

const canvas = document.getElementById('heroParticlePortrait');
const area = document.querySelector('.hero-particle-wrap');
const introError = document.getElementById('particleIntroError');
const imageSrc = './aravinth-particle-portrait/src/assets/portrait.webp';
const focus = { x: 0.5, y: 0.32, rx: 0.23, ry: 0.2 };

if (canvas && area && introError) {
  let engine;
  let resizeTimer;
  const resize = () => {
    const bounds = canvas.getBoundingClientRect();
    const portrait = area.getBoundingClientRect();
    engine.resize(bounds.width, bounds.height, {
      x: portrait.left - bounds.left,
      y: portrait.top - bounds.top,
      width: portrait.width,
      height: portrait.height,
    });
  };
  const onResize = () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => engine && resize(), 180);
  };
  const onPointerMove = (event) => {
    const bounds = canvas.getBoundingClientRect();
    engine.setPointer(event.clientX - bounds.left, event.clientY - bounds.top);
  };
  const onPointerEnd = (event) => {
    if (event.type !== 'pointerup' || event.pointerType !== 'mouse') {
      engine.setPointer(-9999, -9999);
    }
  };

  loadImage(imageSrc).then((image) => {
    if (!canvas.getContext('2d')) throw new Error('Canvas 2D is unavailable');

    engine = new ParticleEngine(canvas, analyseImage(image), {
      focus,
      reducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    });
    resize();
    canvas.classList.add('is-active');
    engine.start();
    window.addEventListener('resize', onResize);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerdown', onPointerMove);
    window.addEventListener('pointerup', onPointerEnd);
    window.addEventListener('pointercancel', onPointerEnd);
    window.addEventListener('blur', onPointerEnd);
    document.documentElement.addEventListener('mouseleave', onPointerEnd);
  }).catch((error) => {
    console.error('Unable to initialize the particle portrait.', error);
    introError.textContent = 'The particle portrait could not load.';
    introError.hidden = false;
  });
}
