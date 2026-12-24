import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Home({ onOpenAuth }) {
  const { isAuthenticated, isAdmin } = useAuth();

  return (
    <div className="main-content main-content--full">
      <section className="hero">
        <div className="hero-badge">Docker-Isolated C++ Execution Engine</div>
        <h1 className="hero-title">
          Compile, compete, and master{' '}
          <span className="hero-gradient">algorithms in real time.</span>
        </h1>
        <p className="hero-subtitle">
          CodeJudge pairs an Express + MongoDB API with an async Bull/Redis worker
          running your submissions inside sandboxed GCC containers with strict memory,
          CPU, and time limits.
        </p>

        <div className="hero-actions">
          <Link to="/dashboard" className="btn btn-primary btn-lg">
            Browse Problems
          </Link>
          <Link to="/contests" className="btn btn-secondary btn-lg">
            View Contests
          </Link>
          {!isAuthenticated ? (
            <button type="button" className="btn btn-ghost btn-lg" onClick={onOpenAuth}>
              Sign In
            </button>
          ) : (
            <Link
              to={isAdmin ? '/admin/activity' : '/profile'}
              className="btn btn-ghost btn-lg"
            >
              {isAdmin ? 'Admin Console' : 'My Profile'}
            </Link>
          )}
        </div>
      </section>

      <section className="grid-3 mt-4">
        <div className="card">
          <div className="badge badge-info mb-3">Sandboxed</div>
          <h3 className="card-title">Isolated Docker Runner</h3>
          <p className="text-secondary text-sm">
            Every submission compiles and runs inside an ephemeral container with no
            network access, 256MB memory, 0.5 CPU, and a 5-second execution limit.
          </p>
        </div>

        <div className="card">
          <div className="badge badge-accepted mb-3">Asynchronous</div>
          <h3 className="card-title">Queued Verdict Judging</h3>
          <p className="text-secondary text-sm">
            Submissions return instantly via Bull and Redis while workers compare output
            for Accepted, Wrong Answer, TLE, Compilation Error, or Runtime Error.
          </p>
        </div>

        <div className="card">
          <div className="badge badge-admin mb-3">Competitive</div>
          <h3 className="card-title">Live Contests &amp; Leaderboards</h3>
          <p className="text-secondary text-sm">
            Admins curate problems with test/solution files and schedule contests;
            coders join live rounds and climb real-time rankings.
          </p>
        </div>
      </section>
    </div>
  );
}
