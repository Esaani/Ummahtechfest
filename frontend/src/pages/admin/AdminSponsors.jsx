import { useCallback, useEffect, useState } from 'react'
import { ApiError, cmsApi } from '../../api/client'
import ImageUploadField from '../../components/admin/ImageUploadField.jsx'
import MediaUploadField from '../../components/admin/MediaUploadField.jsx'
import { slugifyTierName } from '../../config/sponsorshipBenefitFields'

const MAIN_TABS = [
  { id: 'packages', label: '“Interested in” options' },
  { id: 'page', label: 'Sponsor page' },
  { id: 'logos', label: 'Homepage logos' },
]

const LOGO_TIERS = [
  { id: 'global_partner', label: 'Global partners' },
  { id: 'sponsor', label: 'Sponsors' },
]

const emptyPackageForm = {
  name: '',
  show_on_inquiry_form: true,
  sort_order: 0,
  is_published: true,
}

const emptyLogoForm = (tier) => ({
  name: '',
  tier,
  website: '',
  logo_url: '',
  logo_asset: null,
  logo_preview: '',
  sort_order: 0,
  is_published: true,
})

function payloadFromLogoForm(form) {
  return {
    name: form.name,
    tier: form.tier,
    website: form.website,
    sort_order: form.sort_order,
    is_published: form.is_published,
    logo_asset: form.logo_asset || null,
    logo_url: form.logo_asset ? '' : (form.logo_url || ''),
  }
}

function packageToForm(p) {
  return {
    name: p.name,
    show_on_inquiry_form: p.show_on_inquiry_form,
    sort_order: p.sort_order,
    is_published: p.is_published,
  }
}

// Only these fields are sent, so anything else already stored on an option stays as it is.
function formToPackagePayload(form, existingSlug) {
  return {
    slug: existingSlug || slugifyTierName(form.name),
    name: form.name.trim(),
    show_on_inquiry_form: form.show_on_inquiry_form,
    sort_order: Number(form.sort_order),
    is_published: form.is_published,
  }
}

