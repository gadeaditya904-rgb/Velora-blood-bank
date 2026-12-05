import { useEffect, useState } from 'react';
import { Calendar, Users } from 'lucide-react';
import { BLOOD_GROUPS } from '../data/mockDatabase';
import { bloodBankApi } from '../api/services/bloodBankApi';
import { useVelora } from '../context/VeloraContext';
import DataTable from '../components/DataTable';
import Modal from '../components/Modal';
import BloodBadge from '../components/BloodBadge';
import StatusBadge from '../components/StatusBadge';

export default function DonorsAppointmentsPage() {
  const { addToast, refreshTick, triggerRefresh } = useVelora();
  const [tab, setTab] = useState('donors');
  const [donors, setDonors] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [banks, setBanks] = useState([]);
  const [bloodFilter, setBloodFilter] = useState('');

  const [donorModal, setDonorModal] = useState({ open: false, editing: null });
  const [donorForm, setDonorForm] = useState({
    name: '',
    age: 22,
    blood_group: 'O+',
    phone: '',
    city: 'Mumbai',
    email: '',
  });

  const [apptModal, setApptModal] = useState({ open: false, editing: null });
  const [apptForm, setApptForm] = useState({
    donor_id: 1,
    bank_id: 1,
    appointment_date: '2026-12-15',
    appointment_time: '10:00:00',
    purpose: 'Blood Donation',
    appointment_status: 'Scheduled',
    remarks: '',
  });

  useEffect(() => {
    Promise.all([
      bloodBankApi.donors.getAll(),
      bloodBankApi.appointments.getAll(),
      bloodBankApi.bloodBanks.getAll(),
    ])
      .then(([d, a, b]) => {
        setDonors(Array.isArray(d) ? d : []);
        setAppointments(Array.isArray(a) ? a : []);
        setBanks(Array.isArray(b) ? b : []);
      })
      .catch((err) => addToast(err.message, 'error'));
  }, [refreshTick, addToast]);

  const filteredDonors = bloodFilter
    ? donors.filter((d) => d.blood_group === bloodFilter)
    : donors;

  function openNewDonor() {
    setDonorForm({
      name: '',
      age: 22,
      blood_group: 'O+',
      phone: '',
      city: 'Unknown',
      email: '',
    });
    setDonorModal({ open: true, editing: null });
  }

  function openEditDonor(row) {
    setDonorForm({
      name: row.name,
      age: row.age,
      blood_group: row.blood_group,
      phone: row.phone || '',
      city: row.city || 'Unknown',
      email: row.email || '',
    });
    setDonorModal({ open: true, editing: row });
  }

  async function saveDonor(e) {
    e.preventDefault();
    try {
      const payload = {
        ...donorForm,
        age: Number(donorForm.age),
        city: donorForm.city.trim() || 'Unknown',
      };
      if (donorModal.editing) {
        await bloodBankApi.donors.update(donorModal.editing.donor_id, payload);
        addToast(`Donor #${donorModal.editing.donor_id} updated.`, 'success');
      } else {
        await bloodBankApi.donors.create(payload);
        addToast('New donor registered.', 'success');
      }
      setDonorModal({ open: false, editing: null });
      triggerRefresh();
    } catch (err) {
      addToast(err.message, 'error');
    }
  }

  async function deleteDonor(row) {
    if (!window.confirm(`Delete donor "${row.name}" (#${row.donor_id})?`)) return;
    try {
      await bloodBankApi.donors.remove(row.donor_id);
      addToast(`Deleted donor #${row.donor_id}.`, 'info');
      triggerRefresh();
    } catch (err) {
      addToast(err.message, 'error');
    }
  }

  function openNewAppt() {
    setApptForm({
      donor_id: donors[0]?.donor_id || 1,
      bank_id: banks[0]?.bank_id || 1,
      appointment_date: '2026-12-15',
      appointment_time: '10:00:00',
      purpose: 'Blood Donation',
      appointment_status: 'Scheduled',
      remarks: '',
    });
    setApptModal({ open: true, editing: null });
  }

  function openEditAppt(row) {
    setApptForm({
      donor_id: row.donor_id,
      bank_id: row.bank_id,
      appointment_date: row.appointment_date,
      appointment_time: row.appointment_time,
      purpose: row.purpose,
      appointment_status: row.appointment_status,
      remarks: row.remarks || '',
    });
    setApptModal({ open: true, editing: row });
  }

  async function saveAppt(e) {
    e.preventDefault();
    try {
      const payload = {
        ...apptForm,
        donor_id: Number(apptForm.donor_id),
        bank_id: Number(apptForm.bank_id),
        remarks: apptForm.remarks.trim() || null,
      };
      if (apptModal.editing) {
        await bloodBankApi.appointments.update(apptModal.editing.appointment_id, payload);
        addToast(`Appointment #${apptModal.editing.appointment_id} updated.`, 'success');
      } else {
        await bloodBankApi.appointments.create(payload);
        addToast('Appointment scheduled.', 'success');
      }
      setApptModal({ open: false, editing: null });
      triggerRefresh();
    } catch (err) {
      addToast(err.message, 'error');
    }
  }

  async function deleteAppt(row) {
    if (!window.confirm(`Delete appointment #${row.appointment_id}?`)) return;
    try {
      await bloodBankApi.appointments.remove(row.appointment_id);
      addToast(`Deleted appointment #${row.appointment_id}.`, 'info');
      triggerRefresh();
    } catch (err) {
      addToast(err.message, 'error');
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Donors & Appointments</h1>
          <p className="page-subtitle">
            Manage verified donors (<code>donor</code>) and scheduled bank visits (<code>appointment</code>).
          </p>
        </div>
      </div>

      <div className="tabs-bar">
        <button
          type="button"
          className={`tab-btn ${tab === 'donors' ? 'active' : ''}`}
          onClick={() => setTab('donors')}
        >
          <Users size={15} />
          Donors ({donors.length})
        </button>
        <button
          type="button"
          className={`tab-btn ${tab === 'appointments' ? 'active' : ''}`}
          onClick={() => setTab('appointments')}
        >
          <Calendar size={15} />
          Appointments ({appointments.length})
        </button>
      </div>

      {tab === 'donors' ? (
        <DataTable
          title="Registered Donors"
          subtitle="SQL Constraint: age >= 18 · phone & email UNIQUE"
          rows={filteredDonors}
          rowKey="donor_id"
          searchPlaceholder="Search name, city, phone, email..."
          onAdd={openNewDonor}
          addLabel="Register Donor"
          onEdit={openEditDonor}
          onDelete={deleteDonor}
          extraFilter={
            <select
              className="form-control"
              style={{ width: 'auto', padding: '0.45rem 0.7rem', fontSize: '0.84rem' }}
              value={bloodFilter}
              onChange={(e) => setBloodFilter(e.target.value)}
            >
              <option value="">All Blood Groups</option>
              {BLOOD_GROUPS.map((bg) => (
                <option key={bg} value={bg}>
                  {bg}
                </option>
              ))}
            </select>
          }
          columns={[
            { key: 'donor_id', label: 'ID', render: (r) => <span className="mono">#{r.donor_id}</span> },
            { key: 'name', label: 'Name', render: (r) => <strong>{r.name}</strong> },
            { key: 'age', label: 'Age' },
            { key: 'blood_group', label: 'Blood Group', render: (r) => <BloodBadge group={r.blood_group} /> },
            { key: 'phone', label: 'Phone', render: (r) => <span className="mono">{r.phone}</span> },
            { key: 'city', label: 'City' },
            { key: 'email', label: 'Email' },
          ]}
        />
      ) : (
        <DataTable
          title="Donor Appointments"
          subtitle="FK: donor_id -> donor · bank_id -> blood_bank"
          rows={appointments}
          rowKey="appointment_id"
          searchPlaceholder="Search purpose, status, remarks..."
          onAdd={openNewAppt}
          addLabel="Schedule Slot"
          onEdit={openEditAppt}
          onDelete={deleteAppt}
          columns={[
            { key: 'appointment_id', label: 'ID', render: (r) => <span className="mono">#{r.appointment_id}</span> },
            {
              key: 'donor_id',
              label: 'Donor',
              render: (r) => {
                const d = donors.find((x) => Number(x.donor_id) === Number(r.donor_id));
                return d ? `${d.name} (#${r.donor_id})` : `Donor #${r.donor_id}`;
              },
            },
            {
              key: 'bank_id',
              label: 'Blood Bank',
              render: (r) => {
                const b = banks.find((x) => Number(x.bank_id) === Number(r.bank_id));
                return b ? b.bank_name : `Bank #${r.bank_id}`;
              },
            },
            { key: 'appointment_date', label: 'Date', render: (r) => <span className="mono">{r.appointment_date}</span> },
            { key: 'appointment_time', label: 'Time', render: (r) => <span className="mono">{r.appointment_time}</span> },
            { key: 'purpose', label: 'Purpose' },
            { key: 'appointment_status', label: 'Status', render: (r) => <StatusBadge value={r.appointment_status} /> },
            { key: 'remarks', label: 'Remarks', render: (r) => r.remarks || '—' },
          ]}
        />
      )}

      {/* Donor Modal */}
      <Modal
        open={donorModal.open}
        title={donorModal.editing ? `Edit Donor #${donorModal.editing.donor_id}` : 'Register New Donor'}
        onClose={() => setDonorModal({ open: false, editing: null })}
        footer={
          <>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setDonorModal({ open: false, editing: null })}
            >
              Cancel
            </button>
            <button type="submit" form="donor-form" className="btn btn-primary">
              Save Donor
            </button>
          </>
        }
      >
        <form id="donor-form" className="form-grid" onSubmit={saveDonor}>
          <div className="form-field full">
            <label className="form-label">Full Name *</label>
            <input
              type="text"
              className="form-control"
              value={donorForm.name}
              onChange={(e) => setDonorForm({ ...donorForm, name: e.target.value })}
              required
            />
          </div>
          <div className="form-field">
            <label className="form-label">Age (min 18) *</label>
            <input
              type="number"
              min="18"
              className="form-control"
              value={donorForm.age}
              onChange={(e) => setDonorForm({ ...donorForm, age: e.target.value })}
              required
            />
          </div>
          <div className="form-field">
            <label className="form-label">Blood Group *</label>
            <select
              className="form-control"
              value={donorForm.blood_group}
              onChange={(e) => setDonorForm({ ...donorForm, blood_group: e.target.value })}
            >
              {BLOOD_GROUPS.map((bg) => (
                <option key={bg} value={bg}>
                  {bg}
                </option>
              ))}
            </select>
          </div>
          <div className="form-field">
            <label className="form-label">Phone (Unique)</label>
            <input
              type="text"
              className="form-control"
              value={donorForm.phone}
              onChange={(e) => setDonorForm({ ...donorForm, phone: e.target.value })}
              required
            />
          </div>
          <div className="form-field">
            <label className="form-label">City</label>
            <input
              type="text"
              className="form-control"
              value={donorForm.city}
              onChange={(e) => setDonorForm({ ...donorForm, city: e.target.value })}
            />
          </div>
          <div className="form-field full">
            <label className="form-label">Email (Unique)</label>
            <input
              type="email"
              className="form-control"
              value={donorForm.email}
              onChange={(e) => setDonorForm({ ...donorForm, email: e.target.value })}
              required
            />
          </div>
        </form>
      </Modal>

      {/* Appointment Modal */}
      <Modal
        open={apptModal.open}
        title={
          apptModal.editing
            ? `Edit Appointment #${apptModal.editing.appointment_id}`
            : 'Schedule Donor Appointment'
        }
        onClose={() => setApptModal({ open: false, editing: null })}
        footer={
          <>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setApptModal({ open: false, editing: null })}
            >
              Cancel
            </button>
            <button type="submit" form="appt-form" className="btn btn-primary">
              Save Appointment
            </button>
          </>
        }
      >
        <form id="appt-form" className="form-grid" onSubmit={saveAppt}>
          <div className="form-field">
            <label className="form-label">Donor *</label>
            <select
              className="form-control"
              value={apptForm.donor_id}
              onChange={(e) => setApptForm({ ...apptForm, donor_id: e.target.value })}
            >
              {donors.map((d) => (
                <option key={d.donor_id} value={d.donor_id}>
                  #{d.donor_id} {d.name} ({d.blood_group})
                </option>
              ))}
            </select>
          </div>
          <div className="form-field">
            <label className="form-label">Blood Bank *</label>
            <select
              className="form-control"
              value={apptForm.bank_id}
              onChange={(e) => setApptForm({ ...apptForm, bank_id: e.target.value })}
            >
              {banks.map((b) => (
                <option key={b.bank_id} value={b.bank_id}>
                  #{b.bank_id} {b.bank_name}
                </option>
              ))}
            </select>
          </div>
          <div className="form-field">
            <label className="form-label">Date *</label>
            <input
              type="date"
              className="form-control"
              value={apptForm.appointment_date}
              onChange={(e) => setApptForm({ ...apptForm, appointment_date: e.target.value })}
              required
            />
          </div>
          <div className="form-field">
            <label className="form-label">Time *</label>
            <input
              type="time"
              step="1"
              className="form-control"
              value={apptForm.appointment_time}
              onChange={(e) => setApptForm({ ...apptForm, appointment_time: e.target.value })}
              required
            />
          </div>
          <div className="form-field">
            <label className="form-label">Purpose *</label>
            <input
              type="text"
              className="form-control"
              value={apptForm.purpose}
              onChange={(e) => setApptForm({ ...apptForm, purpose: e.target.value })}
              required
            />
          </div>
          <div className="form-field">
            <label className="form-label">Status *</label>
            <select
              className="form-control"
              value={apptForm.appointment_status}
              onChange={(e) => setApptForm({ ...apptForm, appointment_status: e.target.value })}
            >
              <option value="Scheduled">Scheduled</option>
              <option value="Completed">Completed</option>
              <option value="Cancelled">Cancelled</option>
            </select>
          </div>
          <div className="form-field full">
            <label className="form-label">Remarks</label>
            <input
              type="text"
              className="form-control"
              value={apptForm.remarks}
              onChange={(e) => setApptForm({ ...apptForm, remarks: e.target.value })}
            />
          </div>
        </form>
      </Modal>
    </div>
  );
}
