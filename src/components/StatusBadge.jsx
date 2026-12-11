export default function StatusBadge({ value }) {
  const normalized = String(value || '').toLowerCase();

  let variant = 'status-neutral';
  if (
    ['done', 'completed', 'negative', 'scheduled', 'available', 'low'].includes(normalized)
  ) {
    variant =
      normalized === 'scheduled' || normalized === 'low' ? 'status-info' : 'status-success';
  } else if (['pending', 'expiring soon'].includes(normalized)) {
    variant = 'status-warning';
  } else if (normalized === 'critical') {
    variant = 'status-critical';
  } else if (
    ['high', 'positive', 'cancelled', 'discard', 'expired'].includes(normalized)
  ) {
    variant = 'status-danger';
  } else if (['donation', 'issue', 'transfer', 'return'].includes(normalized)) {
    variant = 'status-info';
  }

  return (
    <span className={`status-badge ${variant}`}>
      {normalized === 'critical' && <span className="critical-status-dot" aria-hidden="true" />}
      {value || '—'}
    </span>
  );
}