function SponsorshipPackagesPanel({ onError }) {
  const [items, setItems] = useState([])
  const [form, setForm] = useState(emptyPackageForm)
  const [editingId, setEditingId] = useState(null)
  const [editingSlug, setEditingSlug] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  const load = useCallback(() => {
    setLoading(true)
    cmsApi
      .adminSponsorshipPackages()
      .then((res) => setItems(res.data || []))
      .catch((err) => onError(err instanceof ApiError ? err.message : 'Failed to load options'))
      .finally(() => setLoading(false))
  }, [onError])

  useEffect(() => {
    load()
  }, [load])

  const resetForm = () => {
    setForm(emptyPackageForm)
    setEditingId(null)
    setEditingSlug('')
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.name.trim()) {
      onError('Please enter a name for the option (e.g. Gold Sponsor).')
      return
    }
    setSaving(true)
    onError('')
    try {
      const payload = formToPackagePayload(form, editingSlug || undefined)
      if (editingId) {
        await cmsApi.updateSponsorshipPackage(editingId, payload)
      } else {
        await cmsApi.createSponsorshipPackage(payload)
      }
      resetForm()
      load()
    } catch (err) {
      onError(err instanceof ApiError ? err.message : 'Save failed')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id) => {
    if (!window.confirm('Remove this option?')) return
    try {
      await cmsApi.deleteSponsorshipPackage(id)
      if (editingId === id) resetForm()
      load()
    } catch (err) {
      onError(err instanceof ApiError ? err.message : 'Delete failed')
    }
  }

  const startEdit = (p) => {
    setEditingId(p.id)
    setEditingSlug(p.slug)
    setForm(packageToForm(p))
  }

  return (
    <div>
      <p className="body-md text-on-surface-variant mb-6 max-w-3xl">
        The choices in the &quot;interested in&quot; list on the sponsor enquiry form. With none, the standard list is shown.
      </p>

      <form onSubmit={handleSubmit} className="glass-card p-6 rounded-2xl border border-outline-variant/30 mb-10 space-y-4">
        <h2 className="headline-sm text-primary">{editingId ? 'Edit option' : 'Add option'}</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <label className="block">
            <span className="label-md text-on-surface-variant mb-1 block">Name</span>
            <input
              className="w-full h-12 px-4 rounded-lg bg-surface-container-low border border-outline-variant/30"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              required
              placeholder="e.g. Gold Sponsor"
            />
          </label>
          <label className="block">
            <span className="label-md text-on-surface-variant mb-1 block">Display order (lower comes first)</span>
            <input
              type="number"
              className="w-full h-12 px-4 rounded-lg bg-surface-container-low border border-outline-variant/30"
              value={form.sort_order}
              onChange={(e) => setForm({ ...form, sort_order: Number(e.target.value) })}
            />
          </label>
        </div>
        <div className="flex flex-wrap gap-4 label-md">
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={form.show_on_inquiry_form} onChange={(e) => setForm({ ...form, show_on_inquiry_form: e.target.checked })} />
            Show on the enquiry form
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={form.is_published} onChange={(e) => setForm({ ...form, is_published: e.target.checked })} />
            Published
          </label>
        </div>
        <div className="flex gap-3">
          <button type="submit" disabled={saving} className="btn-primary px-6 py-3 rounded-lg label-md font-bold uppercase">
            {saving ? 'Saving…' : editingId ? 'Save changes' : 'Add option'}
          </button>
          {editingId && (
            <button type="button" onClick={resetForm} className="px-6 py-3 rounded-lg border border-outline-variant/40 label-md">
              Cancel
            </button>
          )}
        </div>
      </form>

      {loading ? (
        <p className="body-md text-on-surface-variant">Loading…</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="text-left min-w-[480px]">
            <thead>
              <tr>
                <th>Option</th>
                <th>Order</th>
                <th>Status</th>
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {items.map((p) => (
                <tr key={p.id}>
                  <td className="font-bold text-primary">{p.name}</td>
                  <td className="text-on-surface-variant">{p.sort_order}</td>
                  <td>
                    <span className={`pill ${p.is_published && p.show_on_inquiry_form ? 'pill-live' : ''}`}>
                      {p.is_published && p.show_on_inquiry_form ? 'On the form' : 'Hidden'}
                    </span>
                  </td>
                  <td>
                    <div className="flex justify-end gap-2">
                      <button type="button" onClick={() => startEdit(p)} className="row-btn">Edit</button>
                      <button type="button" onClick={() => handleDelete(p.id)} className="row-btn row-btn-danger">Delete</button>
                    </div>
                  </td>
                </tr>
              ))}
              {!items.length && (
                <tr>
                  <td colSpan={4} className="text-center text-on-surface-variant py-8">No options yet.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

function HomepageLogosPanel({ onError }) {
  const [tier, setTier] = useState('global_partner')
  const [items, setItems] = useState([])
  const [form, setForm] = useState(emptyLogoForm('global_partner'))
  const [editingId, setEditingId] = useState(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  const load = useCallback(() => {
    setLoading(true)
    cmsApi
      .adminSponsors(tier)
      .then((res) => setItems(res.data || []))
      .catch((err) => onError(err instanceof ApiError ? err.message : 'Failed to load'))
      .finally(() => setLoading(false))
  }, [tier, onError])

  useEffect(() => {
    load()
  }, [load])

  const resetForm = () => {
    setForm(emptyLogoForm(tier))
    setEditingId(null)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSaving(true)
    onError('')
    try {
      const payload = payloadFromLogoForm(form)
      if (editingId) {
        await cmsApi.updateSponsor(editingId, payload)
      } else {
        await cmsApi.createSponsor(payload)
      }
      resetForm()
      load()
    } catch (err) {
      onError(err instanceof ApiError ? err.message : 'Save failed')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id) => {
    if (!window.confirm('Remove this logo from the homepage?')) return
    try {
      await cmsApi.deleteSponsor(id)
      if (editingId === id) resetForm()
      load()
    } catch (err) {
      onError(err instanceof ApiError ? err.message : 'Delete failed')
    }
  }

  return (
    <div>
      <p className="body-md text-on-surface-variant mb-6 max-w-3xl">
        Names and logos in the homepage marquee — separate from sponsorship packages on the sponsor page.
      </p>

      <div className="flex gap-2 mb-8 flex-wrap">
        {LOGO_TIERS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => { setTier(t.id); setForm(emptyLogoForm(t.id)); setEditingId(null) }}
            className={`px-4 py-2 rounded-full label-md uppercase tracking-wider ${
              tier === t.id ? 'bg-primary-fixed text-on-primary-fixed font-bold' : 'border border-outline-variant/40'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <form onSubmit={handleSubmit} className="glass-card p-6 rounded-2xl border border-outline-variant/30 mb-10 space-y-4">
        <h2 className="headline-sm text-primary">{editingId ? 'Edit entry' : `Add ${tier === 'global_partner' ? 'global partner' : 'sponsor'}`}</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <label className="block">
            <span className="label-md text-on-surface-variant mb-1 block">Name</span>
            <input className="w-full h-12 px-4 rounded-lg bg-surface-container-low border border-outline-variant/30" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          </label>
          <label className="block">
            <span className="label-md text-on-surface-variant mb-1 block">Website (optional)</span>
            <input className="w-full h-12 px-4 rounded-lg bg-surface-container-low border border-outline-variant/30" value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} />
          </label>
          <ImageUploadField
            label="Logo (optional)"
            folder="sponsors"
            previewUrl={form.logo_preview}
            optionalUrl={form.logo_url}
            onOptionalUrlChange={(logo_url) => setForm({ ...form, logo_url, logo_asset: null, logo_preview: logo_url })}
            showUrlFallback
            onChange={({ assetId, url }) => setForm({
              ...form,
              logo_asset: assetId,
              logo_preview: url,
              logo_url: '',
            })}
          />
          <label className="block">
            <span className="label-md text-on-surface-variant mb-1 block">Sort order</span>
            <input type="number" className="w-full h-12 px-4 rounded-lg bg-surface-container-low border border-outline-variant/30" value={form.sort_order} onChange={(e) => setForm({ ...form, sort_order: Number(e.target.value) })} />
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={form.is_published} onChange={(e) => setForm({ ...form, is_published: e.target.checked })} />
            <span className="label-md">Published</span>
          </label>
        </div>
        <div className="flex gap-3">
          <button type="submit" disabled={saving} className="btn-primary px-6 py-3 rounded-lg label-md font-bold uppercase">
            {saving ? 'Saving…' : editingId ? 'Update' : 'Add'}
          </button>
          {editingId && (
            <button type="button" onClick={resetForm} className="px-6 py-3 rounded-lg border border-outline-variant/40 label-md">
              Cancel
            </button>
          )}
        </div>
      </form>

      {loading ? (
        <p className="body-md text-on-surface-variant">Loading…</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="text-left min-w-[560px]">
            <thead>
              <tr>
                <th>Logo</th>
                <th>Name</th>
                <th>Order</th>
                <th>Status</th>
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {items.map((s) => (
                <tr key={s.id}>
                  <td>
                    {s.logo ? (
                      <img src={s.logo} alt="" className="w-12 h-10 object-contain" />
                    ) : (
                      <span className="w-12 h-10 flex items-center justify-center bg-surface-container-high text-[11px] font-bold text-on-surface-variant">
                        {(s.name || '?').slice(0, 2).toUpperCase()}
                      </span>
                    )}
                  </td>
                  <td className="font-bold text-primary">{s.name}</td>
                  <td className="text-on-surface-variant">{s.sort_order}</td>
                  <td><span className={`pill ${s.is_published ? 'pill-live' : ''}`}>{s.is_published ? 'Published' : 'Draft'}</span></td>
                  <td>
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => {
                    setEditingId(s.id)
                    setForm({
                      name: s.name,
                      tier: s.tier,
                      website: s.website || '',
                      logo_url: s.logo_url || '',
                      logo_asset: s.logo_asset || null,
                      logo_preview: s.logo || '',
                      sort_order: s.sort_order,
                      is_published: s.is_published,
                    })
                        }}
                        className="row-btn"
                      >
                        Edit
                      </button>
                      <button type="button" onClick={() => handleDelete(s.id)} className="row-btn row-btn-danger">Delete</button>
                    </div>
                  </td>
                </tr>
              ))}
              {!items.length && (
                <tr>
                  <td colSpan={5} className="text-center text-on-surface-variant py-8">No entries in this tier yet.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

function SponsorPagePanel({ onError }) {
  const [section, setSection] = useState(null)
  const [form, setForm] = useState({
    hero_image_asset_id: null,
    hero_image_url: '',
    hero_preview: '',
  })
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')

  const load = useCallback(() => {
    setLoading(true)
    cmsApi
      .adminSections()
      .then((res) => {
        const hero = (res.data || []).find((s) => s.slug === 'sponsor-hero')
        setSection(hero || null)
        if (hero?.content) {
          setForm({
            hero_image_asset_id: hero.content.hero_image_asset_id || null,
            hero_image_url: hero.content.hero_image_url || '',
            hero_preview: hero.content.hero_image_url || '',
          })
        }
      })
      .catch((err) => onError(err instanceof ApiError ? err.message : 'Failed to load sponsor page'))
      .finally(() => setLoading(false))
  }, [onError])

  useEffect(() => {
    load()
  }, [load])

  const handleSave = async (e) => {
    e.preventDefault()
    if (!section) {
      onError('Sponsor page section missing. Run: python manage.py seed')
      return
    }
    setSaving(true)
    setMessage('')
    onError('')
    try {
      await cmsApi.updateSection(section.id, {
        content: {
          ...section.content,
          hero_image_asset_id: form.hero_image_asset_id,
          hero_image_url: form.hero_image_asset_id ? '' : (form.hero_image_url || '').trim(),
        },
      })
      setMessage('Sponsor page saved.')
      load()
    } catch (err) {
      onError(err instanceof ApiError ? err.message : 'Save failed')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return <p className="body-md text-on-surface-variant">Loading…</p>
  }

  return (
    <form onSubmit={handleSave} className="glass-card p-6 rounded-2xl border border-outline-variant/30 space-y-6 max-w-2xl">
      <p className="body-md text-on-surface-variant">
        Hero image on the public <strong>/sponsor</strong> page (large image beside the headline on desktop).
      </p>
      {message && <p className="p-3 rounded-lg bg-primary-fixed/10 body-md text-primary-ink">{message}</p>}
      <MediaUploadField
        label="Hero image"
        folder="sponsor"
        accept="image/*"
        previewUrl={form.hero_preview || form.hero_image_url}
        showUrlFallback
        optionalUrl={form.hero_image_url}
        onOptionalUrlChange={(url) => setForm({
          ...form,
          hero_image_url: url,
          hero_image_asset_id: url ? null : form.hero_image_asset_id,
          hero_preview: url || form.hero_preview,
        })}
        onChange={({ assetId, url }) => setForm({
          ...form,
          hero_image_asset_id: assetId,
          hero_preview: url,
          hero_image_url: assetId ? '' : form.hero_image_url,
        })}
      />
      <button type="submit" disabled={saving} className="btn-primary px-8 py-3 rounded-lg label-md font-bold uppercase disabled:opacity-60">
        {saving ? 'Saving…' : 'Save sponsor page'}
      </button>
    </form>
  )
}

export default function AdminSponsors() {
  const [mainTab, setMainTab] = useState('packages')
  const [error, setError] = useState('')

  return (
    <div>
      <h1 className="headline-lg text-primary mb-2">Sponsors</h1>
      <p className="body-md text-on-surface-variant mb-6 max-w-3xl">
        The sponsor page&apos;s enquiry options and image, and the homepage logos. Enquiries are reviewed under Submissions.
      </p>

      <div className="flex gap-2 mb-8 flex-wrap">
        {MAIN_TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => { setMainTab(t.id); setError('') }}
            className={`px-4 py-2 rounded-full label-md uppercase tracking-wider ${
              mainTab === t.id ? 'bg-primary-fixed text-on-primary-fixed font-bold' : 'border border-outline-variant/40'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {error && <p className="mb-4 p-3 rounded-lg bg-error/10 body-md" role="alert">{error}</p>}

      {mainTab === 'packages' && <SponsorshipPackagesPanel onError={setError} />}
      {mainTab === 'page' && <SponsorPagePanel onError={setError} />}
      {mainTab === 'logos' && <HomepageLogosPanel onError={setError} />}
    </div>
  )
}
