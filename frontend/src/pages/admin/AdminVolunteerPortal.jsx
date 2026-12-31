import { useCallback, useEffect, useState } from 'react'
import { ApiError, volunteerApi } from '../../api/client'
import Pager from '../../components/admin/Pager.jsx'
import { usePagination } from '../../hooks/usePagination'

function formatDate(iso) {
  if (!iso) return '—'
  return new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })
}

// ── Announcement Form ─────────────────────────────────────────────────────────

function AnnouncementForm({ roles, initial, onSave, onCancel, saving }) {
  const [form, setForm] = useState({
    title: initial?.title || '',
    body: initial?.body || '',
    target_role_id: initial?.role_id || '',
    is_published: initial?.is_published ?? true,
  })

  const set = (k, v) => setForm((p) => ({ ...p, [k]: v }))

  const handleSubmit = (e) => {
    e.preventDefault()
    onSave({
      title: form.title,
      body: form.body,
      target_role_id: form.target_role_id || null,
      is_published: form.is_published,
    })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="label-md text-on-surface-variant block mb-1">Title *</label>
        <input
          required
          value={form.title}
          onChange={(e) => set('title', e.target.value)}
          className="form-control w-full rounded-lg border border-outline-variant/40 px-3 py-2 text-sm bg-surface-container"
          placeholder="e.g. Briefing location update"
        />
      </div>
      <div>
        <label className="label-md text-on-surface-variant block mb-1">Message *</label>
        <textarea
          required
          value={form.body}
          onChange={(e) => set('body', e.target.value)}
          rows={5}
          className="form-control w-full rounded-lg border border-outline-variant/40 px-3 py-2 text-sm bg-surface-container"
          placeholder="Announcement details…"
        />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="label-md text-on-surface-variant block mb-1">Target audience</label>
          <select
            value={form.target_role_id}
            onChange={(e) => set('target_role_id', e.target.value)}
            className="form-select w-full rounded-lg border border-outline-variant/40 px-3 py-2 text-sm bg-surface-container"
          >
            <option value="">All accepted volunteers</option>
            {/* an audience that is no longer listed must not read as "everyone" */}
            {form.target_role_id && !roles.some((r) => r.id === form.target_role_id) && (
              <option value={form.target_role_id}>{initial?.target_role_name || 'Saved audience'} only</option>
            )}
            {roles.map((r) => (
              <option key={r.id} value={r.id}>{r.name} only</option>
            ))}
          </select>
        </div>
        <div className="flex items-end pb-1">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={form.is_published}
              onChange={(e) => set('is_published', e.target.checked)}
              className="accent-primary-ink w-4 h-4"
            />
            <span className="body-md text-sm">Ready to send (untick to keep as a draft)</span>
          </label>
        </div>
      </div>
      <div className="flex gap-3 pt-2">
        <button type="submit" disabled={saving} className="btn-primary px-6 py-2 rounded-lg label-md font-bold disabled:opacity-60">
          {saving ? 'Saving…' : initial ? 'Save changes' : 'Post announcement'}
        </button>
        <button type="button" onClick={onCancel} className="admin-btn px-6">
          Cancel
        </button>
      </div>
    </form>
  )
}

// ── Main component ────────────────────────────────────────────────────────────

