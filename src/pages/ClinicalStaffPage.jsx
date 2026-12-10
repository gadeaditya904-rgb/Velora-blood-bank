import { useEffect, useId, useState } from 'react';
import { BriefcaseMedical, Stethoscope } from 'lucide-react';
import { GENDERS } from '../config/constants';
import { bloodBankApi } from '../api/services/bloodBankApi';
import { useVelora } from '../context/VeloraContext';
import DataTable from '../components/DataTable';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import { ErrorState } from '../components/StateFeedback';

export default function ClinicalStaffPage() {
  const { addToast, refreshTick, triggerRefresh } = useVelora();
  const idPrefix = useId();
  const [tab, setTab] = useState('doctors');
  const [doctors, setDoctors] = useState([]);
  const [staff, setStaff] = useState([]);
  const [hospitals, setHospitals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [saving, setSaving] = useState(false);
  const [confirmState, setConfirmState] = useState({ open: false, type: null, row: null });

  const [docModal, setDocModal] = useState({ open: false, editing: null });
  const [docForm, setDocForm] = useState({
    doctor_name: '',
    specilization: 'General',
    hospital_id: 1,
    phone: '',
    email: '',
    experience: 5,
    licence_number: '',
  });

  const [staffModal, setStaffModal] = useState({ open: false, editing: null });
  const [staffForm, setStaffForm] = useState({
    staff_name: '',
    gender: 'Male',
    phone: '',
    email: '',
    address: '',
    role: 'Helper',
    salary: 15000,
  });

  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError(null);
    Promise.all([
      bloodBankApi.doctors.getAll(),
      bloodBankApi.staff.getAll(),
      bloodBankApi.hospitals.getAll(),
    ])
      .then(([doc, st, hosp]) => {
        if (!active) return;
        setDoctors(Array.isArray(doc) ? doc : []);
        setStaff(Array.isArray(st) ? st : []);
        setHospitals(Array.isArray(hosp) ? hosp : []);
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

  function openNewDoc() {
    setDocForm({
      doctor_name: '',
      specilization: 'General',
      hospital_id: hospitals[0]?.hospital_id || 1,
      phone: '',
      email: '',
      experience: 5,
      licence_number: '',
    });
    setDocModal({ open: true, editing: null });
  }

  function openEditDoc(row) {
    setDocForm({
      doctor_name: row.doctor_name,
      specilization: row.specilization,
      hospital_id: row.hospital_id,
      phone: row.phone,
      email: row.email,
      experience: row.experience,
      licence_number: row.licence_number,
    });
    setDocModal({ open: true, editing: row });
  }

  async function saveDoc(e) {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...docForm,
        doctor_name: docForm.doctor_name.trim(),
        specilization: docForm.specilization.trim(),
        phone: docForm.phone.trim(),
        email: docForm.email.trim(),
        licence_number: docForm.licence_number.trim(),
        hospital_id: Number(docForm.hospital_id),
        experience: Number(docForm.experience),
      };
      if (docModal.editing) {
        await bloodBankApi.doctors.update(docModal.editing.doctor_id, payload);
        addToast(`Doctor #${docModal.editing.doctor_id} updated.`, 'success');
      } else {
        await bloodBankApi.doctors.create(payload);
        addToast('Doctor added.', 'success');
      }
      setDocModal({ open: false, editing: null });
      triggerRefresh();
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  }

  function requestDeleteDoc(row) {
    setConfirmState({ open: true, type: 'doctor', row });
  }

  function openNewStaff() {
    setStaffForm({
      staff_name: '',
      gender: 'Male',
      phone: '',
      email: '',
      address: '',
      role: 'Helper',
      salary: 15000,
    });
    setStaffModal({ open: true, editing: null });
  }

  function openEditStaff(row) {
    setStaffForm({
      staff_name: row.staff_name,
      gender: row.gender,
      phone: row.phone,
      email: row.email,
      address: row.address,
      role: row.role,
      salary: row.salary,
    });
    setStaffModal({ open: true, editing: row });
  }

  async function saveStaff(e) {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...staffForm,
        staff_name: staffForm.staff_name.trim(),
        phone: staffForm.phone.trim(),
        email: staffForm.email.trim(),
        address: staffForm.address.trim(),
        role: staffForm.role.trim(),
        salary: Number(staffForm.salary),
      };
      if (staffModal.editing) {
        await bloodBankApi.staff.update(staffModal.editing.staff_id, payload);
        addToast(`Staff #${staffModal.editing.staff_id} updated.`, 'success');
      } else {
        await bloodBankApi.staff.create(payload);
        addToast('Staff member added.', 'success');
      }
      setStaffModal({ open: false, editing: null });
      triggerRefresh();
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  }

  function requestDeleteStaff(row) {
    setConfirmState({ open: true, type: 'staff', row });
  }

  async function executeDelete() {
    if (!confirmState.row) return;
    setSaving(true);
    try {
      if (confirmState.type === 'doctor') {
        await bloodBankApi.doctors.remove(confirmState.row.doctor_id);
        addToast(`Deleted doctor #${confirmState.row.doctor_id}.`, 'info');
      } else {
        await bloodBankApi.staff.remove(confirmState.row.staff_id);
        addToast(`Deleted staff #${confirmState.row.staff_id}.`, 'info');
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
          <h1 className="page-title">Doctors & Staff</h1>
          <p className="page-subtitle">
            Manage affiliated physicians (<code>doctor</code>) and blood bank personnel (<code>staff</code>).
          </p>
        </div>
      </div>

      <div className="tabs-bar">
        <button
          type="button"
          className={`tab-btn ${tab === 'doctors' ? 'active' : ''}`}
          onClick={() => setTab('doctors')}
        >
          <Stethoscope size={15} />
          Doctors ({doctors.length})
        </button>
        <button
          type="button"
          className={`tab-btn ${tab === 'staff' ? 'active' : ''}`}
          onClick={() => setTab('staff')}
        >
          <BriefcaseMedical size={15} />
          Staff ({staff.length})
        </button>
      </div>

      {loadError && <ErrorState message={loadError} onRetry={triggerRefresh} />}

      {tab === 'doctors' ? (
        <DataTable
          title="Affiliated Doctors"
          subtitle="SQL Constraints: 10-digit phone UNIQUE · experience >= 0 · licence_number UNIQUE"
          rows={doctors}
          rowKey="doctor_id"
          loading={loading}
          searchPlaceholder="Search doctor, specialization, licence..."
          onAdd={openNewDoc}
          addLabel="Add Doctor"
          onEdit={openEditDoc}
          onDelete={requestDeleteDoc}
          columns={[
            { key: 'doctor_id', label: 'ID', render: (r) => <span className="mono">#{r.doctor_id}</span> },
            { key: 'doctor_name', label: 'Doctor Name', render: (r) => <strong>{r.doctor_name}</strong> },
            { key: 'specilization', label: 'Specialization' },
            {
              key: 'hospital_id',
              label: 'Hospital',
              render: (r) => {
                const h = hospitals.find((x) => Number(x.hospital_id) === Number(r.hospital_id));
                return h ? `#${h.hospital_id} ${h.Address} (${h.city})` : `Hospital #${r.hospital_id}`;
              },
            },
            { key: 'experience', label: 'Exp.', render: (r) => `${r.experience} yrs` },
            { key: 'licence_number', label: 'Licence', render: (r) => <span className="mono">{r.licence_number}</span> },
            { key: 'phone', label: 'Phone', render: (r) => <span className="mono">{r.phone}</span> },
          ]}
        />
      ) : (
        <DataTable
          title="Operations Staff"
          subtitle="SQL Constraints: 10-digit phone UNIQUE · salary > 0"
          rows={staff}
          rowKey="staff_id"
          loading={loading}
          searchPlaceholder="Search staff, role, address..."
          onAdd={openNewStaff}
          addLabel="Add Staff"
          onEdit={openEditStaff}
          onDelete={requestDeleteStaff}
          columns={[
            { key: 'staff_id', label: 'ID', render: (r) => <span className="mono">#{r.staff_id}</span> },
            { key: 'staff_name', label: 'Staff Name', render: (r) => <strong>{r.staff_name}</strong> },
            { key: 'role', label: 'Role' },
            { key: 'gender', label: 'Gender' },
            { key: 'phone', label: 'Phone', render: (r) => <span className="mono">{r.phone}</span> },
            { key: 'address', label: 'Address' },
            {
              key: 'salary',
              label: 'Salary',
              render: (r) => <span className="mono">₹{Number(r.salary).toLocaleString('en-IN')}</span>,
            },
          ]}
        />
      )}

      {/* Doctor Modal */}
      <Modal
        open={docModal.open}
        title={docModal.editing ? `Edit Doctor #${docModal.editing.doctor_id}` : 'Add Affiliated Doctor'}
        onClose={() => setDocModal({ open: false, editing: null })}
        footer={
          <>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setDocModal({ open: false, editing: null })}
            >
              Cancel
            </button>
            <button type="submit" form="doc-form" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving...' : 'Save Doctor'}
            </button>
          </>
        }
      >
        <form id="doc-form" className="form-grid" onSubmit={saveDoc}>
          <div className="form-field">
            <label className="form-label" htmlFor={`${idPrefix}-doc-name`}>Doctor Name *</label>
            <input
              id={`${idPrefix}-doc-name`}
              name="doctor_name"
              type="text"
              autoComplete="name"
              className="form-control"
              value={docForm.doctor_name}
              onChange={(e) => setDocForm({ ...docForm, doctor_name: e.target.value })}
              required
            />
          </div>
          <div className="form-field">
            <label className="form-label" htmlFor={`${idPrefix}-doc-spec`}>Specialization (SQL: specilization) *</label>
            <input
              id={`${idPrefix}-doc-spec`}
              name="specilization"
              type="text"
              className="form-control"
              value={docForm.specilization}
              onChange={(e) => setDocForm({ ...docForm, specilization: e.target.value })}
              required
            />
          </div>
          <div className="form-field">
            <label className="form-label" htmlFor={`${idPrefix}-doc-hosp`}>Hospital *</label>
            <select
              id={`${idPrefix}-doc-hosp`}
              name="hospital_id"
              className="form-control"
              value={docForm.hospital_id}
              onChange={(e) => setDocForm({ ...docForm, hospital_id: e.target.value })}
            >
              {hospitals.map((h) => (
                <option key={h.hospital_id} value={h.hospital_id}>
                  #{h.hospital_id} {h.Address} ({h.city})
                </option>
              ))}
            </select>
          </div>
          <div className="form-field">
            <label className="form-label" htmlFor={`${idPrefix}-doc-exp`}>Experience (years, ≥ 0) *</label>
            <input
              id={`${idPrefix}-doc-exp`}
              name="experience"
              type="number"
              min="0"
              className="form-control"
              value={docForm.experience}
              onChange={(e) => setDocForm({ ...docForm, experience: e.target.value })}
              required
            />
          </div>
          <div className="form-field">
            <label className="form-label" htmlFor={`${idPrefix}-doc-phone`}>Phone (10 digits, Unique) *</label>
            <input
              id={`${idPrefix}-doc-phone`}
              name="phone"
              type="tel"
              inputMode="numeric"
              pattern="\d{10}"
              maxLength={10}
              title="Enter exactly 10 digits"
              className="form-control"
              value={docForm.phone}
              onChange={(e) => setDocForm({ ...docForm, phone: e.target.value })}
              required
            />
          </div>
          <div className="form-field">
            <label className="form-label" htmlFor={`${idPrefix}-doc-licence`}>Licence Number (Unique) *</label>
            <input
              id={`${idPrefix}-doc-licence`}
              name="licence_number"
              type="text"
              className="form-control"
              value={docForm.licence_number}
              onChange={(e) => setDocForm({ ...docForm, licence_number: e.target.value })}
              required
            />
          </div>
          <div className="form-field full">
            <label className="form-label" htmlFor={`${idPrefix}-doc-email`}>Email (Unique) *</label>
            <input
              id={`${idPrefix}-doc-email`}
              name="email"
              type="email"
              autoComplete="email"
              className="form-control"
              value={docForm.email}
              onChange={(e) => setDocForm({ ...docForm, email: e.target.value })}
              required
            />
          </div>
        </form>
      </Modal>

      {/* Staff Modal */}
      <Modal
        open={staffModal.open}
        title={staffModal.editing ? `Edit Staff #${staffModal.editing.staff_id}` : 'Add Staff Member'}
        onClose={() => setStaffModal({ open: false, editing: null })}
        footer={
          <>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setStaffModal({ open: false, editing: null })}
            >
              Cancel
            </button>
            <button type="submit" form="staff-form" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving...' : 'Save Staff'}
            </button>
          </>
        }
      >
        <form id="staff-form" className="form-grid" onSubmit={saveStaff}>
          <div className="form-field">
            <label className="form-label" htmlFor={`${idPrefix}-staff-name`}>Staff Name *</label>
            <input
              id={`${idPrefix}-staff-name`}
              name="staff_name"
              type="text"
              autoComplete="name"
              className="form-control"
              value={staffForm.staff_name}
              onChange={(e) => setStaffForm({ ...staffForm, staff_name: e.target.value })}
              required
            />
          </div>
          <div className="form-field">
            <label className="form-label" htmlFor={`${idPrefix}-staff-gender`}>Gender *</label>
            <select
              id={`${idPrefix}-staff-gender`}
              name="gender"
              className="form-control"
              value={staffForm.gender}
              onChange={(e) => setStaffForm({ ...staffForm, gender: e.target.value })}
            >
              {GENDERS.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </div>
          <div className="form-field">
            <label className="form-label" htmlFor={`${idPrefix}-staff-role`}>Role *</label>
            <input
              id={`${idPrefix}-staff-role`}
              name="role"
              type="text"
              className="form-control"
              value={staffForm.role}
              onChange={(e) => setStaffForm({ ...staffForm, role: e.target.value })}
              required
            />
          </div>
          <div className="form-field">
            <label className="form-label" htmlFor={`${idPrefix}-staff-salary`}>Salary (&gt; 0) *</label>
            <input
              id={`${idPrefix}-staff-salary`}
              name="salary"
              type="number"
              min="1"
              step="0.01"
              className="form-control"
              value={staffForm.salary}
              onChange={(e) => setStaffForm({ ...staffForm, salary: e.target.value })}
              required
            />
          </div>
          <div className="form-field">
            <label className="form-label" htmlFor={`${idPrefix}-staff-phone`}>Phone (10 digits, Unique) *</label>
            <input
              id={`${idPrefix}-staff-phone`}
              name="phone"
              type="tel"
              inputMode="numeric"
              pattern="\d{10}"
              maxLength={10}
              title="Enter exactly 10 digits"
              className="form-control"
              value={staffForm.phone}
              onChange={(e) => setStaffForm({ ...staffForm, phone: e.target.value })}
              required
            />
          </div>
          <div className="form-field">
            <label className="form-label" htmlFor={`${idPrefix}-staff-email`}>Email (Unique) *</label>
            <input
              id={`${idPrefix}-staff-email`}
              name="email"
              type="email"
              autoComplete="email"
              className="form-control"
              value={staffForm.email}
              onChange={(e) => setStaffForm({ ...staffForm, email: e.target.value })}
              required
            />
          </div>
          <div className="form-field full">
            <label className="form-label" htmlFor={`${idPrefix}-staff-addr`}>Address *</label>
            <input
              id={`${idPrefix}-staff-addr`}
              name="address"
              type="text"
              autoComplete="street-address"
              className="form-control"
              value={staffForm.address}
              onChange={(e) => setStaffForm({ ...staffForm, address: e.target.value })}
              required
            />
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={confirmState.open}
        title={confirmState.type === 'doctor' ? 'Delete Doctor' : 'Delete Staff Member'}
        message={
          confirmState.type === 'doctor'
            ? `Delete "${confirmState.row?.doctor_name}" (#${confirmState.row?.doctor_id})?`
            : `Delete "${confirmState.row?.staff_name}" (#${confirmState.row?.staff_id})?`
        }
        busy={saving}
        onConfirm={executeDelete}
        onCancel={() => setConfirmState({ open: false, type: null, row: null })}
      />
    </div>
  );
}
