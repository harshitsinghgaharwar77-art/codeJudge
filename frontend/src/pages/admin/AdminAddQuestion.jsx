import React, { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { getApiError, questionsApi } from '../../services/api';

export default function AdminAddQuestion() {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [difficulty, setDifficulty] = useState('easy');
  const [inputFile, setInputFile] = useState(null);
  const [solutionFile, setSolutionFile] = useState(null);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const inputRef = useRef(null);
  const solutionRef = useRef(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!title.trim() || !description.trim()) {
      setError('Title and description are required.');
      return;
    }

    const formData = new FormData();
    formData.append('title', title.trim());
    formData.append('description', description.trim());
    formData.append('difficulty', difficulty);
    if (inputFile) formData.append('input_file', inputFile);
    if (solutionFile) formData.append('solution_file', solutionFile);

    setSubmitting(true);
    try {
      const res = await questionsApi.adminCreate(formData);
      setSuccess(`Question "${res.data.question.title}" created successfully.`);
      setTitle('');
      setDescription('');
      setDifficulty('easy');
      setInputFile(null);
      setSolutionFile(null);
      if (inputRef.current) inputRef.current.value = '';
      if (solutionRef.current) solutionRef.current.value = '';
    } catch (err) {
      setError(getApiError(err, 'Failed to add question.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="main-content">
      <div className="page-header">
        <div>
          <h1 className="page-title">Add Question</h1>
          <p className="page-subtitle">
            Create a coding problem with test input and expected output files.
          </p>
        </div>
        <Link to="/admin/activity" className="btn btn-secondary">
          View All Questions
        </Link>
      </div>

      <div className="card" style={{ maxWidth: 780 }}>
        {error && <div className="alert alert-error">{error}</div>}
        {success && <div className="alert alert-success">{success}</div>}

        <form onSubmit={handleSubmit} className="form-stack">
          <div className="form-row">
            <div className="form-group">
              <label className="form-label" htmlFor="q-title">
                Title
              </label>
              <input
                id="q-title"
                type="text"
                className="input"
                placeholder="e.g., Two Sum"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
            </div>

            <div className="form-group" style={{ maxWidth: 220 }}>
              <label className="form-label" htmlFor="q-difficulty">
                Difficulty
              </label>
              <select
                id="q-difficulty"
                className="select"
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value)}
              >
                <option value="easy">Easy</option>
                <option value="medium">Medium</option>
                <option value="hard">Hard</option>
              </select>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="q-description">
              Description
            </label>
            <textarea
              id="q-description"
              className="textarea"
              style={{ minHeight: 160 }}
              placeholder="Describe the problem statement, input/output format, and constraints..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              required
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label" htmlFor="q-input-file">
                Input File (input_file)
              </label>
              <input
                ref={inputRef}
                id="q-input-file"
                type="file"
                className="file-input"
                onChange={(e) => setInputFile(e.target.files?.[0] || null)}
              />
              {inputFile && (
                <span className="text-muted text-sm">Selected: {inputFile.name}</span>
              )}
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="q-solution-file">
                Expected Output File (solution_file)
              </label>
              <input
                ref={solutionRef}
                id="q-solution-file"
                type="file"
                className="file-input"
                onChange={(e) => setSolutionFile(e.target.files?.[0] || null)}
              />
              {solutionFile && (
                <span className="text-muted text-sm">
                  Selected: {solutionFile.name}
                </span>
              )}
            </div>
          </div>

          <div className="flex gap-2 mt-2">
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Uploading...' : 'Create Question'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
