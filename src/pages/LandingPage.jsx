import { lazy, Suspense, useEffect, useId, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion, useMotionValue, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import {
  ArrowRight,
  Building2,
  MapPin,
  CalendarPlus,
  ChartNoAxesCombined,
  CheckCircle2,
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
import BounceCards from '../components/BounceCards';
import { ErrorState } from '../components/StateFeedback';
import {
  reducedRevealItemVariants,
  staggerContainerVariants,
  revealItemVariants,
} from '../lib/motion';

const LandingTubeRackScene = lazy(() => import('../components/3d/LandingTubeRackScene'));
const ComponentModelScene = lazy(() => import('../components/3d/ComponentModelScene'));
const BloodBagScene = lazy(() => import('../components/3d/BloodBagScene'));

const WORKFLOW_PHOTOS = [
  { ...LOCAL_PHOTOS.donation, caption: 'Donation appointment' },
  { ...LOCAL_PHOTOS.stock, caption: 'Screened blood components' },
  { ...LOCAL_PHOTOS.stock, caption: 'Blood group inventory' },
  { ...LOCAL_PHOTOS.dispatch, caption: 'Hospital dispatch' },
];

const EDITORIAL_PHOTOS = [
  { ...LOCAL_PHOTOS.donation, title: 'Donation', detail: 'A visit begins with donor details and a scheduled appointment.', href: '/donors', className: 'editorial-photo-donation' },
  { ...LOCAL_PHOTOS.stock, title: 'Blood stock', detail: 'Components are recorded by group, bank, and expiry date.', href: '/inventory', className: 'editorial-photo-stock' },
  { ...LOCAL_PHOTOS.dispatch, title: 'Hospital requests', detail: 'Teams review incoming requests alongside the available stock.', href: '/requests', className: 'editorial-photo-requests' },
];

const LANDING_TILT_SELECTOR = '.availability-card, .process-step, .feature-card, .partner-bank-card, .recent-request-card, .component-group-row';

function handleLandingCardPointerMove(event) {
  if (event.pointerType !== 'mouse' || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
  const target = event.target instanceof Element ? event.target : event.target?.parentElement;
  const control = target?.closest('.magnetic-control');
  if (control) {
    const controlBounds = control.getBoundingClientRect();
    const magnetRange = MOTION_CONFIG.magneticStrength;
    const magnetScale = 0.08 * MOTION_CONFIG.intensity;
    control.style.setProperty('--magnet-x', `${Math.max(-magnetRange, Math.min(magnetRange, (event.clientX - controlBounds.left - controlBounds.width / 2) * magnetScale))}px`);
    control.style.setProperty('--magnet-y', `${Math.max(-magnetRange, Math.min(magnetRange, (event.clientY - controlBounds.top - controlBounds.height / 2) * magnetScale))}px`);
  }
  const card = target?.closest(LANDING_TILT_SELECTOR);
  if (!card) return;
  const bounds = card.getBoundingClientRect();
  const x = Math.min(1, Math.max(0, (event.clientX - bounds.left) / bounds.width));
  const y = Math.min(1, Math.max(0, (event.clientY - bounds.top) / bounds.height));
  const offsetX = (x - 0.5) * 2;
  const offsetY = (y - 0.5) * 2;
  const distance = Math.hypot(offsetX, offsetY);
  const angle = Math.min(3.2, distance * 3.2);
  card.style.setProperty('--spotlight-x', `${x * 100}%`);
  card.style.setProperty('--spotlight-y', `${y * 100}%`);
  card.style.setProperty('--tilt-axis-x', distance ? -offsetY / distance : '0');
  card.style.setProperty('--tilt-axis-y', distance ? offsetX / distance : '1');
  card.style.setProperty('--tilt-angle', `${angle}deg`);
}

function resetLandingCardPointer(event) {
  const target = event.target instanceof Element ? event.target : event.target?.parentElement;
  const control = target?.closest('.magnetic-control');
  if (control && !(event.relatedTarget instanceof Node && control.contains(event.relatedTarget))) {
    control.style.setProperty('--magnet-x', '0px');
    control.style.setProperty('--magnet-y', '0px');
  }
  const card = target?.closest(LANDING_TILT_SELECTOR);
  if (!card || (event.relatedTarget instanceof Node && card.contains(event.relatedTarget))) return;
  card.style.setProperty('--tilt-angle', '0deg');
}

function handleLandingRipple(event) {
  const target = event.target instanceof Element ? event.target : event.target?.parentElement;
  const button = target?.closest('.btn');
  if (!button || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
  const bounds = button.getBoundingClientRect();
  button.style.setProperty('--ripple-x', `${event.clientX - bounds.left}px`);
  button.style.setProperty('--ripple-y', `${event.clientY - bounds.top}px`);
  button.classList.remove('is-rippled');
  void button.offsetWidth;
  button.classList.add('is-rippled');
  window.setTimeout(() => button.classList.remove('is-rippled'), 600);
}

export default function LandingPage() {
  const { isAuthenticated, overview, addToast, triggerRefresh, useMock } = useVelora();
  const reduceMotion = useReducedMotion();
  const supportsViewportMotion = typeof IntersectionObserver !== 'undefined';
  const heroRef = useRef(null);
  const processRef = useRef(null);
  const heroPointerX = useMotionValue(0);
  const heroPointerY = useMotionValue(0);
  const heroPhotoX = useTransform(heroPointerX, [-0.5, 0.5], [-MOTION_CONFIG.heroParallax, MOTION_CONFIG.heroParallax]);
  const heroPhotoY = useTransform(heroPointerY, [-0.5, 0.5], [-MOTION_CONFIG.heroParallax * 0.6, MOTION_CONFIG.heroParallax * 0.6]);
  const { scrollYProgress } = useScroll();
  const { scrollYProgress: heroScrollProgress } = useScroll({ target: heroRef, offset: ['start start', 'end start'] });
  const heroImageParallax = useTransform(heroScrollProgress, [0, 1], [0, 22]);
  const { scrollYProgress: processScrollProgress } = useScroll({ target: processRef, offset: ['start 85%', 'end 30%'] });
  const processLineProgress = useTransform(processScrollProgress, [0, 1], [0, 1]);
  const heroWords = [['A', 'clearer', 'view', 'of'], ['blood', 'bank', 'operations.']];
  const heroSubtitle = 'Follow each recorded unit from donor screening to a hospital request, with one shared view for the teams involved.';

  function moveHeroPhoto(event) {
    if (reduceMotion || event.pointerType !== 'mouse') return;
    const rect = event.currentTarget.getBoundingClientRect();
    heroPointerX.set((event.clientX - rect.left) / rect.width - 0.5);
    heroPointerY.set((event.clientY - rect.top) / rect.height - 0.5);
  }

  function resetHeroPhoto() {
    heroPointerX.set(0);
    heroPointerY.set(0);
  }
  const formPrefix = useId();
  const [apptOpen, setApptOpen] = useState(false);
  const [reqOpen, setReqOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [selectedComponent, setSelectedComponent] = useState(COMPONENT_TYPES[0]);
  const [componentModelPaused, setComponentModelPaused] = useState(false);
  const [mobileWelcomeOpen, setMobileWelcomeOpen] = useState(false);
  const [selectedBloodGroup, setSelectedBloodGroup] = useState(null);
  const [lastUpdatedAt, setLastUpdatedAt] = useState(null);

  const [apptForm, setApptForm] = useState({
    donor_id: '1',
    bank_id: '1',
    appointment_date: '2026-12-12',
    appointment_time: '10:00:00',
    purpose: 'Blood Donation',
    appointment_status: 'Scheduled',
    remarks: '',
  });

  const [reqForm, setReqForm] = useState({
    recipient_id: '1',
    hospital_id: '1',
    blood_group: 'O+',
    request_date: '2026-12-05',
    priority: 'High',
    request_status: 'Pending',
  });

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
    if (overview.loading || overview.error) return;
    setLastUpdatedAt(new Date());
  }, [overview.loading, overview.error, overview.bloodStock, overview.bloodBanks]);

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

  useEffect(() => {
    if (reduceMotion || !processRef.current || typeof window === 'undefined' || typeof window.matchMedia !== 'function') return undefined;
    let disposed = false;
    let media;
    Promise.all([import('gsap'), import('gsap/ScrollTrigger')]).then(([gsapModule, scrollTriggerModule]) => {
      if (disposed || !processRef.current) return;
      const gsap = gsapModule.gsap || gsapModule.default;
      const ScrollTrigger = scrollTriggerModule.ScrollTrigger || scrollTriggerModule.default;
      gsap.registerPlugin(ScrollTrigger);
      media = gsap.matchMedia();
      media.add('(min-width: 900px) and (prefers-reduced-motion: no-preference)', () => {
        const section = processRef.current;
        const steps = section?.querySelectorAll('.process-step');
        const line = section?.querySelector('.process-timeline-progress-horizontal');
        if (!section || !steps?.length || !line) return undefined;

        gsap.set(steps, { autoAlpha: 0.58, y: 8 });
        gsap.set(line, { scaleX: 0, transformOrigin: 'left center' });
        const timeline = gsap.timeline({
          scrollTrigger: {
            trigger: section,
            start: 'top top+=72',
            end: `+=${MOTION_CONFIG.workflowPinDistance}`,
            pin: true,
            pinSpacing: true,
            scrub: 0.65 / MOTION_CONFIG.speed,
            anticipatePin: 1,
            invalidateOnRefresh: true,
            onUpdate: (self) => {
              const activeIndex = Math.min(steps.length - 1, Math.floor(self.progress * steps.length));
              steps.forEach((step, index) => step.classList.toggle('is-story-active', index === activeIndex));
            },
          },
        });
        timeline.to(line, { scaleX: 1, ease: 'none', duration: steps.length });
        steps.forEach((step, index) => {
          timeline.to(step, { autoAlpha: 1, y: 0, ease: 'none', duration: 0.7 }, index * 0.85);
        });
        return () => {
          steps.forEach((step) => step.classList.remove('is-story-active'));
          timeline.scrollTrigger?.kill();
          timeline.kill();
          gsap.set([steps, line], { clearProps: 'all' });
        };
      });
    }).catch((error) => {
      if (!disposed) console.warn('Velora scroll story could not be initialized.', error);
    });
    return () => {
      disposed = true;
      media?.revert();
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
      triggerRefresh();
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
      triggerRefresh();
      setReqOpen(false);
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="landing-page" onPointerMove={handleLandingCardPointerMove} onPointerOut={resetLandingCardPointer} onPointerDown={handleLandingRipple}>
      <Galaxy
        className="landing-galaxy-layer"
        starColors={['#F1F5F9', '#D7263D', '#D7263D', '#F1F5F9']}
        density={0.82}
        glowIntensity={0.55}
        twinkleIntensity={0.2}
        starSpeed={0.14}
        speed={0.28}
        layers={3}
        mouseInteraction
        opacity={0.74}
        disableAnimation={reduceMotion}
      />
      {!reduceMotion && <motion.div className="landing-scroll-progress" style={{ scaleX: scrollYProgress }} aria-hidden="true" />}
      {/* Hero Section */}
      <section ref={heroRef} className="hero-section premium-hero">
        <div className="hero-medical-floats" aria-hidden="true">
          <span className="hero-float-cross">+</span>
          <span className="hero-float-ring" />
        </div>
        <div className="hero-grid premium-hero-grid" onPointerMove={moveHeroPhoto} onPointerLeave={resetHeroPhoto}>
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
              <Link to="/inventory" className="btn btn-primary magnetic-control">
                <Search size={17} aria-hidden="true" /> Find Blood Availability
              </Link>
              <button type="button" className="btn hero-donor-cta magnetic-control" onClick={() => setApptOpen(true)}>
                <CalendarPlus size={17} aria-hidden="true" /> Become a Donor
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
                loading="eager"
                fetchPriority="high"
                decoding="async"
                style={{ x: reduceMotion ? 0 : heroPhotoX, y: reduceMotion ? 0 : heroPhotoY }}
                initial={reduceMotion ? false : { opacity: 0, scale: 1.06 }}
                animate={{ opacity: 1, scale: 1.02 }}
                transition={{ duration: reduceMotion ? 0.01 : 0.9, ease: [0.22, 1, 0.36, 1] }}
              />
              {!reduceMotion && <div className="hero-blood-particles" aria-hidden="true">
                {Array.from({ length: MOTION_CONFIG.heroParticleCount }, (_, index) => <i key={index} style={{ '--particle-index': index, '--particle-left': `${10 + (index * 17) % 80}%`, '--particle-top': `${12 + (index * 13) % 76}%`, '--particle-size': `${4 + (index % 3) * 2}px` }} />)}
              </div>}
              <motion.span className="photo-reveal-curtain hero-photo-curtain" aria-hidden="true" initial={reduceMotion ? false : { scaleX: 1 }} animate={{ scaleX: 0 }} transition={{ duration: reduceMotion ? 0.01 : 0.72, delay: reduceMotion ? 0 : 0.25, ease: [0.22, 1, 0.36, 1] }} />
              <motion.div className="hero-blood-bag-scene" style={{ y: reduceMotion ? 0 : heroImageParallax }}>
                <Suspense fallback={<div className="blood-bag-scene-fallback" aria-hidden="true"><span /></div>}>
                  <BloodBagScene reduceMotion={reduceMotion} />
                </Suspense>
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
              <div className="hero-sample-model" aria-hidden="true">
                <Suspense fallback={<div className="landing-model-placeholder" aria-hidden="true"><span /></div>}>
                  <LandingTubeRackScene reduceMotion={reduceMotion} />
                </Suspense>
              </div>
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
                  <strong>{group}</strong><span>{overview.loading || overview.error ? '—' : stockByGroup[group]} units</span><i aria-hidden="true">·</i>
                </span>
              ))}
            </div>
          ))}
        </motion.div>
      </section>

      <section className="landing-operations" aria-labelledby="landing-operations-title">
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
            {[
              { icon: UsersRound, label: 'Register', detail: 'Record donor eligibility and appointments.', link: '/donors', photo: LOCAL_PHOTOS.donation },
              { icon: FlaskConical, label: 'Screen', detail: 'Record tests before stock is released.', link: '/donations', photo: LOCAL_PHOTOS.stock },
              { icon: Droplets, label: 'Track stock', detail: 'Follow groups, components, and expiry.', link: '/inventory', photo: LOCAL_PHOTOS.stock },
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
                    <img className="photo-image" src={photo.src} width={photo.width} height={photo.height} loading="lazy" decoding="async" alt={photo.alt} />
                  </span>
                  <span className="workflow-timeline-marker"><Icon size={19} strokeWidth={1.7} /></span>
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
                  <strong>{group}</strong><span>{overview.loading || overview.error ? '—' : units} <small>units</small></span>
                </div>
              );
            })}
          </div>
          <div className="coverage-total"><span>UNITS RECORDED</span><strong>{overview.loading || overview.error ? '—' : <AnimatedNumber value={totalUnits} startOnView />}</strong><small>{overview.bloodBanks.length} network centers</small></div>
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
            <span className={`availability-updated ${overview.error ? 'is-error' : ''}`}>
              <span className="availability-status-dot" />
              {overview.loading ? 'Updating records' : overview.error ? 'Could not refresh' : `${useMock ? 'Sample records' : 'Network records'}${lastUpdatedAt ? ` · Updated ${lastUpdatedAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}` : ''}`}
            </span>
            <button className="btn btn-secondary btn-sm availability-refresh" type="button" onClick={triggerRefresh} disabled={overview.loading}>
              <RefreshCw size={14} className={overview.loading ? 'is-spinning' : ''} /> Refresh
            </button>
          </div>
        </motion.div>

        {overview.error ? <ErrorState message={overview.error} onRetry={triggerRefresh} /> : null}
        <motion.div className="availability-grid" variants={staggerContainerVariants}>
          {BLOOD_GROUPS.map((group, index) => {
            const units = stockByGroup[group];
            const maximum = Math.max(...Object.values(stockByGroup), 1);
            const status = overview.loading ? 'Updating' : overview.error ? 'Data unavailable' : units === 0 ? 'Unavailable' : units <= 5 ? 'Critical' : units < 20 ? 'Low stock' : 'Available';
            const statusKey = overview.loading ? 'loading' : overview.error ? 'unavailable' : units === 0 ? 'unavailable' : units <= 5 ? 'critical' : units < 20 ? 'low' : 'available';
            return (
              <motion.button
                type="button"
                key={group}
                {...recordMotionProps(index)}
                initial={reduceMotion || !supportsViewportMotion ? false : { opacity: 0, y: index % 2 === 0 ? 18 : 10, scale: index % 3 === 0 ? 0.97 : 1 }}
                animate={!supportsViewportMotion && !reduceMotion ? { opacity: 1, y: 0, scale: 1 } : undefined}
                whileInView={supportsViewportMotion && !reduceMotion ? { opacity: 1, y: 0, scale: 1 } : undefined}
                className={`availability-card status-${statusKey} ${selectedBloodGroup === group ? 'is-selected' : ''}`}
                variants={reduceMotion ? reducedRevealItemVariants : revealItemVariants}
                whileHover={reduceMotion ? undefined : { y: -3 }}
                whileTap={reduceMotion ? undefined : { scale: 0.985 }}
                aria-expanded={selectedBloodGroup === group}
                aria-label={`${group}: ${overview.loading || overview.error ? 'quantity unknown' : `${units} units`}, ${status}. Select to see centers.`}
                onClick={() => setSelectedBloodGroup((current) => current === group ? null : group)}
              >
                <span className="availability-card-top">
                  <span className="availability-blood-drop"><Droplets size={18} /></span>
                  <span className={`availability-status status-${statusKey}`}><i />{status}</span>
                </span>
                <strong className="availability-group">{group}</strong>
                <span className="availability-units"><b>{overview.loading || overview.error ? '—' : <AnimatedNumber value={units} startOnView />}</b> units</span>
                <span className="availability-progress" aria-hidden="true"><motion.i initial={{ scaleX: 0 }} whileInView={{ scaleX: units / maximum }} viewport={{ once: true }} transition={{ duration: reduceMotion ? 0.01 : 0.65, ease: [0.22, 1, 0.36, 1] }} /></span>
                <span className="availability-card-foot">{selectedBloodGroup === group ? 'Hide center details' : 'View centers'} <ArrowRight size={13} /></span>
              </motion.button>
            );
          })}
        </motion.div>

        <AnimatePresence initial={false}>
          {selectedBloodGroup && (
            <motion.div className="availability-detail" initial={reduceMotion ? { opacity: 1 } : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={reduceMotion ? { opacity: 1 } : { opacity: 0, y: -5 }} transition={{ duration: reduceMotion ? 0.01 : 0.22 }}>
              <div className="availability-detail-heading">
                <div><span className="section-eyebrow">Center availability</span><h3>{selectedBloodGroup} blood group</h3></div>
                <Link to="/inventory" className="feature-card-link">Open inventory <ArrowRight size={14} /></Link>
              </div>
              {overview.loading ? <p className="availability-detail-empty">Refreshing center-level stock records…</p> : overview.error ? <p className="availability-detail-empty">Center availability cannot be shown until the data source is available.</p> : selectedGroupBanks.length ? <div className="availability-center-list">
                {selectedGroupBanks.map(({ bank, units }) => <div key={bank.bank_id} className="availability-center-row"><span className="availability-center-mark"><MapPin size={15} /></span><span><strong>{bank.bank_name}</strong><small>{bank.city}{bank.state ? `, ${bank.state}` : ''}</small></span><b>{units} units</b></div>)}
              </div> : <p className="availability-detail-empty">No bank-level stock records are currently listed for {selectedBloodGroup}.</p>}
              <button type="button" className="btn btn-primary btn-sm" onClick={() => { setReqForm((current) => ({ ...current, blood_group: selectedBloodGroup })); setReqOpen(true); }}>
                <Siren size={14} /> Request {selectedBloodGroup}
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.section>

      <motion.section
        id="how-it-works"
        ref={processRef}
        className="process-section"
        aria-labelledby="process-title"
        initial={supportsViewportMotion && !reduceMotion ? 'hidden' : 'visible'}
        whileInView="visible"
        viewport={{ once: true, amount: 0.16 }}
        variants={staggerContainerVariants}
      >
        <motion.div className="process-heading" variants={reduceMotion ? reducedRevealItemVariants : revealItemVariants}>
          <span className="section-eyebrow"><ChartNoAxesCombined size={15} /> A coordinated workflow</span>
          <h2 id="process-title">What happens behind the scenes?</h2>
          <p>Each step is recorded by the people managing donations, inventory, and hospital requests.</p>
        </motion.div>
        <div className="process-timeline">
          <motion.span className="process-timeline-progress-horizontal" aria-hidden="true" />
          <motion.span className="process-timeline-progress-vertical" aria-hidden="true" style={{ scaleY: reduceMotion ? 1 : processLineProgress }} />
          {[
            { icon: ClipboardList, title: 'Details are submitted', text: 'A donor books a slot or a hospital enters a blood request.', photo: LOCAL_PHOTOS.donation },
            { icon: ShieldCheck, title: 'Eligibility and tests are recorded', text: 'Teams review donor eligibility and enter screening results.', photo: LOCAL_PHOTOS.stock },
            { icon: Droplets, title: 'Stock is recorded', text: 'Available units are organized by blood group, component, and bank.', photo: LOCAL_PHOTOS.stock },
            { icon: Building2, title: 'Requests are coordinated', text: 'Teams review priority, requested group, and listed stock.', photo: LOCAL_PHOTOS.dispatch },
            { icon: CheckCircle2, title: 'Movements are logged', text: 'Issues, transfers, returns, and discards can be tracked in the ledger.', photo: LOCAL_PHOTOS.dispatch },
          ].map((step, index) => {
            const StepIcon = step.icon;
            return (
              <motion.article
                className="process-step"
                key={step.title}
                {...recordMotionProps(index)}
                initial={reduceMotion || !supportsViewportMotion ? false : { opacity: 0, x: index % 2 === 0 ? -18 : 18, y: 8 }}
                animate={!supportsViewportMotion && !reduceMotion ? { opacity: 1, x: 0, y: 0 } : undefined}
                whileInView={supportsViewportMotion && !reduceMotion ? { opacity: 1, x: 0, y: 0 } : undefined}
                variants={reduceMotion ? reducedRevealItemVariants : revealItemVariants}
                whileHover={reduceMotion ? undefined : { y: -4 }}
              >
                <span className="process-step-photo photo-frame">
                  <img className="photo-image" src={step.photo.src} width={step.photo.width} height={step.photo.height} loading="lazy" decoding="async" alt={step.photo.alt} />
                </span>
                <div className="process-step-art"><span className="process-step-number">{String(index + 1).padStart(2, '0')}</span><span className="process-step-icon"><StepIcon size={22} /></span></div>
                <h3>{step.title}</h3>
                <p>{step.text}</p>
              </motion.article>
            );
          })}
        </div>
        <p className="process-note">Velora records the workflow and helps teams coordinate. Stock matching and clinical decisions remain with the responsible care teams.</p>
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
                  <img className="photo-image" src={photo.src} width={photo.width} height={photo.height} loading="lazy" decoding="async" alt={photo.alt} />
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
        aria-label="Velora platform features"
      >
        <BounceCards
          layout="grid"
          className="feature-grid"
          containerWidth="100%"
          cardSize={190}
          animationDelay={0.12}
          animationStagger={0.075}
          bounciness={0.28}
          hoverScale={1.012}
          borderWidth={0}
          shadow={false}
        >
        <article
          className="feature-card"
        >
          <div
            className="kpi-icon"
            style={{ background: 'var(--crimson-soft)', color: 'var(--crimson)' }}
          >
            <UsersRound size={21} strokeWidth={1.6} />
          </div>
          <h3 style={{ margin: '0.25rem 0 0', fontSize: '1.05rem', fontWeight: 700 }}>
            Donor Registry & Appointments
          </h3>
          <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--text-muted)' }}>
            Enforces eligibility checks (age ≥ 18, unique phone/email), hemoglobin tracking,
            and scheduled slots across all Velora blood banks.
          </p>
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
          className="feature-card"
        >
          <div
            className="kpi-icon"
            style={{ background: 'var(--emerald-soft)', color: 'var(--emerald)' }}
          >
            <ShieldCheck size={21} />
          </div>
          <h3 style={{ margin: '0.25rem 0 0', fontSize: '1.05rem', fontWeight: 700 }}>
            Lab Screening & Traceability
          </h3>
          <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--text-muted)' }}>
            Mandatory HIV, Hepatitis, and Malaria test verification before stock release,
            plus end-to-end transaction logs (Issue, Transfer, Return, Discard).
          </p>
          <Link
            to="/donations"
            style={{
              marginTop: 'auto',
              paddingTop: '0.5rem',
              fontSize: '0.84rem',
              fontWeight: 600,
              color: 'var(--emerald)',
            }}
          >
            View Lab Screening →
          </Link>
        </article>
        <article
          className="feature-card"
        >
          <div className="kpi-icon" style={{ background: 'var(--surface-subtle)', color: 'var(--text-muted)' }}><Droplets size={21} strokeWidth={1.6} /></div>
          <h3>Blood inventory tracking</h3>
          <p>Review units by blood group, component, bank and expiry date, with low-stock visibility.</p>
          <Link to="/inventory" className="feature-card-link">Explore inventory <ArrowRight size={15} /></Link>
        </article>
        <article
          className="feature-card"
        >
          <div className="kpi-icon" style={{ background: 'var(--surface-subtle)', color: 'var(--text-muted)' }}><ClipboardList size={21} strokeWidth={1.6} /></div>
          <h3>Hospital requests</h3>
          <p>Track request priority and status alongside the transaction history for each movement.</p>
          <Link to="/requests" className="feature-card-link">Manage requests <ArrowRight size={15} /></Link>
        </article>
        <article
          className="feature-card"
        >
          <div className="kpi-icon" style={{ background: 'var(--amber-soft)', color: 'var(--amber)' }}><Clock3 size={21} strokeWidth={1.6} /></div>
          <h3>Expiry monitoring</h3>
          <p>Check collection and expiry dates while reviewing available batches across banks.</p>
          <Link to="/inventory" className="feature-card-link">Review stock dates <ArrowRight size={15} /></Link>
        </article>
        <article
          className="feature-card"
        >
          <div className="kpi-icon" style={{ background: 'var(--surface-subtle)', color: 'var(--text-muted)' }}><ChartNoAxesCombined size={21} strokeWidth={1.6} /></div>
          <h3>Operational insights</h3>
          <p>See network totals, blood-group levels, screening alerts and recent activity in one view.</p>
          <Link to="/dashboard" className="feature-card-link">View overview <ArrowRight size={15} /></Link>
        </article>
        </BounceCards>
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
            <span className="component-visual-label">{selectedComponent} · 3D model</span>
            <button
              type="button"
              className="component-model-toggle"
              aria-pressed={componentModelPaused}
              onClick={() => setComponentModelPaused((paused) => !paused)}
            >
              {componentModelPaused ? 'Resume rotation' : 'Pause rotation'}
            </button>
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
              <Suspense fallback={<div className="component-model-loading" aria-hidden="true" />}>
                <ComponentModelScene
                  component={selectedComponent}
                  paused={componentModelPaused}
                  reduceMotion={reduceMotion}
                />
              </Suspense>
            </motion.div>
          </AnimatePresence>
          <div className="component-visual-total">
            <strong><AnimatedNumber value={selectedComponentTotal} /></strong>
            <span>units available in this component</span>
          </div>
          <span className="component-visual-caption">Animated blood component · rotate at your pace</span>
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
          <img className="photo-image" src={LOCAL_PHOTOS.donation.src} width={LOCAL_PHOTOS.donation.width} height={LOCAL_PHOTOS.donation.height} loading="lazy" decoding="async" alt={LOCAL_PHOTOS.donation.alt} />
          <div className="donation-photo-caption"><span>DONATION VISIT</span><strong>One record at a time.</strong><small>Keep each handoff visible to the team.</small></div>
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
