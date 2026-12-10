import { useId, useState } from 'react';
import { Check, Copy, Database, Play, Server } from 'lucide-react';
import { API_ENDPOINT_CATALOG, PROCEDURE_CATALOG } from '../api/config';
import { apiRequest } from '../api/client';
import { useVelora } from '../context/VeloraContext';

export default function ApiIntegrationPage() {
  const { useMock, toggleMockMode, apiBaseUrl, updateApiBaseUrl, addToast, resetDemoData } =
    useVelora();
  const baseUrlInputId = useId();
  const [urlInput, setUrlInput] = useState(apiBaseUrl);
  const [copiedKey, setCopiedKey] = useState('');
  const [testOutput, setTestOutput] = useState(null);
  const [testingPath, setTestingPath] = useState('');

  function saveUrl(e) {
    e.preventDefault();
    const cleaned = urlInput.trim();
    if (!cleaned || (!/^https?:\/\//i.test(cleaned) && !cleaned.startsWith('/'))) {
      addToast('Enter a valid http(s) URL or relative path starting with /.', 'error');
      return;
    }
    updateApiBaseUrl(cleaned);
  }

  async function copyText(text, key) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(''), 1500);
    } catch {
      addToast('Clipboard permission unavailable in this browser context.', 'error');
    }
  }

  async function testEndpoint(path) {
    setTestingPath(path);
    try {
      const res = await apiRequest(path, { method: 'GET' });
      setTestOutput({ path, status: 'OK', count: Array.isArray(res) ? res.length : 1, data: res });
      addToast(`GET ${path} succeeded`, 'success');
    } catch (err) {
      setTestOutput({ path, status: 'ERROR', error: err.message });
      addToast(`GET ${path} failed: ${err.message}`, 'error');
    } finally {
      setTestingPath('');
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">API Endpoints & Backend Integration</h1>
          <p className="page-subtitle">
            Pre-configured REST & Stored Procedure contracts matching <code>Blood_Bank_Management_System</code>.
          </p>
        </div>
      </div>

      {/* Connection Settings Card */}
      <div className="two-col" style={{ marginBottom: '1.5rem' }}>
        <div className="card">
          <div className="card-header">
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Server size={18} style={{ color: 'var(--crimson)' }} />
              <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 700 }}>
                API Transport & Base URL
              </h3>
            </div>
          </div>
          <div className="card-body">
            <form onSubmit={saveUrl} style={{ display: 'grid', gap: '0.9rem' }}>
              <div className="form-field">
                <label className="form-label" htmlFor={baseUrlInputId}>
                  Backend Base URL (<code>VITE_API_BASE_URL</code>)
                </label>
                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <input
                    id={baseUrlInputId}
                    type="text"
                    className="form-control mono"
                    style={{ flex: '1 1 220px' }}
                    value={urlInput}
                    onChange={(e) => setUrlInput(e.target.value)}
                    placeholder="http://localhost:5000/api or /api"
                    required
                  />
                  <button type="submit" className="btn btn-primary">
                    Save URL
                  </button>
                </div>
                <span className="form-hint">
                  Vite dev proxy also forwards <code>/api/*</code> to <code>http://localhost:5000</code>.
                </span>
              </div>

              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '0.75rem',
                  padding: '0.85rem',
                  borderRadius: '10px',
                  background: 'var(--bg)',
                  border: '1px solid var(--border)',
                }}
              >
                <div>
                  <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>
                    Active Mode: {useMock ? 'Mock Seed Database' : 'Live Backend REST API'}
                  </div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-soft)' }}>
                    {useMock
                      ? 'Using in-browser localStorage seeded with your 12 MySQL tables.'
                      : `Sending live HTTP requests to ${apiBaseUrl}`}
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => toggleMockMode(!useMock)}
                  >
                    Switch to {useMock ? 'Live API' : 'Mock DB'}
                  </button>
                  {useMock && (
                    <button
                      type="button"
                      className="btn btn-danger-soft btn-sm"
                      onClick={resetDemoData}
                    >
                      Reset Demo Data
                    </button>
                  )}
                </div>
              </div>
            </form>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Database size={18} style={{ color: 'var(--sky)' }} />
              <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 700 }}>
                Endpoint Test Response
              </h3>
            </div>
          </div>
          <div className="card-body">
            {testOutput ? (
              <div>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    marginBottom: '0.6rem',
                    fontSize: '0.82rem',
                  }}
                >
                  <span className="mono">
                    GET {apiBaseUrl}
                    {testOutput.path}
                  </span>
                  <strong style={{ color: testOutput.status === 'OK' ? 'var(--emerald)' : 'var(--crimson)' }}>
                    {testOutput.status} {testOutput.count !== undefined ? `(${testOutput.count} rows)` : ''}
                  </strong>
                </div>
                <pre
                  className="mono"
                  style={{
                    margin: 0,
                    padding: '0.85rem',
                    borderRadius: '10px',
                    background: '#0f172a',
                    color: '#e2e8f0',
                    maxHeight: 220,
                    overflow: 'auto',
                    fontSize: '0.75rem',
                  }}
                >
                  {JSON.stringify(testOutput.data || testOutput.error, null, 2)}
                </pre>
              </div>
            ) : (
              <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--text-soft)' }}>
                Click <strong>Test GET</strong> on any endpoint below to verify the JSON response payload
                in either Mock Mode or Live Backend Mode.
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Stored Procedures Table */}
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div className="card-header">
          <div>
            <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 700 }}>
              Stored Procedure Endpoints (4 MySQL Procedures)
            </h3>
            <p style={{ margin: '0.15rem 0 0', fontSize: '0.8rem', color: 'var(--text-soft)' }}>
              Backed by <code>src/api/services/bloodBankApi.js</code> → <code>bloodBankApi.procedures</code>
            </p>
          </div>
        </div>
        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th>Procedure Name</th>
                <th>HTTP Endpoint</th>
                <th>Parameter</th>
                <th>SQL Call</th>
                <th style={{ textAlign: 'right' }}>Test</th>
              </tr>
            </thead>
            <tbody>
              {PROCEDURE_CATALOG.map((proc) => {
                const samplePath = proc.path
                  .replace(':donor_id', '1')
                  .replace(':hospital_id', '1')
                  .replace(':bank_id', '1');
                return (
                  <tr key={proc.name}>
                    <td>
                      <strong>{proc.name}</strong>
                      <div style={{ fontSize: '0.74rem', color: 'var(--text-soft)' }}>{proc.note}</div>
                    </td>
                    <td>
                      <code className="mono">{proc.method} {proc.path}</code>
                    </td>
                    <td style={{ fontSize: '0.8rem' }}>{proc.param}</td>
                    <td>
                      <code className="mono">{proc.sql}</code>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => testEndpoint(samplePath)}
                        disabled={testingPath === samplePath}
                      >
                        <Play size={13} />
                        Test GET
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* 12 Entity Endpoints Table */}
      <div className="card">
        <div className="card-header">
          <div>
            <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 700 }}>
              Entity CRUD Endpoints (12 SQL Tables)
            </h3>
            <p style={{ margin: '0.15rem 0 0', fontSize: '0.8rem', color: 'var(--text-soft)' }}>
              Each resource exposes <code>GET</code>, <code>GET /:id</code>, <code>POST</code>,{' '}
              <code>PUT /:id</code>, and <code>DELETE /:id</code>.
            </p>
          </div>
        </div>
        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th>SQL Table</th>
                <th>Primary Key</th>
                <th>Endpoint Path</th>
                <th>Constraints & Exact Columns</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {API_ENDPOINT_CATALOG.map((item) => (
                <tr key={item.table}>
                  <td>
                    <strong>{item.table}</strong>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-soft)' }}>{item.resource}</div>
                  </td>
                  <td>
                    <code className="mono">{item.pk}</code>
                  </td>
                  <td>
                    <code className="mono">{item.path}</code>
                  </td>
                  <td style={{ fontSize: '0.78rem', color: 'var(--text-muted)', maxWidth: 340 }}>
                    {item.constraints}
                  </td>
                  <td>
                    <div className="row-actions" style={{ justifyContent: 'flex-end' }}>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() =>
                          copyText(JSON.stringify(item.samplePayload, null, 2), item.table)
                        }
                        title="Copy sample POST JSON payload"
                      >
                        {copiedKey === item.table ? <Check size={13} /> : <Copy size={13} />}
                        Payload
                      </button>
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() => testEndpoint(item.path)}
                        disabled={testingPath === item.path}
                      >
                        <Play size={13} />
                        Test GET
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
