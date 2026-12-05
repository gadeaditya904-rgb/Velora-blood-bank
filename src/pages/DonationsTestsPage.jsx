import { useEffect, useState } from 'react';
import { Droplet, FlaskConical } from 'lucide-react';
import { BLOOD_GROUPS } from '../data/mockDatabase';
import { bloodBankApi } from '../api/services/bloodBankApi';
import { useVelora } from '../context/VeloraContext';
import DataTable from '../components/DataTable';
import Modal from '../components/Modal';
import BloodBadge from '../components/BloodBadge';
import StatusBadge from '../components/StatusBadge';

export default function DonationsTestsPage() {
  const { addToast, refreshTick, triggerRefresh } = useVelora();
  const [tab, setTab] = useState('donations');
  const [donations, setDonations] = useState([]);
  const [tests, setTests] = useState([]);
  const [donors, setDonors] = useState([]);
  const [banks, setBanks] = useState([]);

  const [donationModal, setDonationModal] = useState({ open: false, editing: null });
  const [donationForm, setDonationForm] = useState({
    donor_id: 1,
    bank_id: 1,
    donation_date: '2026-12-05',
    blood_group: 'A+',
    quantity: 250,
    hemoglobin_level: 14,
    donation_status: 'done',
  });

  const [testModal, setTestModal] = useState({ open: false, editing: null });
  const [testForm, setTestForm] = useState({
    donation_id: 1,
    donor_id: 1,
    blood_group: 'A+',
    HIV_result: 'Negative',
    Hepatitis_result: 'Negative',
    malaria_result: 'Negative',
    test_date: '2026-12-05',
  });

  useEffect(() => {
    Promise.all([
      bloodBankApi.donations.getAll(),
      bloodBankApi.bloodTests.getAll(),
      bloodBankApi.donors.getAll(),
      bloodBankApi.bloodBanks.getAll(),
    ])
      .then(([dn, bt, d, b]) => {
        setDonations(Array.isArray(dn) ? dn : []);
        setTests(Array.isArray(bt) ? bt : []);
        setDonors(Array.isArray(d) ? d : []);
        setBanks(Array.isArray(b) ? b : []);
      })
      .catch((err) => addToast(err.message, 'error'));
  }, [refreshTick, addToast]);

  function openNewDonation() {
    setDonationForm({
      donor_id: donors[0]?.donor_id || 1,
      bank_id: banks[0]?.bank_id || 1,
      donation_date: '2026-12-05',
      blood_group: donors[0]?.blood_group || 'A+',
      quantity: 250,
      hemoglobin_level: 14,
      donation_status: 'done',
    });
    setDonationModal({ open: true, editing: null });
  }

  function openEditDonation(row) {
    setDonationForm({
      donor_id: row.donor_id,
      bank_id: row.bank_id,
      donation_date: row.donation_date,
      blood_group: row.blood_group,
      quantity: row.quantity,
      hemoglobin_level: row.hemoglobin_level,
      donation_status: row.donation_status,
    });
    setDonationModal({ open: true, editing: row });
  }

  async function saveDonation(e) {
    e.preventDefault();
    try {
      const payload = {
        ...donationForm,
        donor_id: Number(donationForm.donor_id),
        bank_id: Number(donationForm.bank_id),
        quantity: Number(donationForm.quantity),
        hemoglobin_level: Number(donationForm.hemoglobin_level),
      };
      if (donationModal.editing) {
        await bloodBankApi.donations.update(donationModal.editing.donation_id, payload);
        addToast(`Donation #${donationModal.editing.donation_id} updated.`, 'success');
      } else {
        await bloodBankApi.donations.create(payload);
        addToast('Donation recorded.', 'success');
      }
      setDonationModal({ open: false, editing: null });
      triggerRefresh();
    } catch (err) {
      addToast(err.message, 'error');
    }
  }

  async function deleteDonation(row) {
    if (!window.confirm(`Delete donation #${row.donation_id}?`)) return;
    try {
      await bloodBankApi.donations.remove(row.donation_id);
      addToast(`Deleted donation #${row.donation_id}.`, 'info');
      triggerRefresh();
    } catch (err) {
      addToast(err.message, 'error');
    }
  }

  function openNewTest() {
    setTestForm({
      donation_id: donations[0]?.donation_id || 1,
      donor_id: donors[0]?.donor_id || 1,
      blood_group: 'A+',
      HIV_result: 'Negative',
      Hepatitis_result: 'Negative',
      malaria_result: 'Negative',
      test_date: '2026-12-05',
    });
    setTestModal({ open: true, editing: null });
  }

  function openEditTest(row) {
    setTestForm({
      donation_id: row.donation_id,
      donor_id: row.donor_id,
      blood_group: row.blood_group,
      HIV_result: row.HIV_result,
      Hepatitis_result: row.Hepatitis_result,
      malaria_result: row.malaria_result,
      test_date: row.test_date,
    });
    setTestModal({ open: true, editing: row });
  }

  async function saveTest(e) {
    e.preventDefault();
    try {
      const payload = {
        ...testForm,
        donation_id: Number(testForm.donation_id),
        donor_id: Number(testForm.donor_id),
      };
      if (testModal.editing) {
        await bloodBankApi.bloodTests.update(testModal.editing.test_id, payload);
        addToast(`Blood test #${testModal.editing.test_id} updated.`, 'success');
      } else {
        await bloodBankApi.bloodTests.create(payload);
        addToast('Lab screening recorded.', 'success');
      }
      setTestModal({ open: false, editing: null });
      triggerRefresh();
    } catch (err) {
      addToast(err.message, 'error');
    }
  }

  async function deleteTest(row) {
    if (!window.confirm(`Delete blood test #${row.test_id}?`)) return;
    try {
      await bloodBankApi.bloodTests.remove(row.test_id);
      addToast(`Deleted blood test #${row.test_id}.`, 'info');
      triggerRefresh();
    } catch (err) {
      addToast(err.message, 'error');
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Donations & Lab Screening</h1>
          <p className="page-subtitle">
            Track collection volume (<code>blood_donation</code>) and infectious disease screening (<code>blood_test</code>).
          </p>
        </div>
      </div>

      <div className="tabs-bar">
        <button
          type="button"
          className={`tab-btn ${tab === 'donations' ? 'active' : ''}`}
          onClick={() => setTab('donations')}
        >
          <Droplet size={15} />
          Blood Donations ({donations.length})
        </button>
        <button
          type="button"
          className={`tab-btn ${tab === 'tests' ? 'active' : ''}`}
          onClick={() => setTab('tests')}
        >
          <FlaskConical size={15} />
          Lab Screening Tests ({tests.length})
        </button>
      </div>

      {tab === 'donations' ? (
        <DataTable
          title="Blood Donation Records"
          subtitle="SQL Constraint: quantity < 350 ml · donation_status IN ('pending','done')"
          rows={donations}
          rowKey="donation_id"
          searchPlaceholder="Search blood group, status, date..."
          onAdd={openNewDonation}
          addLabel="Record Donation"
          onEdit={openEditDonation}
          onDelete={deleteDonation}
          columns={[
            { key: 'donation_id', label: 'ID', render: (r) => <span className="mono">#{r.donation_id}</span> },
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
              label: 'Bank',
              render: (r) => {
                const b = banks.find((x) => Number(x.bank_id) === Number(r.bank_id));
                return b ? b.bank_name : `Bank #${r.bank_id}`;
              },
            },
            { key: 'donation_date', label: 'Date', render: (r) => <span className="mono">{r.donation_date}</span> },
            { key: 'blood_group', label: 'Group', render: (r) => <BloodBadge group={r.blood_group} /> },
            { key: 'quantity', label: 'Quantity', render: (r) => `${r.quantity} ml` },
            { key: 'hemoglobin_level', label: 'Hemoglobin', render: (r) => `${r.hemoglobin_level} g/dL` },
            { key: 'donation_status', label: 'Status', render: (r) => <StatusBadge value={r.donation_status} /> },
          ]}
        />
      ) : (
        <DataTable
          title="Infectious Screening Results"
          subtitle="HIV, Hepatitis, and Malaria screening per donation"
          rows={tests}
          rowKey="test_id"
          searchPlaceholder="Search test result, blood group..."
          onAdd={openNewTest}
          addLabel="Add Lab Test"
          onEdit={openEditTest}
          onDelete={deleteTest}
          columns={[
            { key: 'test_id', label: 'Test ID', render: (r) => <span className="mono">#{r.test_id}</span> },
            { key: 'donation_id', label: 'Donation', render: (r) => <span className="mono">#{r.donation_id}</span> },
            {
              key: 'donor_id',
              label: 'Donor',
              render: (r) => {
                const d = donors.find((x) => Number(x.donor_id) === Number(r.donor_id));
                return d ? `${d.name} (#${r.donor_id})` : `Donor #${r.donor_id}`;
              },
            },
            { key: 'blood_group', label: 'Group', render: (r) => <BloodBadge group={r.blood_group} /> },
            { key: 'HIV_result', label: 'HIV', render: (r) => <StatusBadge value={r.HIV_result} /> },
            { key: 'Hepatitis_result', label: 'Hepatitis', render: (r) => <StatusBadge value={r.Hepatitis_result} /> },
            { key: 'malaria_result', label: 'Malaria', render: (r) => <StatusBadge value={r.malaria_result} /> },
            { key: 'test_date', label: 'Test Date', render: (r) => <span className="mono">{r.test_date}</span> },
          ]}
        />
      )}

      {/* Donation Modal */}
      <Modal
        open={donationModal.open}
        title={
          donationModal.editing
            ? `Edit Donation #${donationModal.editing.donation_id}`
            : 'Record Blood Donation'
        }
        onClose={() => setDonationModal({ open: false, editing: null })}
        footer={
          <>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setDonationModal({ open: false, editing: null })}
            >
              Cancel
            </button>
            <button type="submit" form="donation-form" className="btn btn-primary">
              Save Donation
            </button>
          </>
        }
      >
        <form id="donation-form" className="form-grid" onSubmit={saveDonation}>
          <div className="form-field">
            <label className="form-label">Donor *</label>
            <select
              className="form-control"
              value={donationForm.donor_id}
              onChange={(e) => setDonationForm({ ...donationForm, donor_id: e.target.value })}
            >
              {donors.map((d) => (
                <option key={d.donor_id} value={d.donor_id}>
                  #{d.donor_id} {d.name}
                </option>
              ))}
            </select>
          </div>
          <div className="form-field">
            <label className="form-label">Blood Bank *</label>
            <select
              className="form-control"
              value={donationForm.bank_id}
              onChange={(e) => setDonationForm({ ...donationForm, bank_id: e.target.value })}
            >
              {banks.map((b) => (
                <option key={b.bank_id} value={b.bank_id}>
                  #{b.bank_id} {b.bank_name}
                </option>
              ))}
            </select>
          </div>
          <div className="form-field">
            <label className="form-label">Donation Date *</label>
            <input
              type="date"
              className="form-control"
              value={donationForm.donation_date}
              onChange={(e) => setDonationForm({ ...donationForm, donation_date: e.target.value })}
              required
            />
          </div>
          <div className="form-field">
            <label className="form-label">Blood Group *</label>
            <select
              className="form-control"
              value={donationForm.blood_group}
              onChange={(e) => setDonationForm({ ...donationForm, blood_group: e.target.value })}
            >
              {BLOOD_GROUPS.map((bg) => (
                <option key={bg} value={bg}>
                  {bg}
                </option>
              ))}
            </select>
          </div>
          <div className="form-field">
            <label className="form-label">Quantity (ml, &lt; 350) *</label>
            <input
              type="number"
              min="50"
              max="349"
              className="form-control"
              value={donationForm.quantity}
              onChange={(e) => setDonationForm({ ...donationForm, quantity: e.target.value })}
              required
            />
            <span className="form-hint">SQL check: quantity &lt; 350</span>
          </div>
          <div className="form-field">
            <label className="form-label">Hemoglobin (g/dL) *</label>
            <input
              type="number"
              min="8"
              max="20"
              className="form-control"
              value={donationForm.hemoglobin_level}
              onChange={(e) =>
                setDonationForm({ ...donationForm, hemoglobin_level: e.target.value })
              }
              required
            />
          </div>
          <div className="form-field full">
            <label className="form-label">Donation Status</label>
            <select
              className="form-control"
              value={donationForm.donation_status}
              onChange={(e) =>
                setDonationForm({ ...donationForm, donation_status: e.target.value })
              }
            >
              <option value="pending">pending</option>
              <option value="done">done</option>
            </select>
          </div>
        </form>
      </Modal>

      {/* Lab Test Modal */}
      <Modal
        open={testModal.open}
        title={testModal.editing ? `Edit Blood Test #${testModal.editing.test_id}` : 'Add Lab Screening'}
        onClose={() => setTestModal({ open: false, editing: null })}
        footer={
          <>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setTestModal({ open: false, editing: null })}
            >
              Cancel
            </button>
            <button type="submit" form="test-form" className="btn btn-primary">
              Save Test Result
            </button>
          </>
        }
      >
        <form id="test-form" className="form-grid" onSubmit={saveTest}>
          <div className="form-field">
            <label className="form-label">Donation ID *</label>
            <select
              className="form-control"
              value={testForm.donation_id}
              onChange={(e) => setTestForm({ ...testForm, donation_id: e.target.value })}
            >
              {donations.map((dn) => (
                <option key={dn.donation_id} value={dn.donation_id}>
                  Donation #{dn.donation_id} ({dn.blood_group})
                </option>
              ))}
            </select>
          </div>
          <div className="form-field">
            <label className="form-label">Donor ID *</label>
            <select
              className="form-control"
              value={testForm.donor_id}
              onChange={(e) => setTestForm({ ...testForm, donor_id: e.target.value })}
            >
              {donors.map((d) => (
                <option key={d.donor_id} value={d.donor_id}>
                  #{d.donor_id} {d.name}
                </option>
              ))}
            </select>
          </div>
          <div className="form-field">
            <label className="form-label">Blood Group *</label>
            <select
              className="form-control"
              value={testForm.blood_group}
              onChange={(e) => setTestForm({ ...testForm, blood_group: e.target.value })}
            >
              {BLOOD_GROUPS.map((bg) => (
                <option key={bg} value={bg}>
                  {bg}
                </option>
              ))}
            </select>
          </div>
          <div className="form-field">
            <label className="form-label">Test Date *</label>
            <input
              type="date"
              className="form-control"
              value={testForm.test_date}
              onChange={(e) => setTestForm({ ...testForm, test_date: e.target.value })}
              required
            />
          </div>
          <div className="form-field">
            <label className="form-label">HIV Result</label>
            <select
              className="form-control"
              value={testForm.HIV_result}
              onChange={(e) => setTestForm({ ...testForm, HIV_result: e.target.value })}
            >
              <option value="Negative">Negative</option>
              <option value="Positive">Positive</option>
            </select>
          </div>
          <div className="form-field">
            <label className="form-label">Hepatitis Result</label>
            <select
              className="form-control"
              value={testForm.Hepatitis_result}
              onChange={(e) => setTestForm({ ...testForm, Hepatitis_result: e.target.value })}
            >
              <option value="Negative">Negative</option>
              <option value="Positive">Positive</option>
            </select>
          </div>
          <div className="form-field full">
            <label className="form-label">Malaria Result</label>
            <select
              className="form-control"
              value={testForm.malaria_result}
              onChange={(e) => setTestForm({ ...testForm, malaria_result: e.target.value })}
            >
              <option value="Negative">Negative</option>
              <option value="Positive">Positive</option>
            </select>
          </div>
        </form>
      </Modal>
    </div>
  );
}
