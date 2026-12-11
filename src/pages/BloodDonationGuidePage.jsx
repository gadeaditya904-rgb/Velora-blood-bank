import { ArrowLeft, ArrowRight, Check, Clock3, Droplets, ClipboardCheck, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';

const donationSteps = [
  { title: 'Check in and talk with the team', text: 'Share your health history, medicines, recent travel and how you feel today. The screening is private and helps protect both you and the person receiving blood.' },
  { title: 'Complete a quick health screen', text: 'Trained staff check whether it is safe for you to donate that day. Checks may include your pulse, blood pressure, weight and a small haemoglobin test.' },
  { title: 'Donate with sterile equipment', text: 'A trained professional cleans the area and uses a sterile, single-use needle and collection kit. Whole-blood collection itself is usually brief; the full visit takes longer.' },
  { title: 'Rest, have a snack and head home', text: 'Take the recovery time recommended by the donation team, enjoy refreshments, and follow the after-care instructions they give you.' },
];

const beforeTips = [
  'Get a good night’s sleep and have your usual meal; do not arrive fasting.',
  'Drink water before your appointment and bring the identification requested by the blood centre.',
  'Tell staff honestly about medicines, health conditions, recent procedures, travel and any symptoms.',
  'If you feel unwell, contact the blood centre and reschedule instead of donating that day.',
];

const afterTips = [
  'Rest for as long as the donation team recommends and have the refreshments offered.',
  'Drink extra fluids over the next day and avoid strenuous exercise or heavy lifting for the rest of the day.',
  'Keep the dressing on as instructed. If you feel faint, sit or lie down and tell someone nearby.',
  'Contact the donation centre or a healthcare professional if symptoms persist, worsen, or concern you.',
];

export default function BloodDonationGuidePage() {
  return (
    <article className="donation-guide">
      <header className="guide-hero">
        <div className="guide-hero-copy">
          <span className="guide-kicker"><Droplets size={15} /> THE DONOR’S GUIDE</span>
          <h1>Blood donation, explained with care.</h1>
          <p>A practical guide to what happens, how to prepare, what to expect afterwards, and when to check with a donation professional.</p>
          <a className="btn btn-primary" href="#how-it-works">Explore the guide <ArrowRight size={16} /></a>
        </div>
        <div className="guide-hero-art" aria-hidden="true">
          <div className="guide-orbit guide-orbit-one" />
          <div className="guide-orbit guide-orbit-two" />
          <div className="guide-drop"><Droplets size={58} strokeWidth={1.5} /></div>
          <span className="guide-art-label">CARE • SAFETY • COMMUNITY</span>
        </div>
      </header>

      <section className="guide-intro" aria-labelledby="why-donate-title">
        <div><span className="guide-kicker">WHY IT MATTERS</span><h2 id="why-donate-title">One donation can support different kinds of care.</h2></div>
        <p>Blood centres can separate donated blood into components such as red cells, platelets and plasma. Each component may help a patient with a different clinical need. The centre decides how donations are processed and used.</p>
      </section>

      <section id="how-it-works" className="guide-section" aria-labelledby="steps-title">
        <div className="guide-section-heading"><div><span className="guide-kicker">YOUR VISIT</span><h2 id="steps-title">What happens at a donation appointment?</h2></div><span className="guide-heading-icon"><Clock3 size={22} /></span></div>
        <div className="guide-steps">
          {donationSteps.map((step, index) => <article className="guide-step" key={step.title}><span className="guide-step-number">0{index + 1}</span><div><h3>{step.title}</h3><p>{step.text}</p></div></article>)}
        </div>
      </section>

      <section className="guide-eligibility" aria-labelledby="eligibility-title">
        <div className="guide-eligibility-icon"><ShieldCheck size={25} /></div>
        <div><span className="guide-kicker">ELIGIBILITY</span><h2 id="eligibility-title">Screening comes first</h2>
          <p>Eligibility depends on your health on the day and the rules used by your local blood service. India’s eRaktKosh public guidance lists whole-blood donors as generally 18–65 years old, at least 45 kg, and fit and healthy. These are starting points, not a personal clearance: the blood centre’s trained staff make the final decision using current local guidance.</p>
          <p>If you are under 18, feeling unwell, have anaemia, are pregnant or breastfeeding, take medication, or have had a recent procedure or infection, speak to the donation centre before booking. Do not stop prescribed medication to donate.</p>
        </div>
      </section>

      <section className="guide-section" aria-labelledby="prepare-title">
        <div className="guide-section-heading"><div><span className="guide-kicker">BEFORE & AFTER</span><h2 id="prepare-title">Simple steps for a smoother visit</h2></div><span className="guide-heading-icon"><ClipboardCheck size={22} /></span></div>
        <div className="guide-care-grid">
          <CareCard title="Before you donate" items={beforeTips} tone="teal" />
          <CareCard title="After you donate" items={afterTips} tone="red" />
        </div>
      </section>

      <section className="guide-section guide-precautions" aria-labelledby="precautions-title">
        <span className="guide-kicker">WHEN TO PAUSE</span>
        <h2 id="precautions-title">Tell the team if anything has changed.</h2>
        <p>Recent illness, travel, tattoos or piercings, dental or medical procedures, pregnancy, breastfeeding, new medicines, and some health conditions can affect whether or when you can donate. Waiting periods vary. Share the details confidentially with the blood centre and let its staff advise you; a temporary deferral is a safety measure, not a failure.</p>
      </section>

      <section className="guide-faq" aria-labelledby="faq-title">
        <span className="guide-kicker">GOOD TO KNOW</span><h2 id="faq-title">Common questions</h2>
        <details><summary>Is blood donation safe?</summary><p>Donation services screen donors and use sterile, single-use collection equipment. Staff monitor the process and will only collect if they judge it safe for you that day.</p></details>
        <details><summary>How long should I plan for?</summary><p>Plan for registration, confidential questions, health checks, the donation itself and recovery time. The total visit is longer than the collection time; ask your local centre for its estimate.</p></details>
        <details><summary>Can I donate if I have a health condition or take medicine?</summary><p>Some conditions and medicines affect eligibility, while others may not. Tell the donation team exactly what you take and follow its guidance. Do not stop a prescribed treatment to qualify.</p></details>
        <details><summary>Can I choose who receives my donation?</summary><p>Blood centres test, process, store and match components according to clinical need and local procedures. Ask your blood centre how its donation programme works.</p></details>
      </section>

      <aside className="guide-sources" aria-label="Health information sources">
        <strong>Sources and local guidance</strong>
        <p>This page is general education, not a medical assessment. Donor eligibility and waiting periods vary; follow your blood centre’s current instructions.</p>
        <div><a href="https://eraktkosh.mohfw.gov.in/BLDAHIMS/bloodbank/transactions/bbpublicindex.html" target="_blank" rel="noreferrer">eRaktKosh • Government of India <ArrowRight size={14} /></a><a href="https://www.who.int/campaigns/world-blood-donor-day/who-can-give-blood" target="_blank" rel="noreferrer">WHO • Who can give blood <ArrowRight size={14} /></a><a href="https://www.who.int/news-room/questions-and-answers/item/blood-products-why-should-i-donate-blood" target="_blank" rel="noreferrer">WHO • Blood donation questions and answers <ArrowRight size={14} /></a></div>
      </aside>

      <footer className="guide-footer"><Link to="/" className="btn btn-secondary"><ArrowLeft size={16} /> Back to Velora</Link><p>When in doubt, contact a licensed blood centre or healthcare professional.</p></footer>
    </article>
  );
}

function CareCard({ title, items, tone }) {
  return <article className={`guide-care-card ${tone}`}><h3>{title}</h3><ul>{items.map((item) => <li key={item}><Check size={16} aria-hidden="true" /><span>{item}</span></li>)}</ul></article>;
}
