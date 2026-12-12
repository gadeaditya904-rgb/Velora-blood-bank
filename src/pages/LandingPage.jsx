import { lazy, Suspense, useEffect, useId, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Building2,
  MapPin,
  CalendarPlus,
  ChartNoAxesCombined,
  CircleDot,
  Clock3,
  ClipboardList,
  Droplets,
  FlaskConical,
  UsersRound,
  LogIn,
  Search,
  ShieldCheck,
  Siren,
  Zap,
  RefreshCw,
} from 'lucide-react';
import { APPOINTMENT_PURPOSES, BLOOD_GROUPS, COMPONENT_TYPES } from '../config/constants';
import { useVelora } from '../context/VeloraContext';
import { MOTION_CONFIG } from '../config/motionConfig';
import { LOCAL_PHOTOS } from '../config/photos';
import { bloodBankApi } from '../api/services/bloodBankApi';
import Modal from '../components/Modal';
import BloodBadge from '../components/BloodBadge';
import AnimatedNumber from '../components/AnimatedNumber';
import Galaxy from '../components/Galaxy';
import { ErrorState } from '../components/StateFeedback';
import {
  reducedRevealItemVariants,
  staggerContainerVariants,
  revealItemVariants,
} from '../lib/motion';

const BloodBagScene = lazy(() => import('../components/3d/BloodBagScene'));

function dateForInput(daysFromToday = 0) {
  const date = new Date();
  date.setDate(date.getDate() + daysFromToday);
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-');
}

const EDITORIAL_PHOTOS = [
  { ...LOCAL_PHOTOS.tracking, title: 'Blood stock', detail: 'Components are recorded by group, bank, and expiry date.', href: '/inventory', className: 'editorial-photo-stock' },
  { ...LOCAL_PHOTOS.dispatch, title: 'Hospital requests', detail: 'Teams review incoming requests alongside the available stock.', href: '/requests', className: 'editorial-photo-requests' },
  { ...LOCAL_PHOTOS.screening, title: 'Laboratory review', detail: 'Screening teams record results before stock is released.', href: '/donations', className: 'editorial-photo-lab' },
];