export default function AdminVolunteerPortal() {
  const [announcements, setAnnouncements] = useState([])
  const [roles, setRoles] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [showAnnForm, setShowAnnForm] = useState(false)
  const [editingAnn, setEditingAnn] = useState(null)
  const [saving, setSaving] = useState(false)
  const [deletingId, setDeletingId] = useState(null)
  const [notice, setNotice] = useState('')
  const [ask, setAsk] = useState(null) // a previewed send, waiting for staff to approve it
  const [asking, setAsking] = useState(false)
  const pages = usePagination(announcements)

  useEffect(() => {
    volunteerApi.adminRoles().then((r) => setRoles(r.data || [])).catch(() => {})
  }, [])

  const loadAnnouncements = useCallback(() => {
    setLoading(true)
    setError('')
    volunteerApi
      .adminAnnouncements()
      .then((r) => setAnnouncements(r.data || []))
      .catch((err) => setError(err instanceof ApiError ? err.message : 'Failed to load announcements.'))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    loadAnnouncements()
  }, [loadAnnouncements])

  // First call previews and sends nothing; the second, after approval, sends.
  const emailAnnouncement = async (ann, dryRun) => {
    setAsking(true)
    setError('')
    setNotice('')
    try {
      const res = await volunteerApi.emailAdminAnnouncement(ann.id, { dry_run: dryRun })
      if (dryRun) {
        setAsk({ id: ann.id, ...res.data })
      } else {
        setAsk(null)
        setNotice(`${res.data.sent} email${res.data.sent === 1 ? ' is' : 's are'} on the way, sent a few per minute.`)
      }
    } catch (err) {
      const detail = err instanceof ApiError ? Object.values(err.details || {}).flat()[0] : null
      setError(detail || (err instanceof ApiError ? err.message : 'Nothing was sent. Please try again.'))
    } finally {
      setAsking(false)
    }
  }

  // ── Announcement actions ──────────────────────────────────────────────────

  const handleSaveAnn = async (payload) => {
    setSaving(true)
    setError('')
    setAsk(null)
    try {
      if (editingAnn) {
        const res = await volunteerApi.updateAdminAnnouncement(editingAnn.id, payload)
        setAnnouncements((prev) => prev.map((a) => (a.id === editingAnn.id ? res.data : a)))
      } else {
        const res = await volunteerApi.createAdminAnnouncement(payload)
        pages.reveal(res.data?.id)
        setAnnouncements((prev) => [res.data, ...prev])
      }
      setShowAnnForm(false)
      setEditingAnn(null)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to save announcement.')
    } finally {
      setSaving(false)
    }
  }

  const handleDeleteAnn = async (id) => {
    if (!window.confirm('Delete this announcement?')) return
    setDeletingId(id)
    try {
      await volunteerApi.deleteAdminAnnouncement(id)
      setAnnouncements((prev) => prev.filter((a) => a.id !== id))
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to delete announcement.')
    } finally {
      setDeletingId(null)
    }
  }

  const openNewAnn = () => { setEditingAnn(null); setShowAnnForm(true) }
  const openEditAnn = (a) => { setEditingAnn(a); setShowAnnForm(true) }
  const cancelAnn = () => { setShowAnnForm(false); setEditingAnn(null) }

  return (
    <div>
      <h1 className="headline-lg text-primary mb-2">Volunteer announcements</h1>
      <p className="body-md text-on-surface-variant mb-8 max-w-2xl">
        Write an announcement, then email it to accepted volunteers. Each person gets it once; later edits are not re-sent.
      </p>

      {error && (
        <p className="mb-6 p-3 rounded-lg bg-error/10 body-md text-error" role="alert">{error}</p>
      )}
      {notice && <p className="mb-6 p-3 rounded-lg bg-primary-fixed/15 body-md" role="status">{notice}</p>}

        <div>
          {showAnnForm ? (
            <div className="glass-card p-6 rounded-2xl border border-outline-variant/30 mb-8 max-w-2xl">
              <h2 className="headline-sm text-primary mb-4">{editingAnn ? 'Edit announcement' : 'New announcement'}</h2>
              <AnnouncementForm
                roles={roles}
                initial={editingAnn}
                onSave={handleSaveAnn}
                onCancel={cancelAnn}
                saving={saving}
              />
            </div>
          ) : (
            <button
              type="button"
              onClick={openNewAnn}
              className="mb-8 flex items-center gap-2 px-5 py-2.5 rounded-lg btn-primary label-md font-bold"
            >
              <span className="material-symbols-outlined">add</span>
              New announcement
            </button>
          )}

          {loading ? (
            <p className="body-md text-on-surface-variant">Loading…</p>
          ) : announcements.length === 0 ? (
            <div className="glass-panel p-10 rounded-2xl text-center">
              <p className="body-md text-on-surface-variant">No announcements yet.</p>
            </div>
          ) : (
            <>
              <div className="space-y-4">
                {pages.items.map((ann) => (
                  <div key={ann.id} className="glass-card p-6 rounded-2xl border border-outline-variant/30">
                    <div className="flex items-start gap-4">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-3 flex-wrap mb-1">
                          <h3 className="font-semibold body-md text-on-surface">{ann.title}</h3>
                          {ann.target_role_name ? (
                            <span className="text-xs border border-primary/30 text-primary px-2 py-0.5 rounded-full">
                              {ann.target_role_name}
                            </span>
                          ) : (
                            <span className="text-xs border border-outline-variant/40 text-on-surface-variant px-2 py-0.5 rounded-full">
                              All volunteers
                            </span>
                          )}
                          {!ann.is_published && (
                            <span className="text-xs border border-error/40 text-error px-2 py-0.5 rounded-full">
                              Draft
                            </span>
                          )}
                        </div>
                        <p className="body-md text-on-surface-variant text-sm whitespace-pre-wrap">{ann.body}</p>
                        <p className="mt-2 text-xs text-on-surface-variant">{formatDate(ann.created_at)}</p>
                        {ann.is_published && ask?.id !== ann.id && (
                          <button
                            type="button"
                            disabled={asking}
                            onClick={() => emailAnnouncement(ann, true)}
                            className="admin-btn mt-3 flex items-center gap-2"
                          >
                            <span className="material-symbols-outlined text-lg" aria-hidden="true">mail</span>
                            Email volunteers
                          </button>
                        )}
                        {ask?.id === ann.id && (
                          <div className="mt-3 p-4 admin-panel rounded-xl" role="region" aria-label="Confirm sending">
                            <p className="body-md">
                              {ask.will_send > 0
                                ? `Email ${ask.will_send} ${ask.will_send === 1 ? 'volunteer' : 'volunteers'}?`
                                : ask.eligible > 0
                                  ? `The hourly limit of ${ask.hourly_limit} emails is used up. Try again later.`
                                  : ask.audience > 0
                                    ? 'Everyone it is meant for has already been sent this.'
                                    : 'There are no accepted volunteers for this yet.'}
                              {ask.will_send > 0 && ask.eligible > ask.will_send && ` ${ask.eligible - ask.will_send} more will be left for later (limit ${ask.hourly_limit} an hour).`}
                            </p>
                            <div className="flex gap-3 mt-3">
                              {ask.will_send > 0 && (
                                <button
                                  type="button"
                                  disabled={asking}
                                  onClick={() => emailAnnouncement(ann, false)}
                                  className="admin-btn admin-btn-primary"
                                >
                                  {asking ? 'Sending…' : 'Send emails'}
                                </button>
                              )}
                              <button type="button" onClick={() => setAsk(null)} className="admin-btn">
                                {ask.will_send > 0 ? 'Cancel' : 'Close'}
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                      <div className="flex gap-2 flex-shrink-0">
                        <button
                          type="button"
                          onClick={() => openEditAnn(ann)}
                          className="admin-btn p-1.5"
                          aria-label="Edit announcement"
                        >
                          <span className="material-symbols-outlined text-[18px]">edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteAnn(ann.id)}
                          disabled={deletingId === ann.id}
                          className="admin-btn admin-btn-danger p-1.5"
                          aria-label="Delete announcement"
                        >
                          <span className="material-symbols-outlined text-[18px]">delete</span>
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              <Pager meta={pages.meta} onPage={pages.setPage} />
            </>
          )}
        </div>
    </div>
  )
}
