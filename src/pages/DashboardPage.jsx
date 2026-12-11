import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import {
  AlertTriangle,
  CalendarPlus,
  ChevronRight,
  ClipboardList,
  Database,
  Download,
  Droplets,
  FlaskConical,
  UsersRound,
  RefreshCw,
  Siren,
} from 'lucide-react';
import { BLOOD_GROUPS } from '../config/constants';
import { bloodBankApi } from '../api/services/bloodBankApi';
import { useVelora } from '../context/VeloraContext';
import AnimatedNumber from '../components/AnimatedNumber';
import BloodBadge from '../components/BloodBadge';
import StatusBadge from '../components/StatusBadge';
import { EmptyState, ErrorState, LoadingState } from '../components/StateFeedback';
import { PREMIUM_EASE } from '../lib/motion';

const DashboardBloodCellsScene = lazy(() => import('../components/3d/DashboardBloodCellsScene'));

export default function DashboardPage() {
  const { overview, refreshTick, triggerRefresh, addToast, user } = useVelora();
  const reduceMotion = useReducedMotion();
  const [transactions, setTransactions] = useState([]);
  const [txError, setTxError] = useState(null);
  const [lowStockThreshold, setLowStockThreshold] = useState(20);
  const [showLowStockOnly, setShowLowStockOnly] = useState(false);
  const greeting = new Date().getHours() < 12 ? 'Good morning' : new Date().getHours() < 18 ? 'Good afternoon' : 'Good evening';
  const dashboardDate = new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });


  useEffect(() => {
    let active = true;
    setTxError(null);
    bloodBankApi.transactions
      .getAll()
      .then((rows) => {
        if (active) setTransactions(Array.isArray(rows) ? rows : []);
      })
      .catch((err) => {
        if (active) {
          setTransactions([]);
          setTxError(err.message);
        }
      });
    return () => {
      active = false;
    };
  }, [refreshTick]);

  const totalUnits = useMemo(
    () => overview.bloodStock.reduce((s, r) => s + Number(r.units_available || 0), 0),
    [overview.bloodStock]
  );

  const highPending = useMemo(
    () =>
      overview.requests.filter(
        (r) => r.priority === 'High' && r.request_status === 'Pending'
      ),
    [overview.requests]
  );

  const positiveTests = useMemo(
    () =>
      overview.bloodTests.filter(
        (t) =>
          t.HIV_result === 'Positive' ||
          t.Hepatitis_result === 'Positive' ||
          t.malaria_result === 'Positive'
      ),
    [overview.bloodTests]
  );

  const componentTotals = useMemo(() => {
    const totals = { 'Whole Blood': 0, Plasma: 0, Platelets: 0 };
    for (const s of overview.bloodStock) {
      const key = s.component_type || 'Whole Blood';
      totals[key] = (totals[key] || 0) + Number(s.units_available || 0);
    }
    return totals;
  }, [overview.bloodStock]);

  const stockLevels = useMemo(() => BLOOD_GROUPS.map((bloodGroup) => ({
    bloodGroup,
    units: overview.bloodStock.filter((item) => item.blood_group === bloodGroup)
      .reduce((sum, item) => sum + Number(item.units_available || 0), 0),
  })), [overview.bloodStock]);
  const lowStockCount = overview.bloodStock.length
    ? stockLevels.filter(({ units }) => units <= lowStockThreshold).length : 0;
  const visibleStockLevels = showLowStockOnly
    ? stockLevels.filter(({ units }) => units <= lowStockThreshold) : stockLevels;

  function exportStockCsv() {
    const columns = ['stock_id', 'bank_id', 'blood_group', 'component_type', 'units_available', 'collection_date', 'expiry_date'];
    const quote = (value) => `"${String(value ?? '').replace(/"/g, '""')}"`;
    const csv = [columns.map(quote).join(','), ...overview.bloodStock.map((row) => columns.map((key) => quote(row[key])).join(','))].join('\r\n');
    const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `velora-blood-stock-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    addToast(`Exported ${overview.bloodStock.length} stock records to CSV.`, 'success');
  }



  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">{greeting}, {user?.name?.split(' ')[0] || 'there'}</h1>
          <p className="page-subtitle">
            Here is your blood network overview for {dashboardDate}.
          </p>
        </div>
        <Suspense fallback={<div className="dashboard-cells-loading" aria-hidden="true" />}>
          <DashboardBloodCellsScene reduceMotion={reduceMotion} />
        </Suspense>
        <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={triggerRefresh}
            disabled={overview.loading}
            title="Refresh dashboard data"
          >
            <RefreshCw className={overview.loading ? 'refresh-icon is-refreshing' : 'refresh-icon'} size={16} aria-hidden="true" />
            Refresh
          </button>
          <Link to="/requests" className="btn btn-secondary">
            Manage Requests
          </Link>
          <Link to="/api-config" className="btn btn-primary">
            <Database size={16} />
            API Endpoints
          </Link>
        </div>
      </div>

      {/* API Error Banner */}
      {(overview.error || txError) && (
        <ErrorState message={overview.error || txError} onRetry={triggerRefresh} />
      )}

      {/* KPI Row */}
      {overview.loading ? (
        <LoadingState label="Loading operations dashboard..." />
      ) : (
        <>
          <div className="kpi-grid">
        <div className="kpi-card">
          <div>
            <div className="kpi-label">Total Units Available</div>
            <div className="kpi-value"><AnimatedNumber value={totalUnits} /></div>
            <div className="kpi-note">Across <AnimatedNumber value={overview.bloodBanks.length} /> blood banks</div>
          </div>
          <div className="kpi-icon" style={{ background: 'var(--crimson-soft)', color: 'var(--crimson)' }}>
            <Droplets size={20} />
          </div>
        </div>

        <div className="kpi-card">
          <div>
            <div className="kpi-label">Registered Donors</div>
            <div className="kpi-value"><AnimatedNumber value={overview.donors.length} /></div>
            <div className="kpi-note">Verified age ≥ 18 records</div>
          </div>
          <div className="kpi-icon" style={{ background: 'var(--emerald-soft)', color: 'var(--emerald)' }}>
            <UsersRound size={20} strokeWidth={1.6} />
          </div>
        </div>

        <div className="kpi-card">
          <div>
            <div className="kpi-label">High-Priority Pending</div>
            <div className="kpi-value"><AnimatedNumber value={highPending.length} /></div>
            <div className="kpi-note">Of <AnimatedNumber value={overview.requests.length} /> total requests</div>
          </div>
          <div className="kpi-icon" style={{ background: 'var(--amber-soft)', color: 'var(--amber)' }}>
            <Siren size={20} />
          </div>
        </div>

        <div className="kpi-card">
          <div>
            <div className="kpi-label">Positive Screening Alerts</div>
            <div className="kpi-value"><AnimatedNumber value={positiveTests.length} /></div>
            <div className="kpi-note">Quarantined from release</div>
          </div>
          <div className="kpi-icon" style={{ background: 'var(--crimson-soft)', color: 'var(--crimson-dark)' }}>
            <AlertTriangle size={20} />
          </div>
        </div>
      </div>

      {/* Inventory & Alerts */}
      <div className="two-col" style={{ marginBottom: '1.5rem' }}>
        <div className="card dashboard-inventory-card">
          <div className="card-header dashboard-inventory-header">
            <div>
              <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 700 }}>Component & Blood Group Inventory</h3>
              <p className="inventory-summary-line">{lowStockCount} of {BLOOD_GROUPS.length} groups at or below {lowStockThreshold} units</p>
            </div>
            <div className="inventory-header-actions">
              <button type="button" className={`btn btn-sm low-stock-filter ${showLowStockOnly ? 'is-active' : ''}`} onClick={() => setShowLowStockOnly((v) => !v)} aria-pressed={showLowStockOnly}>
                <AlertTriangle size={14} aria-hidden="true" />{showLowStockOnly ? 'Show all' : `Low stock (${lowStockCount})`}
              </button>
              <button type="button" className="btn btn-secondary btn-sm" onClick={exportStockCsv} disabled={!overview.bloodStock.length} title="Download all stock records as CSV">
                <Download size={14} aria-hidden="true" />Export CSV
              </button>
              <Link to="/inventory" className="btn btn-secondary btn-sm">Edit Stock</Link>
            </div>
          </div>
          <div className="card-body">
            <div className="component-summary-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '0.75rem', marginBottom: '1rem' }}>
              {Object.entries(componentTotals).map(([comp, units]) => (
                <div key={comp} className="component-summary-tile">
                  <div style={{ fontSize: '0.74rem', color: 'var(--text-soft)', fontWeight: 600 }}>{comp}</div>
                  <div style={{ fontSize: '1.25rem', fontWeight: 800, marginTop: '0.15rem' }}>{units} <span style={{ fontSize: '0.75rem', fontWeight: 500 }}>units</span></div>
                </div>
              ))}
            </div>
            <div className="inventory-threshold-row">
              <label htmlFor="dashboard-low-stock-threshold">Flag groups at or below</label>
              <input id="dashboard-low-stock-threshold" type="number" min="0" max="9999" value={lowStockThreshold} onChange={(e) => setLowStockThreshold(Math.max(0, Number(e.target.value) || 0))} aria-label="Low stock threshold in units" />
              <span>units</span>
            </div>
            <div className="dashboard-stock-list">
              {visibleStockLevels.map(({ bloodGroup, units }, index) => {
                const pct = Math.min(100, Math.round((units / Math.max(totalUnits, 1)) * 300));
                const isLow = overview.bloodStock.length > 0 && units <= lowStockThreshold;
                return (
                  <div key={bloodGroup} className={`dashboard-stock-row ${isLow ? 'is-low-stock' : ''}`}>
                    <BloodBadge group={bloodGroup} />
                    <div className="dashboard-stock-track" aria-label={`${bloodGroup}: ${units} units`}>
                      <motion.div
                        className="bar-fill"
                        initial={{ scaleX: reduceMotion ? 1 : 0 }}
                        animate={{ scaleX: 1 }}
                        transition={{
                          duration: reduceMotion ? 0.01 : 0.65,
                          delay: reduceMotion ? 0 : index * 0.06,
                          ease: PREMIUM_EASE,
                        }}
                        style={{
                          width: `${pct}%`,
                          height: '100%',
                          background: isLow ? '#b54708' : 'var(--crimson)',
                          borderRadius: 999,
                          transformOrigin: 'left center',
                        }}
                      />
                    </div>
                      <span className="mono dashboard-stock-quantity"><AnimatedNumber value={units} /> u</span>
                    {isLow && <span className="low-stock-tag">LOW</span>}
                  </div>
                );
              })}
              {showLowStockOnly && visibleStockLevels.length === 0 && <p className="stock-filter-empty">All blood groups are above {lowStockThreshold} units.</p>}
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 700 }}>
              Safety Screening & Urgent Alerts
            </h3>
            <Link to="/donations" className="btn btn-secondary btn-sm">
              Lab Console
            </Link>
          </div>
          <div className="card-body" style={{ display: 'grid', gap: '0.75rem' }}>
            {positiveTests.map((t) => (
              <div
                key={t.test_id}
                style={{
                  padding: '0.8rem 0.95rem',
                  borderRadius: '10px',
                  background: 'var(--crimson-soft)',
                  border: '1px solid var(--crimson-border)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '0.75rem',
                }}
              >
                <div>
                  <div style={{ fontWeight: 700, fontSize: '0.88rem', color: 'var(--crimson-deep)' }}>
                    Lab Alert · Test {t.test_id} (Donor {t.donor_id})
                  </div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--crimson-dark)' }}>
                    HIV: {t.HIV_result} · Hepatitis: {t.Hepatitis_result} · Malaria: {t.malaria_result}
                  </div>
                </div>
                <BloodBadge group={t.blood_group} />
              </div>
            ))}

            {highPending.map((req) => (
              <div
                key={req.request_id}
                style={{
                  padding: '0.8rem 0.95rem',
                  borderRadius: '10px',
                  background: 'var(--amber-soft)',
                  border: '1px solid #fde68a',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '0.75rem',
                }}
              >
                <div>
                  <div style={{ fontWeight: 700, fontSize: '0.88rem', color: '#92400e' }}>
                    Urgent Request {req.request_id} · Hospital {req.hospital_id}
                  </div>
                  <div style={{ fontSize: '0.78rem', color: '#b45309' }}>
                    Recipient {req.recipient_id} · Date: {req.request_date}
                  </div>
                </div>
                <BloodBadge group={req.blood_group} />
              </div>
            ))}

            {transactions.slice(0, 3).map((tx) => (
              <div
                key={tx.transaction_id}
                style={{
                  padding: '0.75rem 0.95rem',
                  borderRadius: '10px',
                  background: 'var(--bg)',
                  border: '1px solid var(--border)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <div>
                  <div style={{ fontWeight: 600, fontSize: '0.86rem' }}>
                    Tx {tx.transaction_id} · {tx.transaction_type} ({tx.units_issued} units)
                  </div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-soft)' }}>
                    Request {tx.request_id} · Stock {tx.stock_id} · {tx.transaction_date}
                  </div>
                </div>
                <StatusBadge value={tx.status} />
              </div>
            ))}
            {positiveTests.length === 0 &&
              highPending.length === 0 &&
              transactions.length === 0 && (
                <EmptyState
                  title="No alerts or transactions"
                  description="Screening alerts, urgent requests, and recent unit movements will appear here."
                />
              )}
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <section className="quick-actions-section">
        <div className="quick-actions-heading">
          <div>
            <h2>Quick workspace</h2>
            <p>Jump straight to the tasks your team handles every day.</p>
          </div>
        </div>
        <div className="quick-actions-grid">
          <Link to="/donors" className="quick-action-card">
            <span className="quick-action-icon donors"><CalendarPlus size={20} /></span>
            <span className="quick-action-copy">
              <strong>Donor appointments</strong>
              <span>Review donors and manage donation slots.</span>
            </span>
            <span className="quick-action-arrow"><ChevronRight size={18} aria-hidden="true" /></span>
          </Link>
          <Link to="/inventory" className="quick-action-card">
            <span className="quick-action-icon inventory"><Droplets size={20} /></span>
            <span className="quick-action-copy">
              <strong>Blood stock</strong>
              <span>Check available units by group and component.</span>
            </span>
            <span className="quick-action-arrow"><ChevronRight size={18} aria-hidden="true" /></span>
          </Link>
          <Link to="/requests" className="quick-action-card">
            <span className="quick-action-icon requests"><ClipboardList size={20} /></span>
            <span className="quick-action-copy">
              <strong>Urgent requests</strong>
              <span>{highPending.length} high-priority requests need review.</span>
            </span>
            <span className="quick-action-arrow"><ChevronRight size={18} aria-hidden="true" /></span>
          </Link>
          <Link to="/donations" className="quick-action-card">
            <span className="quick-action-icon screening"><FlaskConical size={20} /></span>
            <span className="quick-action-copy">
              <strong>Lab screening</strong>
              <span>Review test results and donation safety.</span>
            </span>
            <span className="quick-action-arrow"><ChevronRight size={18} aria-hidden="true" /></span>
          </Link>
        </div>
      </section>

        </>
      )}
    </div>
  );
}
