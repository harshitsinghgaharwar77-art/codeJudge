import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { contestsApi, getApiError } from '../../services/api';

const getPhase = (contest) => {
  const now = Date.now();
  const start = new Date(contest.startTime).getTime();
  const end = new Date(contest.endTime).getTime();
  if (now < start) return 'upcoming';
  if (now > end) return 'ended';
  return 'live';
};

export default function AdminContests() {
  const [contests, setContests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [creating, setCreating] = useState(false);

  const loadContests = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await contestsApi.adminGetAll();
      setContests(res.data.contests || []);
    } catch (err) {
      setError(getApiError(err, 'Failed to load contests.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadContests();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!title.trim() || !startTime || !endTime) {
      setError('Title, start time, and end time are required.');
      return;
    }

    setCreating(true);
    try {
      await contestsApi.adminCreate({
        title: title.trim(),
        description: description.trim(),
        startTime: new Date(startTime).toISOString(),
        endTime: new Date(endTime).toISOString(),
      });
      setSuccess('Contest created successfully.');
      setTitle('');
      setDescription('');
      setStartTime('');
      setEndTime('');
      await loadContests();
    } catch (err) {
      setError(getApiError(err, 'Failed to create contest.'));
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="main-content">
      <div className="page-header">
        <div>
          <h1 className="page-title">Admin Contests</h1>
          <p className="page-subtitle">Schedule new contests and review existing rounds.</p>
        </div>
        <Link to="/admin/contests/manage" className="btn btn-secondary">
          Manage Contests
        </Link>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      <div className="grid-2" style={{ alignItems: 'start' }}>
        <section className="card">
          <h2 className="card-title">Create New Contest</h2>
          <form onSubmit={handleCreate} className="form-stack">
            <div className="form-group">
              <label className="form-label" htmlFor="c-title">
                Title
              </label>
              <input
                id="c-title"
                type="text"
                className="input"
                placeholder="e.g., Weekly Round #12"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="c-desc">
                Description
              </label>
              <textarea
                id="c-desc"
                className="textarea"
                placeholder="Rules, scoring details, or overview..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>

            <div className="form-row">
              <div className="form-group">
                <label className="form-label" htmlFor="c-start">
                  Start Time
                </label>
                <input
                  id="c-start"
                  type="datetime-local"
                  className="input"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="c-end">
                  End Time
                </label>
                <input
                  id="c-end"
                  type="datetime-local"
                  className="input"
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  required
                />
              </div>
            </div>

            <button type="submit" className="btn btn-primary" disabled={creating}>
              {creating ? 'Creating...' : 'Create Contest'}
            </button>
          </form>
        </section>

        <section className="card">
          <h2 className="card-title">All Contests ({contests.length})</h2>
          {loading ? (
            <div className="empty-state">
              <div className="loader mb-3" />
              <p>Loading contests...</p>
            </div>
          ) : contests.length === 0 ? (
            <p className="text-muted text-sm">No contests created yet.</p>
          ) : (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Title</th>
                    <th>Status</th>
                    <th>Qs</th>
                    <th style={{ textAlign: 'right' }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {contests.map((contest) => {
                    const phase = getPhase(contest);
                    return (
                      <tr key={contest._id}>
                        <td>
                          <div style={{ fontWeight: 600 }}>{contest.title}</div>
                          <div className="text-muted text-sm">
                            {new Date(contest.startTime).toLocaleDateString()}
                          </div>
                        </td>
                        <td>
                          <span
                            className={`badge ${
                              phase === 'live'
                                ? 'badge-live'
                                : phase === 'upcoming'
                                  ? 'badge-upcoming'
                                  : 'badge-muted'
                            }`}
                          >
                            {phase}
                          </span>
                        </td>
                        <td>{contest.questions?.length || 0}</td>
                        <td style={{ textAlign: 'right' }}>
                          <Link
                            to={`/admin/contests/manage?id=${contest._id}`}
                            className="btn btn-secondary btn-sm"
                          >
                            Manage
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
