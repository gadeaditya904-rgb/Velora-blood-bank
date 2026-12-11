import { cloneElement, isValidElement, useId, useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Loader2, Pencil, Plus, Search, Trash2 } from 'lucide-react';

function cleanRecordReferences(content) {
  if (typeof content === 'string') return content.replace(/#(?=\s*\d)/g, '');
  if (Array.isArray(content)) {
    return content.map((child, index) => {
      const cleaned = cleanRecordReferences(child);
      return isValidElement(cleaned) && cleaned.key == null
        ? cloneElement(cleaned, { key: `cell-child-${index}` })
        : cleaned;
    });
  }
  if (isValidElement(content) && content.props.children !== undefined) {
    return cloneElement(content, content.props, cleanRecordReferences(content.props.children));
  }
  return content;
}

export default function DataTable({
  title,
  subtitle,
  rows = [],
  columns = [],
  rowKey,
  searchPlaceholder = 'Search records...',
  onAdd,
  addLabel = 'Add New',
  onEdit,
  onDelete,
  extraFilter,
  loading = false,
  emptyTitle = 'No records found',
  emptyDescription = 'Try clearing your search filter or add a new record.',
}) {
  const [query, setQuery] = useState('');
  const reduceMotion = useReducedMotion();
  const searchId = useId();
  const captionId = useId();

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((row) =>
      columns.some((col) => {
        const val = col.searchValue ? col.searchValue(row) : row[col.key];
        return String(val ?? '').toLowerCase().includes(q);
      })
    );
  }, [rows, columns, query]);

  return (
    <div className="card data-table-card">
      <div className="table-toolbar">
        <div>
          <h2 id={captionId} style={{ margin: 0, fontSize: '1.05rem', fontWeight: 700 }}>
            {title}
          </h2>
          {subtitle && (
            <p style={{ margin: '0.15rem 0 0', fontSize: '0.8rem', color: 'var(--text-soft)' }}>
              {subtitle}
            </p>
          )}
        </div>

        <div className="table-toolbar-controls">
          {extraFilter}
          <div role="search" className="search-box">
            <label htmlFor={searchId} className="visually-hidden">
              {searchPlaceholder}
            </label>
            <Search size={16} aria-hidden="true" />
            <input
              id={searchId}
              type="search"
              className="search-input"
              placeholder={searchPlaceholder}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          {onAdd && (
            <button type="button" className="btn btn-primary btn-sm" onClick={onAdd}>
              <Plus size={15} aria-hidden="true" />
              {addLabel}
            </button>
          )}
        </div>
      </div>

      <div className="table-summary-strip" aria-label={`${title} summary`}>
        <div className="table-summary-stat">
          <span>Records</span>
          <strong>{loading ? '—' : rows.length}</strong>
          <small>In this register</small>
        </div>
        <div className="table-summary-stat">
          <span>Visible results</span>
          <strong>{loading ? '—' : filtered.length}</strong>
          <small>{query.trim() ? 'Match the current search' : 'All records shown'}</small>
        </div>
        <div className="table-summary-stat">
          <span>Fields tracked</span>
          <strong>{columns.length}</strong>
          <small>In this table view</small>
        </div>
      </div>

      <div
        className="table-scroll"
        tabIndex={0}
        role="region"
        aria-labelledby={captionId}
      >
        <table className="data-table">
          <caption className="visually-hidden">{title}</caption>
          <thead>
            <tr>
              {columns.map((col) => (
                <th key={col.key} scope="col">
                  {col.label}
                </th>
              ))}
              {(onEdit || onDelete) && (
                <th scope="col" style={{ textAlign: 'right' }}>
                  Actions
                </th>
              )}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td
                  colSpan={columns.length + (onEdit || onDelete ? 1 : 0)}
                  style={{ textAlign: 'center', padding: '2.25rem', color: 'var(--text-soft)' }}
                >
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}>
                    <Loader2 size={18} className="spin" aria-hidden="true" />
                    Loading records...
                  </span>
                </td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td
                  colSpan={columns.length + (onEdit || onDelete ? 1 : 0)}
                  style={{ textAlign: 'center', padding: '2.25rem', color: 'var(--text-soft)' }}
                >
                  <div className="table-empty-state">
                    <span className="table-empty-icon"><Search size={18} aria-hidden="true" /></span>
                    <strong>{emptyTitle}</strong>
                    <span>{emptyDescription}</span>
                  </div>
                </td>
              </tr>
            ) : (
              <AnimatePresence>
              {filtered.map((row, index) => (
                <motion.tr
                  className="data-table-row"
                  key={row[rowKey] ?? row.id ?? `row-${index}`}
                  layout={!reduceMotion}
                  initial={reduceMotion ? false : { opacity: 0, y: 7 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -4 }}
                  transition={{
                    layout: { duration: reduceMotion ? 0.01 : 0.24, ease: [0.22, 1, 0.36, 1] },
                    opacity: { duration: reduceMotion ? 0.01 : 0.22, delay: reduceMotion ? 0 : Math.min(index, 8) * 0.025 },
                    y: { duration: reduceMotion ? 0.01 : 0.28, delay: reduceMotion ? 0 : Math.min(index, 8) * 0.025, ease: [0.22, 1, 0.36, 1] },
                  }}
                >
                  {columns.map((col) => (
                    <td key={col.key} data-label={col.label}>
                      {cleanRecordReferences(col.render ? col.render(row) : row[col.key] ?? '—')}
                    </td>
                  ))}
                  {(onEdit || onDelete) && (
                    <td className="data-table-actions" data-label="Actions">
                      <div className="row-actions" style={{ justifyContent: 'flex-end' }}>
                        {onEdit && (
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => onEdit(row)}
                            aria-label={`Edit ${title} record ${row[rowKey] ?? row.id ?? index + 1}`}
                            title="Edit"
                          >
                            <Pencil size={13} aria-hidden="true" />
                          </button>
                        )}
                        {onDelete && (
                          <button
                            type="button"
                            className="btn btn-danger-soft btn-sm"
                            onClick={() => onDelete(row)}
                            aria-label={`Delete ${title} record ${row[rowKey] ?? row.id ?? index + 1}`}
                            title="Delete"
                          >
                            <Trash2 size={13} aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    </td>
                  )}
                </motion.tr>
              ))}
              </AnimatePresence>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