export default function LandingPage() {
  const { isAuthenticated, overview, addToast, triggerRefresh, useMock } = useVelora();
  const reduceMotion = useReducedMotion();
  const supportsViewportMotion = typeof IntersectionObserver !== 'undefined';
  const heroRef = useRef(null);
  const featureTrackRef = useRef(null);
  const availabilityTrackRef = useRef(null);
  const { scrollYProgress } = useScroll();
  const { scrollYProgress: heroScrollProgress } = useScroll({ target: heroRef, offset: ['start start', 'end start'] });
  const heroImageParallax = useTransform(heroScrollProgress, [0, 1], [0, 22]);
  const heroWords = [['A', 'clearer', 'view', 'of'], ['blood', 'bank', 'operations.']];
  const heroSubtitle = 'Follow each recorded unit from donor screening to a hospital request, with one shared view for the teams involved.';

  const formPrefix = useId();
  const [apptOpen, setApptOpen] = useState(false);
  const [reqOpen, setReqOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [selectedComponent, setSelectedComponent] = useState(COMPONENT_TYPES[0]);
  const [heroSceneReady, setHeroSceneReady] = useState(false);
  const [mobileWelcomeOpen, setMobileWelcomeOpen] = useState(false);
  const [selectedBloodGroup, setSelectedBloodGroup] = useState(null);
  const [activeBloodGroupIndex, setActiveBloodGroupIndex] = useState(0);
  const [lastUpdatedAt, setLastUpdatedAt] = useState(null);

  const showBloodGroup = (index) => {
    const nextIndex = ((Math.trunc(index) % BLOOD_GROUPS.length) + BLOOD_GROUPS.length) % BLOOD_GROUPS.length;
    setActiveBloodGroupIndex(nextIndex);
    const track = availabilityTrackRef.current;
    if (track) track.scrollTo({ left: nextIndex * track.clientWidth, behavior: reduceMotion ? 'auto' : 'smooth' });
  };

  useEffect(() => {
    if (reduceMotion || selectedBloodGroup) return undefined;
    const timer = window.setInterval(() => {
      const track = availabilityTrackRef.current;
      const section = track?.closest('.availability-section');
      if (!track || document.hidden || !section || section.matches(':hover') || section.contains(document.activeElement)) return;
      const bounds = section.getBoundingClientRect();
      if (bounds.bottom <= 0 || bounds.top >= window.innerHeight) return;
      const nextIndex = (activeBloodGroupIndex + 1) % BLOOD_GROUPS.length;
      track.scrollTo({ left: nextIndex * track.clientWidth, behavior: 'smooth' });
      setActiveBloodGroupIndex(nextIndex);
    }, 4800);
    return () => window.clearInterval(timer);
  }, [activeBloodGroupIndex, reduceMotion, selectedBloodGroup]);

  const scrollFeatures = (direction) => {
    const track = featureTrackRef.current;
    if (!track) return;
    const card = track.querySelector('.feature-carousel-card');
    const gap = Number.parseFloat(window.getComputedStyle(track).columnGap) || 16;
    const distance = (card?.getBoundingClientRect().width || track.clientWidth * 0.88) + gap;
    track.scrollBy({ left: direction * distance, behavior: reduceMotion ? 'auto' : 'smooth' });
  };

  useEffect(() => {
    if (reduceMotion || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches || window.matchMedia?.('(max-width: 760px)').matches) return undefined;
    let cancelled = false;
    let idleId;
    let timeoutId;
    const startScene = () => {
      timeoutId = window.setTimeout(() => { if (!cancelled) setHeroSceneReady(true); }, 450);
    };
    if ('requestIdleCallback' in window) idleId = window.requestIdleCallback(startScene, { timeout: 1200 });
    else timeoutId = window.setTimeout(() => { if (!cancelled) setHeroSceneReady(true); }, 900);
    return () => {
      cancelled = true;
      if (idleId !== undefined) window.cancelIdleCallback?.(idleId);
      if (timeoutId !== undefined) window.clearTimeout(timeoutId);
    };
  }, [reduceMotion]);

  const [apptForm, setApptForm] = useState(() => ({
    donor_id: '1',
    bank_id: '1',
    appointment_date: dateForInput(1),
    appointment_time: '10:00:00',
    purpose: 'Blood Donation',
    appointment_status: 'Scheduled',
    remarks: '',
  }));

  const [reqForm, setReqForm] = useState(() => ({
    recipient_id: '1',
    hospital_id: '1',
    blood_group: 'O+',
    request_date: dateForInput(),
    priority: 'High',
    request_status: 'Pending',
  }));

  const stockByGroup = useMemo(() => {
    const map = Object.fromEntries(BLOOD_GROUPS.map((g) => [g, 0]));
    for (const item of overview.bloodStock) {
      if (map[item.blood_group] !== undefined) {
        map[item.blood_group] += Number(item.units_available || 0);
      }
    }
    return map;
  }, [overview.bloodStock]);

  const totalUnits = useMemo(
    () => Object.values(stockByGroup).reduce((sum, n) => sum + n, 0),
    [stockByGroup]
  );

  const selectedComponentLevels = useMemo(() => {
    const levels = Object.fromEntries(BLOOD_GROUPS.map((group) => [group, 0]));
    for (const item of overview.bloodStock) {
      const component = item.component_type || COMPONENT_TYPES[0];
      if (component === selectedComponent && levels[item.blood_group] !== undefined) {
        levels[item.blood_group] += Number(item.units_available || 0);
      }
    }
    return levels;
  }, [overview.bloodStock, selectedComponent]);

  const selectedComponentTotal = useMemo(
    () => Object.values(selectedComponentLevels).reduce((sum, units) => sum + units, 0),
    [selectedComponentLevels]
  );
  const componentScale = Math.max(...Object.values(selectedComponentLevels), 1);
  const recordMotionProps = (index = 0) => ({
    initial: reduceMotion || !supportsViewportMotion ? false : { opacity: 0, y: 14 },
    animate: reduceMotion || !supportsViewportMotion ? { opacity: 1, y: 0 } : undefined,
    whileInView: reduceMotion || !supportsViewportMotion ? undefined : { opacity: 1, y: 0 },
    viewport: { once: true, amount: 0.16 },
    transition: {
      duration: reduceMotion ? 0.01 : 0.42,
      delay: reduceMotion ? 0 : Math.min(index, 8) * 0.055,
      ease: [0.22, 1, 0.36, 1],
    },
  });

  const selectedGroupBanks = useMemo(() => {
    if (!selectedBloodGroup) return [];
    const totals = new Map();
    overview.bloodStock
      .filter((item) => item.blood_group === selectedBloodGroup)
      .forEach((item) => {
        const bankId = Number(item.bank_id ?? item.blood_bank_id);
        const bank = overview.bloodBanks.find((entry) => Number(entry.bank_id) === bankId);
        if (!bank) return;
        const current = totals.get(bankId) || { bank, units: 0 };
        current.units += Number(item.units_available || 0);
        totals.set(bankId, current);
      });
    return [...totals.values()].sort((a, b) => b.units - a.units);
  }, [selectedBloodGroup, overview.bloodStock, overview.bloodBanks]);

  useEffect(() => {
    if (typeof window.matchMedia !== 'function' || !window.matchMedia('(max-width: 760px)').matches) {
      return undefined;
    }

    const welcomeKey = 'velora:mobile-welcome-seen';
    try {
      if (window.sessionStorage.getItem(welcomeKey)) return undefined;
    } catch {
      // Show the welcome message even when browser storage is unavailable.
    }

    const timer = window.setTimeout(() => {
      setMobileWelcomeOpen(true);
      try {
        window.sessionStorage.setItem(welcomeKey, 'true');
      } catch {
        // The message remains dismissible for this page view.
      }
    }, 500);

    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (overview.loading || overview.errors?.bloodStock || overview.errors?.bloodBanks) return;
    setLastUpdatedAt(new Date());
  }, [overview.loading, overview.errors?.bloodStock, overview.errors?.bloodBanks, overview.bloodStock, overview.bloodBanks]);

  useEffect(() => {
    if (reduceMotion || typeof IntersectionObserver === 'undefined') return undefined;
    const root = document.querySelector('.landing-page');
    if (!root) return undefined;

    const sections = Array.from(root.children).filter(
      (child) => child.tagName === 'SECTION' && !child.classList.contains('hero-section')
    );
    if (!sections.length) return undefined;

    root.classList.add('landing-page-motion-ready');
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.12 });
    sections.forEach((section) => observer.observe(section));

    return () => {
      observer.disconnect();
      root.classList.remove('landing-page-motion-ready');
      sections.forEach((section) => section.classList.remove('is-visible'));
    };
  }, [reduceMotion]);

  const pendingRequests = useMemo(
    () => overview.requests.filter((r) => r.request_status === 'Pending').length,
    [overview.requests]
  );

  async function handleBookAppointment(e) {
    e.preventDefault();
    setSubmitting(true);
    try {
      await bloodBankApi.appointments.create({
        donor_id: Number(apptForm.donor_id),
        bank_id: Number(apptForm.bank_id),
        appointment_date: apptForm.appointment_date,
        appointment_time: apptForm.appointment_time,
        purpose: apptForm.purpose,
        appointment_status: apptForm.appointment_status,
        remarks: apptForm.remarks || null,
      });
      addToast('Appointment scheduled via /api/appointments!', 'success');
      triggerRefresh([]);
      setApptOpen(false);
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCreateRequest(e) {
    e.preventDefault();
    setSubmitting(true);
    try {
      await bloodBankApi.requests.create({
        recipient_id: Number(reqForm.recipient_id),
        hospital_id: Number(reqForm.hospital_id),
        blood_group: reqForm.blood_group,
        request_date: reqForm.request_date,
        priority: reqForm.priority,
        request_status: reqForm.request_status,
      });
      addToast('Blood request submitted successfully.', 'success');
      triggerRefresh(['requests']);
      setReqOpen(false);
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="landing-page">
      <Galaxy
        className="landing-galaxy-layer"
        opacity={0.82}
        disableAnimation={reduceMotion}
      />
      {!reduceMotion && <motion.div className="landing-scroll-progress" style={{ scaleX: scrollYProgress }} aria-hidden="true" />}
      {/* Hero Section */}
      <section ref={heroRef} className="hero-section premium-hero">
        <div className="hero-medical-floats" aria-hidden="true">
          <span className="hero-float-cross">+</span>
          <span className="hero-float-ring" />
        </div>
        <div className="hero-grid premium-hero-grid">
          <motion.div
            className="landing-hero-copy"
            variants={reduceMotion ? reducedRevealItemVariants : staggerContainerVariants}
            initial="hidden"
            animate="visible"
          >
            <motion.div variants={reduceMotion ? reducedRevealItemVariants : revealItemVariants} className="hero-eyebrow">
              <Zap size={14} aria-hidden="true" />
              Blood stock, donor records, and requests in one place
            </motion.div>
            <motion.h1 className="hero-title" aria-label="A clearer view of blood bank operations." variants={staggerContainerVariants}>
              {heroWords.map((line, lineIndex) => (
                <span className="hero-title-line" aria-hidden="true" key={`title-line-${lineIndex}`}>
                  {line.map((word, wordIndex) => (
                    <motion.span className="hero-title-word" key={`${lineIndex}-${word}`} variants={reduceMotion ? reducedRevealItemVariants : revealItemVariants}>
                      {word}{wordIndex < line.length - 1 ? '\u00a0' : ''}
                    </motion.span>
                  ))}
                </span>
              ))}
            </motion.h1>
            <motion.p className="hero-desc hero-typewriter" aria-label={heroSubtitle} variants={staggerContainerVariants}>
              {heroSubtitle.split(' ').map((word, index, words) => (
                <motion.span aria-hidden="true" className="hero-typewriter-word" key={`${index}-${word}`} variants={reduceMotion ? reducedRevealItemVariants : revealItemVariants}>
                  {word}{index < words.length - 1 ? '\u00a0' : ''}
                </motion.span>
              ))}
            </motion.p>
            <motion.div className="hero-actions premium-hero-actions" variants={reduceMotion ? reducedRevealItemVariants : revealItemVariants}>
              <a href="#availability" className="btn btn-primary magnetic-control">
                <Search size={17} aria-hidden="true" /> Find Blood Availability
              </a>
              <button type="button" className="btn hero-donor-cta magnetic-control" onClick={() => setApptOpen(true)}>
                <CalendarPlus size={17} aria-hidden="true" /> Book a Donation Slot
              </button>
              <button type="button" className="hero-request-link magnetic-control" onClick={() => setReqOpen(true)}>
                Need blood for a patient? Submit a request <ArrowRight size={15} aria-hidden="true" />
              </button>
            </motion.div>
            <motion.div className="landing-hero-stats premium-hero-stats" variants={reduceMotion ? reducedRevealItemVariants : revealItemVariants}>
              <div><strong><AnimatedNumber value={totalUnits} startOnView /></strong><span>Units listed</span></div>
              <div><strong><AnimatedNumber value={overview.bloodBanks.length} startOnView /></strong><span>Blood bank centers</span></div>
              <div><strong><AnimatedNumber value={pendingRequests} startOnView /></strong><span>Requests pending</span></div>
            </motion.div>
            <div className="hero-account-link">
              {isAuthenticated ? <Link to="/dashboard">Open operations dashboard <ArrowRight size={14} /></Link> : <Link to="/login"><LogIn size={14} /> Sign in to your account</Link>}
              <Link to="/learn-more">Learn how donation works <ArrowRight size={14} /></Link>
            </div>
          </motion.div>

          <motion.div
            className="landing-hero-visual premium-hero-visual"
            initial={reduceMotion ? { opacity: 1 } : { opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: reduceMotion ? 0.01 : 0.55, delay: reduceMotion ? 0 : 0.2, ease: [0.22, 1, 0.36, 1] }}
          >
            <figure className="hero-photo-frame hero-blood-bag-frame">
              <motion.img
                className="photo-image hero-backdrop-photo"
                src={LOCAL_PHOTOS.donation.src}
                alt=""
                width={LOCAL_PHOTOS.donation.width}
                height={LOCAL_PHOTOS.donation.height}
                srcSet={`${LOCAL_PHOTOS.donation.mobileSrc} 640w, ${LOCAL_PHOTOS.donation.src} ${LOCAL_PHOTOS.donation.width}w`}
                sizes="(max-width: 760px) 100vw, 48vw"
                loading="eager"
                fetchPriority="high"
                decoding="async"
                style={{ y: reduceMotion ? 0 : heroImageParallax }}
                initial={reduceMotion ? false : { opacity: 0, scale: 1.06 }}
                animate={{ opacity: 1, scale: 1.02 }}
                transition={{ duration: reduceMotion ? 0.01 : 0.9, ease: [0.22, 1, 0.36, 1] }}
              />
              {!reduceMotion && <div className="hero-blood-particles" aria-hidden="true">
                {Array.from({ length: MOTION_CONFIG.heroParticleCount }, (_, index) => <i key={index} style={{ '--particle-index': index, '--particle-left': `${10 + (index * 17) % 80}%`, '--particle-top': `${12 + (index * 13) % 76}%`, '--particle-size': `${4 + (index % 3) * 2}px` }} />)}
              </div>}
              <motion.span className="photo-reveal-curtain hero-photo-curtain" aria-hidden="true" initial={reduceMotion ? false : { scaleX: 1 }} animate={{ scaleX: 0 }} transition={{ duration: reduceMotion ? 0.01 : 0.72, delay: reduceMotion ? 0 : 0.25, ease: [0.22, 1, 0.36, 1] }} />
              <motion.div className="hero-blood-bag-scene">
                {heroSceneReady && <Suspense fallback={<div className="blood-bag-scene-fallback" aria-hidden="true"><span /></div>}>
                  <BloodBagScene reduceMotion={reduceMotion} />
                </Suspense>}
              </motion.div>
              <svg className="hero-ecg-line" viewBox="0 0 520 58" role="img" aria-label="A red line representing a clinical monitoring trace">
                <path d="M0 30h110l18-1 12-15 15 31 14-26 11 11h76l13-1 13-13 14 26 15-22 12 9h90l14-1 11-13 15 26 14-22 14 11h49" />
              </svg>
              <figcaption><span className="hero-photo-caption-dot" />A traceable path from donation to request</figcaption>
            </figure>
            <div className="hero-floating-card hero-floating-stock">
              <span className="hero-floating-icon"><Droplets size={18} /></span>
              <span><strong>{overview.loading ? '—' : totalUnits}</strong><small>units recorded</small></span>
            </div>
            <div className="hero-floating-card hero-floating-banks">
              <span className="hero-floating-icon mint"><Building2 size={18} /></span>
              <span><strong>{overview.loading ? '—' : overview.bloodBanks.length}</strong><small>network centers</small></span>
            </div>
            <div className="hero-sample-card">
              <div className="hero-sample-model" aria-hidden="true"><Droplets size={20} /></div>
              <div><span>TRACKED BY COMPONENT</span><strong>Whole blood · Plasma · Platelets</strong></div>
            </div>
          </motion.div>
        </div>
      </section>

      <section className="stock-ticker" aria-label="Current listed blood stock">
        <span className="stock-ticker-label">LIVE STOCK</span>
        <motion.div
          className="stock-ticker-window"
          animate={reduceMotion ? undefined : { x: ['0%', '-50%'] }}
          transition={reduceMotion ? undefined : { duration: MOTION_CONFIG.stockTickerSeconds / MOTION_CONFIG.speed, ease: 'linear', repeat: Infinity }}
        >
          {Array.from({ length: reduceMotion ? 1 : 2 }, (_, copy) => (
            <div className="stock-ticker-group" aria-hidden={copy === 1 ? 'true' : undefined} key={copy}>
              {BLOOD_GROUPS.map((group) => (
                <span className="stock-ticker-item" key={`${copy}-${group}`}>
                  <strong>{group}</strong><span>{overview.loading || overview.errors?.bloodStock ? '—' : stockByGroup[group]} units</span><i aria-hidden="true">·</i>
                </span>
              ))}
            </div>
          ))}
        </motion.div>
      </section>

      <section id="how-it-works" className="landing-operations" aria-labelledby="landing-operations-title">
        <motion.div
          className="landing-operations-heading"
          initial={reduceMotion ? false : { opacity: 0, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: reduceMotion ? 0.01 : 0.42, ease: [0.22, 1, 0.36, 1] }}
        >
          <span className="landing-operations-kicker"><span /> Velora blood network</span>
          <h2 id="landing-operations-title">Blood care, from people to hospitals</h2>
          <p>See the real work behind every donation, every recorded unit, and every hospital request.</p>
        </motion.div>

          <div className="workflow-timeline" aria-label="Blood coordination workflow">
            <svg className="workflow-route-animation" viewBox="0 0 1000 40" preserveAspectRatio="none" aria-hidden="true" focusable="false">
              <defs>
                <marker id="workflow-route-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
                  <path d="M 1 1 L 8 5 L 1 9 z" />
                </marker>
              </defs>
              <path className="workflow-route-line" d="M125 20 C190 20 185 7 250 7 S310 20 375 20 C440 20 435 33 500 33 S560 20 625 20 C690 20 685 7 750 7 S810 20 875 20" markerEnd="url(#workflow-route-arrow)" />
              <circle className="workflow-route-dot" r="5">
                <animateMotion dur="6s" repeatCount="indefinite" path="M125 20 C190 20 185 7 250 7 S310 20 375 20 C440 20 435 33 500 33 S560 20 625 20 C690 20 685 7 750 7 S810 20 875 20" />
              </circle>
            </svg>
            {[
              { icon: UsersRound, label: 'Register', detail: 'Record donor eligibility and appointments.', link: '/donors', photo: LOCAL_PHOTOS.donation },
              { icon: FlaskConical, label: 'Screen', detail: 'Record tests before stock is released.', link: '/donations', photo: LOCAL_PHOTOS.screening },
              { icon: Droplets, label: 'Track stock', detail: 'Follow groups, components, and expiry.', link: '/inventory', photo: LOCAL_PHOTOS.tracking },
              { icon: ClipboardList, label: 'Respond', detail: 'Review hospital requests and movement.', link: '/requests', photo: LOCAL_PHOTOS.dispatch },
            ].map(({ icon: Icon, label, detail, link, photo }, index) => (
              <motion.div
                className="workflow-timeline-step"
                key={label}
                initial={reduceMotion ? false : { opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: reduceMotion ? 0.01 : 0.38, delay: reduceMotion ? 0 : index * 0.075, ease: [0.22, 1, 0.36, 1] }}
              >
                <Link to={link} className="workflow-timeline-link">
                  <span className="workflow-step-image photo-frame">
                    <span className="photo-missing-label" aria-hidden="true">{photo.caption || label}</span>
                    {!photo.missing && <img className="photo-image" src={photo.src} srcSet={photo.mobileSrc ? `${photo.mobileSrc} 640w, ${photo.src} ${photo.width}w` : undefined} sizes="(max-width: 760px) 82vw, 24vw" width={photo.width} height={photo.height} loading="lazy" decoding="async" alt={photo.alt} />}
                  </span>
                  <span className="workflow-timeline-marker" style={{ '--workflow-delay': `${index * 0.6}s` }}><Icon size={19} strokeWidth={1.7} /><i className="workflow-marker-hop" /></span>
                  <span className="workflow-timeline-index">0{index + 1}</span>
                  <strong>{label}</strong>
                  <span className="workflow-timeline-detail">{detail}</span>
                  <span className="workflow-timeline-action">Open workflow <ArrowRight size={14} /></span>
                </Link>
              </motion.div>
            ))}
          </div>

        <motion.div
          className="operations-coverage"
          initial={reduceMotion ? false : { opacity: 0, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.18 }}
          transition={{ duration: reduceMotion ? 0.01 : 0.42, ease: [0.22, 1, 0.36, 1] }}
        >
          <div className="coverage-summary">
            <div><span>LIVE INVENTORY</span><h3>Stock by blood group</h3><p>Current recorded units across all listed centers.</p></div>
          </div>
          <div className="coverage-groups" aria-label="Current units by blood group">
            {BLOOD_GROUPS.map((group) => {
              const units = stockByGroup[group];
              return (
                <div className="coverage-group" key={group}>
                  <strong>{group}</strong><span>{overview.loading || overview.errors?.bloodStock ? '—' : units} <small>units</small></span>
                </div>
              );
            })}
          </div>
          <div className="coverage-total"><span>UNITS RECORDED</span><strong>{overview.loading || overview.errors?.bloodStock ? '—' : <AnimatedNumber value={totalUnits} startOnView />}</strong><small>{overview.bloodBanks.length} network centers</small></div>
        </motion.div>
      </section>

      <motion.section
        id="availability"
        className="availability-section"
        aria-labelledby="availability-title"
        initial={supportsViewportMotion && !reduceMotion ? 'hidden' : 'visible'}
        whileInView="visible"
        viewport={{ once: true, amount: 0.12 }}
        variants={staggerContainerVariants}
      >
        <motion.div className="availability-heading" variants={reduceMotion ? reducedRevealItemVariants : revealItemVariants}>
          <div>
            <span className="section-eyebrow"><Droplets size={15} /> Stock across blood groups</span>
            <h2 id="availability-title">Live Blood Availability</h2>
            <p>Current quantities from the connected blood stock records. Select a group to see which centers list it.</p>
          </div>
          <div className="availability-tools">
            <span className={`availability-updated ${overview.errors?.bloodStock || overview.errors?.bloodBanks ? 'is-error' : ''}`}>
              <span className="availability-status-dot" />
              {overview.loading ? 'Updating records' : overview.errors?.bloodStock || overview.errors?.bloodBanks ? 'Could not refresh' : `${useMock ? 'Sample records' : 'Network records'}${lastUpdatedAt ? ` · Updated ${lastUpdatedAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}` : ''}`}
            </span>
            <button className="btn btn-secondary btn-sm availability-refresh" type="button" onClick={() => triggerRefresh(['bloodStock', 'bloodBanks'])} disabled={overview.loading}>
              <RefreshCw size={14} className={overview.loading ? 'is-spinning' : ''} /> Refresh
            </button>
          </div>
        </motion.div>

        {(overview.errors?.bloodStock || overview.errors?.bloodBanks) ? <ErrorState message={overview.errors?.bloodStock || overview.errors?.bloodBanks} onRetry={triggerRefresh} /> : null}
        <div className="availability-carousel-controls" aria-label="Blood group navigation">
          <button type="button" onClick={() => showBloodGroup(activeBloodGroupIndex - 1)} aria-label="Previous blood group"><ChevronLeft size={19} /></button>
          <span aria-live="polite"><strong>{String(activeBloodGroupIndex + 1).padStart(2, '0')} <i>/ {String(BLOOD_GROUPS.length).padStart(2, '0')}</i></strong><small>{BLOOD_GROUPS[activeBloodGroupIndex]} <b aria-hidden="true">·</b> AUTO</small></span>
          <button type="button" onClick={() => showBloodGroup(activeBloodGroupIndex + 1)} aria-label="Next blood group"><ChevronRight size={19} /></button>
        </div>
        <div
          className="availability-grid availability-carousel"
          ref={availabilityTrackRef}
          role="region"
          aria-label="Blood group stock carousel"
          tabIndex={0}
          onScroll={(event) => {
            const width = event.currentTarget.clientWidth || 1;
            const index = Math.round(event.currentTarget.scrollLeft / width);
            setActiveBloodGroupIndex((current) => current === index ? current : index);
          }}
          onKeyDown={(event) => {
            if (event.key === 'ArrowRight') showBloodGroup(activeBloodGroupIndex + 1);
            if (event.key === 'ArrowLeft') showBloodGroup(activeBloodGroupIndex - 1);
          }}
        >
          {BLOOD_GROUPS.map((group, index) => {
            const units = stockByGroup[group];
            const maximum = Math.max(...Object.values(stockByGroup), 1);
            const stockUnavailable = Boolean(overview.errors?.bloodStock);
            const status = overview.loading ? 'Updating' : stockUnavailable ? 'Data unavailable' : units === 0 ? 'Unavailable' : units <= 5 ? 'Critical' : units < 20 ? 'Low stock' : 'Available';
            const statusKey = overview.loading ? 'loading' : stockUnavailable ? 'unavailable' : units === 0 ? 'unavailable' : units <= 5 ? 'critical' : units < 20 ? 'low' : 'available';
            return (
              <div className="availability-slide" role="group" aria-roledescription="slide" aria-label={`${group}, ${index + 1} of ${BLOOD_GROUPS.length}`} key={group}>
              <motion.button
                type="button"
                {...recordMotionProps(index)}
                initial={reduceMotion || !supportsViewportMotion ? false : { opacity: 0, y: index % 2 === 0 ? 18 : 10, scale: index % 3 === 0 ? 0.97 : 1 }}
                animate={!supportsViewportMotion && !reduceMotion ? { opacity: 1, y: 0, scale: 1 } : undefined}
                whileInView={supportsViewportMotion && !reduceMotion ? { opacity: 1, y: 0, scale: 1 } : undefined}
                className={`availability-card status-${statusKey} ${selectedBloodGroup === group ? 'is-selected' : ''}`}
                data-blood-group={group}
                variants={reduceMotion ? reducedRevealItemVariants : revealItemVariants}
                whileHover={reduceMotion ? undefined : { y: -3 }}
                whileTap={reduceMotion ? undefined : { scale: 0.985 }}
                aria-expanded={selectedBloodGroup === group}
                aria-label={`${group}: ${overview.loading || stockUnavailable ? 'quantity unknown' : `${units} units`}, ${status}. Select to see centers.`}
                onClick={() => setSelectedBloodGroup((current) => current === group ? null : group)}
              >
                <span className="availability-card-top">
                  <span className="availability-blood-drop"><Droplets size={18} /></span>
                  <span className={`availability-status status-${statusKey}`}><i />{status}</span>
                </span>
                <strong className="availability-group">{group}</strong>
                <span className="availability-units"><b>{overview.loading || stockUnavailable ? '—' : <AnimatedNumber value={units} startOnView />}</b> units</span>
                <span className="availability-progress" aria-hidden="true"><motion.i initial={{ scaleX: 0 }} whileInView={{ scaleX: units / maximum }} viewport={{ once: true }} transition={{ duration: reduceMotion ? 0.01 : 0.65, ease: [0.22, 1, 0.36, 1] }} /></span>
                <span className="availability-card-foot">{selectedBloodGroup === group ? 'Hide center details' : 'View centers'} <ArrowRight size={13} /></span>
              </motion.button>
              </div>
            );
          })}
        </div>

        <AnimatePresence initial={false}>
          {selectedBloodGroup && (
            <motion.div className="availability-detail" initial={reduceMotion ? { opacity: 1 } : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={reduceMotion ? { opacity: 1 } : { opacity: 0, y: -5 }} transition={{ duration: reduceMotion ? 0.01 : 0.22 }}>
              <div className="availability-detail-heading">
                <div><span className="section-eyebrow">Center availability</span><h3>{selectedBloodGroup} blood group</h3></div>
                <Link to="/inventory" className="feature-card-link">Open inventory <ArrowRight size={14} /></Link>
              </div>
              {overview.loading ? <p className="availability-detail-empty">Refreshing center-level stock records…</p> : overview.errors?.bloodStock || overview.errors?.bloodBanks ? <p className="availability-detail-empty">Center availability cannot be shown until the data source is available.</p> : selectedGroupBanks.length ? <div className="availability-center-list">
                {selectedGroupBanks.map(({ bank, units }) => <div key={bank.bank_id} className="availability-center-row"><span className="availability-center-mark"><MapPin size={15} /></span><span><strong>{bank.bank_name}</strong><small>{bank.city}{bank.state ? `, ${bank.state}` : ''}</small></span><b>{units} units</b></div>)}
              </div> : <p className="availability-detail-empty">No bank-level stock records are currently listed for {selectedBloodGroup}.</p>}
              <button type="button" className="btn btn-primary btn-sm" onClick={() => { setReqForm((current) => ({ ...current, blood_group: selectedBloodGroup })); setReqOpen(true); }}>
                <Siren size={14} /> Request {selectedBloodGroup}
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.section>

      <section className="editorial-photo-section" aria-labelledby="editorial-photo-title">
        <motion.div className="editorial-photo-heading" variants={reduceMotion ? reducedRevealItemVariants : revealItemVariants} initial="hidden" whileInView="visible" viewport={{ once: true, amount: 0.2 }}>
          <span className="section-eyebrow">The work behind each record</span>
          <h2 id="editorial-photo-title">From a donation visit to a hospital response</h2>
        </motion.div>
        <div className="editorial-photo-layout">
          {EDITORIAL_PHOTOS.map((photo, index) => (
            <motion.article className={`editorial-photo-card ${photo.className}`} key={photo.title} initial={reduceMotion ? false : { opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.18 }} transition={{ duration: reduceMotion ? 0.01 : 0.48, delay: reduceMotion ? 0 : index * 0.09, ease: [0.22, 1, 0.36, 1] }}>
              <Link to={photo.href} className="editorial-photo-link">
                <span className="editorial-photo-frame photo-frame">
                  <span className="photo-missing-label" aria-hidden="true">{photo.title}</span>
                  {!photo.missing && <img className="photo-image" src={photo.src} srcSet={photo.mobileSrc ? `${photo.mobileSrc} 640w, ${photo.src} ${photo.width}w` : undefined} sizes="(max-width: 760px) 100vw, 34vw" width={photo.width} height={photo.height} loading="lazy" decoding="async" alt={photo.alt} />}
                  <motion.span className="photo-reveal-curtain" aria-hidden="true" initial={reduceMotion ? false : { scaleX: 1 }} whileInView={{ scaleX: 0 }} viewport={{ once: true }} transition={{ duration: reduceMotion ? 0.01 : 0.72, delay: reduceMotion ? 0 : 0.12 + index * 0.09, ease: [0.22, 1, 0.36, 1] }} />
                  <span className="editorial-photo-caption"><strong>{photo.title}</strong><span>{photo.detail}</span></span>
                </span>
              </Link>
            </motion.article>
          ))}
        </div>
      </section>

      {/* Core Platform Pillars */}
      <section
        id="features"
        className="landing-feature-section"
        aria-labelledby="landing-features-title"
      >
        <div className="landing-feature-heading">
          <div>
            <span className="section-eyebrow">One network, connected tasks</span>
            <h2 id="landing-features-title">Tools for every step of blood care</h2>
            <p>Move from donor records and screening to stock, requests, and daily oversight.</p>
          </div>
          <div className="landing-feature-controls" role="group" aria-label="Browse platform features">
            <span>Swipe to explore</span>
            <button type="button" onClick={() => scrollFeatures(-1)} aria-label="Show previous feature"><ChevronLeft size={19} /></button>
            <button type="button" onClick={() => scrollFeatures(1)} aria-label="Show next feature"><ChevronRight size={19} /></button>
          </div>
        </div>
        <div className="feature-grid feature-carousel-track" ref={featureTrackRef} role="region" aria-label="Velora platform features" tabIndex={0}>
        <article
          className="feature-card feature-carousel-card"
        >
          <div className="feature-card-identity"><div className="kpi-icon"><UsersRound size={21} strokeWidth={1.6} /></div><span className="feature-card-sequence">01</span><span className="feature-card-category">Donor operations</span></div>
          <div className="feature-card-art"><img src={LOCAL_PHOTOS.donation.src} srcSet={`${LOCAL_PHOTOS.donation.mobileSrc} 640w, ${LOCAL_PHOTOS.donation.src} ${LOCAL_PHOTOS.donation.width}w`} sizes="(max-width: 620px) 86vw, (max-width: 980px) 46vw, 32vw" width={LOCAL_PHOTOS.donation.width} height={LOCAL_PHOTOS.donation.height} loading="lazy" alt="A donor giving blood with clinical staff present" /></div>
          <h3 style={{ margin: '0.25rem 0 0', fontSize: '1.05rem', fontWeight: 700 }}>
            Donor Registry & Appointments
          </h3>
          <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--text-muted)' }}>
            Enforces eligibility checks (age ≥ 18, unique phone/email), hemoglobin tracking,
            and scheduled slots across all Velora blood banks.
          </p>
          <div className="feature-card-topics" aria-label="Donor features"><span>Eligibility</span><span>Appointments</span><span>Hemoglobin</span></div>
          <Link
            to="/donors"
            style={{
              marginTop: 'auto',
              paddingTop: '0.5rem',
              fontSize: '0.84rem',
              fontWeight: 600,
              color: 'var(--crimson)',
            }}
          >
            Manage Donors & Slots →
          </Link>
        </article>

        <article
          className="feature-card feature-carousel-card"
        >
          <div className="feature-card-identity"><div className="kpi-icon"><ShieldCheck size={21} /></div><span className="feature-card-sequence">02</span><span className="feature-card-category">Lab quality</span></div>
          <div className="feature-card-art"><img src={LOCAL_PHOTOS.screening.src} srcSet={`${LOCAL_PHOTOS.screening.mobileSrc} 640w, ${LOCAL_PHOTOS.screening.src} ${LOCAL_PHOTOS.screening.width}w`} sizes="(max-width: 620px) 86vw, (max-width: 980px) 46vw, 32vw" width={LOCAL_PHOTOS.screening.width} height={LOCAL_PHOTOS.screening.height} loading="lazy" alt="Laboratory staff reviewing blood samples" /></div>
          <h3 style={{ margin: '0.25rem 0 0', fontSize: '1.05rem', fontWeight: 700 }}>
            Lab Screening & Traceability
          </h3>
          <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--text-muted)' }}>
            Mandatory HIV, Hepatitis, and Malaria test verification before stock release,
            plus end-to-end transaction logs (Issue, Transfer, Return, Discard).
          </p>
          <div className="feature-card-topics" aria-label="Screening features"><span>HIV</span><span>Hepatitis</span><span>Malaria</span></div>
          <Link
            to="/donations"
            style={{
              marginTop: 'auto',
              paddingTop: '0.5rem',
              fontSize: '0.84rem',
              fontWeight: 600,
              color: 'var(--crimson)',
            }}
          >
            View Lab Screening →
          </Link>
        </article>
        <article
          className="feature-card feature-carousel-card"
        >
          <div className="feature-card-identity"><div className="kpi-icon"><Droplets size={21} strokeWidth={1.6} /></div><span className="feature-card-sequence">03</span><span className="feature-card-category">Stock management</span></div>
          <div className="feature-card-art"><img src={LOCAL_PHOTOS.stock.src} srcSet={`${LOCAL_PHOTOS.stock.mobileSrc} 640w, ${LOCAL_PHOTOS.stock.src} ${LOCAL_PHOTOS.stock.width}w`} sizes="(max-width: 620px) 86vw, (max-width: 980px) 46vw, 32vw" width={LOCAL_PHOTOS.stock.width} height={LOCAL_PHOTOS.stock.height} loading="lazy" alt="Blood component bags prepared for storage and tracking" /></div>
          <h3>Blood inventory tracking</h3>
          <p>Review units by blood group, component, bank and expiry date, with low-stock visibility.</p>
          <div className="feature-card-topics" aria-label="Inventory details"><span>Blood group</span><span>Components</span><span>Expiry dates</span></div>
          <Link to="/inventory" className="feature-card-link">Explore inventory <ArrowRight size={15} /></Link>
        </article>
        <article
          className="feature-card feature-carousel-card"
        >
          <div className="feature-card-identity"><div className="kpi-icon"><ClipboardList size={21} strokeWidth={1.6} /></div><span className="feature-card-sequence">04</span><span className="feature-card-category">Hospital network</span></div>
          <div className="feature-card-art"><img src={LOCAL_PHOTOS.dispatch.src} srcSet={`${LOCAL_PHOTOS.dispatch.mobileSrc} 640w, ${LOCAL_PHOTOS.dispatch.src} ${LOCAL_PHOTOS.dispatch.width}w`} sizes="(max-width: 620px) 86vw, (max-width: 980px) 46vw, 32vw" width={LOCAL_PHOTOS.dispatch.width} height={LOCAL_PHOTOS.dispatch.height} loading="lazy" alt="Emergency medical staff outside a hospital ambulance" /></div>
          <h3>Hospital requests</h3>
          <p>Track request priority and status alongside the transaction history for each movement.</p>
          <div className="feature-card-topics" aria-label="Request details"><span>Priority</span><span>Status</span><span>Movement log</span></div>
          <Link to="/requests" className="feature-card-link">Manage requests <ArrowRight size={15} /></Link>
        </article>
        <article
          className="feature-card feature-carousel-card"
        >
          <div className="feature-card-identity"><div className="kpi-icon"><Clock3 size={21} strokeWidth={1.6} /></div><span className="feature-card-sequence">05</span><span className="feature-card-category">Stock safety</span></div>
          <div className="feature-card-art"><img src={LOCAL_PHOTOS.tracking.src} srcSet={`${LOCAL_PHOTOS.tracking.mobileSrc} 640w, ${LOCAL_PHOTOS.tracking.src} ${LOCAL_PHOTOS.tracking.width}w`} sizes="(max-width: 620px) 86vw, (max-width: 980px) 46vw, 32vw" width={LOCAL_PHOTOS.tracking.width} height={LOCAL_PHOTOS.tracking.height} loading="lazy" alt="Blood collection equipment with an automated collection monitor" /></div>
          <h3>Expiry monitoring</h3>
          <p>Check collection and expiry dates while reviewing available batches across banks.</p>
          <div className="feature-card-topics" aria-label="Expiry details"><span>Collection</span><span>Expiry alerts</span></div>
          <Link to="/inventory" className="feature-card-link">Review stock dates <ArrowRight size={15} /></Link>
        </article>
        <article
          className="feature-card feature-carousel-card"
        >
          <div className="feature-card-identity"><div className="kpi-icon"><ChartNoAxesCombined size={21} strokeWidth={1.6} /></div><span className="feature-card-sequence">06</span><span className="feature-card-category">Network overview</span></div>
          <div className="feature-card-art feature-card-art-dashboard" aria-hidden="true"><span className="feature-chart-label">NETWORK ACTIVITY</span><div className="feature-chart-bars"><i /><i /><i /><i /><i /><i /><i /></div><span className="feature-chart-caption">Stock · screening · requests</span></div>
          <h3>Operational insights</h3>
          <p>See network totals, blood-group levels, screening alerts and recent activity in one view.</p>
          <div className="feature-card-topics" aria-label="Overview details"><span>Stock levels</span><span>Requests</span><span>Activity</span></div>
          <Link to="/dashboard" className="feature-card-link">View overview <ArrowRight size={15} /></Link>
        </article>
        </div>
      </section>

      <section id="component-explorer" className="component-explorer" aria-labelledby="component-explorer-title">
        <div className="component-explorer-main">
          <span className="component-explorer-kicker">Live inventory explorer</span>
          <h2 id="component-explorer-title">Explore stock by blood component</h2>
          <p className="component-explorer-description">
            Switch between the components tracked by Velora and see the available units for each
            blood group.
          </p>
          <div className="component-selector" role="group" aria-label="Select a blood component">
            {COMPONENT_TYPES.map((component) => (
              <button
                key={component}
                type="button"
                className={`component-selector-button ${selectedComponent === component ? 'active' : ''}`}
                aria-pressed={selectedComponent === component}
                onClick={() => setSelectedComponent(component)}
              >
                {selectedComponent === component && (
                  <motion.span
                    className="component-selector-indicator"
                    layoutId="component-selector-indicator"
                    transition={{ duration: reduceMotion ? 0.01 : 0.24, ease: [0.22, 1, 0.36, 1] }}
                    aria-hidden="true"
                  />
                )}
                {component === 'Whole Blood' ? <Droplets size={16} aria-hidden="true" /> : null}
                {component === 'Plasma' ? <FlaskConical size={16} aria-hidden="true" /> : null}
                {component === 'Platelets' ? <CircleDot size={16} aria-hidden="true" /> : null}
                {component}
              </button>
            ))}
          </div>
          <motion.div
            key={selectedComponent}
            className="component-group-grid"
            initial={reduceMotion ? { opacity: 1 } : { opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: reduceMotion ? 0.01 : 0.22, ease: [0.22, 1, 0.36, 1] }}
          >
            {BLOOD_GROUPS.map((group, index) => {
              const units = selectedComponentLevels[group];
              const fill = Math.round((units / componentScale) * 100);
              return (
                <motion.div className="component-group-row" key={group} {...recordMotionProps(index)} whileHover={reduceMotion ? undefined : { x: 3 }}>
                  <BloodBadge group={group} />
                  <div className="component-group-track" aria-hidden="true">
                    <motion.span
                      initial={{ scaleX: 0 }}
                      animate={{ scaleX: fill / 100 }}
                      transition={{ duration: reduceMotion ? 0.01 : 0.45, delay: reduceMotion ? 0 : 0.04, ease: [0.22, 1, 0.36, 1] }}
                    />
                  </div>
                  <strong className="component-group-units">{units} <span>units</span></strong>
                </motion.div>
              );
            })}
          </motion.div>
          <Link to="/inventory" className="component-explorer-link">
            Open full inventory <ArrowRight size={15} aria-hidden="true" />
          </Link>
        </div>
        <div className="component-explorer-visual">
          <div className="component-visual-heading">
            <span className="component-visual-label">{selectedComponent} · component view</span>
          </div>
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={selectedComponent}
              className="component-model-stage"
              initial={reduceMotion ? { opacity: 1 } : { opacity: 0, y: 7, scale: 0.985 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={reduceMotion ? { opacity: 1 } : { opacity: 0, y: -5 }}
              transition={{ duration: reduceMotion ? 0.01 : 0.28, ease: [0.22, 1, 0.36, 1] }}
            >
              <div className={'component-model-illustration component-model-' + selectedComponent.toLowerCase().replaceAll(' ', '-')} aria-hidden="true">
                {selectedComponent === 'Whole Blood' && <span className="component-model-red-cell" />}
                {selectedComponent === 'Plasma' && <span className="component-model-plasma"><span /></span>}
                {selectedComponent === 'Platelets' && <span className="component-model-platelets">{Array.from({ length: 6 }, (_, index) => <span key={index} />)}</span>}
              </div>
            </motion.div>
          </AnimatePresence>
          <div className="component-visual-total">
            <strong><AnimatedNumber value={selectedComponentTotal} /></strong>
            <span>units available in this component</span>
          </div>
          <span className="component-visual-caption">Illustrative view · select a component to explore its stock</span>
        </div>
      </section>

      <section className="donation-spotlight" aria-labelledby="donation-spotlight-title">
        <motion.div className="donation-spotlight-copy" variants={reduceMotion ? reducedRevealItemVariants : revealItemVariants} initial="hidden" whileInView="visible" viewport={{ once: true, amount: 0.2 }}>
          <span className="donation-spotlight-eyebrow"><Droplets size={15} /> Take the next step</span>
          <h2 id="donation-spotlight-title">Book a visit or start a request.</h2>
          <p>Donors can reserve a screening slot. Hospital teams can submit the blood group and quantity they need.</p>
          <div className="donation-spotlight-actions">
            <button type="button" className="btn btn-primary magnetic-control" onClick={() => setApptOpen(true)}>
              <CalendarPlus size={16} /> Book an Appointment
            </button>
            <button type="button" className="btn btn-secondary magnetic-control" onClick={() => setReqOpen(true)}>
              Request Blood <ArrowRight size={16} />
            </button>
          </div>
        </motion.div>
        <motion.div className="donation-spotlight-visual donation-spotlight-photo photo-frame" initial={reduceMotion ? { opacity: 1 } : { opacity: 0, x: 18 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true, amount: 0.2 }} transition={{ duration: reduceMotion ? 0.01 : 0.55, ease: [0.22, 1, 0.36, 1] }}>
          <img className="photo-image" src={LOCAL_PHOTOS.stock.src} width={LOCAL_PHOTOS.stock.width} height={LOCAL_PHOTOS.stock.height} loading="lazy" decoding="async" alt="Blood component bags prepared for storage and tracking" />
          <div className="donation-photo-caption"><span>INVENTORY IN VIEW</span><strong>Each unit, accounted for.</strong><small>Group, component, and expiry stay visible to the team.</small></div>
        </motion.div>
      </section>

      <section className="home-faq" aria-labelledby="home-faq-title">
        <motion.div className="home-faq-intro" variants={reduceMotion ? reducedRevealItemVariants : revealItemVariants} initial="hidden" whileInView="visible" viewport={{ once: true, amount: 0.2 }}>
          <span className="home-faq-kicker">A clearer view of blood coordination</span>
          <h2 id="home-faq-title">How Velora works</h2>
          <p>
            A quick guide to appointments, blood requests, and the stock information shared across
            the network.
          </p>
          <button type="button" className="btn btn-primary" onClick={() => setApptOpen(true)}>
            <CalendarPlus size={16} aria-hidden="true" />
            Start with an appointment
          </button>
        </motion.div>
        <motion.div className="home-faq-list" variants={staggerContainerVariants} initial="hidden" whileInView="visible" viewport={{ once: true, amount: 0.2 }}>
          <motion.details className="home-faq-item" variants={reduceMotion ? reducedRevealItemVariants : revealItemVariants}>
            <summary>How do I book a donation appointment?</summary>
            <p>
              Choose “Book Donation Slot” to submit a date, time, donor, and blood bank. Your
              appointment is recorded for the team to review.
            </p>
          </motion.details>
          <motion.details className="home-faq-item" variants={reduceMotion ? reducedRevealItemVariants : revealItemVariants}>
            <summary>What information is included in a blood request?</summary>
            <p>
              Requests include the hospital and recipient, needed blood group, request date, and
              priority. Staff can follow the request status in the Requests &amp; Ledger workspace.
            </p>
          </motion.details>
          <motion.details className="home-faq-item" variants={reduceMotion ? reducedRevealItemVariants : revealItemVariants}>
            <summary>How is available stock organized?</summary>
            <p>
              Stock is grouped by blood group and component, including Whole Blood, Plasma, and
              Platelets. The inventory view provides bank-level records.
            </p>
          </motion.details>
        </motion.div>
      </section>

      <motion.section
        id="quick-start"
        className="landing-quick-start"
        aria-labelledby="quick-start-title"
        initial={reduceMotion ? false : 'hidden'}
        whileInView="visible"
        viewport={{ once: true, amount: 0.18 }}
        variants={staggerContainerVariants}
      >
        <motion.div className="quick-start-heading" variants={reduceMotion ? reducedRevealItemVariants : revealItemVariants}>
          <svg className="quick-start-ecg" viewBox="0 0 220 44" aria-hidden="true">
            <path className="quick-start-ecg-base" d="M0 22H63l9-1 6-3 6 4h12l8-1 5-3 6 4h13l8-1 9-16 8 31 9-19 7 6h12l7-1 5-3 6 4h13l8-1 9-16 8 31 9-19 7 6h12l8-1 6-3 6 4H220" />
            <path className="quick-start-ecg-trace" pathLength="1000" d="M0 22H63l9-1 6-3 6 4h12l8-1 5-3 6 4h13l8-1 9-16 8 31 9-19 7 6h12l7-1 5-3 6 4h13l8-1 9-16 8 31 9-19 7 6h12l8-1 6-3 6 4H220" />
          </svg>
          <span className="section-eyebrow">Start here</span>
          <h2 id="quick-start-title">What would you like to do?</h2>
          <p>Choose a next step. Your information will be entered in the existing Velora workflow.</p>
        </motion.div>
        <div className="quick-start-actions">
          <motion.article className="quick-start-item" variants={reduceMotion ? reducedRevealItemVariants : { hidden: { opacity: 0, x: -16 }, visible: { opacity: 1, x: 0, transition: { duration: 0.4, ease: [0.22, 1, 0.36, 1] } } }} whileHover={reduceMotion ? undefined : { x: 4 }}>
            <motion.span className="quick-start-icon donor" whileHover={reduceMotion ? undefined : { rotate: -6, scale: 1.08 }}><CalendarPlus size={20} /></motion.span>
            <div><span className="quick-start-label">FOR DONORS</span><h3>Book a donation visit</h3><p>Choose a blood bank, date, and time for your appointment.</p></div>
            <button type="button" onClick={() => setApptOpen(true)} aria-label="Book a donation appointment"><ArrowRight size={19} /></button>
          </motion.article>
          <motion.article className="quick-start-item" variants={reduceMotion ? reducedRevealItemVariants : { hidden: { opacity: 0, y: 12 }, visible: { opacity: 1, y: 0, transition: { duration: 0.4, delay: 0.08, ease: [0.22, 1, 0.36, 1] } } }} whileHover={reduceMotion ? undefined : { x: 4 }}>
            <motion.span className="quick-start-icon request" whileHover={reduceMotion ? undefined : { rotate: 5, scale: 1.08 }}><Siren size={20} /></motion.span>
            <div><span className="quick-start-label">FOR HOSPITALS</span><h3>Request a blood unit</h3><p>Send a request with the needed blood group and priority.</p></div>
            <button type="button" onClick={() => setReqOpen(true)} aria-label="Create a blood request"><ArrowRight size={19} /></button>
          </motion.article>
          <motion.article className="quick-start-item" variants={reduceMotion ? reducedRevealItemVariants : { hidden: { opacity: 0, x: 16 }, visible: { opacity: 1, x: 0, transition: { duration: 0.4, delay: 0.16, ease: [0.22, 1, 0.36, 1] } } }} whileHover={reduceMotion ? undefined : { x: 4 }}>
            <motion.span className="quick-start-icon stock" whileHover={reduceMotion ? undefined : { rotate: -5, scale: 1.08 }}><Droplets size={20} /></motion.span>
            <div><span className="quick-start-label">CHECK AVAILABILITY</span><h3>Browse blood stock</h3><p>See listed units by group, component, and blood bank.</p></div>
            <Link to="/inventory" aria-label="Browse blood inventory"><ArrowRight size={19} /></Link>
          </motion.article>
        </div>
      </motion.section>

      {/* Book Appointment Modal */}
      <Modal
        open={apptOpen}
        title="Book Donor Appointment"
        onClose={() => setApptOpen(false)}
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setApptOpen(false)}>
              Cancel
            </button>
            <button
              type="submit"
              form="landing-appt-form"
              className="btn btn-primary"
              disabled={submitting}
            >
              {submitting ? 'Booking...' : 'Confirm Appointment'}
            </button>
          </>
        }
      >
        <form id="landing-appt-form" className="form-grid" onSubmit={handleBookAppointment}>
          <div className="form-field">
            <label className="form-label" htmlFor={`${formPrefix}-appt-donor`}>
              Donor *
            </label>
            {overview.donors.length > 0 ? (
              <select
                id={`${formPrefix}-appt-donor`}
                name="donor_id"
                className="form-control"
                value={apptForm.donor_id}
                onChange={(e) => setApptForm({ ...apptForm, donor_id: e.target.value })}
                required
              >
                {overview.donors.map((d) => (
                  <option key={d.donor_id} value={d.donor_id}>
                    {d.donor_id} {d.name} ({d.blood_group})
                  </option>
                ))}
              </select>
            ) : (
              <input
                id={`${formPrefix}-appt-donor`}
                name="donor_id"
                type="number"
                min="1"
                className="form-control"
                value={apptForm.donor_id}
                onChange={(e) => setApptForm({ ...apptForm, donor_id: e.target.value })}
                required
              />
            )}
          </div>
          <div className="form-field">
            <label className="form-label" htmlFor={`${formPrefix}-appt-bank`}>
              Blood Bank *
            </label>
            {overview.bloodBanks.length > 0 ? (
              <select
                id={`${formPrefix}-appt-bank`}
                name="bank_id"
                className="form-control"
                value={apptForm.bank_id}
                onChange={(e) => setApptForm({ ...apptForm, bank_id: e.target.value })}
                required
              >
                {overview.bloodBanks.map((b) => (
                  <option key={b.bank_id} value={b.bank_id}>
                    {b.bank_id} {b.bank_name} ({b.city})
                  </option>
                ))}
              </select>
            ) : (
              <input
                id={`${formPrefix}-appt-bank`}
                name="bank_id"
                type="number"
                min="1"
                className="form-control"
                value={apptForm.bank_id}
                onChange={(e) => setApptForm({ ...apptForm, bank_id: e.target.value })}
                required
              />
            )}
          </div>
          <div className="form-field">
            <label className="form-label" htmlFor={`${formPrefix}-appt-date`}>
              Date *
            </label>
            <input
              id={`${formPrefix}-appt-date`}
              name="appointment_date"
              type="date"
              className="form-control"
              value={apptForm.appointment_date}
              onChange={(e) => setApptForm({ ...apptForm, appointment_date: e.target.value })}
              required
            />
          </div>
          <div className="form-field">
            <label className="form-label" htmlFor={`${formPrefix}-appt-time`}>
              Time *
            </label>
            <input
              id={`${formPrefix}-appt-time`}
              name="appointment_time"
              type="time"
              step="1"
              className="form-control"
              value={apptForm.appointment_time}
              onChange={(e) => setApptForm({ ...apptForm, appointment_time: e.target.value })}
              required
            />
          </div>
          <div className="form-field full">
            <label className="form-label" htmlFor={`${formPrefix}-appt-purpose`}>
              Purpose *
            </label>
            <select
              id={`${formPrefix}-appt-purpose`}
              name="purpose"
              className="form-control"
              value={apptForm.purpose}
              onChange={(e) => setApptForm({ ...apptForm, purpose: e.target.value })}
            >
              {APPOINTMENT_PURPOSES.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>
          <div className="form-field full">
            <label className="form-label" htmlFor={`${formPrefix}-appt-remarks`}>
              Remarks
            </label>
            <input
              id={`${formPrefix}-appt-remarks`}
              name="remarks"
              type="text"
              className="form-control"
              placeholder="Optional notes (e.g. Morning slot)"
              value={apptForm.remarks}
              onChange={(e) => setApptForm({ ...apptForm, remarks: e.target.value })}
            />
          </div>
        </form>
      </Modal>

      <Modal
        open={mobileWelcomeOpen}
        title="Welcome to Velora"
        onClose={() => setMobileWelcomeOpen(false)}
        footer={(
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              setMobileWelcomeOpen(false);
              window.setTimeout(() => {
                const section = document.getElementById('component-explorer');
                const reducedMotion = typeof window.matchMedia === 'function'
                  && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
                section?.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'center' });
              }, 120);
            }}
          >
            Explore blood availability <ArrowRight size={16} aria-hidden="true" />
          </button>
        )}
      >
        <div className="mobile-welcome-message">
          <span className="mobile-welcome-icon"><Droplets size={20} aria-hidden="true" /></span>
          <p>
            <strong>Looking to donate or find blood?</strong> Explore current stock by blood group
            or book a donation slot with a participating blood bank.
          </p>
        </div>
      </Modal>

      {/* Emergency Request Modal */}
      <Modal
        open={reqOpen}
        title="Submit Blood Request"
        onClose={() => setReqOpen(false)}
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setReqOpen(false)}>
              Cancel
            </button>
            <button
              type="submit"
              form="landing-req-form"
              className="btn btn-primary"
              disabled={submitting}
            >
              {submitting ? 'Submitting...' : 'Submit Request'}
            </button>
          </>
        }
      >
        <form id="landing-req-form" className="form-grid" onSubmit={handleCreateRequest}>
          <div className="form-field">
            <label className="form-label" htmlFor={`${formPrefix}-req-hospital`}>
              Hospital *
            </label>
            {overview.hospitals.length > 0 ? (
              <select
                id={`${formPrefix}-req-hospital`}
                name="hospital_id"
                className="form-control"
                value={reqForm.hospital_id}
                onChange={(e) => setReqForm({ ...reqForm, hospital_id: e.target.value })}
                required
              >
                {overview.hospitals.map((h) => (
                  <option key={h.hospital_id} value={h.hospital_id}>
                    {h.hospital_id} {h.Address} ({h.city})
                  </option>
                ))}
              </select>
            ) : (
              <input
                id={`${formPrefix}-req-hospital`}
                name="hospital_id"
                type="number"
                min="1"
                className="form-control"
                value={reqForm.hospital_id}
                onChange={(e) => setReqForm({ ...reqForm, hospital_id: e.target.value })}
                required
              />
            )}
          </div>
          <div className="form-field">
            <label className="form-label" htmlFor={`${formPrefix}-req-recipient`}>
              Recipient *
            </label>
            {overview.recipients?.length > 0 ? (
              <select
                id={`${formPrefix}-req-recipient`}
                name="recipient_id"
                className="form-control"
                value={reqForm.recipient_id}
                onChange={(e) => setReqForm({ ...reqForm, recipient_id: e.target.value })}
                required
              >
                {overview.recipients.map((rec) => (
                  <option key={rec.recipient_id} value={rec.recipient_id}>
                    {rec.recipient_id} {rec.name} ({rec.blood_group})
                  </option>
                ))}
              </select>
            ) : (
              <input
                id={`${formPrefix}-req-recipient`}
                name="recipient_id"
                type="number"
                min="1"
                className="form-control"
                value={reqForm.recipient_id}
                onChange={(e) => setReqForm({ ...reqForm, recipient_id: e.target.value })}
                required
              />
            )}
          </div>
          <div className="form-field">
            <label className="form-label" htmlFor={`${formPrefix}-req-group`}>
              Blood Group *
            </label>
            <select
              id={`${formPrefix}-req-group`}
              name="blood_group"
              className="form-control"
              value={reqForm.blood_group}
              onChange={(e) => setReqForm({ ...reqForm, blood_group: e.target.value })}
            >
              {BLOOD_GROUPS.map((bg) => (
                <option key={bg} value={bg}>
                  {bg}
                </option>
              ))}
            </select>
          </div>
          <div className="form-field">
            <label className="form-label" htmlFor={`${formPrefix}-req-priority`}>
              Priority *
            </label>
            <select
              id={`${formPrefix}-req-priority`}
              name="priority"
              className="form-control"
              value={reqForm.priority}
              onChange={(e) => setReqForm({ ...reqForm, priority: e.target.value })}
            >
              <option value="High">High</option>
              <option value="Low">Low</option>
            </select>
          </div>
          <div className="form-field full">
            <label className="form-label" htmlFor={`${formPrefix}-req-date`}>
              Request Date *
            </label>
            <input
              id={`${formPrefix}-req-date`}
              name="request_date"
              type="date"
              className="form-control"
              value={reqForm.request_date}
              onChange={(e) => setReqForm({ ...reqForm, request_date: e.target.value })}
              required
            />
          </div>
        </form>
      </Modal>
    </div>
  );
}
