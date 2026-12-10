import { useEffect, useId, useState } from 'react';
import { ArrowLeftRight, ClipboardList } from 'lucide-react';
import {
  BLOOD_GROUPS,
  REQUEST_PRIORITIES,
  REQUEST_STATUSES,
  TRANSACTION_STATUSES,
  TRANSACTION_TYPES,
} from '../config/constants';
import { bloodBankApi } from '../api/services/bloodBankApi';
import { useVelora } from '../context/VeloraContext';
import DataTable from '../components/DataTable';
import Modal from '../components/Modal';
import AnimatedNumber from '../components/AnimatedNumber';
import ConfirmDialog from '../components/ConfirmDialog';
import BloodBadge from '../components/BloodBadge';
import StatusBadge from '../components/StatusBadge';
import { ErrorState } from '../components/StateFeedback';

export default function RequestsTransactionsPage() {
  const { addToast, refreshTick, triggerRefresh } = useVelora();
  const idPrefix = useId();
  const [tab, setTab] = useState('requests');
  const [requests, setRequests] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [recipients, setRecipients] = useState([]);
  const [hospitals, setHospitals] = useState([]);
  const [stocks, setStocks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [saving, setSaving] = useState(false);
  const [confirmState, setConfirmState] = useState({ open: false, type: null, row: null });

  const [reqModal, setReqModal] = useState({ open: false, editing: null });
  const [reqForm, setReqForm] = useState({
    recipient_id: 1,
    hospital_id: 1,
    blood_group: 'A+',
    request_date: '2026-12-05',
    priority: 'High',
    request_status: 'Pending',
  });

  const [txModal, setTxModal] = useState({ open: false, editing: null });
  const [txForm, setTxForm] = useState({
    request_id: 1,
    stock_id: 1,
    transaction_date: '2026-12-05',
    units_issued: 2,
    transaction_type: 'Issue',
    status: 'Pending',
  });

  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError(null);
    Promise.all([
      bloodBankApi.requests.getAll(),
      bloodBankApi.transactions.getAll(),
      bloodBankApi.recipients.getAll(),
      bloodBankApi.hospitals.getAll(),
      bloodBankApi.bloodStock.getAll(),
    ])
      .then(([rq, tx, rec, h, st]) => {
        if (!active) return;
        setRequests(Array.isArray(rq) ? rq : []);
        setTransactions(Array.isArray(tx) ? tx : []);
        setRecipients(Array.isArray(rec) ? rec : []);
        setHospitals(Array.isArray(h) ? h : []);
        setStocks(Array.isArray(st) ? st : []);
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

  function openNewReq() {
    setReqForm({
      recipient_id: recipients[0]?.recipient_id || 1,
      hospital_id: hospitals[0]?.hospital_id || 1,
      blood_group: 'A+',
      request_date: '2026-12-05',
      priority: 'High',
      request_status: 'Pending',
    });
    setReqModal({ open: true, editing: null });
  }

  function openEditReq(row) {
    setReqForm({
      recipient_id: row.recipient_id,
      hospital_id: row.hospital_id,
      blood_group: row.blood_group,
      request_date: row.request_date,
      priority: row.priority,
      request_status: row.request_status,
    });
    setReqModal({ open: true, editing: row });
  }

  async function saveReq(e) {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...reqForm,
        recipient_id: Number(reqForm.recipient_id),
        hospital_id: Number(reqForm.hospital_id),
      };
      if (reqModal.editing) {
        await bloodBankApi.requests.update(reqModal.editing.request_id, payload);
        addToast(`Request #${reqModal.editing.request_id} updated.`, 'success');
      } else {
        await bloodBankApi.requests.create(payload);
        addToast('Blood request created.', 'success');
      }
      setReqModal({ open: false, editing: null });
      triggerRefresh();
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  }

  function requestDeleteReq(row) {
    setConfirmState({ open: true, type: 'request', row });
  }

  function openNewTx() {
    setTxForm({
      request_id: requests[0]?.request_id || 1,
      stock_id: stocks[0]?.stock_id || 1,
      transaction_date: '2026-12-05',
      units_issued: 2,
      transaction_type: 'Issue',
      status: 'Completed',
    });
    setTxModal({ open: true, editing: null });
  }

  function openEditTx(row) {
    setTxForm({
      request_id: row.request_id,
      stock_id: row.stock_id,
      transaction_date: row.transaction_date,
      units_issued: row.units_issued,
      transaction_type: row.transaction_type,
      status: row.status,
    });
    setTxModal({ open: true, editing: row });
  }

  async function saveTx(e) {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...txForm,
        request_id: Number(txForm.request_id),
        stock_id: Number(txForm.stock_id),
        units_issued: Number(txForm.units_issued),
      };
      if (txModal.editing) {
        await bloodBankApi.transactions.update(txModal.editing.transaction_id, payload);
        addToast(`Transaction #${txModal.editing.transaction_id} updated.`, 'success');
      } else {
        await bloodBankApi.transactions.create(payload);
        addToast('Transaction logged.', 'success');
      }
      setTxModal({ open: false, editing: null });
      triggerRefresh();
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  }

  function requestDeleteTx(row) {
    setConfirmState({ open: true, type: 'tx', row });
  }

  async function executeDelete() {
    if (!confirmState.row) return;
    setSaving(true);
    try {
      if (confirmState.type === 'request') {
        await bloodBankApi.requests.remove(confirmState.row.request_id);
        addToast(`Deleted request #${confirmState.row.request_id}.`, 'info');
      } else {
        await bloodBankApi.transactions.remove(confirmState.row.transaction_id);
        addToast(`Deleted transaction #${confirmState.row.transaction_id}.`, 'info');
      }
      setConfirmState({ open: false, type: null, row: null });
      triggerRefresh();
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Blood Requests & Transactions</h1>
          <p className="page-subtitle">
            Manage hospital fulfillment queues (<code>blood_request</code>) and unit ledger movements (<code>blood_transaction</code>).
          </p>
        </div>
      </div>

      <div className="tabs-bar">
        <button
          type="button"
          className={`tab-btn ${tab === 'requests' ? 'active' : ''}`}
          onClick={() => setTab('requests')}
        >
          <ClipboardList size={15} />
          Blood Requests (<AnimatedNumber value={requests.length} />)
        </button>
        <button
          type="button"
          className={`tab-btn ${tab === 'transactions' ? 'active' : ''}`}
          onClick={() => setTab('transactions')}
        >
          <ArrowLeftRight size={15} />
          Transactions (<AnimatedNumber value={transactions.length} />)
        </button>
      </div>

      {loadError && <ErrorState message={loadError} onRetry={triggerRefresh} />}

      {tab === 'requests' ? (
        <DataTable
          title="Blood Requests"
          subtitle="ENUM priority ('High','Low') · ENUM request_status ('Pending','Done')"
          rows={requests}
          rowKey="request_id"
          loading={loading}
          searchPlaceholder="Search blood group, priority, status..."
          onAdd={openNewReq}
          addLabel="New Blood Request"
          onEdit={openEditReq}
          onDelete={requestDeleteReq}
          columns={[
            { key: 'request_id', label: 'Req ID', render: (r) => <span className="mono">#{r.request_id}</span> },
            {
              key: 'recipient_id',
              label: 'Recipient',
              render: (r) => {
                const rec = recipients.find((x) => Number(x.recipient_id) === Number(r.recipient_id));
                return rec ? `${rec.name} (#${r.recipient_id})` : `Recipient #${r.recipient_id}`;
              },
            },
            {
              key: 'hospital_id',
              label: 'Hospital',
              render: (r) => {
                const h = hospitals.find((x) => Number(x.hospital_id) === Number(r.hospital_id));
                return h ? `#${h.hospital_id} ${h.Address} (${h.city})` : `Hospital #${r.hospital_id}`;
              },
            },
            { key: 'blood_group', label: 'Group', render: (r) => <BloodBadge group={r.blood_group} /> },
            { key: 'request_date', label: 'Date', render: (r) => <span className="mono">{r.request_date}</span> },
            { key: 'priority', label: 'Priority', render: (r) => <StatusBadge value={r.priority} /> },
            { key: 'request_status', label: 'Status', render: (r) => <StatusBadge value={r.request_status} /> },
          ]}
        />
      ) : (
        <DataTable
          title="Blood Transaction Ledger"
          subtitle="Types: Donation, Issue, Transfer, Return, Discard"
          rows={transactions}
          rowKey="transaction_id"
          loading={loading}
          searchPlaceholder="Search type, status, date..."
          onAdd={openNewTx}
          addLabel="Log Transaction"
          onEdit={openEditTx}
          onDelete={requestDeleteTx}
          columns={[
            { key: 'transaction_id', label: 'Tx ID', render: (r) => <span className="mono">#{r.transaction_id}</span> },
            { key: 'request_id', label: 'Request', render: (r) => <span className="mono">#{r.request_id}</span> },
            {
              key: 'stock_id',
              label: 'Stock Batch',
              render: (r) => {
                const st = stocks.find((x) => Number(x.stock_id) === Number(r.stock_id));
                return st ? `#${st.stock_id} (${st.blood_group} ${st.component_type})` : `Stock #${r.stock_id}`;
              },
            },
            { key: 'transaction_date', label: 'Date', render: (r) => <span className="mono">{r.transaction_date}</span> },
            { key: 'units_issued', label: 'Units', render: (r) => <strong>{r.units_issued}</strong> },
            { key: 'transaction_type', label: 'Type', render: (r) => <StatusBadge value={r.transaction_type} /> },
            { key: 'status', label: 'Status', render: (r) => <StatusBadge value={r.status} /> },
          ]}
        />
      )}

      {/* Request Modal */}
      <Modal
        open={reqModal.open}
        title={reqModal.editing ? `Edit Request #${reqModal.editing.request_id}` : 'Create Blood Request'}
        onClose={() => setReqModal({ open: false, editing: null })}
        footer={
          <>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setReqModal({ open: false, editing: null })}
            >
              Cancel
            </button>
            <button type="submit" form="req-form" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving...' : 'Save Request'}
            </button>
          </>
        }
      >
        <form id="req-form" className="form-grid" onSubmit={saveReq}>
          <div className="form-field">
            <label className="form-label" htmlFor={`${idPrefix}-req-recipient`}>Recipient *</label>
            <select
              id={`${idPrefix}-req-recipient`}
              name="recipient_id"
              className="form-control"
              value={reqForm.recipient_id}
              onChange={(e) => setReqForm({ ...reqForm, recipient_id: e.target.value })}
            >
              {recipients.map((rec) => (
                <option key={rec.recipient_id} value={rec.recipient_id}>
                  #{rec.recipient_id} {rec.name} ({rec.blood_group})
                </option>
              ))}
            </select>
          </div>
          <div className="form-field">
            <label className="form-label" htmlFor={`${idPrefix}-req-hospital`}>Hospital *</label>
            <select
              id={`${idPrefix}-req-hospital`}
              name="hospital_id"
              className="form-control"
              value={reqForm.hospital_id}
              onChange={(e) => setReqForm({ ...reqForm, hospital_id: e.target.value })}
            >
              {hospitals.map((h) => (
                <option key={h.hospital_id} value={h.hospital_id}>
                  #{h.hospital_id} {h.Address} ({h.city})
                </option>
              ))}
            </select>
          </div>
          <div className="form-field">
            <label className="form-label" htmlFor={`${idPrefix}-req-group`}>Blood Group *</label>
            <select
              id={`${idPrefix}-req-group`}
              name="blood_group"
              className="form-control"
              value={reqForm.blood_group}
              onChange={(e) => setReqForm({ ...reqForm, blood_group: e.target.value })}
            >
              {BLOOD_GROUPS.map((bg) => (
                <option key={bg} value={bg}>
                  {bg}
                </option>
              ))}
            </select>
          </div>
          <div className="form-field">
            <label className="form-label" htmlFor={`${idPrefix}-req-date`}>Request Date *</label>
            <input
              id={`${idPrefix}-req-date`}
              name="request_date"
              type="date"
              className="form-control"
              value={reqForm.request_date}
              onChange={(e) => setReqForm({ ...reqForm, request_date: e.target.value })}
              required
            />
          </div>
          <div className="form-field">
            <label className="form-label" htmlFor={`${idPrefix}-req-priority`}>Priority *</label>
            <select
              id={`${idPrefix}-req-priority`}
              name="priority"
              className="form-control"
              value={reqForm.priority}
              onChange={(e) => setReqForm({ ...reqForm, priority: e.target.value })}
            >
              {REQUEST_PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>
          <div className="form-field">
            <label className="form-label" htmlFor={`${idPrefix}-req-status`}>Status *</label>
            <select
              id={`${idPrefix}-req-status`}
              name="request_status"
              className="form-control"
              value={reqForm.request_status}
              onChange={(e) => setReqForm({ ...reqForm, request_status: e.target.value })}
            >
              {REQUEST_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
        </form>
      </Modal>

      {/* Transaction Modal */}
      <Modal
        open={txModal.open}
        title={txModal.editing ? `Edit Transaction #${txModal.editing.transaction_id}` : 'Log Blood Transaction'}
        onClose={() => setTxModal({ open: false, editing: null })}
        footer={
          <>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setTxModal({ open: false, editing: null })}
            >
              Cancel
            </button>
            <button type="submit" form="tx-form" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving...' : 'Save Transaction'}
            </button>
          </>
        }
      >
        <form id="tx-form" className="form-grid" onSubmit={saveTx}>
          <div className="form-field">
            <label className="form-label" htmlFor={`${idPrefix}-tx-req`}>Request *</label>
            <select
              id={`${idPrefix}-tx-req`}
              name="request_id"
              className="form-control"
              value={txForm.request_id}
              onChange={(e) => setTxForm({ ...txForm, request_id: e.target.value })}
            >
              {requests.map((r) => (
                <option key={r.request_id} value={r.request_id}>
                  Request #{r.request_id} ({r.blood_group})
                </option>
              ))}
            </select>
          </div>
          <div className="form-field">
            <label className="form-label" htmlFor={`${idPrefix}-tx-stock`}>Stock Batch *</label>
            <select
              id={`${idPrefix}-tx-stock`}
              name="stock_id"
              className="form-control"
              value={txForm.stock_id}
              onChange={(e) => setTxForm({ ...txForm, stock_id: e.target.value })}
            >
              {stocks.map((s) => (
                <option key={s.stock_id} value={s.stock_id}>
                  Stock #{s.stock_id} ({s.blood_group} · {s.component_type})
                </option>
              ))}
            </select>
          </div>
          <div className="form-field">
            <label className="form-label" htmlFor={`${idPrefix}-tx-date`}>Transaction Date *</label>
            <input
              id={`${idPrefix}-tx-date`}
              name="transaction_date"
              type="date"
              className="form-control"
              value={txForm.transaction_date}
              onChange={(e) => setTxForm({ ...txForm, transaction_date: e.target.value })}
              required
            />
          </div>
          <div className="form-field">
            <label className="form-label" htmlFor={`${idPrefix}-tx-units`}>Units Issued *</label>
            <input
              id={`${idPrefix}-tx-units`}
              name="units_issued"
              type="number"
              min="1"
              className="form-control"
              value={txForm.units_issued}
              onChange={(e) => setTxForm({ ...txForm, units_issued: e.target.value })}
              required
            />
          </div>
          <div className="form-field">
            <label className="form-label" htmlFor={`${idPrefix}-tx-type`}>Transaction Type *</label>
            <select
              id={`${idPrefix}-tx-type`}
              name="transaction_type"
              className="form-control"
              value={txForm.transaction_type}
              onChange={(e) => setTxForm({ ...txForm, transaction_type: e.target.value })}
            >
              {TRANSACTION_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
          <div className="form-field">
            <label className="form-label" htmlFor={`${idPrefix}-tx-status`}>Status *</label>
            <select
              id={`${idPrefix}-tx-status`}
              name="status"
              className="form-control"
              value={txForm.status}
              onChange={(e) => setTxForm({ ...txForm, status: e.target.value })}
            >
              {TRANSACTION_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={confirmState.open}
        title={confirmState.type === 'request' ? 'Delete Blood Request' : 'Delete Transaction'}
        message={
          confirmState.type === 'request'
            ? `Delete blood request #${confirmState.row?.request_id}?`
            : `Delete transaction #${confirmState.row?.transaction_id}?`
        }
        busy={saving}
        onConfirm={executeDelete}
        onCancel={() => setConfirmState({ open: false, type: null, row: null })}
      />
    </div>
  );
}
