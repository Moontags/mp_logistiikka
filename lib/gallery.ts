export const galleryItems = [
  { src: '/images/Royal.jpeg', alt: 'Royal Enfield lastattuna kyytiin' },
  { src: '/images/harley.jpeg', alt: 'Harley-Davidson lastattuna kyytiin' },
  { src: '/images/motoguzi.jpeg', alt: 'Moto Guzzi -moottoripyörä' },
  { src: '/images/bmw-xr.jpeg', alt: 'BMW XR lastattuna kyytiin' },
  { src: '/images/mp1.jpeg', alt: 'Moottoripyörä lastattuna' },
  { src: '/images/hondacbr.jpeg', alt: 'Honda CBR -moottoripyörä' },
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
  { src: '/images/ramppi.jpeg', alt: 'Ajorampit lastauksen aikana' },
];

// Pre-sized WebP copies keep the home carousel fast without runtime image conversion.
export const galleryPreviews = galleryItems.map(({ src, alt }) => ({
  src: src.replace('/images/', '/images/hero/').replace(/\.(jpe?g|png)$/i, '.webp'),
  alt,
}));
