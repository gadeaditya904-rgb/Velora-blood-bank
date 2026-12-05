import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  Database,
  Droplets,
  HeartHandshake,
  Play,
  Siren,
  Terminal,
} from 'lucide-react';
import { BLOOD_GROUPS } from '../data/mockDatabase';
import { bloodBankApi } from '../api/services/bloodBankApi';
import { useVelora } from '../context/VeloraContext';
import BloodBadge from '../components/BloodBadge';
import StatusBadge from '../components/StatusBadge';

export default function DashboardPage() {
  const { overview, refreshTick, addToast } = useVelora();
  const [transactions, setTransactions] = useState([]);

  // Stored Procedure Runner State
  const [procName, setProcName] = useState('GetAvailableStockByBank');
  const [procParam, setProcParam] = useState('1');
  const [procResult, setProcResult] = useState(null);
  const [procLoading, setProcLoading] = useState(false);

  useEffect(() => {
    bloodBankApi.transactions
      .getAll()
      .then((rows) => setTransactions(Array.isArray(rows) ? rows : []))
      .catch(() => {});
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

  async function runProcedure(e) {
    e.preventDefault();
    setProcLoading(true);
    try {
      let data;
      if (procName === 'GetDonorsByBloodGroup') {
        data = await bloodBankApi.procedures.getDonorsByBloodGroup(procParam || 'B+');
      } else if (procName === 'GetDonationsByDonor') {
        data = await bloodBankApi.procedures.getDonationsByDonor(Number(procParam) || 1);
      } else if (procName === 'GetRecipientsByHospital') {
        data = await bloodBankApi.procedures.getRecipientsByHospital(Number(procParam) || 1);
      } else {
        data = await bloodBankApi.procedures.getAvailableStockByBank(Number(procParam) || 1);
      }
      setProcResult(data);
      addToast(`Executed ${procName}(${procParam})`, 'success');
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setProcLoading(false);
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Velora Operations Dashboard</h1>
          <p className="page-subtitle">
            Real-time overview of blood stock, lab safety screening, hospital requests, and MySQL stored procedures.
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
          <Link to="/requests" className="btn btn-secondary">
            Manage Requests
          </Link>
          <Link to="/api-config" className="btn btn-primary">
            <Database size={16} />
            API Endpoints
          </Link>
        </div>
      </div>

      {/* KPI Row */}
      <div className="kpi-grid">
        <div className="kpi-card">
          <div>
            <div className="kpi-label">Total Units Available</div>
            <div className="kpi-value">{totalUnits}</div>
            <div className="kpi-note">Across {overview.bloodBanks.length} blood banks</div>
          </div>
          <div className="kpi-icon" style={{ background: 'var(--crimson-soft)', color: 'var(--crimson)' }}>
            <Droplets size={20} />
          </div>
        </div>

        <div className="kpi-card">
          <div>
            <div className="kpi-label">Registered Donors</div>
            <div className="kpi-value">{overview.donors.length}</div>
            <div className="kpi-note">Verified age ≥ 18 records</div>
          </div>
          <div className="kpi-icon" style={{ background: 'var(--emerald-soft)', color: 'var(--emerald)' }}>
            <HeartHandshake size={20} />
          </div>
        </div>

        <div className="kpi-card">
          <div>
            <div className="kpi-label">High-Priority Pending</div>
            <div className="kpi-value">{highPending.length}</div>
            <div className="kpi-note">Of {overview.requests.length} total requests</div>
          </div>
          <div className="kpi-icon" style={{ background: 'var(--amber-soft)', color: 'var(--amber)' }}>
            <Siren size={20} />
          </div>
        </div>

        <div className="kpi-card">
          <div>
            <div className="kpi-label">Positive Screening Alerts</div>
            <div className="kpi-value">{positiveTests.length}</div>
            <div className="kpi-note">Quarantined from release</div>
          </div>
          <div className="kpi-icon" style={{ background: 'var(--crimson-soft)', color: 'var(--crimson-dark)' }}>
            <AlertTriangle size={20} />
          </div>
        </div>
      </div>

      {/* Inventory & Alerts */}
      <div className="two-col" style={{ marginBottom: '1.5rem' }}>
        <div className="card">
          <div className="card-header">
            <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 700 }}>
              Component & Blood Group Inventory
            </h3>
            <Link to="/inventory" className="btn btn-secondary btn-sm">
              Edit Stock
            </Link>
          </div>
          <div className="card-body">
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
                gap: '0.75rem',
                marginBottom: '1.15rem',
              }}
            >
              {Object.entries(componentTotals).map(([comp, units]) => (
                <div
                  key={comp}
                  style={{
                    padding: '0.75rem',
                    borderRadius: '10px',
                    background: 'var(--bg)',
                    border: '1px solid var(--border)',
                  }}
                >
                  <div style={{ fontSize: '0.74rem', color: 'var(--text-soft)', fontWeight: 600 }}>
                    {comp}
                  </div>
                  <div style={{ fontSize: '1.25rem', fontWeight: 800, marginTop: '0.15rem' }}>
                    {units} <span style={{ fontSize: '0.75rem', fontWeight: 500 }}>units</span>
                  </div>
                </div>
              ))}
            </div>

            <div style={{ display: 'grid', gap: '0.6rem' }}>
              {BLOOD_GROUPS.map((bg) => {
                const units = overview.bloodStock
                  .filter((s) => s.blood_group === bg)
                  .reduce((a, b) => a + Number(b.units_available || 0), 0);
                const pct = Math.min(100, Math.round((units / Math.max(totalUnits, 1)) * 300));
                return (
                  <div
                    key={bg}
                    style={{
                      display: 'grid',
                      gridTemplateColumns: '54px 1fr 64px',
                      alignItems: 'center',
                      gap: '0.75rem',
                    }}
                  >
                    <BloodBadge group={bg} />
                    <div
                      style={{
                        height: 9,
                        borderRadius: 999,
                        background: 'var(--surface-subtle)',
                        overflow: 'hidden',
                      }}
                    >
                      <div
                        style={{
                          width: `${pct}%`,
                          height: '100%',
                          background: 'linear-gradient(90deg, #ef4444, #b91c1c)',
                          borderRadius: 999,
                        }}
                      />
                    </div>
                    <span className="mono" style={{ textAlign: 'right', fontWeight: 600 }}>
                      {units} u
                    </span>
                  </div>
                );
              })}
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
                    Lab Alert · Test #{t.test_id} (Donor #{t.donor_id})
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
                    Urgent Request #{req.request_id} · Hospital #{req.hospital_id}
                  </div>
                  <div style={{ fontSize: '0.78rem', color: '#b45309' }}>
                    Recipient #{req.recipient_id} · Date: {req.request_date}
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
                    Tx #{tx.transaction_id} · {tx.transaction_type} ({tx.units_issued} units)
                  </div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-soft)' }}>
                    Request #{tx.request_id} · Stock #{tx.stock_id} · {tx.transaction_date}
                  </div>
                </div>
                <StatusBadge value={tx.status} />
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Stored Procedure Runner */}
      <section className="card">
        <div className="card-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Terminal size={18} style={{ color: 'var(--crimson)' }} />
            <div>
              <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 700 }}>
                Stored Procedure Explorer
              </h3>
              <p style={{ margin: 0, fontSize: '0.78rem', color: 'var(--text-soft)' }}>
                Test the 4 MySQL stored procedures mapped to dedicated REST endpoints.
              </p>
            </div>
          </div>
        </div>
        <div className="card-body">
          <form
            onSubmit={runProcedure}
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: '0.75rem',
              alignItems: 'flex-end',
              marginBottom: '1rem',
            }}
          >
            <div className="form-field" style={{ minWidth: 240, flex: '1 1 240px' }}>
              <label className="form-label">Stored Procedure</label>
              <select
                className="form-control"
                value={procName}
                onChange={(e) => {
                  const next = e.target.value;
                  setProcName(next);
                  setProcParam(next === 'GetDonorsByBloodGroup' ? 'B+' : '1');
                  setProcResult(null);
                }}
              >
                <option value="GetAvailableStockByBank">GetAvailableStockByBank(bank_id)</option>
                <option value="GetDonationsByDonor">GetDonationsByDonor(donor_id)</option>
                <option value="GetRecipientsByHospital">GetRecipientsByHospital(hospital_id)</option>
                <option value="GetDonorsByBloodGroup">GetDonorsByBloodGroup(blood_group)</option>
              </select>
            </div>

            <div className="form-field" style={{ width: 180 }}>
              <label className="form-label">
                {procName === 'GetDonorsByBloodGroup' ? 'Blood Group' : 'ID Parameter'}
              </label>
              {procName === 'GetDonorsByBloodGroup' ? (
                <select
                  className="form-control"
                  value={procParam}
                  onChange={(e) => setProcParam(e.target.value)}
                >
                  {BLOOD_GROUPS.map((bg) => (
                    <option key={bg} value={bg}>
                      {bg}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  type="number"
                  min="1"
                  className="form-control"
                  value={procParam}
                  onChange={(e) => setProcParam(e.target.value)}
                  required
                />
              )}
            </div>

            <button type="submit" className="btn btn-primary" disabled={procLoading}>
              <Play size={15} />
              {procLoading ? 'Running...' : 'Execute Procedure'}
            </button>
          </form>

          {procResult && (
            <pre
              className="mono"
              style={{
                margin: 0,
                padding: '1rem',
                borderRadius: '12px',
                background: '#0f172a',
                color: '#e2e8f0',
                overflowX: 'auto',
                maxHeight: 320,
                fontSize: '0.8rem',
              }}
            >
              {JSON.stringify(procResult, null, 2)}
            </pre>
          )}
        </div>
      </section>
    </div>
  );
}
