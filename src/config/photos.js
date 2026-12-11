export const LOCAL_PHOTOS = Object.freeze({
  donation: {
    src: '/images/blood-donation.webp',
    width: 1125,
    height: 750,
    mobileSrc: '/images/blood-donation-640.webp',
    alt: 'A donor giving blood with clinical staff present',
  },
  stock: {
    src: '/images/blood-stock.webp',
    width: 1200,
    height: 1200,
    mobileSrc: '/images/blood-stock-640.webp',
    alt: 'Blood component bags prepared for storage and tracking',
  },
  dispatch: {
    src: '/images/hospital-dispatch.webp',
    width: 1200,
    height: 800,
    mobileSrc: '/images/hospital-dispatch-640.webp',
    alt: 'Emergency medical staff outside a hospital ambulance',
  },
  screening: {
    src: '/images/screening-lab.webp',
    width: 1200,
    height: 801,
    mobileSrc: '/images/screening-lab-640.webp',
    alt: 'Laboratory staff reviewing blood samples',
  },
  tracking: {
    src: '/images/blood-tracking.webp',
    width: 1200,
    height: 800,
    mobileSrc: '/images/blood-tracking-640.webp',
    alt: 'Blood collection equipment with an automated collection monitor',
  },
  volunteers: {
    missing: true,
    src: '/images/donor-volunteer-group.webp',
    mobileSrc: '/images/donor-volunteer-group-640.webp',
    width: 1200,
    height: 800,
    alt: 'Volunteers at a community blood donation camp',
  },
  corridor: {
    missing: true,
    src: '/images/hospital-corridor.webp',
    mobileSrc: '/images/hospital-corridor-640.webp',
    width: 1200,
    height: 800,
    alt: 'A clean hospital corridor with clinical staff',
  },
  microscope: {
    missing: true,
    src: '/images/microscope-samples.webp',
    mobileSrc: '/images/microscope-samples-640.webp',
    width: 1200,
    height: 800,
    alt: 'A laboratory microscope beside prepared blood samples',
  },
});

export const PHOTO_SLOTS_TO_SOURCE = Object.freeze([
  { file: 'donor-volunteer-group.webp', keywords: 'community blood donation volunteers group' },
  { file: 'hospital-corridor.webp', keywords: 'hospital corridor clinical staff healthcare' },
  { file: 'microscope-samples.webp', keywords: 'laboratory microscope blood sample slides' },
]);
