import { useCallback, useEffect, useState } from 'react'
import { ApiError, cmsApi } from '../../api/client'
import ImageUploadField from '../../components/admin/ImageUploadField.jsx'
import { SPEAKER_GROUPS } from '../../config/speakerGroups'
import Pager from '../../components/admin/Pager.jsx'
import { usePagination } from '../../hooks/usePagination'
import Suggestions from '../../components/admin/Suggestions.jsx'
import { validity, webLinkError } from '../../utils/formValidation'

const emptyForm = {
  name: '',
  role: '',
  group: 'speaker',
  linkedin_url: '',
  x_url: '',
  instagram_url: '',
  facebook_url: '',
  tiktok_url: '',
  whatsapp_url: '',
  image_url: '',
  image_asset: null,
  image_preview: '',
  bio: '',
  sort_order: 0,
  is_published: true,
}

function payloadFromForm(form) {
  return {
    name: form.name,
    role: form.role,
    group: form.group,
    linkedin_url: form.linkedin_url.trim(),
    x_url: form.x_url.trim(),
    instagram_url: form.instagram_url.trim(),
    facebook_url: form.facebook_url.trim(),
    tiktok_url: form.tiktok_url.trim(),
    whatsapp_url: form.whatsapp_url.trim(),
    bio: form.bio,
    sort_order: form.sort_order,
    is_published: form.is_published,
    image_asset: form.image_asset || null,
    image_url: form.image_asset ? '' : (form.image_url || ''),
  }
}

