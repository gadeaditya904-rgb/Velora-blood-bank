import { useEffect, useId, useState } from 'react';
import { Calendar, Users } from 'lucide-react';
import { APPOINTMENT_STATUSES, BLOOD_GROUPS } from '../config/constants';
import { bloodBankApi } from '../api/services/bloodBankApi';
import { useVelora } from '../context/VeloraContext';
import DataTable from '../components/DataTable';
import Modal from '../components/Modal';
import AnimatedNumber from '../components/AnimatedNumber';
import ConfirmDialog from '../components/ConfirmDialog';
import BloodBadge from '../components/BloodBadge';
import StatusBadge from '../components/StatusBadge';
import { ErrorState } from '../components/StateFeedback';

export default function DonorsAppointmentsPage() {
  const { addToast, refreshTick, triggerRefresh } = useVelora();
  const idPrefix = useId();
  const [tab, setTab] = useState('donors');
  const [donors, setDonors] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [banks, setBanks] = useState([]);
  const [bloodFilter, setBloodFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [saving, setSaving] = useState(false);
  const [confirmState, setConfirmState] = useState({ open: false, type: null, row: null });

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
    let active = true;
    setLoading(true);
    setLoadError(null);
    Promise.all([
      bloodBankApi.donors.getAll(),
      bloodBankApi.appointments.getAll(),
      bloodBankApi.bloodBanks.getAll(),
    ])
      .then(([d, a, b]) => {
        if (!active) return;
        setDonors(Array.isArray(d) ? d : []);
        setAppointments(Array.isArray(a) ? a : []);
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
    setSaving(true);
    try {
      const payload = {
        ...donorForm,
        name: donorForm.name.trim(),
        age: Number(donorForm.age),
        city: donorForm.city.trim() || 'Unknown',
        phone: donorForm.phone.trim(),
        email: donorForm.email.trim(),
      };
      if (donorModal.editing) {
        await bloodBankApi.donors.update(donorModal.editing.donor_id, payload);
        addToast(`Donor ${donorModal.editing.donor_id} updated.`, 'success');
      } else {
        await bloodBankApi.donors.create(payload);
        addToast('New donor registered.', 'success');
      }
      setDonorModal({ open: false, editing: null });
      triggerRefresh(['donors']);
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  }

  function requestDeleteDonor(row) {
    setConfirmState({ open: true, type: 'donor', row });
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
    setSaving(true);
    try {
      const payload = {
        ...apptForm,
        donor_id: Number(apptForm.donor_id),
        bank_id: Number(apptForm.bank_id),
        remarks: apptForm.remarks.trim() || null,
      };
      if (apptModal.editing) {
        await bloodBankApi.appointments.update(apptModal.editing.appointment_id, payload);
        addToast(`Appointment ${apptModal.editing.appointment_id} updated.`, 'success');
      } else {
        await bloodBankApi.appointments.create(payload);
        addToast('Appointment scheduled.', 'success');
      }
      setApptModal({ open: false, editing: null });
      triggerRefresh([]);
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  }

  function requestDeleteAppt(row) {
    setConfirmState({ open: true, type: 'appt', row });
  }

  async function executeDelete() {
    if (!confirmState.row) return;
    setSaving(true);
    try {
      if (confirmState.type === 'donor') {
        await bloodBankApi.donors.remove(confirmState.row.donor_id);
        addToast(`Deleted donor ${confirmState.row.donor_id}.`, 'info');
      } else {
        await bloodBankApi.appointments.remove(confirmState.row.appointment_id);
        addToast(`Deleted appointment ${confirmState.row.appointment_id}.`, 'info');
      }
      setConfirmState({ open: false, type: null, row: null });
      triggerRefresh(confirmState.type === 'donor' ? ['donors'] : []);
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
          Donors (<AnimatedNumber value={donors.length} />)
        </button>
        <button
          type="button"
          className={`tab-btn ${tab === 'appointments' ? 'active' : ''}`}
          onClick={() => setTab('appointments')}
        >
          <Calendar size={15} />
          Appointments (<AnimatedNumber value={appointments.length} />)
        </button>
      </div>

      {loadError && <ErrorState message={loadError} onRetry={triggerRefresh} />}

      {tab === 'donors' ? (
        <DataTable
          title="Registered Donors"
          rows={filteredDonors}
          rowKey="donor_id"
          loading={loading}
          searchPlaceholder="Search name, city, phone, email..."
          onAdd={openNewDonor}
          addLabel="Register Donor"
          onEdit={openEditDonor}
          onDelete={requestDeleteDonor}
          extraFilter={
            <select
              aria-label="Filter donors by blood group"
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
            { key: 'donor_id', label: 'ID', render: (r) => <span className="record-id mono">{r.donor_id}</span> },
            { key: 'name', label: 'Name', render: (r) => <span className="donor-name-cell"><span className="donor-table-avatar" aria-hidden="true">{String(r.name || 'D').trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase()}</span><strong>{r.name}</strong></span> },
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
          rows={appointments}
          rowKey="appointment_id"
          loading={loading}
          searchPlaceholder="Search purpose, status, remarks..."
          onAdd={openNewAppt}
          addLabel="Schedule Slot"
          onEdit={openEditAppt}
          onDelete={requestDeleteAppt}
          columns={[
            { key: 'appointment_id', label: 'ID', render: (r) => <span className="record-id mono">{r.appointment_id}</span> },
            {
              key: 'donor_id',
              label: 'Donor',
              render: (r) => {
                const d = donors.find((x) => Number(x.donor_id) === Number(r.donor_id));
                return d ? `${d.name} (${r.donor_id})` : `Donor ${r.donor_id}`;
              },
            },
            {
              key: 'bank_id',
              label: 'Blood Bank',
              render: (r) => {
                const b = banks.find((x) => Number(x.bank_id) === Number(r.bank_id));
                return b ? b.bank_name : `Bank ${r.bank_id}`;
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
        title={donorModal.editing ? `Edit Donor ${donorModal.editing.donor_id}` : 'Register New Donor'}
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
            <button type="submit" form="donor-form" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving...' : 'Save Donor'}
            </button>
          </>
        }
      >
        <form id="donor-form" className="form-grid" onSubmit={saveDonor}>
          <div className="form-field full">
            <label className="form-label" htmlFor={`${idPrefix}-donor-name`}>Full Name *</label>
            <input
              id={`${idPrefix}-donor-name`}
              name="name"
              type="text"
              autoComplete="name"
              className="form-control"
              value={donorForm.name}
              onChange={(e) => setDonorForm({ ...donorForm, name: e.target.value })}
              required
            />
          </div>
          <div className="form-field">
            <label className="form-label" htmlFor={`${idPrefix}-donor-age`}>Age (min 18) *</label>
            <input
              id={`${idPrefix}-donor-age`}
              name="age"
              type="number"
              min="18"
              max="100"
              className="form-control"
              value={donorForm.age}
              onChange={(e) => setDonorForm({ ...donorForm, age: e.target.value })}
              required
            />
          </div>
          <div className="form-field">
            <label className="form-label" htmlFor={`${idPrefix}-donor-group`}>Blood Group *</label>
            <select
              id={`${idPrefix}-donor-group`}
              name="blood_group"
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
            <label className="form-label" htmlFor={`${idPrefix}-donor-phone`}>Phone (Unique) *</label>
            <input
              id={`${idPrefix}-donor-phone`}
              name="phone"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              pattern="\d{10,15}"
              title="Enter 10 to 15 digits"
              className="form-control"
              value={donorForm.phone}
              onChange={(e) => setDonorForm({ ...donorForm, phone: e.target.value })}
              required
            />
          </div>
          <div className="form-field">
            <label className="form-label" htmlFor={`${idPrefix}-donor-city`}>City</label>
            <input
              id={`${idPrefix}-donor-city`}
              name="city"
              type="text"
              autoComplete="address-level2"
              className="form-control"
              value={donorForm.city}
              onChange={(e) => setDonorForm({ ...donorForm, city: e.target.value })}
            />
          </div>
          <div className="form-field full">
            <label className="form-label" htmlFor={`${idPrefix}-donor-email`}>Email (Unique) *</label>
            <input
              id={`${idPrefix}-donor-email`}
              name="email"
              type="email"
              autoComplete="email"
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
            ? `Edit Appointment ${apptModal.editing.appointment_id}`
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
            <button type="submit" form="appt-form" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving...' : 'Save Appointment'}
            </button>
          </>
        }
      >
        <form id="appt-form" className="form-grid" onSubmit={saveAppt}>
          <div className="form-field">
            <label className="form-label" htmlFor={`${idPrefix}-appt-donor`}>Donor *</label>
            <select
              id={`${idPrefix}-appt-donor`}
              name="donor_id"
              className="form-control"
              value={apptForm.donor_id}
              onChange={(e) => setApptForm({ ...apptForm, donor_id: e.target.value })}
            >
              {donors.map((d) => (
                <option key={d.donor_id} value={d.donor_id}>
                  {d.donor_id} {d.name} ({d.blood_group})
                </option>
              ))}
            </select>
          </div>
          <div className="form-field">
            <label className="form-label" htmlFor={`${idPrefix}-appt-bank`}>Blood Bank *</label>
            <select
              id={`${idPrefix}-appt-bank`}
              name="bank_id"
              className="form-control"
              value={apptForm.bank_id}
              onChange={(e) => setApptForm({ ...apptForm, bank_id: e.target.value })}
            >
              {banks.map((b) => (
                <option key={b.bank_id} value={b.bank_id}>
                  {b.bank_id} {b.bank_name}
                </option>
              ))}
            </select>
          </div>
          <div className="form-field">
            <label className="form-label" htmlFor={`${idPrefix}-appt-date`}>Date *</label>
            <input
              id={`${idPrefix}-appt-date`}
              name="appointment_date"
              type="date"
              className="form-control"
              value={apptForm.appointment_date}
              onChange={(e) => setApptForm({ ...apptForm, appointment_date: e.target.value })}
              required
            />
          </div>
          <div className="form-field">
            <label className="form-label" htmlFor={`${idPrefix}-appt-time`}>Time *</label>
            <input
              id={`${idPrefix}-appt-time`}
              name="appointment_time"
              type="time"
              step="1"
              className="form-control"
              value={apptForm.appointment_time}
              onChange={(e) => setApptForm({ ...apptForm, appointment_time: e.target.value })}
              required
            />
          </div>
          <div className="form-field">
            <label className="form-label" htmlFor={`${idPrefix}-appt-purpose`}>Purpose *</label>
            <input
              id={`${idPrefix}-appt-purpose`}
              name="purpose"
              type="text"
              className="form-control"
              value={apptForm.purpose}
              onChange={(e) => setApptForm({ ...apptForm, purpose: e.target.value })}
              required
            />
          </div>
          <div className="form-field">
            <label className="form-label" htmlFor={`${idPrefix}-appt-status`}>Status *</label>
            <select
              id={`${idPrefix}-appt-status`}
              name="appointment_status"
              className="form-control"
              value={apptForm.appointment_status}
              onChange={(e) => setApptForm({ ...apptForm, appointment_status: e.target.value })}
            >
              {APPOINTMENT_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>
          <div className="form-field full">
            <label className="form-label" htmlFor={`${idPrefix}-appt-remarks`}>Remarks</label>
            <input
              id={`${idPrefix}-appt-remarks`}
              name="remarks"
              type="text"
              className="form-control"
              value={apptForm.remarks}
              onChange={(e) => setApptForm({ ...apptForm, remarks: e.target.value })}
            />
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={confirmState.open}
        title={confirmState.type === 'donor' ? 'Delete Donor' : 'Delete Appointment'}
        message={
          confirmState.type === 'donor'
            ? `Delete donor "${confirmState.row?.name}" (${confirmState.row?.donor_id})?`
            : `Delete appointment ${confirmState.row?.appointment_id}?`
        }
        busy={saving}
        onConfirm={executeDelete}
        onCancel={() => setConfirmState({ open: false, type: null, row: null })}
      />
    </div>
  );
}
