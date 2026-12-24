import React, { useEffect, useRef, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getApiError, questionsApi, submissionsApi } from '../services/api';

const STARTER_CODE = {
  cpp: `#include <iostream>
using namespace std;

int main() {
    // Write your solution here
    
    return 0;
}
`,
};

const verdictBadgeClass = (verdict, status) => {
  if (verdict === 'Accepted') return 'badge-accepted';
  if (
    verdict === 'Wrong Answer' ||
    verdict === 'Time Limit Exceeded' ||
    verdict === 'Compilation Error' ||
    verdict === 'Runtime Error' ||
    status === 'error'
  ) {
    return 'badge-error';
  }
  if (status === 'running') return 'badge-running';
  return 'badge-pending';
};

export default function QuestionPage({ onOpenAuth }) {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const contestId = searchParams.get('contestId') || undefined;
  const { isAuthenticated, refreshProfile } = useAuth();

  const [question, setQuestion] = useState(null);
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState('');

  const [language, setLanguage] = useState('cpp');
  const [code, setCode] = useState(STARTER_CODE.cpp);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [submission, setSubmission] = useState(null);
  const [polling, setPolling] = useState(false);

  const pollTimerRef = useRef(null);

  const stopPolling = () => {
    if (pollTimerRef.current) {
      clearInterval(pollTimerRef.current);
      pollTimerRef.current = null;
    }
    setPolling(false);
  };

  useEffect(() => {
    let active = true;

    const loadQuestion = async () => {
      setLoading(true);
      setPageError('');
      try {
        const res = await questionsApi.getById(id);
        if (!active) return;
        setQuestion(res.data.question);
      } catch (err) {
        if (!active) return;
        setPageError(getApiError(err, 'Failed to load question.'));
      } finally {
        if (active) setLoading(false);
      }
    };

    loadQuestion();
    return () => {
      active = false;
      stopPolling();
    };
  }, [id]);

  const startPolling = (submissionId) => {
    stopPolling();
    setPolling(true);
    let attempts = 0;

    pollTimerRef.current = setInterval(async () => {
      attempts += 1;
      try {
        const res = await submissionsApi.getById(submissionId);
        const latest = res.data.submission;
        setSubmission(latest);

        if (latest.status === 'success' || latest.status === 'error') {
          stopPolling();
          if (latest.verdict === 'Accepted') {
            refreshProfile();
          }
        } else if (attempts >= 30) {
          stopPolling();
          setSubmitError('Verdict polling timed out. Check your profile submissions.');
        }
      } catch (err) {
        stopPolling();
        setSubmitError(getApiError(err, 'Error checking submission status.'));
      }
    }, 1200);
  };

  const handleSubmit = async () => {
    if (!isAuthenticated) {
      onOpenAuth();
      return;
    }

    if (!code.trim()) {
      setSubmitError('Please write some code before submitting.');
      return;
    }

    setSubmitError('');
    setSubmitting(true);
    setSubmission(null);
    stopPolling();

    try {
      const payload = { questionId: id, language, code };
      if (contestId) payload.contestId = contestId;

      const res = await submissionsApi.submit(payload);
      const { submissionId, status } = res.data;
      setSubmission({ _id: submissionId, status, verdict: '' });
      startPolling(submissionId);
    } catch (err) {
      setSubmitError(getApiError(err, 'Failed to submit code.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      const start = e.target.selectionStart;
      const end = e.target.selectionEnd;
      const updated = `${code.slice(0, start)}  ${code.slice(end)}`;
      setCode(updated);
      requestAnimationFrame(() => {
        e.target.selectionStart = start + 2;
        e.target.selectionEnd = start + 2;
      });
    }
  };

  if (loading) {
    return (
      <div className="main-content">
        <div className="empty-state">
          <div className="loader mb-3" />
          <p>Loading problem...</p>
        </div>
      </div>
    );
  }

  if (pageError || !question) {
    return (
      <div className="main-content">
        <div className="alert alert-error">{pageError || 'Question not found.'}</div>
        <Link to="/dashboard" className="btn btn-secondary">
          Back to Problems
        </Link>
      </div>
    );
  }

  return (
    <div className="main-content">
      <div className="mb-3 flex-between">
        <Link
          to={contestId ? `/contests/${contestId}` : '/dashboard'}
          className="text-secondary text-sm"
        >
          &larr; {contestId ? 'Back to Contest' : 'Back to Problems'}
        </Link>
        {contestId && <span className="badge badge-admin">Contest Mode</span>}
      </div>

      <div className="workspace-grid">
        <section className="card">
          <div className="flex-between mb-3" style={{ flexWrap: 'wrap' }}>
            <h1 style={{ fontSize: '1.45rem', fontWeight: 800 }}>{question.title}</h1>
            <span className={`badge badge-${question.difficulty}`}>
              {question.difficulty}
            </span>
          </div>

          <div
            style={{
              borderTop: '1px solid var(--border)',
              paddingTop: 16,
              marginTop: 8,
            }}
          >
            <div className="stat-label mb-3">Problem Statement</div>
            <div className="description-text">{question.description}</div>
          </div>
        </section>

        <section className="card">
          <div className="editor-toolbar">
            <div className="flex gap-2">
              <label htmlFor="lang-select" className="text-secondary text-sm">
                Language:
              </label>
              <select
                id="lang-select"
                className="select"
                style={{ width: 150, padding: '6px 10px' }}
                value={language}
                onChange={(e) => {
                  setLanguage(e.target.value);
                  if (STARTER_CODE[e.target.value] && !code.trim()) {
                    setCode(STARTER_CODE[e.target.value]);
                  }
                }}
              >
                <option value="cpp">C++ (GCC)</option>
              </select>
            </div>

            <button
              type="button"
              className="btn btn-primary"
              onClick={handleSubmit}
              disabled={submitting || polling}
            >
              {submitting
                ? 'Submitting...'
                : polling
                  ? 'Judging...'
                  : isAuthenticated
                    ? 'Submit Solution'
                    : 'Sign In to Submit'}
            </button>
          </div>

          <textarea
            className="code-editor"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            onKeyDown={handleKeyDown}
            spellCheck={false}
            placeholder="Write your C++ code here..."
          />

          {submitError && <div className="alert alert-error mt-4">{submitError}</div>}

          {submission && (
            <div className="output-panel">
              <div className="flex-between">
                <div className="flex gap-2">
                  {polling && <span className="loader" />}
                  <span className="stat-label">Verdict</span>
                  <span
                    className={`badge ${verdictBadgeClass(
                      submission.verdict,
                      submission.status
                    )}`}
                  >
                    {submission.verdict || submission.status}
                  </span>
                </div>
                <span className="text-muted text-mono text-sm">
                  {submission._id?.slice(-8)}
                </span>
              </div>

              {submission.output && (
                <div className="mt-3">
                  <div className="text-muted text-sm">Program Output</div>
                  <pre className="output-pre">{submission.output}</pre>
                </div>
              )}

              {submission.error && (
                <div className="mt-3">
                  <div className="text-muted text-sm" style={{ color: '#fca5a5' }}>
                    Error Details
                  </div>
                  <pre className="output-pre" style={{ color: '#fca5a5' }}>
                    {submission.error}
                  </pre>
                </div>
              )}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