export default function AdminSpeakers() {
  const [items, setItems] = useState([])
  const [form, setForm] = useState(emptyForm)
  const [editingId, setEditingId] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const pages = usePagination(items)

  const load = useCallback(() => {
    setLoading(true)
    setError('')
    cmsApi
      .adminSpeakers()
      .then((res) => setItems(res.data || []))
      .catch((err) => setError(err instanceof ApiError ? err.message : 'Failed to load speakers'))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const resetForm = () => {
    setForm(emptyForm)
    setEditingId(null)
  }

  const startEdit = (s) => {
    setEditingId(s.id)
    setForm({
      name: s.name,
      role: s.role,
      group: s.group || 'speaker',
      linkedin_url: s.linkedin_url || '',
      x_url: s.x_url || '',
      instagram_url: s.instagram_url || '',
      facebook_url: s.facebook_url || '',
      tiktok_url: s.tiktok_url || '',
      whatsapp_url: s.whatsapp_url || '',
      image_url: s.image_url || '',
      image_asset: s.image_asset || null,
      image_preview: s.image || '',
      bio: s.bio || '',
      sort_order: s.sort_order,
      is_published: s.is_published,
    })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSaving(true)
    setError('')
    try {
      const payload = payloadFromForm(form)
      if (editingId) {
        await cmsApi.updateSpeaker(editingId, payload)
        pages.reveal(editingId)
      } else {
        const res = await cmsApi.createSpeaker(payload)
        pages.reveal(res?.data?.id)
      }
      resetForm()
      load()
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Save failed')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id) => {
    if (!window.confirm('Remove this speaker from the homepage?')) return
    try {
      await cmsApi.deleteSpeaker(id)
      if (editingId === id) resetForm()
      load()
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Delete failed')
    }
  }

  return (
    <div>
      <h1 className="headline-lg text-primary mb-2">Featured speakers</h1>
      <p className="body-md text-on-surface-variant mb-8 max-w-2xl">
        Add or update who appears in the homepage speakers section. Upload a headshot directly — no JSON or separate media library needed.
      </p>

      {error && <p className="mb-4 p-3 rounded-lg bg-error/10 body-md" role="alert">{error}</p>}

      <form onSubmit={handleSubmit} className="glass-card p-6 rounded-2xl border border-outline-variant/30 mb-10 space-y-4">
        <h2 className="headline-sm text-primary">{editingId ? 'Edit speaker' : 'Add speaker'}</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <label className="block">
            <span className="label-md text-on-surface-variant mb-1 block">Name</span>
            <input className="w-full h-12 px-4 rounded-lg bg-surface-container-low border border-outline-variant/30" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          </label>
          <label className="block">
            <span className="label-md text-on-surface-variant mb-1 block">Role / title</span>
            <input className="w-full h-12 px-4 rounded-lg bg-surface-container-low border border-outline-variant/30" value={form.role} list="speaker-roles" onChange={(e) => setForm({ ...form, role: e.target.value })} required />
            <Suggestions id="speaker-roles" values={items.map((s) => s.role)} />
          </label>
          <label className="block">
            <span className="label-md text-on-surface-variant mb-1 block">Group on the Speakers page</span>
            <select className="w-full h-12 px-4 rounded-lg bg-surface-container-low border border-outline-variant/30" value={form.group} onChange={(e) => setForm({ ...form, group: e.target.value })}>
              {SPEAKER_GROUPS.map((g) => (
                <option key={g.value} value={g.value}>{g.option}</option>
              ))}
            </select>
          </label>
          {[['linkedin_url', 'LinkedIn link'], ['x_url', 'X (Twitter) link'], ['instagram_url', 'Instagram link'], ['facebook_url', 'Facebook link'], ['tiktok_url', 'TikTok link'], ['whatsapp_url', 'WhatsApp link']].map(([key, label]) => (
            <label key={key} className="block">
              <span className="label-md text-on-surface-variant mb-1 block">{label} <span className="font-normal">(optional)</span></span>
              <input
                type="url"
                inputMode="url"
                ref={validity(webLinkError(form[key]))}
                placeholder="https://"
                className="w-full h-12 px-4 rounded-lg bg-surface-container-low border border-outline-variant/30"
                value={form[key]}
                onChange={(e) => setForm({ ...form, [key]: e.target.value })}
              />
            </label>
          ))}
          <ImageUploadField
            label="Speaker photo"
            folder="speakers"
            previewUrl={form.image_preview}
            optionalUrl={form.image_url}
            onOptionalUrlChange={(image_url) => setForm({ ...form, image_url, image_asset: null, image_preview: image_url })}
            showUrlFallback
            onChange={({ assetId, url }) => setForm({
              ...form,
              image_asset: assetId,
              image_preview: url,
              image_url: '',
            })}
          />
          <label className="block">
            <span className="label-md text-on-surface-variant mb-1 block">Sort order</span>
            <input type="number" min={0} inputMode="numeric" className="w-full h-12 px-4 rounded-lg bg-surface-container-low border border-outline-variant/30" value={form.sort_order} onChange={(e) => setForm({ ...form, sort_order: Number(e.target.value) })} />
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={form.is_published} onChange={(e) => setForm({ ...form, is_published: e.target.checked })} />
            <span className="label-md">Published on homepage</span>
          </label>
          <label className="block md:col-span-2">
            <span className="label-md text-on-surface-variant mb-1 block">Bio</span>
            <span className="text-xs text-on-surface-variant/70 block mb-2">
              Shown when visitors click the speaker on the homepage.
            </span>
            <textarea
              className="w-full min-h-[140px] px-4 py-3 rounded-lg bg-surface-container-low border border-outline-variant/30 resize-y"
              value={form.bio}
              onChange={(e) => setForm({ ...form, bio: e.target.value })}
              placeholder="Background, expertise, and what they will bring to the stage…"
              maxLength={2000}
            />
          </label>
        </div>
        <div className="flex gap-3">
          <button type="submit" disabled={saving} className="btn-primary px-6 py-3 rounded-lg label-md font-bold uppercase">
            {saving ? 'Saving…' : editingId ? 'Update' : 'Add speaker'}
          </button>
          {editingId && (
            <button type="button" onClick={resetForm} className="admin-btn px-6 py-3">
              Cancel
            </button>
          )}
        </div>
      </form>

      {loading ? (
        <p className="body-md text-on-surface-variant">Loading…</p>
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="admin-table-fit text-left min-w-[640px]">
              <thead>
                <tr>
                  <th>Photo</th>
                  <th>Name</th>
                  <th>Role</th>
                  <th>Group</th>
                  <th>Order</th>
                  <th>Status</th>
                  <th className="sticky-end text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {pages.items.map((s) => (
                  <tr key={s.id}>
                    <td>
                      {s.image ? (
                        <img src={s.image} alt="" className="w-10 h-10 object-cover object-top border-2 border-primary-fixed" />
                      ) : (
                        <span className="w-10 h-10 flex items-center justify-center bg-surface-container-high text-[11px] font-bold text-on-surface-variant">
                          {(s.name || '?').slice(0, 2).toUpperCase()}
                        </span>
                      )}
                    </td>
                    <td className="font-bold text-primary">
                      {s.name}
                      {!s.bio && <span className="block text-xs font-normal text-on-surface-variant">No bio yet</span>}
                    </td>
                    <td className="text-on-surface-variant">{s.role}</td>
                    <td className="text-on-surface-variant">{SPEAKER_GROUPS.find((g) => g.value === s.group)?.option || 'Speaker'}</td>
                    <td className="text-on-surface-variant">{s.sort_order}</td>
                    <td>
                      <span className={`pill ${s.is_published ? 'pill-live' : ''}`}>{s.is_published ? 'Published' : 'Draft'}</span>
                    </td>
                    <td className="sticky-end">
                      <div className="flex justify-end gap-2">
                        <button type="button" onClick={() => startEdit(s)} className="row-btn">Edit</button>
                        <button type="button" onClick={() => handleDelete(s.id)} className="row-btn row-btn-danger">Delete</button>
                      </div>
                    </td>
                  </tr>
                ))}
                {!items.length && (
                  <tr>
                    <td colSpan={7} className="text-center text-on-surface-variant py-8">No speakers yet. Add your first speaker above.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <Pager meta={pages.meta} onPage={pages.setPage} />
        </>
      )}
    </div>
  )
}
