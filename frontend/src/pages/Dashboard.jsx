import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { contestsApi, getApiError, questionsApi } from '../services/api';

export default function Dashboard() {
  const { user, isAuthenticated, role } = useAuth();
  const [questions, setQuestions] = useState([]);
  const [activeContests, setActiveContests] = useState([]);
  const [search, setSearch] = useState('');
  const [difficultyFilter, setDifficultyFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    const load = async () => {
      setLoading(true);
      setError('');
      try {
        const [qRes, cRes] = await Promise.all([
          questionsApi.getAll(),
          contestsApi.getActive().catch(() => ({ data: { contests: [] } })),
        ]);
        if (!active) return;
        setQuestions(qRes.data.questions || []);
        setActiveContests(cRes.data.contests || []);
      } catch (err) {
        if (!active) return;
        setError(getApiError(err, 'Failed to load problems.'));
      } finally {
        if (active) setLoading(false);
      }
    };

    load();
    return () => {
      active = false;
    };
  }, []);

  const solvedIds = useMemo(() => {
    if (!user?.solvedQuestions) return new Set();
    return new Set(
      user.solvedQuestions.map((q) => (typeof q === 'string' ? q : q._id))
    );
  }, [user]);

  const filteredQuestions = useMemo(() => {
    return questions.filter((q) => {
      const matchesDifficulty =
        difficultyFilter === 'all' || q.difficulty === difficultyFilter;
      const matchesSearch =
        !search.trim() ||
        q.title.toLowerCase().includes(search.trim().toLowerCase());
      return matchesDifficulty && matchesSearch;
    });
  }, [questions, difficultyFilter, search]);

  return (
    <div className="main-content">
      <div className="page-header">
        <div>
          <h1 className="page-title">Problem Set</h1>
          <p className="page-subtitle">
            Pick a challenge, write your solution, and get judged in real time.
          </p>
        </div>
        <Link to="/contests" className="btn btn-secondary">
          Live Contests ({activeContests.length})
        </Link>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">Total Problems</div>
          <div className="stat-value stat-value--accent">{questions.length}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Solved</div>
          <div className="stat-value stat-value--success">
            {isAuthenticated && role === 'user' ? solvedIds.size : '—'}
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Active Contests</div>
          <div className="stat-value stat-value--violet">{activeContests.length}</div>
        </div>
      </div>

      <div className="card">
        <div className="editor-toolbar mb-4">
          <input
            type="text"
            className="input"
            style={{ maxWidth: 340 }}
            placeholder="Search problems by title..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <div className="flex gap-2">
            {['all', 'easy', 'medium', 'hard'].map((level) => (
              <button
                key={level}
                type="button"
                className={`btn btn-sm ${
                  difficultyFilter === level ? 'btn-primary' : 'btn-secondary'
                }`}
                onClick={() => setDifficultyFilter(level)}
                style={{ textTransform: 'capitalize' }}
              >
                {level}
              </button>
            ))}
          </div>
        </div>

        {error && <div className="alert alert-error">{error}</div>}

        {loading ? (
          <div className="empty-state">
            <div className="loader mb-3" />
            <p>Loading problems...</p>
          </div>
        ) : filteredQuestions.length === 0 ? (
          <div className="empty-state">
            <p>No problems match your current filters.</p>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Status</th>
                  <th>Title</th>
                  <th>Difficulty</th>
                  <th style={{ textAlign: 'right' }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredQuestions.map((q) => {
                  const solved = solvedIds.has(q._id);
                  return (
                    <tr key={q._id}>
                      <td style={{ width: 96 }}>
                        {solved ? (
                          <span className="badge badge-accepted">Solved</span>
                        ) : (
                          <span className="badge badge-muted">Todo</span>
                        )}
                      </td>
                      <td>
                        <Link
                          to={`/questions/${q._id}`}
                          style={{ fontWeight: 600, color: 'var(--text-primary)' }}
                        >
                          {q.title}
                        </Link>
                      </td>
                      <td style={{ width: 130 }}>
                        <span className={`badge badge-${q.difficulty}`}>
                          {q.difficulty}
                        </span>
                      </td>
                      <td style={{ textAlign: 'right', width: 120 }}>
                        <Link
                          to={`/questions/${q._id}`}
                          className="btn btn-primary btn-sm"
                        >
                          Solve
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
