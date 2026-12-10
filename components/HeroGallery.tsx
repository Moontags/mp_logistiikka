'use client';

import { localizedPath } from '@/lib/i18n';

import { useLocale } from '@/lib/locale-context';

import Image from 'next/image';
import { galleryPreviews as photos } from '@/lib/gallery';
import Link from 'next/link';
import { useRef, useState, type PointerEvent } from 'react';
import styles from './HeroGallery.module.css';

export default function HeroGallery() {
  const { locale, t } = useLocale();
  const [index, setIndex] = useState(0);
  const swipeStart = useRef<{ x: number; y: number; id: number } | null>(null);

  const changePhoto = (direction: number) => {
    setIndex((current) => (current + direction + photos.length) % photos.length);
  };

  const startSwipe = (event: PointerEvent<HTMLDivElement>) => {
    if (!event.isPrimary) {
      swipeStart.current = null;
      return;
    }
    if (event.pointerType !== 'touch') return;
    swipeStart.current = { x: event.clientX, y: event.clientY, id: event.pointerId };
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const finishSwipe = (event: PointerEvent<HTMLDivElement>) => {
    const start = swipeStart.current;
    swipeStart.current = null;
    if (!start || start.id !== event.pointerId) return;
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    if (Math.abs(dx) < 40 || Math.abs(dx) <= Math.abs(dy) * 1.25) return;
    changePhoto(dx < 0 ? 1 : -1);
  };

  return (
    <section
      className={styles.gallery}
      aria-label={t('Kuljetuskuvia')}
      aria-roledescription={t('karuselli')}
      onKeyDown={(event) => {
        if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
          event.preventDefault();
          changePhoto(event.key === 'ArrowLeft' ? -1 : 1);
        }
      }}
    >
      <div
        className={styles.frame}
        tabIndex={0}
        role="group"
        aria-label={t('Kuljetuskuva, vaihda kuvaa nuolinäppäimillä')}
        onPointerDown={startSwipe}
        onPointerUp={finishSwipe}
        onPointerCancel={() => {
          swipeStart.current = null;
        }}
        onLostPointerCapture={() => {
          swipeStart.current = null;
        }}
      >
        <Image
          key={photos[index].src}
          className={styles.image}
          src={photos[index].src}
          alt={t(photos[index].alt)}
          fill
          unoptimized
          draggable={false}
        />
      </div>
      <div className={styles.controls}>
        <button
          type="button"
          className={styles.arrow}
          aria-label={t('Edellinen kuljetuskuva')}
          onClick={() => changePhoto(-1)}
        >
          ←
        </button>
        <span className={styles.counter} aria-live="polite" aria-atomic="true">
          <span className={styles.srOnly}>{t('Kuva')} </span>
          {index + 1} / {photos.length}
        </span>
        <button
          type="button"
          className={styles.arrow}
          aria-label={t('Seuraava kuljetuskuva')}
          onClick={() => changePhoto(1)}
        >
          →
        </button>
      </div>
      <div className={styles.caption}>
        <Link href={localizedPath(locale, '/kuvat')}>{t('Palvelukuvia')}</Link>
      </div>
    </section>
  );
}
