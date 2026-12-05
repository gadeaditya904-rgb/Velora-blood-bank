import { useMemo, useState } from 'react';
import { Pencil, Plus, Search, Trash2 } from 'lucide-react';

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
}) {
  const [query, setQuery] = useState('');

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
    <div className="card">
      <div className="table-toolbar">
        <div>
          <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 700 }}>{title}</h3>
          {subtitle && (
            <p style={{ margin: '0.15rem 0 0', fontSize: '0.8rem', color: 'var(--text-soft)' }}>
              {subtitle}
            </p>
          )}
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem', alignItems: 'center' }}>
          {extraFilter}
          <div className="search-box">
            <Search size={16} />
            <input
              type="text"
              className="search-input"
              placeholder={searchPlaceholder}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          {onAdd && (
            <button type="button" className="btn btn-primary btn-sm" onClick={onAdd}>
              <Plus size={15} />
              {addLabel}
            </button>
          )}
        </div>
      </div>

      <div className="table-scroll">
        <table className="data-table">
          <thead>
            <tr>
              {columns.map((col) => (
                <th key={col.key}>{col.label}</th>
              ))}
              {(onEdit || onDelete) && <th style={{ textAlign: 'right' }}>Actions</th>}
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td
                  colSpan={columns.length + (onEdit || onDelete ? 1 : 0)}
                  style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-soft)' }}
                >
                  No matching records found.
                </td>
              </tr>
            ) : (
              filtered.map((row) => (
                <tr key={row[rowKey]}>
                  {columns.map((col) => (
                    <td key={col.key}>
                      {col.render ? col.render(row) : row[col.key] ?? '—'}
                    </td>
                  ))}
                  {(onEdit || onDelete) && (
                    <td>
                      <div className="row-actions" style={{ justifyContent: 'flex-end' }}>
                        {onEdit && (
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => onEdit(row)}
                            title="Edit"
                          >
                            <Pencil size={13} />
                          </button>
                        )}
                        {onDelete && (
                          <button
                            type="button"
                            className="btn btn-danger-soft btn-sm"
                            onClick={() => onDelete(row)}
                            title="Delete"
                          >
                            <Trash2 size={13} />
                          </button>
                        )}
                      </div>
                    </td>
                  )}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
