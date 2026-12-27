import { useState } from 'react';
import { useParticlePortrait } from './useParticlePortrait';
import './intro.css';

// Face position within the photo, as fractions of its width and height.
const FACE = { x: 0.5, y: 0.32, rx: 0.23, ry: 0.2 };

export default function ParticlePortraitIntro({ imageSrc, name, intro, focus = FACE, onExplore }) {
  const { canvasRef, areaRef, formed, failed } = useParticlePortrait(imageSrc, focus);
  const [leaving, setLeaving] = useState(false);
  const explore = () => { setLeaving(true); setTimeout(() => onExplore?.(), 900); };

  return (
    <section className={`ppi${formed ? ' is-formed' : ''}${leaving ? ' is-leaving' : ''}`}>
      <canvas ref={canvasRef} role="img" aria-label={`Portrait of ${name} made of particles`} />
      <div className="ppi-portrait" ref={areaRef}>
        {failed && <img src={imageSrc} alt={name} />}
      </div>
      <div className="ppi-copy">
        <h1>{name}</h1>
        <p>{intro}</p>
        <button onClick={explore} disabled={!formed}>Explore Portfolio</button>
      </div>
    </section>
  );
}
