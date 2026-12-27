import { useEffect, useRef, useState } from 'react';
import { loadImage, analyseImage } from '../particle/imageProcessing';
import { ParticleEngine } from '../particle/ParticleEngine';

export function useParticlePortrait(imageSrc, focus) {
  const canvasRef = useRef(null);
  const areaRef = useRef(null);
  const [formed, setFormed] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let engine, timer, cancelled = false;
    const canvas = canvasRef.current;
    const fit = () => {
      const a = areaRef.current.getBoundingClientRect(), c = canvas.getBoundingClientRect();
      engine.resize(c.width, c.height, { x: a.left - c.left, y: a.top - c.top, width: a.width, height: a.height });
    };
    const onResize = () => { clearTimeout(timer); timer = setTimeout(() => engine && fit(), 180); };
    const onMove = (e) => {
      const c = canvas.getBoundingClientRect();
      engine?.setPointer(e.clientX - c.left, e.clientY - c.top);
    };
    const onLeave = (e) => { if (e.type !== 'pointerup' || e.pointerType !== 'mouse') engine?.setPointer(-9999, -9999); };
    const events = [['resize', onResize], ['pointermove', onMove], ['pointerdown', onMove],
      ['pointerup', onLeave], ['pointercancel', onLeave], ['blur', onLeave]];

    loadImage(imageSrc).then((img) => {
      if (cancelled) return;
      if (!canvas.getContext('2d')) throw new Error('no canvas');
      engine = new ParticleEngine(canvas, analyseImage(img), {
        focus,
        reducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
        onFormed: () => setFormed(true),
      });
      fit();
      engine.start();
      events.forEach(([n, fn]) => window.addEventListener(n, fn));
      document.documentElement.addEventListener('mouseleave', onLeave);
    }).catch(() => { if (!cancelled) { setFailed(true); setFormed(true); } });

    return () => {
      cancelled = true;
      clearTimeout(timer);
      engine?.destroy();
      events.forEach(([n, fn]) => window.removeEventListener(n, fn));
      document.documentElement.removeEventListener('mouseleave', onLeave);
    };
  }, [imageSrc, focus.x, focus.y, focus.rx, focus.ry]);

  return { canvasRef, areaRef, formed, failed };
}
