'use client';

import Image from 'next/image';
import styles from './VisualDepth.module.css';
import { useState, useEffect, useRef, type PointerEvent } from 'react';

const galleryItems = [
  { src: '/images/ramppi.jpeg', alt: 'Ajorampit lastauksen aikana' },
  { src: '/images/harley.jpeg', alt: 'Harley-Davidson lastattuna kyytiin' },
  { src: '/images/motoguzi.jpeg', alt: 'Moto Guzzi -moottoripyörä' },
  { src: '/images/Royal.jpeg', alt: 'Royal Enfield lastattuna kyytiin' },
  { src: '/images/bmw-xr.jpeg', alt: 'BMW XR lastattuna kyytiin' },
  { src: '/images/mp1.jpeg', alt: 'Moottoripyörä lastattuna' },
  { src: '/images/bike3.jpeg', alt: 'BMW S1000R lastattuna kyytiin' },
  { src: '/images/pappa.jpeg', alt: 'Moottoripyörä lastattuna kyytiin' },
  { src: '/images/mopo.jpeg', alt: 'Mopo lastattuna kuljetukseen' },
  { src: '/images/KTM690.jpeg', alt: 'KTM 690 lastattuna kyytiin' },
  { src: '/images/KTM990.jpeg', alt: 'KTM 990 lastattuna kyytiin' },
  { src: '/images/ktm3.jpeg', alt: 'KTM lastattuna kyytiin' },
  { src: '/images/sidonta.jpg', alt: 'Sidontavyöt kuljetuksessa' },
  { src: '/images/ninja.png', alt: 'Kawasaki Ninja lastattuna kyytiin' },
  { src: '/images/yamaha1.jpeg', alt: 'Yamaha lastattuna kyytiin' },
  { src: '/images/suzuki1.jpeg', alt: 'Suzuki lastattuna kyytiin' },
];

const total = galleryItems.length;

export default function Gallery() {
  const [index, setIndex] = useState(0);
  const [cols, setCols] = useState(3);
  const swipeStart = useRef<{ x: number; y: number; pointerId: number } | null>(null);

  useEffect(() => {
    const update = () => setCols(window.innerWidth >= 768 ? 3 : 1);
    update();
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, []);

  const prev = () => setIndex((i) => (i - 1 + total) % total);
  const next = () => setIndex((i) => (i + 1) % total);

  const startSwipe = (event: PointerEvent<HTMLDivElement>) => {
    if (!event.isPrimary) {
      swipeStart.current = null;
      return;
    }
    if (event.pointerType !== 'touch' || window.innerWidth >= 768) return;
    swipeStart.current = { x: event.clientX, y: event.clientY, pointerId: event.pointerId };
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const finishSwipe = (event: PointerEvent<HTMLDivElement>) => {
    const start = swipeStart.current;
    swipeStart.current = null;
    if (!start || start.pointerId !== event.pointerId || window.innerWidth >= 768) return;
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    // Ignore taps and vertical gestures so normal page scrolling stays natural.
    if (Math.abs(dx) < 40 || Math.abs(dx) <= Math.abs(dy) * 1.25) return;
    if (dx < 0) next();
    else prev();
  };

  const visibleItems = Array.from({ length: cols }, (_, i) => galleryItems[(index + i) % total]);

  return (
    <section
      id="kuvat"
      className="page-section"
      style={{
        background: 'transparent',
        paddingLeft: '1.5rem',
        paddingRight: '1.5rem',
        borderTop: '1px solid var(--border)',
      }}
    >
      <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
        <div style={{ marginBottom: 'clamp(1.5rem, 4vw, 3rem)' }}>
          <p
            style={{
              fontFamily: 'var(--font-barlow)',
              fontSize: '0.8rem',
              fontWeight: 600,
              letterSpacing: '0.15em',
              textTransform: 'uppercase',
              color: 'var(--orange)',
              marginBottom: '0.5rem',
            }}
          >
            Kuvagalleria
          </p>
          <h2
            style={{
              fontFamily: 'var(--font-barlow-condensed)',
              fontWeight: 800,
              fontSize: 'clamp(2rem, 5vw, 3.5rem)',
              textTransform: 'uppercase',
              letterSpacing: '-0.01em',
              margin: 0,
            }}
          >
            Palvelukuvia
          </h2>
        </div>

        {/* Carousel */}
        <div>
          <div
            className={styles.gallerySwipe}
            onPointerDown={startSwipe}
            onPointerUp={finishSwipe}
            onPointerCancel={() => {
              swipeStart.current = null;
            }}
            onLostPointerCapture={() => {
              swipeStart.current = null;
            }}
            style={{
              display: 'grid',
              gridTemplateColumns: `repeat(${cols}, 1fr)`,
              gap: '1rem',
            }}
          >
            {visibleItems.map((item, i) => (
              <div
                key={`${index}-${i}`}
                className={styles.galleryCard}
                style={{
                  position: 'relative',
                  aspectRatio: '4/3',
                  borderRadius: '8px',
                  overflow: 'hidden',
                  border: '1px solid var(--border)',
                }}
              >
                <Image
                  src={item.src}
                  alt={item.alt}
                  fill
                  draggable={false}
                  sizes="(max-width: 768px) 100vw, 33vw"
                  style={{ objectFit: 'cover' }}
                />
              </div>
            ))}
          </div>

          {/* Controls */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.75rem',
              marginTop: '1.5rem',
            }}
          >
            <button
              onClick={prev}
              aria-label="Edellinen"
              style={btnStyle}
              className={styles.galleryControl}
            >
              ←
            </button>

            <div className={styles.galleryDots}>
              {galleryItems.map((_, i) => (
                <button
                  key={i}
                  onClick={() => setIndex(i)}
                  aria-label={`Kuva ${i + 1}`}
                  style={{
                    width: i === index ? '20px' : '8px',
                    height: '8px',
                    borderRadius: '4px',
                    background: i === index ? 'var(--orange)' : 'rgba(255,255,255,0.2)',
                    border: 'none',
                    cursor: 'pointer',
                    padding: 0,
                    transition: 'width 0.2s, background 0.2s',
                  }}
                />
              ))}
            </div>

            <button
              onClick={next}
              aria-label="Seuraava"
              style={btnStyle}
              className={styles.galleryControl}
            >
              →
            </button>
          </div>

          <p
            style={{
              fontFamily: 'var(--font-barlow)',
              color: 'var(--muted)',
              fontSize: '0.82rem',
              lineHeight: 1.6,
              textAlign: 'center',
              marginTop: '1.25rem',
            }}
          >
            Turvallinen kuljetus varmistetaan rampeilla, etupyörätuilla ja kestävillä
            sidontaliinoilla. Kuljetustilaa kahdelle pienemmälle moottoripyörälle.
          </p>
        </div>
      </div>
    </section>
  );
}

const btnStyle: React.CSSProperties = {
  background: 'transparent',
  border: '1px solid var(--border)',
  borderRadius: '4px',
  color: 'var(--text)',
  width: '40px',
  height: '40px',
  cursor: 'pointer',
  fontSize: '1.1rem',
  alignItems: 'center',
  justifyContent: 'center',
  transition: 'border-color 0.2s, color 0.2s',
  flexShrink: 0,
};
