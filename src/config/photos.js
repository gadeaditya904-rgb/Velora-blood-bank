export const LOCAL_PHOTOS = Object.freeze({
  donation: {
    src: '/images/blood-donation.webp',
    width: 1125,
    height: 750,
    alt: 'A donor giving blood with clinical staff present',
  },
  stock: {
    src: '/images/blood-stock.webp',
    width: 1200,
    height: 1200,
    alt: 'Blood component bags prepared for storage and tracking',
  },
  dispatch: {
    src: '/images/hospital-dispatch.webp',
    width: 1200,
    height: 800,
    alt: 'Emergency medical staff outside a hospital ambulance',
  },
});

export const PHOTO_SLOTS_TO_SOURCE = Object.freeze([
  { file: 'donor-volunteer.webp', keywords: 'blood donation volunteer donor at clinic' },
  { file: 'screening-lab-technician.webp', keywords: 'medical laboratory technician blood sample test tubes' },
  { file: 'blood-bank-fridge.webp', keywords: 'blood bank refrigerator labeled blood bags storage' },
  { file: 'hospital-corridor.webp', keywords: 'hospital corridor clinical staff healthcare' },
  { file: 'ambulance-loading.webp', keywords: 'ambulance hospital blood delivery logistics' },
  { file: 'microscope-samples.webp', keywords: 'laboratory microscope blood sample research' },
  { file: 'donor-volunteer-group.webp', keywords: 'community blood donation volunteers group' },
  { file: 'blood-component-labeling.webp', keywords: 'blood bag labeling medical blood bank inventory' },
  { file: 'hospital-request-clinician.webp', keywords: 'doctor reviewing hospital blood transfusion request' },
]);
