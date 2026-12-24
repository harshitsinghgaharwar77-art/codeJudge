import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { contestsApi, getApiError, questionsApi } from '../../services/api';

export default function AdminActivity() {
  const [questions, setQuestions] = useState([]);
  const [contests, setContests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState(null);
  const [error, setError] = useState('');

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const [qRes, cRes] = await Promise.all([
        questionsApi.adminGetAll(),
        contestsApi.adminGetAll(),
      ]);
      setQuestions(qRes.data.questions || []);
      setContests(cRes.data.contests || []);
    } catch (err) {
      setError(getApiError(err, 'Failed to load admin activity.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleDeleteQuestion = async (id) => {
    setDeletingId(id);
    setError('');
    try {
      await questionsApi.adminDelete(id);
      setQuestions((prev) => prev.filter((q) => q._id !== id));
    } catch (err) {
      setError(getApiError(err, 'Failed to delete question.'));
    } finally {
      setDeletingId(null);
    }
  };

  const now = Date.now();
  const liveCount = contests.filter((c) => {
    const start = new Date(c.startTime).getTime();
    const end = new Date(c.endTime).getTime();
    return start <= now && now <= end;
  }).length;
  const participantTotal = contests.reduce(
    (sum, c) => sum + (c.participants?.length || 0),
    0
  );

  return (
    <div className="main-content">
      <div className="page-header">
        <div>
          <h1 className="page-title">Admin Activity</h1>
          <p className="page-subtitle">
            Monitor platform problems, contests, and participant engagement.
          </p>
        </div>
        <div className="flex gap-2">
          <Link to="/admin/questions/new" className="btn btn-primary">
            + Add Question
          </Link>
          <Link to="/admin/contests" className="btn btn-secondary">
            Create Contest
          </Link>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">Questions</div>
          <div className="stat-value stat-value--accent">{questions.length}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Contests</div>
          <div className="stat-value stat-value--violet">{contests.length}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Live Contests</div>
          <div className="stat-value stat-value--success">{liveCount}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Contest Entries</div>
          <div className="stat-value">{participantTotal}</div>
        </div>
      </div>

      {loading ? (
        <div className="empty-state">
          <div className="loader mb-3" />
          <p>Loading overview...</p>
        </div>
      ) : (
        <div className="grid-2" style={{ alignItems: 'start' }}>
          <section className="card">
            <h2 className="card-title">All Questions</h2>
            {questions.length === 0 ? (
              <p className="text-muted text-sm">No questions created yet.</p>
            ) : (
              <div className="table-wrap">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Title</th>
                      <th>Difficulty</th>
                      <th>Files</th>
                      <th style={{ textAlign: 'right' }}>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {questions.map((q) => (
                      <tr key={q._id}>
                        <td style={{ fontWeight: 600 }}>{q.title}</td>
                        <td>
                          <span className={`badge badge-${q.difficulty}`}>
                            {q.difficulty}
                          </span>
                        </td>
                        <td className="text-muted text-sm">
                          {[q.inputFile ? 'in' : null, q.solutionFile ? 'sol' : null]
                            .filter(Boolean)
                            .join(', ') || 'none'}
                        </td>
                        <td style={{ textAlign: 'right' }}>
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            disabled={deletingId === q._id}
                            onClick={() => handleDeleteQuestion(q._id)}
                          >
                            {deletingId === q._id ? 'Deleting...' : 'Delete'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section className="card">
            <h2 className="card-title">Recent Contests</h2>
            {contests.length === 0 ? (
              <p className="text-muted text-sm">No contests scheduled yet.</p>
            ) : (
              <div className="table-wrap">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Title</th>
                      <th>Qs</th>
                      <th>Users</th>
                      <th style={{ textAlign: 'right' }}>Manage</th>
                    </tr>
                  </thead>
                  <tbody>
                    {contests.map((c) => (
                      <tr key={c._id}>
                        <td style={{ fontWeight: 600 }}>{c.title}</td>
                        <td>{c.questions?.length || 0}</td>
                        <td>{c.participants?.length || 0}</td>
                        <td style={{ textAlign: 'right' }}>
                          <Link
                            to={`/admin/contests/manage?id=${c._id}`}
                            className="btn btn-secondary btn-sm"
                          >
                            Open
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
