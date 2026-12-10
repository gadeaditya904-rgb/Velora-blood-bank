export default function BloodBadge({ group }) {
  return <span className="blood-badge">{group || '—'}</span>;
}
