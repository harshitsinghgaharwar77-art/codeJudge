import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Trophy } from 'lucide-react';
import { Sidebar } from '../components/Sidebar';
import { contestAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';

export const ContestLeaderboard = () => {
  const { contestId } = useParams();
  const navigate = useNavigate();
  const { role } = useAuth();
  const [contestInfo, setContestInfo] = useState(null);
  const [leaderboard, setLeaderboard] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchLeaderboard = async () => {
      try {
        setLoading(true);
        const response = await contestAPI.getLeaderboard(contestId);
        setContestInfo(response.data.data?.contest || null);
        setLeaderboard(response.data.data?.leaderboard || []);
        setError(null);
      } catch (err) {
        setError(err.response?.data?.error || err.response?.data?.message || 'Failed to load leaderboard');
      } finally {
        setLoading(false);
      }
    };

    fetchLeaderboard();
  }, [contestId]);

  return (
    <div className="app-shell">
      <Sidebar active="contests" showFilters={false} role={role} />
      <main className="content-area">
        <div className="content-header">
          <div>
            <h1>
              <Trophy size={24} /> {contestInfo?.title ? `${contestInfo.title} — Leaderboard` : 'Contest Leaderboard'}
            </h1>
            <p>Rankings ordered by problems solved, then total time taken.</p>
          </div>
          <button className="btn btn-secondary" onClick={() => navigate('/contests')}>
            <ArrowLeft size={16} />
            Back to Contests
          </button>
        </div>

        {loading && (
          <div className="panel loading-panel">
            <div className="spinner"></div>
            <span>Loading leaderboard...</span>
          </div>
        )}

        {error && <div className="panel error-panel">{error}</div>}

        {!loading && !error && leaderboard.length === 0 && (
          <div className="panel empty-panel">
            <p>No participants have recorded submissions in this contest yet.</p>
          </div>
        )}

        {!loading && !error && leaderboard.length > 0 && (
          <div className="panel" style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border)' }}>
                  <th style={{ padding: '0.75rem' }}>Rank</th>
                  <th style={{ padding: '0.75rem' }}>User</th>
                  <th style={{ padding: '0.75rem' }}>Handle</th>
                  <th style={{ padding: '0.75rem' }}>Solved</th>
                  <th style={{ padding: '0.75rem' }}>Time Taken</th>
                </tr>
              </thead>
              <tbody>
                {leaderboard.map((entry) => (
                  <tr key={`${entry.rank}-${entry.user?._id || entry.user?.handle}`} style={{ borderBottom: '1px solid var(--border)' }}>
                    <td style={{ padding: '0.75rem', fontWeight: 600 }}>#{entry.rank}</td>
                    <td style={{ padding: '0.75rem' }}>{entry.user?.name || 'Unknown'}</td>
                    <td style={{ padding: '0.75rem', color: 'var(--text-secondary)' }}>@{entry.user?.handle || 'n/a'}</td>
                    <td style={{ padding: '0.75rem', fontWeight: 600 }}>{entry.questions_solved}</td>
                    <td style={{ padding: '0.75rem' }}>{entry.time_taken} min</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </main>
    </div>
  );
};
