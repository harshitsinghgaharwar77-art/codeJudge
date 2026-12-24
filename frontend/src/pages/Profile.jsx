import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getApiError, submissionsApi, userAuthApi } from '../services/api';

const verdictClass = (verdict, status) => {
  if (verdict === 'Accepted') return 'badge-accepted';
  if (verdict === 'Wrong Answer' || status === 'error') return 'badge-error';
  if (status === 'running') return 'badge-running';
  return 'badge-pending';
};

export default function Profile({ onOpenAuth }) {
  const { user, isAuthenticated, role } = useAuth();
  const [profile, setProfile] = useState(user);
  const [solved, setSolved] = useState([]);
  const [submissions, setSubmissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isAuthenticated || role === 'admin') {
      setLoading(false);
      return;
    }

    let active = true;
    const load = async () => {
      setLoading(true);
      setError('');
      try {
        const [pRes, sRes, subRes] = await Promise.all([
          userAuthApi.getProfile(),
          userAuthApi.getSolvedQuestions(),
          submissionsApi.getAll(),
        ]);
        if (!active) return;
        setProfile(pRes.data.user);
        setSolved(sRes.data.solvedQuestions || []);
        setSubmissions(subRes.data.submissions || []);
      } catch (err) {
        if (!active) return;
        setError(getApiError(err, 'Failed to load profile data.'));
      } finally {
        if (active) setLoading(false);
      }
    };

    load();
    return () => {
      active = false;
    };
  }, [isAuthenticated, role]);

  if (!isAuthenticated) {
    return (
      <div className="main-content">
        <div className="card empty-state">
          <h2 className="card-title">Sign in to view your profile</h2>
          <button type="button" className="btn btn-primary mt-3" onClick={onOpenAuth}>
            Sign In
          </button>
        </div>
      </div>
    );
  }

  if (role === 'admin') {
    return (
      <div className="main-content">
        <div className="card">
          <h2 className="card-title">Signed in as Administrator</h2>
          <p className="text-secondary text-sm mb-4">
            Visit your Admin Profile page to view and update administrator settings.
          </p>
          <Link to="/admin/profile" className="btn btn-primary">
            Open Admin Profile
          </Link>
        </div>
      </div>
    );
  }

  const initials = (profile?.name || 'U')
    .split(' ')
    .map((n) => n[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  return (
    <div className="main-content">
      <div className="page-header">
        <div className="flex gap-3">
          {profile?.picture ? (
            <img src={profile.picture} alt={profile.name} className="avatar avatar-lg" />
          ) : (
            <div className="avatar avatar-lg">{initials}</div>
          )}
          <div>
            <h1 className="page-title">{profile?.name || 'Coder'}</h1>
            <p className="page-subtitle">{profile?.email}</p>
            <span className="badge badge-role mt-2">User</span>
          </div>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">Solved Problems</div>
          <div className="stat-value stat-value--success">{solved.length}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Total Submissions</div>
          <div className="stat-value stat-value--accent">{submissions.length}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Accepted</div>
          <div className="stat-value stat-value--violet">
            {submissions.filter((s) => s.verdict === 'Accepted').length}
          </div>
        </div>
      </div>

      {loading ? (
        <div className="empty-state">
          <div className="loader mb-3" />
          <p>Loading profile...</p>
        </div>
      ) : (
        <div className="grid-2" style={{ alignItems: 'start' }}>
          <div className="card">
            <h2 className="card-title">Solved Questions</h2>
            {solved.length === 0 ? (
              <p className="text-muted text-sm">
                No solved questions yet. Solve your first problem to see it here.
              </p>
            ) : (
              <div className="table-wrap">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Title</th>
                      <th>Difficulty</th>
                    </tr>
                  </thead>
                  <tbody>
                    {solved.map((q) => (
                      <tr key={q._id}>
                        <td>
                          <Link
                            to={`/questions/${q._id}`}
                            style={{ fontWeight: 600 }}
                          >
                            {q.title}
                          </Link>
                        </td>
                        <td>
                          <span className={`badge badge-${q.difficulty}`}>
                            {q.difficulty}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="card">
            <h2 className="card-title">Recent Submissions</h2>
            {submissions.length === 0 ? (
              <p className="text-muted text-sm">No submissions yet.</p>
            ) : (
              <div className="table-wrap">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Problem</th>
                      <th>Verdict</th>
                      <th>Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {submissions.map((sub) => (
                      <tr key={sub._id}>
                        <td>
                          {sub.questionId?._id ? (
                            <Link
                              to={`/questions/${sub.questionId._id}`}
                              style={{ fontWeight: 600 }}
                            >
                              {sub.questionId.title}
                            </Link>
                          ) : (
                            'Question'
                          )}
                        </td>
                        <td>
                          <span className={`badge ${verdictClass(sub.verdict, sub.status)}`}>
                            {sub.verdict || sub.status}
                          </span>
                        </td>
                        <td className="text-muted text-sm">
                          {new Date(sub.createdAt).toLocaleString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
