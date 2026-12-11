import { useEffect, useId, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  ArrowRight,
  Building2,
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
} from 'lucide-react';
import { APPOINTMENT_PURPOSES, BLOOD_GROUPS, COMPONENT_TYPES } from '../config/constants';
import { useVelora } from '../context/VeloraContext';
import { bloodBankApi } from '../api/services/bloodBankApi';
import Modal from '../components/Modal';
import BloodBadge from '../components/BloodBadge';
import AnimatedNumber from '../components/AnimatedNumber';
import FadeImage from '../components/FadeImage';
import { EmptyState, ErrorState, LoadingState } from '../components/StateFeedback';
import {
  reducedRevealItemVariants,
  staggerContainerVariants,
  revealItemVariants,
} from '../lib/motion';

export default function LandingPage() {
  const { isAuthenticated, overview, addToast, triggerRefresh } = useVelora();
  const reduceMotion = useReducedMotion();
  const supportsViewportMotion = typeof IntersectionObserver !== 'undefined';
  const formPrefix = useId();
  const [apptOpen, setApptOpen] = useState(false);
  const [reqOpen, setReqOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [bankSearch, setBankSearch] = useState('');
  const [selectedComponent, setSelectedComponent] = useState(COMPONENT_TYPES[0]);
  const [componentModelPaused, setComponentModelPaused] = useState(false);
  const [mobileWelcomeOpen, setMobileWelcomeOpen] = useState(false);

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

  const filteredBanks = useMemo(() => {
    const query = bankSearch.trim().toLowerCase();
    if (!query) return overview.bloodBanks;
    return overview.bloodBanks.filter((bank) =>
      [bank.bank_name, bank.address, bank.city, bank.state]
        .some((value) => String(value || '').toLowerCase().includes(query))
    );
  }, [overview.bloodBanks, bankSearch]);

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
    <div className="landing-page">
      {/* Hero Section */}
      <section className="hero-section">
        <div className="hero-medical-floats" aria-hidden="true">
          <span className="hero-float-cross">+</span>
          <span className="hero-float-ring" />
        </div>
        <div className="hero-grid">
          <motion.div
            className="landing-hero-copy"
            variants={reduceMotion ? reducedRevealItemVariants : staggerContainerVariants}
            initial="hidden"
            animate="visible"
          >
            <motion.div variants={reduceMotion ? reducedRevealItemVariants : revealItemVariants} className="hero-eyebrow">
              <Zap size={14} aria-hidden="true" />
              Velora HealthTech · Blood Logistics & Donor Network
            </motion.div>
            <motion.h1 className="hero-title" variants={reduceMotion ? reducedRevealItemVariants : revealItemVariants}>
              Every unit tracked. Every request answered.
            </motion.h1>
            <motion.p className="hero-desc" variants={reduceMotion ? reducedRevealItemVariants : revealItemVariants}>
              A trusted network connecting donors, blood banks, and hospitals to help patients get the blood they need.
            </motion.p>
            <motion.div className="hero-actions" variants={reduceMotion ? reducedRevealItemVariants : revealItemVariants}>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => setApptOpen(true)}
              >
                <CalendarPlus size={17} />
                Book Donation Slot
              </button>
              <button
                type="button"
                className="btn"
                style={{
                  background: 'rgba(255,255,255,0.12)',
                  color: '#fff',
                  borderColor: 'rgba(255,255,255,0.22)',
                }}
                onClick={() => setReqOpen(true)}
              >
                <Siren size={17} />
                Request Blood Unit
              </button>
              {isAuthenticated ? (
                <Link
                  to="/dashboard"
                  className="btn"
                  style={{ background: '#fff', color: '#0f172a' }}
                >
                  Open My Dashboard
                  <ArrowRight size={16} aria-hidden="true" />
                </Link>
              ) : (
                <Link
                  to="/login"
                  className="btn btn-shine"
                  style={{ background: '#fff', color: '#0f172a' }}
                >
                  <LogIn size={16} aria-hidden="true" />
                  Login to Dashboard
                </Link>
              )}
              <Link to="/learn-more" className="btn hero-learn-more-btn">
                Learn how donation works
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </motion.div>

            <motion.div
              className="landing-hero-stats"
              variants={reduceMotion ? reducedRevealItemVariants : revealItemVariants}
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: '1.5rem',
                marginTop: '1.75rem',
                paddingTop: '1.25rem',
                borderTop: '1px solid rgba(255,255,255,0.12)',
                fontSize: '0.86rem',
                color: '#cbd5e1',
              }}
            >
              <div>
                <strong style={{ color: '#fff', fontSize: '1.2rem', display: 'block' }}>
                  <AnimatedNumber value={totalUnits} startOnView />
                </strong>
                Available Units
              </div>
              <div>
                <strong style={{ color: '#fff', fontSize: '1.2rem', display: 'block' }}>
                  <AnimatedNumber value={overview.bloodBanks.length} startOnView />
                </strong>
                Blood Banks
              </div>
              <div>
                <strong style={{ color: '#fff', fontSize: '1.2rem', display: 'block' }}>
                  <AnimatedNumber value={overview.hospitals.length} startOnView />
                </strong>
                Partner Hospitals
              </div>
              <div>
                <strong style={{ color: '#fff', fontSize: '1.2rem', display: 'block' }}>
                  <AnimatedNumber value={pendingRequests} startOnView />
                </strong>
                Pending Requests
              </div>
            </motion.div>
          </motion.div>

          {/* Live Blood Group Availability Panel */}
          <motion.div
            className="hero-panel landing-hero-visual"
            initial={reduceMotion ? { opacity: 1 } : { opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: reduceMotion ? 0.01 : 0.55, delay: reduceMotion ? 0 : 0.2, ease: [0.22, 1, 0.36, 1] }}
          >
            <figure className="hero-donation-photo">
              <FadeImage
                src="/blood-donation.jpg"
                alt="A donor giving blood in a clinical setting"
                loading="eager"
                fetchPriority="high"
              />
              <svg className="hero-drop-illustration" viewBox="0 0 100 120" aria-hidden="true" focusable="false">
                <defs>
                  <linearGradient id="velora-drop-body" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0" stopColor="#f15a4a" />
                    <stop offset=".48" stopColor="#c62828" />
                    <stop offset="1" stopColor="#8f1525" />
                  </linearGradient>
                  <radialGradient id="velora-drop-gloss" cx=".28" cy=".22" r=".75">
                    <stop offset="0" stopColor="#fff" stopOpacity=".85" />
                    <stop offset="1" stopColor="#fff" stopOpacity="0" />
                  </radialGradient>
                </defs>
                <path d="M50 5C42 21 17 46 17 71a33 33 0 0 0 66 0C83 46 58 21 50 5Z" fill="url(#velora-drop-body)" />
                <path d="M50 5C42 21 17 46 17 71a33 33 0 0 0 66 0C83 46 58 21 50 5Z" fill="url(#velora-drop-gloss)" />
                <path d="M34 65c2-10 8-19 14-26" fill="none" stroke="#fff" strokeLinecap="round" strokeOpacity=".72" strokeWidth="5" />
                <ellipse cx="39" cy="89" rx="8" ry="3" fill="#7f1525" fillOpacity=".25" />
              </svg>
              <figcaption>
                <span>Every donation can help save a life</span>
              </figcaption>
            </figure>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: '0.9rem',
              }}
            >
              <span style={{ fontWeight: 700, fontSize: '0.95rem' }}>
                Live Network Blood Stock
              </span>
              <span className="mono" style={{ fontSize: '0.72rem', color: '#8bd6cc' }}>
                LIVE AVAILABILITY
              </span>
            </div>
            <motion.div
              className="blood-grid-8 landing-stock-grid"
              variants={staggerContainerVariants}
              initial="hidden"
              animate="visible"
            >
              {BLOOD_GROUPS.map((group) => {
                const units = stockByGroup[group];
                const fillPct = Math.min(100, Math.round((units / Math.max(totalUnits, 1)) * 320));
                return (
                  <motion.div key={group} className="blood-tile" variants={reduceMotion ? reducedRevealItemVariants : revealItemVariants}>
                    <div className="blood-tile-group">{group}</div>
                    <div className="blood-tile-units">{units}</div>
                    <div className="blood-tile-label">units ready</div>
                    <div className="blood-tile-meter" aria-hidden="true">
                      <motion.span
                        initial={{ scaleX: 0 }}
                        animate={{ scaleX: fillPct / 100 }}
                        transition={{ duration: reduceMotion ? 0.01 : 0.65, delay: reduceMotion ? 0 : 0.18, ease: [0.22, 1, 0.36, 1] }}
                      />
                    </div>
                  </motion.div>
                );
              })}
            </motion.div>
            <div
              style={{
                marginTop: '0.95rem',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                fontSize: '0.78rem',
                color: '#cbd5e1',
              }}
            >
              <span>Whole Blood · Plasma · Platelets</span>
              <Link to="/inventory" style={{ color: '#8bd6cc', fontWeight: 600 }}>
                Inspect Stock →
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Animated Clinical Workflow Strip */}
      <motion.section
        id="how-it-works"
        className="workflow-strip"
        aria-label="Blood Bank Workflow"
        variants={reduceMotion ? reducedRevealItemVariants : staggerContainerVariants}
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, amount: 0.2 }}
      >
        <motion.div className="workflow-step" variants={reduceMotion ? reducedRevealItemVariants : revealItemVariants}>
          <span className="workflow-badge mono">01</span>
          <div>
            <strong>Donor Intake &amp; Slot Booking</strong>
            <p>Eligibility checks (age ≥ 18) &amp; real-time appointment scheduling.</p>
          </div>
        </motion.div>
        <div className="workflow-connector" aria-hidden="true" />
        <motion.div className="workflow-step" variants={reduceMotion ? reducedRevealItemVariants : revealItemVariants}>
          <span className="workflow-badge mono">02</span>
          <div>
            <strong>Lab Safety Screening</strong>
            <p>HIV, Hepatitis &amp; Malaria clearance before units enter active stock.</p>
          </div>
        </motion.div>
        <div className="workflow-connector" aria-hidden="true" />
        <motion.div className="workflow-step" variants={reduceMotion ? reducedRevealItemVariants : revealItemVariants}>
          <span className="workflow-badge mono">03</span>
          <div>
            <strong>Store Components</strong>
            <p>Track blood groups, component batches, availability and expiry dates.</p>
          </div>
        </motion.div>
        <div className="workflow-connector" aria-hidden="true" />
        <motion.div className="workflow-step" variants={reduceMotion ? reducedRevealItemVariants : revealItemVariants}>
          <span className="workflow-badge mono">04</span>
          <div>
            <strong>Coordinate Fulfillment</strong>
            <p>Review hospital requests and record each stock movement.</p>
          </div>
        </motion.div>
      </motion.section>

      {/* Core Platform Pillars */}
      <motion.section
        id="features"
        className="feature-grid"
        aria-label="Velora platform features"
        variants={staggerContainerVariants}
        initial={supportsViewportMotion ? 'hidden' : 'visible'}
        animate={supportsViewportMotion ? undefined : 'visible'}
        whileInView={supportsViewportMotion ? 'visible' : undefined}
        viewport={supportsViewportMotion ? { once: true, amount: 0.15 } : undefined}
      >
        <motion.div
          className="feature-card"
          variants={reduceMotion ? reducedRevealItemVariants : revealItemVariants}
          whileHover={reduceMotion ? undefined : { y: -2 }}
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
        </motion.div>

        <motion.div
          className="feature-card"
          variants={reduceMotion ? reducedRevealItemVariants : revealItemVariants}
          whileHover={reduceMotion ? undefined : { y: -2 }}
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
        </motion.div>
        <motion.div
          className="feature-card"
          variants={reduceMotion ? reducedRevealItemVariants : revealItemVariants}
          whileHover={reduceMotion ? undefined : { y: -2 }}
        >
          <div className="kpi-icon" style={{ background: 'var(--surface-subtle)', color: 'var(--text-muted)' }}><Droplets size={21} strokeWidth={1.6} /></div>
          <h3>Blood inventory tracking</h3>
          <p>Review units by blood group, component, bank and expiry date, with low-stock visibility.</p>
          <Link to="/inventory" className="feature-card-link">Explore inventory <ArrowRight size={15} /></Link>
        </motion.div>
        <motion.div
          className="feature-card"
          variants={reduceMotion ? reducedRevealItemVariants : revealItemVariants}
          whileHover={reduceMotion ? undefined : { y: -2 }}
        >
          <div className="kpi-icon" style={{ background: 'var(--surface-subtle)', color: 'var(--text-muted)' }}><ClipboardList size={21} strokeWidth={1.6} /></div>
          <h3>Hospital requests</h3>
          <p>Track request priority and status alongside the transaction history for each movement.</p>
          <Link to="/requests" className="feature-card-link">Manage requests <ArrowRight size={15} /></Link>
        </motion.div>
        <motion.div
          className="feature-card"
          variants={reduceMotion ? reducedRevealItemVariants : revealItemVariants}
          whileHover={reduceMotion ? undefined : { y: -2 }}
        >
          <div className="kpi-icon" style={{ background: 'var(--amber-soft)', color: 'var(--amber)' }}><Clock3 size={21} strokeWidth={1.6} /></div>
          <h3>Expiry monitoring</h3>
          <p>Check collection and expiry dates while reviewing available batches across banks.</p>
          <Link to="/inventory" className="feature-card-link">Review stock dates <ArrowRight size={15} /></Link>
        </motion.div>
        <motion.div
          className="feature-card"
          variants={reduceMotion ? reducedRevealItemVariants : revealItemVariants}
          whileHover={reduceMotion ? undefined : { y: -2 }}
        >
          <div className="kpi-icon" style={{ background: 'var(--surface-subtle)', color: 'var(--text-muted)' }}><ChartNoAxesCombined size={21} strokeWidth={1.6} /></div>
          <h3>Operational insights</h3>
          <p>See network totals, blood-group levels, screening alerts and recent activity in one view.</p>
          <Link to="/dashboard" className="feature-card-link">View overview <ArrowRight size={15} /></Link>
        </motion.div>
      </motion.section>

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
            {BLOOD_GROUPS.map((group) => {
              const units = selectedComponentLevels[group];
              const fill = Math.round((units / componentScale) * 100);
              return (
                <div className="component-group-row" key={group}>
                  <BloodBadge group={group} />
                  <div className="component-group-track" aria-hidden="true">
                    <motion.span
                      initial={{ scaleX: 0 }}
                      animate={{ scaleX: fill / 100 }}
                      transition={{ duration: reduceMotion ? 0.01 : 0.45, delay: reduceMotion ? 0 : 0.04, ease: [0.22, 1, 0.36, 1] }}
                    />
                  </div>
                  <strong className="component-group-units">{units} <span>units</span></strong>
                </div>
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
              role="img"
              aria-label={`Animated 3D illustration for ${selectedComponent}`}
            >
            <div className={`component-model-scene component-model-${selectedComponent.toLowerCase().replaceAll(' ', '-')} ${componentModelPaused ? 'paused' : ''}`}>
            {selectedComponent === 'Whole Blood' && (
              <div className="component-model-red-cell"><span /></div>
            )}
            {selectedComponent === 'Plasma' && (
              <div className="component-model-plasma"><span /></div>
            )}
            {selectedComponent === 'Platelets' && (
              <div className="component-model-platelets">
                <span /><span /><span /><span /><span /><span />
              </div>
            )}
            </div>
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
        <div className="donation-spotlight-copy">
          <span className="donation-spotlight-eyebrow"><Droplets size={15} /> A little time can save a life</span>
          <h2 id="donation-spotlight-title">Be someone’s reason to hope.</h2>
          <p>Book a donation appointment or submit a blood request. Velora helps connect donors, hospitals, and blood banks.</p>
          <div className="donation-spotlight-actions">
            <button type="button" className="btn btn-primary" onClick={() => setApptOpen(true)}>
              <CalendarPlus size={16} /> Book an Appointment
            </button>
            <button type="button" className="btn btn-secondary" onClick={() => setReqOpen(true)}>
              Request Blood <ArrowRight size={16} />
            </button>
          </div>
        </div>
        <div className="donation-spotlight-visual">
          <FadeImage src="/blood-donation.jpg" alt="A blood donation helping someone in need" loading="lazy" />
          <div className="donation-spotlight-caption"><span className="spotlight-dot" /> Every donation makes a difference</div>
        </div>
      </section>

      <section className="home-faq" aria-labelledby="home-faq-title">
        <div className="home-faq-intro">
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
        </div>
        <div className="home-faq-list">
          <details className="home-faq-item">
            <summary>How do I book a donation appointment?</summary>
            <p>
              Choose “Book Donation Slot” to submit a date, time, donor, and blood bank. Your
              appointment is recorded for the team to review.
            </p>
          </details>
          <details className="home-faq-item">
            <summary>What information is included in a blood request?</summary>
            <p>
              Requests include the hospital and recipient, needed blood group, request date, and
              priority. Staff can follow the request status in the Requests &amp; Ledger workspace.
            </p>
          </details>
          <details className="home-faq-item">
            <summary>How is available stock organized?</summary>
            <p>
              Stock is grouped by blood group and component, including Whole Blood, Plasma, and
              Platelets. The inventory view provides bank-level records.
            </p>
          </details>
        </div>
      </section>

      {/* Active Network Snapshot */}
      <section className="two-col network-snapshot">
        <div className="card network-card network-card-banks">
          <div className="card-header network-card-header">
            <div className="network-card-heading">
              <Droplets size={18} style={{ color: 'var(--crimson)' }} />
              <div>
                <h3>Certified Blood Banks</h3>
                <p>Verified partner locations near you</p>
              </div>
            </div>
            <div className="public-bank-actions">
              <label className="public-bank-search-wrap">
                <Search size={15} aria-hidden="true" />
                <input
                  className="public-bank-search"
                  type="search"
                  value={bankSearch}
                  onChange={(event) => setBankSearch(event.target.value)}
                  placeholder="Search city or bank"
                  aria-label="Search blood banks by name, city, or address"
                />
              </label>
              <Link to="/inventory" className="btn btn-secondary btn-sm">
                View All ({overview.bloodBanks.length})
              </Link>
            </div>
          </div>
          <div className="card-body network-card-body">
            {overview.loading ? (
              <LoadingState label="Loading blood banks..." />
            ) : overview.error ? (
              <ErrorState message={overview.error} onRetry={triggerRefresh} />
            ) : overview.bloodBanks.length === 0 ? (
              <EmptyState
                title="No blood banks registered"
                description="Connect a live backend or add blood banks from the Banks & Stock page."
              />
            ) : filteredBanks.length === 0 ? (
              <EmptyState
                title="No matching blood banks"
                description={`No banks match: ${bankSearch}. Try another city or bank name.`}
              />
            ) : (
              filteredBanks.slice(0, 5).map((bank, index) => (
                <div
                  key={bank.bank_id}
                  className="network-list-item bank-list-item"
                  style={{ '--item-index': index }}
                >
                  <span className="network-item-mark" aria-hidden="true"><Droplets size={16} /></span>
                  <div className="network-item-copy">
                    <div className="network-item-title">{bank.bank_name}</div>
                    <div className="network-item-detail">
                      {bank.address}, {bank.city}, {bank.state}
                    </div>
                  </div>
                  <a className="public-bank-phone" href={`tel:${bank.phone}`} aria-label={`Call ${bank.bank_name}`}>
                    {bank.phone}
                  </a>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="card network-card network-card-requests">
          <div className="card-header network-card-header">
            <div className="network-card-heading">
              <Building2 size={18} style={{ color: 'var(--sky)' }} />
              <div>
                <h3>Recent Blood Requests</h3>
                <p>Latest activity across the network</p>
              </div>
            </div>
            <Link to="/requests" className="btn btn-secondary btn-sm">
              Manage Queue
            </Link>
          </div>
          <div className="card-body network-card-body">
            {overview.loading ? (
              <LoadingState label="Loading blood requests..." />
            ) : overview.error ? (
              <ErrorState message={overview.error} onRetry={triggerRefresh} />
            ) : overview.requests.length === 0 ? (
              <EmptyState
                title="No blood requests queued"
                description="Submit a new blood request above or manage the queue on the Requests page."
              />
            ) : (
              overview.requests.slice(0, 5).map((req, index) => (
                <div
                  key={req.request_id}
                  className="network-list-item request-list-item"
                  style={{ '--item-index': index }}
                >
                  <div className="request-list-main">
                    <BloodBadge group={req.blood_group} />
                    <div className="network-item-copy">
                      <div className="network-item-title">
                        Request {req.request_id} · Hospital {req.hospital_id}
                      </div>
                      <div className="network-item-detail">
                        Recipient {req.recipient_id} · {req.request_date}
                      </div>
                    </div>
                  </div>
                  <span
                    className={`status-badge ${
                      req.request_status === 'Done' ? 'status-success' : 'status-warning'
                    }`}
                  >
                    <CheckCircle2 size={12} aria-hidden="true" />
                    {req.priority} · {req.request_status}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </section>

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
