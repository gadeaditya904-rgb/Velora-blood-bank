import { useEffect, useId, useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Building, Droplets } from 'lucide-react';
import { BLOOD_GROUPS, COMPONENT_TYPES } from '../config/constants';
import { bloodBankApi } from '../api/services/bloodBankApi';
import { useVelora } from '../context/VeloraContext';
import DataTable from '../components/DataTable';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import BloodBadge from '../components/BloodBadge';
import AnimatedNumber from '../components/AnimatedNumber';
import StatusBadge from '../components/StatusBadge';
import { ErrorState } from '../components/StateFeedback';
import { PREMIUM_EASE, revealItemVariants, reducedRevealItemVariants, staggerContainerVariants } from '../lib/motion';

export default function InventoryPage() {
  const { addToast, refreshTick, triggerRefresh } = useVelora();
  const reduceMotion = useReducedMotion();
  const idPrefix = useId();
  const [tab, setTab] = useState('stock');
  const [stock, setStock] = useState([]);
  const [banks, setBanks] = useState([]);
  const [bankFilter, setBankFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [saving, setSaving] = useState(false);
  const [confirmState, setConfirmState] = useState({ open: false, type: null, row: null });

  const [stockModal, setStockModal] = useState({ open: false, editing: null });
  const [stockForm, setStockForm] = useState({
    bank_id: 1,
    blood_group: 'A+',
    component_type: 'Whole Blood',
    units_available: 10,
    collection_date: '2026-12-01',
    expiry_date: '2027-01-12',
  });

  const [bankModal, setBankModal] = useState({ open: false, editing: null });
  const [bankForm, setBankForm] = useState({
    bank_name: '',
    address: '',
    city: '',
    state: 'Maharashtra',
    phone: '',
    email: '',
  });

  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError(null);
    Promise.all([bloodBankApi.bloodStock.getAll(), bloodBankApi.bloodBanks.getAll()])
      .then(([s, b]) => {
        if (!active) return;
        setStock(Array.isArray(s) ? s : []);
        setBanks(Array.isArray(b) ? b : []);
      })
      .catch((err) => {
        if (!active) return;
        setLoadError(err.message);
        addToast(err.message, 'error');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [refreshTick, addToast]);

  const filteredStock = bankFilter
    ? stock.filter((s) => String(s.bank_id) === String(bankFilter))
    : stock;
  const groupTotals = useMemo(() => BLOOD_GROUPS.map((bloodGroup) => ({
    bloodGroup,
    units: filteredStock
      .filter((item) => item.blood_group === bloodGroup)
      .reduce((sum, item) => sum + Number(item.units_available || 0), 0),
  })), [filteredStock]);
  const totalFilteredUnits = groupTotals.reduce((sum, item) => sum + item.units, 0);
  const maxGroupUnits = Math.max(...groupTotals.map((item) => item.units), 1);

  function openNewStock() {
    setStockForm({
      bank_id: banks[0]?.bank_id || 1,
      blood_group: 'A+',
      component_type: 'Whole Blood',
      units_available: 15,
      collection_date: '2026-12-01',
      expiry_date: '2027-01-12',
    });
    setStockModal({ open: true, editing: null });
  }

  function openEditStock(row) {
    setStockForm({
      bank_id: row.bank_id,
      blood_group: row.blood_group,
      component_type: row.component_type,
      units_available: row.units_available,
      collection_date: row.collection_date,
      expiry_date: row.expiry_date,
    });
    setStockModal({ open: true, editing: row });
  }

  async function saveStock(e) {
    e.preventDefault();
    if (
      stockForm.collection_date &&
      stockForm.expiry_date &&
      stockForm.expiry_date < stockForm.collection_date
    ) {
      addToast('Expiry date cannot be earlier than collection date.', 'error');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        ...stockForm,
        bank_id: Number(stockForm.bank_id),
        units_available: Number(stockForm.units_available),
      };
      if (stockModal.editing) {
        await bloodBankApi.bloodStock.update(stockModal.editing.stock_id, payload);
        addToast(`Stock batch ${stockModal.editing.stock_id} updated.`, 'success');
      } else {
        await bloodBankApi.bloodStock.create(payload);
        addToast('Blood stock batch added.', 'success');
      }
      setStockModal({ open: false, editing: null });
      triggerRefresh(['bloodStock']);
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  }

  function requestDeleteStock(row) {
    setConfirmState({ open: true, type: 'stock', row });
  }

  function openNewBank() {
    setBankForm({
      bank_name: '',
      address: '',
      city: '',
      state: 'Maharashtra',
      phone: '',
      email: '',
    });
    setBankModal({ open: true, editing: null });
  }

  function openEditBank(row) {
    setBankForm({
      bank_name: row.bank_name,
      address: row.address || '',
      city: row.city || '',
      state: row.state || '',
      phone: row.phone || '',
      email: row.email || '',
    });
    setBankModal({ open: true, editing: row });
  }

  async function saveBank(e) {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...bankForm,
        bank_name: bankForm.bank_name.trim(),
        email: bankForm.email.trim(),
      };
      if (bankModal.editing) {
        await bloodBankApi.bloodBanks.update(bankModal.editing.bank_id, payload);
        addToast(`Blood bank ${bankModal.editing.bank_id} updated.`, 'success');
      } else {
        await bloodBankApi.bloodBanks.create(payload);
        addToast('New blood bank registered.', 'success');
      }
      setBankModal({ open: false, editing: null });
      triggerRefresh(['bloodBanks']);
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  }

  function requestDeleteBank(row) {
    setConfirmState({ open: true, type: 'bank', row });
  }

  async function executeDelete() {
    if (!confirmState.row) return;
    setSaving(true);
    try {
      if (confirmState.type === 'stock') {
        await bloodBankApi.bloodStock.remove(confirmState.row.stock_id);
        addToast(`Deleted stock ${confirmState.row.stock_id}.`, 'info');
      } else {
        await bloodBankApi.bloodBanks.remove(confirmState.row.bank_id);
        addToast(`Deleted blood bank ${confirmState.row.bank_id}.`, 'info');
      }
      setConfirmState({ open: false, type: null, row: null });
      triggerRefresh(confirmState.type === 'stock' ? ['bloodStock'] : ['bloodBanks']);
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  }

  function getExpiryStatus(expiryDate) {
    if (!expiryDate) return 'Available';
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const exp = new Date(expiryDate);
    const diffDays = (exp - today) / (1000 * 60 * 60 * 24);
    if (diffDays < 0) return 'Expired';
    if (diffDays <= 14) return 'Expiring Soon';
    return 'Available';
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Blood Banks & Inventory</h1>
          <p className="page-subtitle">
            Manage regional blood banks (<code>blood_bank</code>) and component inventory (<code>blood_stock</code>).
          </p>
        </div>
      </div>

      <div className="tabs-bar">
        <button
          type="button"
          className={`tab-btn ${tab === 'stock' ? 'active' : ''}`}
          onClick={() => setTab('stock')}
        >
          <Droplets size={15} />
          Blood Stock ({stock.length})
        </button>
        <button
          type="button"
          className={`tab-btn ${tab === 'banks' ? 'active' : ''}`}
          onClick={() => setTab('banks')}
        >
          <Building size={15} />
          Blood Banks ({banks.length})
        </button>
      </div>

      {loadError && <ErrorState message={loadError} onRetry={triggerRefresh} />}

      {tab === 'stock' && (
        <section className="inventory-overview" aria-labelledby="inventory-overview-title">
          <div className="inventory-overview-heading">
            <div>
              <h2 id="inventory-overview-title">Stock at a glance</h2>
              <p>Units ready by blood group{bankFilter ? ' at the selected bank' : ' across all banks'}.</p>
            </div>
            <div className="inventory-overview-total">
              <span>Total available</span>
              <strong><AnimatedNumber value={totalFilteredUnits} /> <small>units</small></strong>
            </div>
          </div>
          <motion.div className="inventory-group-grid" variants={staggerContainerVariants} initial="hidden" animate="visible">
            {groupTotals.map(({ bloodGroup, units }) => {
              const low = filteredStock.length > 0 && units <= 20;
              const fill = Math.round((units / maxGroupUnits) * 100);
              return (
                <motion.article key={bloodGroup} className={`inventory-group-card ${low ? 'is-low' : ''}`} variants={reduceMotion ? reducedRevealItemVariants : revealItemVariants} whileHover={reduceMotion ? undefined : { y: -3, transition: { duration: 0.18 } }}>
                  <div className="inventory-group-card-top">
                    <BloodBadge group={bloodGroup} />
                    {low && <span className="inventory-low-indicator"><span /> Low</span>}
                  </div>
                  <strong className="inventory-group-units"><AnimatedNumber value={units} /></strong>
                  <span className="inventory-group-label">units available</span>
                  <div
                    className="inventory-group-meter"
                    role="img"
                    aria-label={`${bloodGroup} stock level: ${units} units`}
                  >
                    <motion.span
                      initial={{ scaleX: reduceMotion ? 1 : 0 }}
                      animate={{ scaleX: 1 }}
                      transition={{ duration: reduceMotion ? 0.01 : 0.62, delay: reduceMotion ? 0 : 0.12, ease: PREMIUM_EASE }}
                      style={{ width: `${fill}%`, transformOrigin: 'left center' }}
                    />
                  </div>
                </motion.article>
              );
            })}
          </motion.div>
        </section>
      )}

      {tab === 'stock' ? (
        <DataTable
          title="Blood Stock Inventory"
          subtitle="Whole Blood, Plasma, and Platelets across certified banks"
          rows={filteredStock}
          rowKey="stock_id"
          loading={loading}
          searchPlaceholder="Search component, blood group, dates..."
          onAdd={openNewStock}
          addLabel="Add Stock Batch"
          onEdit={openEditStock}
          onDelete={requestDeleteStock}
          extraFilter={
            <select
              aria-label="Filter stock by blood bank"
              className="form-control"
              style={{ width: 'auto', padding: '0.45rem 0.7rem', fontSize: '0.84rem' }}
              value={bankFilter}
              onChange={(e) => setBankFilter(e.target.value)}
            >
              <option value="">All Blood Banks</option>
              {banks.map((b) => (
                <option key={b.bank_id} value={b.bank_id}>
                  {b.bank_name}
                </option>
              ))}
            </select>
          }
          columns={[
            { key: 'stock_id', label: 'Stock ID', render: (r) => <span className="record-id mono">{r.stock_id}</span> },
            {
              key: 'bank_id',
              label: 'Blood Bank',
              render: (r) => {
                const b = banks.find((x) => Number(x.bank_id) === Number(r.bank_id));
                return b ? b.bank_name : `Bank ${r.bank_id}`;
              },
            },
            { key: 'blood_group', label: 'Group', render: (r) => <BloodBadge group={r.blood_group} /> },
            { key: 'component_type', label: 'Component' },
            { key: 'units_available', label: 'Units', render: (r) => <strong>{r.units_available}</strong> },
            { key: 'collection_date', label: 'Collected', render: (r) => <span className="mono">{r.collection_date}</span> },
            { key: 'expiry_date', label: 'Expiry', render: (r) => <span className="mono">{r.expiry_date}</span> },
            {
              key: 'shelf_status',
              label: 'Status',
              render: (r) => <StatusBadge value={getExpiryStatus(r.expiry_date)} />,
            },
          ]}
        />
      ) : (
        <DataTable
          title="Certified Blood Banks"
          rows={banks}
          rowKey="bank_id"
          loading={loading}
          searchPlaceholder="Search bank name, city, email..."
          onAdd={openNewBank}
          addLabel="Add Blood Bank"
          onEdit={openEditBank}
          onDelete={requestDeleteBank}
          columns={[
            { key: 'bank_id', label: 'ID', render: (r) => <span className="record-id mono">{r.bank_id}</span> },
            { key: 'bank_name', label: 'Bank Name', render: (r) => <strong>{r.bank_name}</strong> },
            { key: 'address', label: 'Address' },
            { key: 'city', label: 'City' },
            { key: 'state', label: 'State' },
            { key: 'phone', label: 'Phone', render: (r) => <span className="mono">{r.phone}</span> },
            { key: 'email', label: 'Email' },
          ]}
        />
      )}

      {/* Stock Modal */}
      <Modal
        open={stockModal.open}
        title={stockModal.editing ? `Edit Stock ${stockModal.editing.stock_id}` : 'Add Blood Stock'}
        onClose={() => setStockModal({ open: false, editing: null })}
        footer={
          <>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setStockModal({ open: false, editing: null })}
            >
              Cancel
            </button>
            <button type="submit" form="stock-form" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving...' : 'Save Stock'}
            </button>
          </>
        }
      >
        <form id="stock-form" className="form-grid" onSubmit={saveStock}>
          <div className="form-field">
            <label className="form-label" htmlFor={`${idPrefix}-stock-bank`}>Blood Bank *</label>
            <select
              id={`${idPrefix}-stock-bank`}
              name="bank_id"
              className="form-control"
              value={stockForm.bank_id}
              onChange={(e) => setStockForm({ ...stockForm, bank_id: e.target.value })}
            >
              {banks.map((b) => (
                <option key={b.bank_id} value={b.bank_id}>
                  {b.bank_id} {b.bank_name}
                </option>
              ))}
            </select>
          </div>
          <div className="form-field">
            <label className="form-label" htmlFor={`${idPrefix}-stock-group`}>Blood Group *</label>
            <select
              id={`${idPrefix}-stock-group`}
              name="blood_group"
              className="form-control"
              value={stockForm.blood_group}
              onChange={(e) => setStockForm({ ...stockForm, blood_group: e.target.value })}
            >
              {BLOOD_GROUPS.map((bg) => (
                <option key={bg} value={bg}>
                  {bg}
                </option>
              ))}
            </select>
          </div>
          <div className="form-field">
            <label className="form-label" htmlFor={`${idPrefix}-stock-comp`}>Component Type *</label>
            <select
              id={`${idPrefix}-stock-comp`}
              name="component_type"
              className="form-control"
              value={stockForm.component_type}
              onChange={(e) => setStockForm({ ...stockForm, component_type: e.target.value })}
            >
              {COMPONENT_TYPES.map((comp) => (
                <option key={comp} value={comp}>
                  {comp}
                </option>
              ))}
            </select>
          </div>
          <div className="form-field">
            <label className="form-label" htmlFor={`${idPrefix}-stock-units`}>Units Available *</label>
            <input
              id={`${idPrefix}-stock-units`}
              name="units_available"
              type="number"
              min="0"
              className="form-control"
              value={stockForm.units_available}
              onChange={(e) => setStockForm({ ...stockForm, units_available: e.target.value })}
              required
            />
          </div>
          <div className="form-field">
            <label className="form-label" htmlFor={`${idPrefix}-stock-collected`}>Collection Date *</label>
            <input
              id={`${idPrefix}-stock-collected`}
              name="collection_date"
              type="date"
              className="form-control"
              value={stockForm.collection_date}
              onChange={(e) => setStockForm({ ...stockForm, collection_date: e.target.value })}
              required
            />
          </div>
          <div className="form-field">
            <label className="form-label" htmlFor={`${idPrefix}-stock-expiry`}>Expiry Date *</label>
            <input
              id={`${idPrefix}-stock-expiry`}
              name="expiry_date"
              type="date"
              className="form-control"
              value={stockForm.expiry_date}
              onChange={(e) => setStockForm({ ...stockForm, expiry_date: e.target.value })}
              required
            />
          </div>
        </form>
      </Modal>

      {/* Bank Modal */}
      <Modal
        open={bankModal.open}
        title={bankModal.editing ? `Edit Bank ${bankModal.editing.bank_id}` : 'Register Blood Bank'}
        onClose={() => setBankModal({ open: false, editing: null })}
        footer={
          <>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setBankModal({ open: false, editing: null })}
            >
              Cancel
            </button>
            <button type="submit" form="bank-form" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving...' : 'Save Bank'}
            </button>
          </>
        }
      >
        <form id="bank-form" className="form-grid" onSubmit={saveBank}>
          <div className="form-field full">
            <label className="form-label" htmlFor={`${idPrefix}-bank-name`}>Bank Name *</label>
            <input
              id={`${idPrefix}-bank-name`}
              name="bank_name"
              type="text"
              className="form-control"
              value={bankForm.bank_name}
              onChange={(e) => setBankForm({ ...bankForm, bank_name: e.target.value })}
              required
            />
          </div>
          <div className="form-field full">
            <label className="form-label" htmlFor={`${idPrefix}-bank-addr`}>Address</label>
            <input
              id={`${idPrefix}-bank-addr`}
              name="address"
              type="text"
              className="form-control"
              value={bankForm.address}
              onChange={(e) => setBankForm({ ...bankForm, address: e.target.value })}
            />
          </div>
          <div className="form-field">
            <label className="form-label" htmlFor={`${idPrefix}-bank-city`}>City</label>
            <input
              id={`${idPrefix}-bank-city`}
              name="city"
              type="text"
              className="form-control"
              value={bankForm.city}
              onChange={(e) => setBankForm({ ...bankForm, city: e.target.value })}
            />
          </div>
          <div className="form-field">
            <label className="form-label" htmlFor={`${idPrefix}-bank-state`}>State</label>
            <input
              id={`${idPrefix}-bank-state`}
              name="state"
              type="text"
              className="form-control"
              value={bankForm.state}
              onChange={(e) => setBankForm({ ...bankForm, state: e.target.value })}
            />
          </div>
          <div className="form-field">
            <label className="form-label" htmlFor={`${idPrefix}-bank-phone`}>Phone</label>
            <input
              id={`${idPrefix}-bank-phone`}
              name="phone"
              type="tel"
              inputMode="tel"
              className="form-control"
              value={bankForm.phone}
              onChange={(e) => setBankForm({ ...bankForm, phone: e.target.value })}
            />
          </div>
          <div className="form-field">
            <label className="form-label" htmlFor={`${idPrefix}-bank-email`}>Email (Unique) *</label>
            <input
              id={`${idPrefix}-bank-email`}
              name="email"
              type="email"
              className="form-control"
              value={bankForm.email}
              onChange={(e) => setBankForm({ ...bankForm, email: e.target.value })}
              required
            />
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={confirmState.open}
        title={confirmState.type === 'stock' ? 'Delete Stock Batch' : 'Delete Blood Bank'}
        message={
          confirmState.type === 'stock'
            ? `Delete stock batch ${confirmState.row?.stock_id}?`
            : `Delete "${confirmState.row?.bank_name}" (${confirmState.row?.bank_id})?`
        }
        busy={saving}
        onConfirm={executeDelete}
        onCancel={() => setConfirmState({ open: false, type: null, row: null })}
      />
    </div>
  );
}
