import React, { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { contestsApi, getApiError } from '../services/api';

const formatCountdown = (ms) => {
  if (ms <= 0) return '00:00:00';
  const totalSeconds = Math.floor(ms / 1000);
  const h = String(Math.floor(totalSeconds / 3600)).padStart(2, '0');
  const m = String(Math.floor((totalSeconds % 3600) / 60)).padStart(2, '0');
  const s = String(totalSeconds % 60).padStart(2, '0');
  return `${h}:${m}:${s}`;
};

export default function ActiveContest({ onOpenAuth }) {
  const { id } = useParams();
  const { user, isAuthenticated } = useAuth();

  const [contest, setContest] = useState(null);
  const [leaderboard, setLeaderboard] = useState([]);
  const [isActive, setIsActive] = useState(false);
  const [now, setNow] = useState(Date.now());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [joining, setJoining] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const lbRes = await contestsApi.getLeaderboard(id);
      setLeaderboard(lbRes.data.leaderboard || []);

      try {
        const activeRes = await contestsApi.getActiveById(id);
        setContest(activeRes.data.contest);
        setIsActive(true);
      } catch {
        const allRes = await contestsApi.getAll();
        const found = (allRes.data.contests || []).find((c) => c._id === id);
        if (!found) {
          throw new Error('Contest not found.');
        }
        setContest(found);
        setIsActive(false);
      }
    } catch (err) {
      setError(getApiError(err, 'Failed to load contest details.'));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const handleJoin = async () => {
    if (!isAuthenticated) {
      onOpenAuth();
      return;
    }
    setJoining(true);
    setError('');
    try {
      await contestsApi.join(id);
      await loadData();
    } catch (err) {
      setError(getApiError(err, 'Failed to join contest.'));
    } finally {
      setJoining(false);
    }
  };

  if (loading) {
    return (
      <div className="main-content">
        <div className="empty-state">
          <div className="loader mb-3" />
          <p>Loading contest...</p>
        </div>
      </div>
    );
  }

  if (error && !contest) {
    return (
      <div className="main-content">
        <div className="alert alert-error">{error}</div>
        <Link to="/contests" className="btn btn-secondary">
          Back to Contests
        </Link>
      </div>
    );
  }

  const startMs = new Date(contest.startTime).getTime();
  const endMs = new Date(contest.endTime).getTime();
  const phase = now < startMs ? 'upcoming' : now > endMs ? 'ended' : 'live';
  const joined = Boolean(
    user?._id &&
      (contest.participants || []).some((p) => {
        const pid = typeof p.user === 'string' ? p.user : p.user?._id;
        return pid === user._id;
      })
  );

  return (
    <div className="main-content">
      <div className="mb-3">
        <Link to="/contests" className="text-secondary text-sm">
          &larr; Back to Contests
        </Link>
      </div>

      <div className="page-header">
        <div>
          <div className="flex gap-2 mb-3">
            <h1 className="page-title">{contest.title}</h1>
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
          </div>
          {contest.description && (
            <p className="page-subtitle">{contest.description}</p>
          )}
        </div>

        <div className="flex gap-3">
          {phase !== 'ended' && (
            <div className="card" style={{ padding: '10px 16px', textAlign: 'center' }}>
              <div className="stat-label">
                {phase === 'upcoming' ? 'Starts In' : 'Time Left'}
              </div>
              <div className="text-mono" style={{ fontSize: '1.15rem', fontWeight: 700 }}>
                {formatCountdown(phase === 'upcoming' ? startMs - now : endMs - now)}
              </div>
            </div>
          )}
          {phase !== 'ended' && !joined && (
            <button
              type="button"
              className="btn btn-primary"
              disabled={joining}
              onClick={handleJoin}
            >
              {joining ? 'Joining...' : 'Join Contest'}
            </button>
          )}
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="grid-2" style={{ alignItems: 'start' }}>
        <div className="card">
          <h2 className="card-title">Contest Problems</h2>
          {!isActive && phase === 'upcoming' ? (
            <p className="text-secondary text-sm">
              Problems unlock automatically when the contest begins.
            </p>
          ) : (contest.questions || []).length === 0 ? (
            <p className="text-muted text-sm">No problems added to this contest yet.</p>
          ) : (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Problem</th>
                    <th>Difficulty</th>
                    <th style={{ textAlign: 'right' }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {contest.questions.map((q) => (
                    <tr key={q._id}>
                      <td style={{ fontWeight: 600 }}>{q.title}</td>
                      <td>
                        <span className={`badge badge-${q.difficulty}`}>
                          {q.difficulty}
                        </span>
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <Link
                          to={`/questions/${q._id}?contestId=${contest._id}`}
                          className="btn btn-primary btn-sm"
                        >
                          Solve
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="card">
          <div className="flex-between mb-3">
            <h2 className="card-title" style={{ marginBottom: 0 }}>
              Leaderboard
            </h2>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={loadData}
            >
              Refresh
            </button>
          </div>

          {leaderboard.length === 0 ? (
            <p className="text-muted text-sm">No participants yet.</p>
          ) : (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Rank</th>
                    <th>Coder</th>
                    <th>Score</th>
                    <th>Subs</th>
                  </tr>
                </thead>
                <tbody>
                  {leaderboard.map((row) => (
                    <tr key={row.user?._id || row.rank}>
                      <td className="text-mono" style={{ fontWeight: 700 }}>
                        #{row.rank}
                      </td>
                      <td>{row.user?.name || row.user?.email || 'Participant'}</td>
                      <td style={{ fontWeight: 700, color: 'var(--accent)' }}>
                        {row.score}
                      </td>
                      <td className="text-muted">{row.submissionCount}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
