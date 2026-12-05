import { useEffect, useState } from 'react';
import { ArrowLeftRight, ClipboardList } from 'lucide-react';
import { BLOOD_GROUPS } from '../data/mockDatabase';
import { bloodBankApi } from '../api/services/bloodBankApi';
import { useVelora } from '../context/VeloraContext';
import DataTable from '../components/DataTable';
import Modal from '../components/Modal';
import BloodBadge from '../components/BloodBadge';
import StatusBadge from '../components/StatusBadge';

export default function RequestsTransactionsPage() {
  const { addToast, refreshTick, triggerRefresh } = useVelora();
  const [tab, setTab] = useState('requests');
  const [requests, setRequests] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [recipients, setRecipients] = useState([]);
  const [hospitals, setHospitals] = useState([]);
  const [stocks, setStocks] = useState([]);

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
    Promise.all([
      bloodBankApi.requests.getAll(),
      bloodBankApi.transactions.getAll(),
      bloodBankApi.recipients.getAll(),
      bloodBankApi.hospitals.getAll(),
      bloodBankApi.bloodStock.getAll(),
    ])
      .then(([rq, tx, rec, h, st]) => {
        setRequests(Array.isArray(rq) ? rq : []);
        setTransactions(Array.isArray(tx) ? tx : []);
        setRecipients(Array.isArray(rec) ? rec : []);
        setHospitals(Array.isArray(h) ? h : []);
        setStocks(Array.isArray(st) ? st : []);
      })
      .catch((err) => addToast(err.message, 'error'));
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
    }
  }

  async function deleteReq(row) {
    if (!window.confirm(`Delete blood request #${row.request_id}?`)) return;
    try {
      await bloodBankApi.requests.remove(row.request_id);
      addToast(`Deleted request #${row.request_id}.`, 'info');
      triggerRefresh();
    } catch (err) {
      addToast(err.message, 'error');
    }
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
    }
  }

  async function deleteTx(row) {
    if (!window.confirm(`Delete transaction #${row.transaction_id}?`)) return;
    try {
      await bloodBankApi.transactions.remove(row.transaction_id);
      addToast(`Deleted transaction #${row.transaction_id}.`, 'info');
      triggerRefresh();
    } catch (err) {
      addToast(err.message, 'error');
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
          Blood Requests ({requests.length})
        </button>
        <button
          type="button"
          className={`tab-btn ${tab === 'transactions' ? 'active' : ''}`}
          onClick={() => setTab('transactions')}
        >
          <ArrowLeftRight size={15} />
          Transactions ({transactions.length})
        </button>
      </div>

      {tab === 'requests' ? (
        <DataTable
          title="Blood Requests"
          subtitle="ENUM priority ('High','Low') · ENUM request_status ('Pending','Done')"
          rows={requests}
          rowKey="request_id"
          searchPlaceholder="Search blood group, priority, status..."
          onAdd={openNewReq}
          addLabel="New Blood Request"
          onEdit={openEditReq}
          onDelete={deleteReq}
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
          searchPlaceholder="Search type, status, date..."
          onAdd={openNewTx}
          addLabel="Log Transaction"
          onEdit={openEditTx}
          onDelete={deleteTx}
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
            <button type="submit" form="req-form" className="btn btn-primary">
              Save Request
            </button>
          </>
        }
      >
        <form id="req-form" className="form-grid" onSubmit={saveReq}>
          <div className="form-field">
            <label className="form-label">Recipient *</label>
            <select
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
            <label className="form-label">Hospital *</label>
            <select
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
            <label className="form-label">Blood Group *</label>
            <select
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
            <label className="form-label">Request Date *</label>
            <input
              type="date"
              className="form-control"
              value={reqForm.request_date}
              onChange={(e) => setReqForm({ ...reqForm, request_date: e.target.value })}
              required
            />
          </div>
          <div className="form-field">
            <label className="form-label">Priority *</label>
            <select
              className="form-control"
              value={reqForm.priority}
              onChange={(e) => setReqForm({ ...reqForm, priority: e.target.value })}
            >
              <option value="High">High</option>
              <option value="Low">Low</option>
            </select>
          </div>
          <div className="form-field">
            <label className="form-label">Status *</label>
            <select
              className="form-control"
              value={reqForm.request_status}
              onChange={(e) => setReqForm({ ...reqForm, request_status: e.target.value })}
            >
              <option value="Pending">Pending</option>
              <option value="Done">Done</option>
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
            <button type="submit" form="tx-form" className="btn btn-primary">
              Save Transaction
            </button>
          </>
        }
      >
        <form id="tx-form" className="form-grid" onSubmit={saveTx}>
          <div className="form-field">
            <label className="form-label">Request *</label>
            <select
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
            <label className="form-label">Stock Batch *</label>
            <select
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
            <label className="form-label">Transaction Date *</label>
            <input
              type="date"
              className="form-control"
              value={txForm.transaction_date}
              onChange={(e) => setTxForm({ ...txForm, transaction_date: e.target.value })}
              required
            />
          </div>
          <div className="form-field">
            <label className="form-label">Units Issued *</label>
            <input
              type="number"
              min="1"
              className="form-control"
              value={txForm.units_issued}
              onChange={(e) => setTxForm({ ...txForm, units_issued: e.target.value })}
              required
            />
          </div>
          <div className="form-field">
            <label className="form-label">Transaction Type *</label>
            <select
              className="form-control"
              value={txForm.transaction_type}
              onChange={(e) => setTxForm({ ...txForm, transaction_type: e.target.value })}
            >
              <option value="Donation">Donation</option>
              <option value="Issue">Issue</option>
              <option value="Transfer">Transfer</option>
              <option value="Return">Return</option>
              <option value="Discard">Discard</option>
            </select>
          </div>
          <div className="form-field">
            <label className="form-label">Status *</label>
            <select
              className="form-control"
              value={txForm.status}
              onChange={(e) => setTxForm({ ...txForm, status: e.target.value })}
            >
              <option value="Pending">Pending</option>
              <option value="Completed">Completed</option>
            </select>
          </div>
        </form>
      </Modal>
    </div>
  );
}
