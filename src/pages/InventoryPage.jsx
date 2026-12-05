import { useEffect, useState } from 'react';
import { Building, Droplets } from 'lucide-react';
import { BLOOD_GROUPS } from '../data/mockDatabase';
import { bloodBankApi } from '../api/services/bloodBankApi';
import { useVelora } from '../context/VeloraContext';
import DataTable from '../components/DataTable';
import Modal from '../components/Modal';
import BloodBadge from '../components/BloodBadge';
import StatusBadge from '../components/StatusBadge';

export default function InventoryPage() {
  const { addToast, refreshTick, triggerRefresh } = useVelora();
  const [tab, setTab] = useState('stock');
  const [stock, setStock] = useState([]);
  const [banks, setBanks] = useState([]);
  const [bankFilter, setBankFilter] = useState('');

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
    Promise.all([bloodBankApi.bloodStock.getAll(), bloodBankApi.bloodBanks.getAll()])
      .then(([s, b]) => {
        setStock(Array.isArray(s) ? s : []);
        setBanks(Array.isArray(b) ? b : []);
      })
      .catch((err) => addToast(err.message, 'error'));
  }, [refreshTick, addToast]);

  const filteredStock = bankFilter
    ? stock.filter((s) => String(s.bank_id) === String(bankFilter))
    : stock;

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
    try {
      const payload = {
        ...stockForm,
        bank_id: Number(stockForm.bank_id),
        units_available: Number(stockForm.units_available),
      };
      if (stockModal.editing) {
        await bloodBankApi.bloodStock.update(stockModal.editing.stock_id, payload);
        addToast(`Stock batch #${stockModal.editing.stock_id} updated.`, 'success');
      } else {
        await bloodBankApi.bloodStock.create(payload);
        addToast('Blood stock batch added.', 'success');
      }
      setStockModal({ open: false, editing: null });
      triggerRefresh();
    } catch (err) {
      addToast(err.message, 'error');
    }
  }

  async function deleteStock(row) {
    if (!window.confirm(`Delete stock batch #${row.stock_id}?`)) return;
    try {
      await bloodBankApi.bloodStock.remove(row.stock_id);
      addToast(`Deleted stock #${row.stock_id}.`, 'info');
      triggerRefresh();
    } catch (err) {
      addToast(err.message, 'error');
    }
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
    try {
      if (bankModal.editing) {
        await bloodBankApi.bloodBanks.update(bankModal.editing.bank_id, bankForm);
        addToast(`Blood bank #${bankModal.editing.bank_id} updated.`, 'success');
      } else {
        await bloodBankApi.bloodBanks.create(bankForm);
        addToast('New blood bank registered.', 'success');
      }
      setBankModal({ open: false, editing: null });
      triggerRefresh();
    } catch (err) {
      addToast(err.message, 'error');
    }
  }

  async function deleteBank(row) {
    if (!window.confirm(`Delete "${row.bank_name}" (#${row.bank_id})?`)) return;
    try {
      await bloodBankApi.bloodBanks.remove(row.bank_id);
      addToast(`Deleted blood bank #${row.bank_id}.`, 'info');
      triggerRefresh();
    } catch (err) {
      addToast(err.message, 'error');
    }
  }

  function getExpiryStatus(expiryDate) {
    if (!expiryDate) return 'Available';
    const today = new Date('2026-12-05');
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

      {tab === 'stock' ? (
        <DataTable
          title="Blood Stock Inventory"
          subtitle="Whole Blood, Plasma, and Platelets across certified banks"
          rows={filteredStock}
          rowKey="stock_id"
          searchPlaceholder="Search component, blood group, dates..."
          onAdd={openNewStock}
          addLabel="Add Stock Batch"
          onEdit={openEditStock}
          onDelete={deleteStock}
          extraFilter={
            <select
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
            { key: 'stock_id', label: 'Stock ID', render: (r) => <span className="mono">#{r.stock_id}</span> },
            {
              key: 'bank_id',
              label: 'Blood Bank',
              render: (r) => {
                const b = banks.find((x) => Number(x.bank_id) === Number(r.bank_id));
                return b ? b.bank_name : `Bank #${r.bank_id}`;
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
          subtitle="SQL Constraint: email UNIQUE · AUTO_INCREMENT bank_id"
          rows={banks}
          rowKey="bank_id"
          searchPlaceholder="Search bank name, city, email..."
          onAdd={openNewBank}
          addLabel="Add Blood Bank"
          onEdit={openEditBank}
          onDelete={deleteBank}
          columns={[
            { key: 'bank_id', label: 'ID', render: (r) => <span className="mono">#{r.bank_id}</span> },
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
        title={stockModal.editing ? `Edit Stock #${stockModal.editing.stock_id}` : 'Add Blood Stock'}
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
            <button type="submit" form="stock-form" className="btn btn-primary">
              Save Stock
            </button>
          </>
        }
      >
        <form id="stock-form" className="form-grid" onSubmit={saveStock}>
          <div className="form-field">
            <label className="form-label">Blood Bank *</label>
            <select
              className="form-control"
              value={stockForm.bank_id}
              onChange={(e) => setStockForm({ ...stockForm, bank_id: e.target.value })}
            >
              {banks.map((b) => (
                <option key={b.bank_id} value={b.bank_id}>
                  #{b.bank_id} {b.bank_name}
                </option>
              ))}
            </select>
          </div>
          <div className="form-field">
            <label className="form-label">Blood Group *</label>
            <select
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
            <label className="form-label">Component Type *</label>
            <select
              className="form-control"
              value={stockForm.component_type}
              onChange={(e) => setStockForm({ ...stockForm, component_type: e.target.value })}
            >
              <option value="Whole Blood">Whole Blood</option>
              <option value="Plasma">Plasma</option>
              <option value="Platelets">Platelets</option>
            </select>
          </div>
          <div className="form-field">
            <label className="form-label">Units Available *</label>
            <input
              type="number"
              min="0"
              className="form-control"
              value={stockForm.units_available}
              onChange={(e) => setStockForm({ ...stockForm, units_available: e.target.value })}
              required
            />
          </div>
          <div className="form-field">
            <label className="form-label">Collection Date</label>
            <input
              type="date"
              className="form-control"
              value={stockForm.collection_date}
              onChange={(e) => setStockForm({ ...stockForm, collection_date: e.target.value })}
              required
            />
          </div>
          <div className="form-field">
            <label className="form-label">Expiry Date</label>
            <input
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
        title={bankModal.editing ? `Edit Bank #${bankModal.editing.bank_id}` : 'Register Blood Bank'}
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
            <button type="submit" form="bank-form" className="btn btn-primary">
              Save Bank
            </button>
          </>
        }
      >
        <form id="bank-form" className="form-grid" onSubmit={saveBank}>
          <div className="form-field full">
            <label className="form-label">Bank Name *</label>
            <input
              type="text"
              className="form-control"
              value={bankForm.bank_name}
              onChange={(e) => setBankForm({ ...bankForm, bank_name: e.target.value })}
              required
            />
          </div>
          <div className="form-field full">
            <label className="form-label">Address</label>
            <input
              type="text"
              className="form-control"
              value={bankForm.address}
              onChange={(e) => setBankForm({ ...bankForm, address: e.target.value })}
            />
          </div>
          <div className="form-field">
            <label className="form-label">City</label>
            <input
              type="text"
              className="form-control"
              value={bankForm.city}
              onChange={(e) => setBankForm({ ...bankForm, city: e.target.value })}
            />
          </div>
          <div className="form-field">
            <label className="form-label">State</label>
            <input
              type="text"
              className="form-control"
              value={bankForm.state}
              onChange={(e) => setBankForm({ ...bankForm, state: e.target.value })}
            />
          </div>
          <div className="form-field">
            <label className="form-label">Phone</label>
            <input
              type="text"
              className="form-control"
              value={bankForm.phone}
              onChange={(e) => setBankForm({ ...bankForm, phone: e.target.value })}
            />
          </div>
          <div className="form-field">
            <label className="form-label">Email (Unique)</label>
            <input
              type="email"
              className="form-control"
              value={bankForm.email}
              onChange={(e) => setBankForm({ ...bankForm, email: e.target.value })}
              required
            />
          </div>
        </form>
      </Modal>
    </div>
  );
}
