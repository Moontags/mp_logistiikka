'use client';

import { useLocale } from '@/lib/locale-context';

import Image from 'next/image';
import { galleryPreviews as galleryItems } from '@/lib/gallery';
import styles from './VisualDepth.module.css';
import { useState } from 'react';

const total = galleryItems.length;

export default function Gallery() {
  const { t } = useLocale();
  const [index, setIndex] = useState(0);
  const [mobileIndex, setMobileIndex] = useState(0);

  const prev = () => setIndex((i) => (i - 1 + total) % total);
  const next = () => setIndex((i) => (i + 1) % total);

  const visibleItems = Array.from({ length: 3 }, (_, i) => galleryItems[(index + i) % total]);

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
            {t('Kuvagalleria')}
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
            {t('Palvelukuvia')}
          </h2>
        </div>

        {/* Native horizontal scrolling keeps mobile gestures inside the gallery. */}
        <div className={styles.mobileGallery}>
          <div
            className={styles.mobileTrack}
            tabIndex={0}
            role="group"
            aria-label={t('Palvelukuvat. Pyyhkäise vasemmalle tai oikealle.')}
            onScroll={(event) => {
              const track = event.currentTarget;
              if (track.clientWidth > 0) {
                setMobileIndex(
                  Math.max(
                    0,
                    Math.min(total - 1, Math.round(track.scrollLeft / track.clientWidth)),
                  ),
                );
              }
            }}
          >
            {galleryItems.map((item, i) => (
              <div key={item.src} className={`${styles.galleryCard} ${styles.mobileSlide}`}>
                <Image
                  src={item.src}
                  alt={t(item.alt)}
                  fill
                  unoptimized
                  loading={i === 0 ? 'eager' : 'lazy'}
                  draggable={false}
                  style={{ objectFit: 'cover' }}
                />
              </div>
            ))}
          </div>
          <p className={styles.galleryCounter} aria-live="polite" aria-atomic="true">
            {t('Kuva')} {mobileIndex + 1} / {total}
          </p>
        </div>

        {/* Desktop carousel retains its arrows and image selectors. */}
        <div className={styles.desktopGallery}>
          <div className={styles.galleryGrid}>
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
                  alt={t(item.alt)}
                  fill
                  draggable={false}
                  unoptimized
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
              aria-label={t('Edellinen')}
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
                  aria-label={t('Kuva {0}', i + 1)}
                  aria-current={i === index ? 'true' : undefined}
                  className={`${styles.galleryDot}${i === index ? ` ${styles.galleryDotActive}` : ''}`}
                />
              ))}
            </div>

            <button
              onClick={next}
              aria-label={t('Seuraava')}
              style={btnStyle}
              className={styles.galleryControl}
            >
              →
            </button>
          </div>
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
          {t(
            'Turvallinen kuljetus varmistetaan rampeilla, etupyörätuilla ja kestävillä sidontaliinoilla. Kuljetustilaa kahdelle pienemmälle moottoripyörälle.',
          )}
        </p>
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
