export default function BrandMark({ className = '', title = 'Velora' }) {
  return (
    <svg className={className} width="40" height="40" viewBox="0 0 40 40" role="img" aria-label={title} fill="none">
      <path d="M8 9.5 19.9 31 32 9.5" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M28.4 16.2c-2.2 3.4-4.7 5.7-4.7 8.3a4.7 4.7 0 0 0 9.4 0c0-2.6-2.5-4.9-4.7-8.3Z" fill="var(--paper)" stroke="var(--accent)" strokeWidth="1.5" />
    </svg>
  );
}
