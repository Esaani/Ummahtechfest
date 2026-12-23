const S = { width: 18, height: 18, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': 'true' }
const ICONS = {
  linkedin: ['LinkedIn', <svg {...S}><rect x="3" y="3" width="18" height="18" rx="3"></rect><path d="M8 10v7M8 7v.01M12 17v-4a2 2 0 0 1 4 0v4M12 10v7"></path></svg>],
  x: ['X', <svg {...S}><path d="M4 4l16 16M20 4L4 20"></path></svg>],
  instagram: ['Instagram', <svg {...S}><rect x="3" y="3" width="18" height="18" rx="5"></rect><circle cx="12" cy="12" r="4"></circle><circle cx="17.5" cy="6.5" r="1"></circle></svg>],
  facebook: ['Facebook', <svg {...S}><path d="M15 3h-3a4 4 0 0 0-4 4v3H6v4h2v7h4v-7h3l1-4h-4V7a1 1 0 0 1 1-1h3z"></path></svg>],
}

export function SpeakerSocial({ speaker, center = true }) {
  const social = speaker.social || {}
  const links = Object.keys(ICONS).filter((k) => social[k])
  if (!links.length) return null
  return (
    <div style={{ display: 'flex', gap: 8, justifyContent: center ? 'center' : 'flex-start', marginTop: 12 }} className="sp-social">
      {links.map((k) => (
        <a key={k} href={social[k]} target="_blank" rel="noopener noreferrer" aria-label={`${speaker.name} on ${ICONS[k][0]}`} className="sp-social-link" style={{ width: 40, height: 40, display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid rgba(15,59,46,0.2)', color: '#0F3B2E' }}>{ICONS[k][1]}</a>
      ))}
    </div>
  )
}

export default function SpeakerCard({ speaker }) {
  const hasPhoto = !!speaker.photo
  return (
    <div style={{ textAlign: 'center' }}>
      <div className="pxf">
        {hasPhoto ? (
          <img src={speaker.photo} alt={speaker.name} style={{ width: '100%', aspectRatio: '1 / 1', objectFit: 'cover', display: 'block' }} />
        ) : (
          <div style={{ width: '100%', aspectRatio: '1 / 1', background: '#F2F3EC', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#4F7A00', fontWeight: 700, letterSpacing: 2, fontSize: 14, outline: '3px solid #A8E00A', outlineOffset: 5 }}>TO BE ANNOUNCED</div>
        )}
      </div>
      <p style={{ margin: '18px 0 6px', fontWeight: 700, fontSize: 20 }}>{speaker.name}</p>
      <p style={{ margin: 0, fontSize: 14, lineHeight: 1.5, color: '#4a5a54' }}>{speaker.role}</p>
      <SpeakerSocial speaker={speaker} />
    </div>
  )
}
