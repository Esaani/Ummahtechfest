import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import defaultSpeakers from '../data/speakers.js'
import { getSpeakers } from '../cms.js'

// Homepage speaker row: moves only when the visitor swipes, scrolls or uses the arrows.
export default function SpeakerSlider() {
  const [speakers, setSpeakers] = useState(defaultSpeakers)
  const [atStart, setAtStart] = useState(true)
  const [atEnd, setAtEnd] = useState(false)
  const row = useRef(null)
  useEffect(() => { getSpeakers().then(setSpeakers) }, [])
  const list = speakers.filter((s) => s.status === 'Published')

  const update = () => {
    const el = row.current
    if (!el) return
    setAtStart(el.scrollLeft <= 4)
    setAtEnd(el.scrollLeft + el.clientWidth >= el.scrollWidth - 4)
  }
  useEffect(() => { update(); window.addEventListener('resize', update); return () => window.removeEventListener('resize', update) }, [list.length])

  const go = (dir) => {
    const el = row.current
    if (!el) return
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches
    el.scrollBy({ left: dir * Math.max(280, el.clientWidth * 0.8), behavior: reduce ? 'auto' : 'smooth' })
  }

  const arrow = (dir, disabled, label, path) => (
    <button type="button" onClick={() => go(dir)} disabled={disabled} aria-label={label} className="sp-arrow" style={{ width: 48, height: 48, display: 'flex', alignItems: 'center', justifyContent: 'center', background: disabled ? '#E3E6DD' : '#A8E00A', color: '#0F3B2E', border: 0, cursor: disabled ? 'default' : 'pointer', clipPath: 'polygon(0 0, 100% 0, 100% calc(100% - 10px), calc(100% - 10px) 100%, 0 100%)' }}>
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={path}></path></svg>
    </button>
  )

  return (
    <div>
      <div ref={row} onScroll={update} className="sp-slider" style={{ display: 'flex', gap: 24, overflowX: 'auto', scrollSnapType: 'x mandatory', paddingBottom: 12 }}>
        {list.map((sp) => (
          <Link key={sp.id} to="/speakers" style={{ flex: '0 0 260px', scrollSnapAlign: 'start', textDecoration: 'none', color: '#0F3B2E', textAlign: 'center' }}>
            <div className="pxf"><img src={sp.photo} alt={sp.name} style={{ width: '100%', aspectRatio: '1 / 1', objectFit: 'cover', display: 'block' }} /></div>
            <p style={{ margin: '14px 0 4px', fontWeight: 700, fontSize: 17 }}>{sp.name}</p>
            <p style={{ margin: 0, fontSize: 14, color: '#4a5a54' }}>{sp.role}</p>
            <p style={{ margin: '8px 0 0', fontSize: 12, color: '#4F7A00', fontWeight: 700, letterSpacing: 1 }}>{sp.group.toUpperCase()}</p>
          </Link>
        ))}
      </div>
      <div style={{ display: 'flex', gap: 10, justifyContent: 'center', marginTop: 20 }} className="sp-arrows">
        {arrow(-1, atStart, 'Previous speakers', 'M15 18l-6-6 6-6')}
        {arrow(1, atEnd, 'Next speakers', 'M9 18l6-6-6-6')}
      </div>
    </div>
  )
}
