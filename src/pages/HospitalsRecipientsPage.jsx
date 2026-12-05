import { useEffect, useState } from 'react';
import { Building2, UserCheck } from 'lucide-react';
import { BLOOD_GROUPS } from '../data/mockDatabase';
import { bloodBankApi } from '../api/services/bloodBankApi';
import { useVelora } from '../context/VeloraContext';
import DataTable from '../components/DataTable';
import Modal from '../components/Modal';
import BloodBadge from '../components/BloodBadge';

export default function HospitalsRecipientsPage() {
  const { addToast, refreshTick, triggerRefresh } = useVelora();
  const [tab, setTab] = useState('hospitals');
  const [hospitals, setHospitals] = useState([]);
  const [recipients, setRecipients] = useState([]);
  const [hospFilter, setHospFilter] = useState('');

  const [hospModal, setHospModal] = useState({ open: false, editing: null });
  const [hospForm, setHospForm] = useState({
    Address: '',
    city: 'Mumbai',
    phone: '',
    register_number: 1,
    contact_persson: '',
  });

  const [recModal, setRecModal] = useState({ open: false, editing: null });
  const [recForm, setRecForm] = useState({
    hospital_id: 1,
    name: '',
    age: 30,
    blood_group: 'O+',
    phone: '',
    city: 'Mumbai',
    gender: 'Male',
  });

  useEffect(() => {
    Promise.all([bloodBankApi.hospitals.getAll(), bloodBankApi.recipients.getAll()])
      .then(([h, r]) => {
        setHospitals(Array.isArray(h) ? h : []);
        setRecipients(Array.isArray(r) ? r : []);
      })
      .catch((err) => addToast(err.message, 'error'));
  }, [refreshTick, addToast]);

  const filteredRecipients = hospFilter
    ? recipients.filter((r) => String(r.hospital_id) === String(hospFilter))
    : recipients;

  function openNewHosp() {
    setHospForm({
      Address: '',
      city: 'Mumbai',
      phone: '',
      register_number: 10,
      contact_persson: '',
    });
    setHospModal({ open: true, editing: null });
  }

  function openEditHosp(row) {
    setHospForm({
      Address: row.Address || '',
      city: row.city || '',
      phone: row.phone || '',
      register_number: row.register_number ?? 1,
      contact_persson: row.contact_persson || '',
    });
    setHospModal({ open: true, editing: row });
  }

  async function saveHosp(e) {
    e.preventDefault();
    try {
      const payload = {
        ...hospForm,
        register_number: Number(hospForm.register_number),
      };
      if (hospModal.editing) {
        await bloodBankApi.hospitals.update(hospModal.editing.hospital_id, payload);
        addToast(`Hospital #${hospModal.editing.hospital_id} updated.`, 'success');
      } else {
        await bloodBankApi.hospitals.create(payload);
        addToast('Hospital registered.', 'success');
      }
      setHospModal({ open: false, editing: null });
      triggerRefresh();
    } catch (err) {
      addToast(err.message, 'error');
    }
  }

  async function deleteHosp(row) {
    if (!window.confirm(`Delete Hospital #${row.hospital_id} (${row.Address})?`)) return;
    try {
      await bloodBankApi.hospitals.remove(row.hospital_id);
      addToast(`Deleted hospital #${row.hospital_id}.`, 'info');
      triggerRefresh();
    } catch (err) {
      addToast(err.message, 'error');
    }
  }

  function openNewRec() {
    setRecForm({
      hospital_id: hospitals[0]?.hospital_id || 1,
      name: '',
      age: 30,
      blood_group: 'O+',
      phone: '',
      city: 'Unknown',
      gender: 'Male',
    });
    setRecModal({ open: true, editing: null });
  }

  function openEditRec(row) {
    setRecForm({
      hospital_id: row.hospital_id,
      name: row.name,
      age: row.age,
      blood_group: row.blood_group,
      phone: row.phone || '',
      city: row.city || 'Unknown',
      gender: row.gender || 'Male',
    });
    setRecModal({ open: true, editing: row });
  }

  async function saveRec(e) {
    e.preventDefault();
    try {
      const payload = {
        ...recForm,
        hospital_id: Number(recForm.hospital_id),
        age: Number(recForm.age),
        city: recForm.city.trim() || 'Unknown',
      };
      if (recModal.editing) {
        await bloodBankApi.recipients.update(recModal.editing.recipient_id, payload);
        addToast(`Recipient #${recModal.editing.recipient_id} updated.`, 'success');
      } else {
        await bloodBankApi.recipients.create(payload);
        addToast('Recipient registered.', 'success');
      }
      setRecModal({ open: false, editing: null });
      triggerRefresh();
    } catch (err) {
      addToast(err.message, 'error');
    }
  }

  async function deleteRec(row) {
    if (!window.confirm(`Delete recipient "${row.name}" (#${row.recipient_id})?`)) return;
    try {
      await bloodBankApi.recipients.remove(row.recipient_id);
      addToast(`Deleted recipient #${row.recipient_id}.`, 'info');
      triggerRefresh();
    } catch (err) {
      addToast(err.message, 'error');
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Hospitals & Recipients</h1>
          <p className="page-subtitle">
            Manage partner hospitals (<code>hospital</code>) and patient recipients (<code>recipient</code>).
          </p>
        </div>
      </div>

      <div className="tabs-bar">
        <button
          type="button"
          className={`tab-btn ${tab === 'hospitals' ? 'active' : ''}`}
          onClick={() => setTab('hospitals')}
        >
          <Building2 size={15} />
          Hospitals ({hospitals.length})
        </button>
        <button
          type="button"
          className={`tab-btn ${tab === 'recipients' ? 'active' : ''}`}
          onClick={() => setTab('recipients')}
        >
          <UserCheck size={15} />
          Recipients ({recipients.length})
        </button>
      </div>

      {tab === 'hospitals' ? (
        <DataTable
          title="Partner Hospitals"
          subtitle="SQL Columns: hospital_id, Address, city, phone (UNIQUE), register_number, contact_persson"
          rows={hospitals}
          rowKey="hospital_id"
          searchPlaceholder="Search address, city, phone..."
          onAdd={openNewHosp}
          addLabel="Add Hospital"
          onEdit={openEditHosp}
          onDelete={deleteHosp}
          columns={[
            { key: 'hospital_id', label: 'ID', render: (r) => <span className="mono">#{r.hospital_id}</span> },
            { key: 'Address', label: 'Address', render: (r) => <strong>{r.Address}</strong> },
            { key: 'city', label: 'City' },
            { key: 'phone', label: 'Phone', render: (r) => <span className="mono">{r.phone}</span> },
            { key: 'register_number', label: 'Reg. No.', render: (r) => <span className="mono">{r.register_number}</span> },
            { key: 'contact_persson', label: 'Contact Person' },
          ]}
        />
      ) : (
        <DataTable
          title="Registered Recipients"
          subtitle="SQL Constraint: age >= 0 · phone UNIQUE · FK hospital_id -> hospital"
          rows={filteredRecipients}
          rowKey="recipient_id"
          searchPlaceholder="Search name, city, phone..."
          onAdd={openNewRec}
          addLabel="Add Recipient"
          onEdit={openEditRec}
          onDelete={deleteRec}
          extraFilter={
            <select
              className="form-control"
              style={{ width: 'auto', padding: '0.45rem 0.7rem', fontSize: '0.84rem' }}
              value={hospFilter}
              onChange={(e) => setHospFilter(e.target.value)}
            >
              <option value="">All Hospitals</option>
              {hospitals.map((h) => (
                <option key={h.hospital_id} value={h.hospital_id}>
                  #{h.hospital_id} {h.Address} ({h.city})
                </option>
              ))}
            </select>
          }
          columns={[
            { key: 'recipient_id', label: 'ID', render: (r) => <span className="mono">#{r.recipient_id}</span> },
            { key: 'name', label: 'Name', render: (r) => <strong>{r.name}</strong> },
            {
              key: 'hospital_id',
              label: 'Hospital',
              render: (r) => {
                const h = hospitals.find((x) => Number(x.hospital_id) === Number(r.hospital_id));
                return h ? `#${h.hospital_id} ${h.Address} (${h.city})` : `Hospital #${r.hospital_id}`;
              },
            },
            { key: 'age', label: 'Age' },
            { key: 'gender', label: 'Gender' },
            { key: 'blood_group', label: 'Group', render: (r) => <BloodBadge group={r.blood_group} /> },
            { key: 'phone', label: 'Phone', render: (r) => <span className="mono">{r.phone}</span> },
            { key: 'city', label: 'City' },
          ]}
        />
      )}

      {/* Hospital Modal */}
      <Modal
        open={hospModal.open}
        title={hospModal.editing ? `Edit Hospital #${hospModal.editing.hospital_id}` : 'Add Hospital'}
        onClose={() => setHospModal({ open: false, editing: null })}
        footer={
          <>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setHospModal({ open: false, editing: null })}
            >
              Cancel
            </button>
            <button type="submit" form="hosp-form" className="btn btn-primary">
              Save Hospital
            </button>
          </>
        }
      >
        <form id="hosp-form" className="form-grid" onSubmit={saveHosp}>
          <div className="form-field full">
            <label className="form-label">Address (SQL: Address) *</label>
            <input
              type="text"
              className="form-control"
              value={hospForm.Address}
              onChange={(e) => setHospForm({ ...hospForm, Address: e.target.value })}
              required
            />
          </div>
          <div className="form-field">
            <label className="form-label">City *</label>
            <input
              type="text"
              className="form-control"
              value={hospForm.city}
              onChange={(e) => setHospForm({ ...hospForm, city: e.target.value })}
              required
            />
          </div>
          <div className="form-field">
            <label className="form-label">Phone (Unique, max 10 chars) *</label>
            <input
              type="text"
              maxLength={10}
              className="form-control"
              value={hospForm.phone}
              onChange={(e) => setHospForm({ ...hospForm, phone: e.target.value })}
              required
            />
          </div>
          <div className="form-field">
            <label className="form-label">Register Number *</label>
            <input
              type="number"
              className="form-control"
              value={hospForm.register_number}
              onChange={(e) => setHospForm({ ...hospForm, register_number: e.target.value })}
              required
            />
          </div>
          <div className="form-field">
            <label className="form-label">Contact Person (SQL: contact_persson)</label>
            <input
              type="text"
              maxLength={20}
              className="form-control"
              value={hospForm.contact_persson}
              onChange={(e) => setHospForm({ ...hospForm, contact_persson: e.target.value })}
            />
          </div>
        </form>
      </Modal>

      {/* Recipient Modal */}
      <Modal
        open={recModal.open}
        title={recModal.editing ? `Edit Recipient #${recModal.editing.recipient_id}` : 'Add Recipient'}
        onClose={() => setRecModal({ open: false, editing: null })}
        footer={
          <>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setRecModal({ open: false, editing: null })}
            >
              Cancel
            </button>
            <button type="submit" form="rec-form" className="btn btn-primary">
              Save Recipient
            </button>
          </>
        }
      >
        <form id="rec-form" className="form-grid" onSubmit={saveRec}>
          <div className="form-field full">
            <label className="form-label">Recipient Name *</label>
            <input
              type="text"
              className="form-control"
              value={recForm.name}
              onChange={(e) => setRecForm({ ...recForm, name: e.target.value })}
              required
            />
          </div>
          <div className="form-field">
            <label className="form-label">Hospital *</label>
            <select
              className="form-control"
              value={recForm.hospital_id}
              onChange={(e) => setRecForm({ ...recForm, hospital_id: e.target.value })}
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
              value={recForm.blood_group}
              onChange={(e) => setRecForm({ ...recForm, blood_group: e.target.value })}
            >
              {BLOOD_GROUPS.map((bg) => (
                <option key={bg} value={bg}>
                  {bg}
                </option>
              ))}
            </select>
          </div>
          <div className="form-field">
            <label className="form-label">Age (min 0) *</label>
            <input
              type="number"
              min="0"
              className="form-control"
              value={recForm.age}
              onChange={(e) => setRecForm({ ...recForm, age: e.target.value })}
              required
            />
          </div>
          <div className="form-field">
            <label className="form-label">Gender *</label>
            <select
              className="form-control"
              value={recForm.gender}
              onChange={(e) => setRecForm({ ...recForm, gender: e.target.value })}
            >
              <option value="Male">Male</option>
              <option value="Female">Female</option>
              <option value="Other">Other</option>
            </select>
          </div>
          <div className="form-field">
            <label className="form-label">Phone (Unique)</label>
            <input
              type="text"
              className="form-control"
              value={recForm.phone}
              onChange={(e) => setRecForm({ ...recForm, phone: e.target.value })}
              required
            />
          </div>
          <div className="form-field">
            <label className="form-label">City</label>
            <input
              type="text"
              className="form-control"
              value={recForm.city}
              onChange={(e) => setRecForm({ ...recForm, city: e.target.value })}
            />
          </div>
        </form>
      </Modal>
    </div>
  );
}
