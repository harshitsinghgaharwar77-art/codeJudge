import React, { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { contestsApi, getApiError, questionsApi } from '../../services/api';

const toDateTimeLocal = (iso) => {
  if (!iso) return '';
  const date = new Date(iso);
  const offset = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
};

export default function AdminManageContests() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialId = searchParams.get('id') || '';

  const [contests, setContests] = useState([]);
  const [questions, setQuestions] = useState([]);
  const [selectedId, setSelectedId] = useState(initialId);
  const [selectedContest, setSelectedContest] = useState(null);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [questionToAdd, setQuestionToAdd] = useState('');

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [addingQuestion, setAddingQuestion] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadBase = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [cRes, qRes] = await Promise.all([
        contestsApi.adminGetAll(),
        questionsApi.adminGetAll(),
      ]);
      const list = cRes.data.contests || [];
      setContests(list);
      setQuestions(qRes.data.questions || []);

      if (!selectedId && list.length > 0) {
        setSelectedId(list[0]._id);
      }
    } catch (err) {
      setError(getApiError(err, 'Failed to load contests and questions.'));
    } finally {
      setLoading(false);
    }
  }, [selectedId]);

  useEffect(() => {
    loadBase();
  }, [loadBase]);

  const loadContestDetail = useCallback(async (id) => {
    if (!id) {
      setSelectedContest(null);
      return;
    }
    setError('');
    try {
      const res = await contestsApi.adminGetById(id);
      const c = res.data.contest;
      setSelectedContest(c);
      setTitle(c.title || '');
      setDescription(c.description || '');
      setStartTime(toDateTimeLocal(c.startTime));
      setEndTime(toDateTimeLocal(c.endTime));
    } catch (err) {
      setError(getApiError(err, 'Failed to load contest details.'));
    }
  }, []);

  useEffect(() => {
    if (selectedId) {
      setSearchParams({ id: selectedId }, { replace: true });
      loadContestDetail(selectedId);
    }
  }, [selectedId, loadContestDetail, setSearchParams]);

  const handleUpdate = async (e) => {
    e.preventDefault();
    if (!selectedId) return;
    setSaving(true);
    setError('');
    setSuccess('');
    try {
      await contestsApi.adminUpdate(selectedId, {
        title: title.trim(),
        description: description.trim(),
        startTime: new Date(startTime).toISOString(),
        endTime: new Date(endTime).toISOString(),
      });
      setSuccess('Contest updated successfully.');
      await loadContestDetail(selectedId);
    } catch (err) {
      setError(getApiError(err, 'Failed to update contest.'));
    } finally {
      setSaving(false);
    }
  };

  const handleAddQuestion = async (e) => {
    e.preventDefault();
    if (!selectedId || !questionToAdd) return;
    setAddingQuestion(true);
    setError('');
    setSuccess('');
    try {
      await contestsApi.adminAddQuestion(selectedId, questionToAdd);
      setSuccess('Question added to contest.');
      setQuestionToAdd('');
      await loadContestDetail(selectedId);
    } catch (err) {
      setError(getApiError(err, 'Failed to add question to contest.'));
    } finally {
      setAddingQuestion(false);
    }
  };

  const attachedIds = new Set(
    (selectedContest?.questions || []).map((q) => (typeof q === 'string' ? q : q._id))
  );
  const availableQuestions = questions.filter((q) => !attachedIds.has(q._id));

  return (
    <div className="main-content">
      <div className="page-header">
        <div>
          <h1 className="page-title">Manage Contests</h1>
          <p className="page-subtitle">
            Edit contest schedule details, attach questions, and inspect participants.
          </p>
        </div>

        <select
          className="select"
          style={{ width: 280 }}
          value={selectedId}
          onChange={(e) => setSelectedId(e.target.value)}
        >
          <option value="">Select a contest...</option>
          {contests.map((c) => (
            <option key={c._id} value={c._id}>
              {c.title}
            </option>
          ))}
        </select>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      {loading ? (
        <div className="empty-state">
          <div className="loader mb-3" />
          <p>Loading contests...</p>
        </div>
      ) : !selectedContest ? (
        <div className="card empty-state">
          <p>Select or create a contest to manage it.</p>
        </div>
      ) : (
        <div className="grid-2" style={{ alignItems: 'start' }}>
          <section className="card">
            <h2 className="card-title">Edit Details</h2>
            <form onSubmit={handleUpdate} className="form-stack">
              <div className="form-group">
                <label className="form-label" htmlFor="mc-title">
                  Title
                </label>
                <input
                  id="mc-title"
                  type="text"
                  className="input"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="mc-desc">
                  Description
                </label>
                <textarea
                  id="mc-desc"
                  className="textarea"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label" htmlFor="mc-start">
                    Start Time
                  </label>
                  <input
                    id="mc-start"
                    type="datetime-local"
                    className="input"
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="mc-end">
                    End Time
                  </label>
                  <input
                    id="mc-end"
                    type="datetime-local"
                    className="input"
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    required
                  />
                </div>
              </div>

              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
            </form>
          </section>

          <div className="form-stack" style={{ gap: 20 }}>
            <section className="card">
              <h2 className="card-title">
                Contest Questions ({selectedContest.questions?.length || 0})
              </h2>

              <form onSubmit={handleAddQuestion} className="flex gap-2 mb-4">
                <select
                  className="select"
                  value={questionToAdd}
                  onChange={(e) => setQuestionToAdd(e.target.value)}
                >
                  <option value="">Choose a question to attach...</option>
                  {availableQuestions.map((q) => (
                    <option key={q._id} value={q._id}>
                      {q.title} ({q.difficulty})
                    </option>
                  ))}
                </select>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={!questionToAdd || addingQuestion}
                >
                  {addingQuestion ? 'Adding...' : 'Add'}
                </button>
              </form>

              {(selectedContest.questions || []).length === 0 ? (
                <p className="text-muted text-sm">No questions attached yet.</p>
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
                      {selectedContest.questions.map((q) => (
                        <tr key={q._id}>
                          <td style={{ fontWeight: 600 }}>{q.title}</td>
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
            </section>

            <section className="card">
              <h2 className="card-title">
                Participants ({selectedContest.participants?.length || 0})
              </h2>
              {(selectedContest.participants || []).length === 0 ? (
                <p className="text-muted text-sm">No participants have joined yet.</p>
              ) : (
                <div className="table-wrap">
                  <table className="table">
                    <thead>
                      <tr>
                        <th>User</th>
                        <th>Score</th>
                        <th>Submissions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {selectedContest.participants.map((p) => (
                        <tr key={p.user?._id || p._id}>
                          <td>{p.user?.name || p.user?.email || 'User'}</td>
                          <td style={{ color: 'var(--accent)', fontWeight: 700 }}>
                            {p.score}
                          </td>
                          <td>{p.submissions?.length || 0}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </div>
        </div>
      )}
    </div>
  );
}
