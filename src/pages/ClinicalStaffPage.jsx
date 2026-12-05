import { useEffect, useState } from 'react';
import { BriefcaseMedical, Stethoscope } from 'lucide-react';
import { bloodBankApi } from '../api/services/bloodBankApi';
import { useVelora } from '../context/VeloraContext';
import DataTable from '../components/DataTable';
import Modal from '../components/Modal';

export default function ClinicalStaffPage() {
  const { addToast, refreshTick, triggerRefresh } = useVelora();
  const [tab, setTab] = useState('doctors');
  const [doctors, setDoctors] = useState([]);
  const [staff, setStaff] = useState([]);
  const [hospitals, setHospitals] = useState([]);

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
    Promise.all([
      bloodBankApi.doctors.getAll(),
      bloodBankApi.staff.getAll(),
      bloodBankApi.hospitals.getAll(),
    ])
      .then(([doc, st, hosp]) => {
        setDoctors(Array.isArray(doc) ? doc : []);
        setStaff(Array.isArray(st) ? st : []);
        setHospitals(Array.isArray(hosp) ? hosp : []);
      })
      .catch((err) => addToast(err.message, 'error'));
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
    try {
      const payload = {
        ...docForm,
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
    }
  }

  async function deleteDoc(row) {
    if (!window.confirm(`Delete "${row.doctor_name}" (#${row.doctor_id})?`)) return;
    try {
      await bloodBankApi.doctors.remove(row.doctor_id);
      addToast(`Deleted doctor #${row.doctor_id}.`, 'info');
      triggerRefresh();
    } catch (err) {
      addToast(err.message, 'error');
    }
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
    try {
      const payload = {
        ...staffForm,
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
    }
  }

  async function deleteStaff(row) {
    if (!window.confirm(`Delete "${row.staff_name}" (#${row.staff_id})?`)) return;
    try {
      await bloodBankApi.staff.remove(row.staff_id);
      addToast(`Deleted staff #${row.staff_id}.`, 'info');
      triggerRefresh();
    } catch (err) {
      addToast(err.message, 'error');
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

      {tab === 'doctors' ? (
        <DataTable
          title="Affiliated Doctors"
          subtitle="SQL Constraints: 10-digit phone UNIQUE · experience >= 0 · licence_number UNIQUE"
          rows={doctors}
          rowKey="doctor_id"
          searchPlaceholder="Search doctor, specialization, licence..."
          onAdd={openNewDoc}
          addLabel="Add Doctor"
          onEdit={openEditDoc}
          onDelete={deleteDoc}
          columns={[
            { key: 'doctor_id', label: 'ID', render: (r) => <span className="mono">#{r.doctor_id}</span> },
            { key: 'doctor_name', label: 'Doctor Name', render: (r) => <strong>{r.doctor_name}</strong> },
            { key: 'specilization', label: 'Specialization' },
            { key: 'hospital_id', label: 'Hospital', render: (r) => <span className="mono">Hospital #{r.hospital_id}</span> },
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
          searchPlaceholder="Search staff, role, address..."
          onAdd={openNewStaff}
          addLabel="Add Staff"
          onEdit={openEditStaff}
          onDelete={deleteStaff}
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
            <button type="submit" form="doc-form" className="btn btn-primary">
              Save Doctor
            </button>
          </>
        }
      >
        <form id="doc-form" className="form-grid" onSubmit={saveDoc}>
          <div className="form-field">
            <label className="form-label">Doctor Name *</label>
            <input
              type="text"
              className="form-control"
              value={docForm.doctor_name}
              onChange={(e) => setDocForm({ ...docForm, doctor_name: e.target.value })}
              required
            />
          </div>
          <div className="form-field">
            <label className="form-label">Specialization (SQL: specilization) *</label>
            <input
              type="text"
              className="form-control"
              value={docForm.specilization}
              onChange={(e) => setDocForm({ ...docForm, specilization: e.target.value })}
              required
            />
          </div>
          <div className="form-field">
            <label className="form-label">Hospital *</label>
            <select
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
            <label className="form-label">Experience (years, ≥ 0) *</label>
            <input
              type="number"
              min="0"
              className="form-control"
              value={docForm.experience}
              onChange={(e) => setDocForm({ ...docForm, experience: e.target.value })}
              required
            />
          </div>
          <div className="form-field">
            <label className="form-label">Phone (10 digits, Unique) *</label>
            <input
              type="text"
              pattern="\d{10}"
              maxLength={10}
              className="form-control"
              value={docForm.phone}
              onChange={(e) => setDocForm({ ...docForm, phone: e.target.value })}
              required
            />
          </div>
          <div className="form-field">
            <label className="form-label">Licence Number (Unique) *</label>
            <input
              type="text"
              className="form-control"
              value={docForm.licence_number}
              onChange={(e) => setDocForm({ ...docForm, licence_number: e.target.value })}
              required
            />
          </div>
          <div className="form-field full">
            <label className="form-label">Email (Unique) *</label>
            <input
              type="email"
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
            <button type="submit" form="staff-form" className="btn btn-primary">
              Save Staff
            </button>
          </>
        }
      >
        <form id="staff-form" className="form-grid" onSubmit={saveStaff}>
          <div className="form-field">
            <label className="form-label">Staff Name *</label>
            <input
              type="text"
              className="form-control"
              value={staffForm.staff_name}
              onChange={(e) => setStaffForm({ ...staffForm, staff_name: e.target.value })}
              required
            />
          </div>
          <div className="form-field">
            <label className="form-label">Gender *</label>
            <select
              className="form-control"
              value={staffForm.gender}
              onChange={(e) => setStaffForm({ ...staffForm, gender: e.target.value })}
            >
              <option value="Male">Male</option>
              <option value="Female">Female</option>
              <option value="Other">Other</option>
            </select>
          </div>
          <div className="form-field">
            <label className="form-label">Role *</label>
            <input
              type="text"
              className="form-control"
              value={staffForm.role}
              onChange={(e) => setStaffForm({ ...staffForm, role: e.target.value })}
              required
            />
          </div>
          <div className="form-field">
            <label className="form-label">Salary (&gt; 0) *</label>
            <input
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
            <label className="form-label">Phone (10 digits, Unique) *</label>
            <input
              type="text"
              pattern="\d{10}"
              maxLength={10}
              className="form-control"
              value={staffForm.phone}
              onChange={(e) => setStaffForm({ ...staffForm, phone: e.target.value })}
              required
            />
          </div>
          <div className="form-field">
            <label className="form-label">Email (Unique) *</label>
            <input
              type="email"
              className="form-control"
              value={staffForm.email}
              onChange={(e) => setStaffForm({ ...staffForm, email: e.target.value })}
              required
            />
          </div>
          <div className="form-field full">
            <label className="form-label">Address *</label>
            <input
              type="text"
              className="form-control"
              value={staffForm.address}
              onChange={(e) => setStaffForm({ ...staffForm, address: e.target.value })}
              required
            />
          </div>
        </form>
      </Modal>
    </div>
  );
}
