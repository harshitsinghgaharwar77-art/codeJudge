import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { contestsApi, getApiError } from '../services/api';

const getContestPhase = (contest) => {
  const now = Date.now();
  const start = new Date(contest.startTime).getTime();
  const end = new Date(contest.endTime).getTime();
  if (now < start) return 'upcoming';
  if (now > end) return 'ended';
  return 'live';
};

const formatDate = (value) => new Date(value).toLocaleString();

export default function ContestsList({ onOpenAuth }) {
  const { user, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [contests, setContests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [joiningId, setJoiningId] = useState(null);

  const loadContests = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await contestsApi.getAll();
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

  const handleJoin = async (contestId) => {
    if (!isAuthenticated) {
      onOpenAuth();
      return;
    }

    setJoiningId(contestId);
    setError('');
    try {
      await contestsApi.join(contestId);
      await loadContests();
      navigate(`/contests/${contestId}`);
    } catch (err) {
      setError(getApiError(err, 'Failed to join contest.'));
    } finally {
      setJoiningId(null);
    }
  };

  const hasJoined = (contest) => {
    if (!user?._id) return false;
    return (contest.participants || []).some((p) => {
      const participantId = typeof p.user === 'string' ? p.user : p.user?._id;
      return participantId === user._id;
    });
  };

  return (
    <div className="main-content">
      <div className="page-header">
        <div>
          <h1 className="page-title">Contests</h1>
          <p className="page-subtitle">
            Compete in timed rounds and climb the leaderboard.
          </p>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {loading ? (
        <div className="empty-state">
          <div className="loader mb-3" />
          <p>Loading contests...</p>
        </div>
      ) : contests.length === 0 ? (
        <div className="card empty-state">
          <p>No contests scheduled yet.</p>
        </div>
      ) : (
        <div className="grid-2">
          {contests.map((contest) => {
            const phase = getContestPhase(contest);
            const joined = hasJoined(contest);

            return (
              <div key={contest._id} className="card">
                <div className="flex-between mb-3">
                  <h2 className="card-title" style={{ marginBottom: 0 }}>
                    {contest.title}
                  </h2>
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
                  <p className="text-secondary text-sm mb-3">{contest.description}</p>
                )}

                <div className="text-muted text-sm form-stack" style={{ gap: 4 }}>
                  <div>Start: {formatDate(contest.startTime)}</div>
                  <div>End: {formatDate(contest.endTime)}</div>
                  <div>
                    {contest.questions?.length || 0} problems &middot;{' '}
                    {contest.participants?.length || 0} participants
                  </div>
                </div>

                <div className="flex gap-2 mt-4">
                  <Link
                    to={`/contests/${contest._id}`}
                    className="btn btn-secondary btn-sm"
                  >
                    {phase === 'live' ? 'Open Contest' : 'View Leaderboard'}
                  </Link>
                  {phase !== 'ended' && !joined && (
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      disabled={joiningId === contest._id}
                      onClick={() => handleJoin(contest._id)}
                    >
                      {joiningId === contest._id ? 'Joining...' : 'Join Contest'}
                    </button>
                  )}
                  {joined && <span className="badge badge-info">Joined</span>}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
