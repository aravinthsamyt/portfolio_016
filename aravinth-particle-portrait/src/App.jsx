import { useState } from 'react';
import ParticlePortraitIntro from './components/ParticlePortraitIntro';
import portrait from './assets/portrait.webp';

export default function App() {
  const [entered, setEntered] = useState(false);
  return entered ? (
    <main style={{ minHeight: '100vh', background: '#050505', color: '#eee', padding: '10vh 8vw', fontFamily: 'Manrope, system-ui' }}>
      <h2 style={{ fontWeight: 200 }}>Your portfolio starts here</h2>
      <p>Replace this block in App.jsx with your projects, skills and contact details.</p>
    </main>
  ) : (
    <ParticlePortraitIntro
      imageSrc={portrait}
      name="Aravinth"
      intro="I design and build clean, thoughtful digital experiences."
      onExplore={() => setEntered(true)}
    />
  );
}
