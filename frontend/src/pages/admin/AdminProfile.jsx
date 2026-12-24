import React, { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { adminAuthApi, getApiError } from '../../services/api';

export default function AdminProfile() {
  const { user, refreshProfile } = useAuth();
  const [name, setName] = useState(user?.name || '');
  const [picture, setPicture] = useState(user?.picture || '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    let active = true;
    adminAuthApi
      .getProfile()
      .then((res) => {
        if (!active) return;
        const admin = res.data.admin;
        setName(admin.name || '');
        setPicture(admin.picture || '');
      })
      .catch((err) => {
        if (active) setError(getApiError(err, 'Failed to load admin profile.'));
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setSuccess('');
    try {
      await adminAuthApi.updateProfile({
        name: name.trim(),
        picture: picture.trim(),
      });
      await refreshProfile();
      setSuccess('Admin profile updated.');
    } catch (err) {
      setError(getApiError(err, 'Failed to update admin profile.'));
    } finally {
      setSaving(false);
    }
  };

  const initials = (name || 'A')
    .split(' ')
    .map((n) => n[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  return (
    <div className="main-content">
      <div className="page-header">
        <div className="flex gap-3">
          {picture ? (
            <img src={picture} alt={name} className="avatar avatar-lg" />
          ) : (
            <div className="avatar avatar-lg">{initials}</div>
          )}
          <div>
            <h1 className="page-title">{name || 'Administrator'}</h1>
            <p className="page-subtitle">{user?.email}</p>
            <span className="badge badge-admin mt-2">Admin</span>
          </div>
        </div>
      </div>

      <div className="card" style={{ maxWidth: 560 }}>
        <h2 className="card-title">Update Profile</h2>
        {error && <div className="alert alert-error">{error}</div>}
        {success && <div className="alert alert-success">{success}</div>}

        <form onSubmit={handleSave} className="form-stack">
          <div className="form-group">
            <label className="form-label" htmlFor="ap-name">
              Display Name
            </label>
            <input
              id="ap-name"
              type="text"
              className="input"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="ap-pic">
              Avatar URL
            </label>
            <input
              id="ap-pic"
              type="url"
              className="input"
              placeholder="https://..."
              value={picture}
              onChange={(e) => setPicture(e.target.value)}
            />
          </div>

          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </form>
      </div>
    </div>
  );
}
