import { useState, useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'
import logo from '../assets/logo.png'

export default function Header() {
  const [open, setOpen] = useState(false)
  const location = useLocation()
  useEffect(() => { setOpen(false); window.scrollTo(0, 0) }, [location.pathname])
  const navColor = (path) => (location.pathname === path ? '#A8E00A' : '#FFFFFF')
  return (
<header className="rd" style={{ position: "sticky", top: "0", zIndex: "5", background: "rgba(15,59,46,0.92)", borderBottom: "1px solid rgba(255,255,255,0.08)" }}>
<div style={{ maxWidth: "1280px", margin: "0 auto", padding: "16px 32px", display: "flex", alignItems: "center", gap: "32px", flexWrap: "wrap" }}>
<img src={logo} alt="Ummah Tech Fest" style={{ height: "44px", width: "auto" }} />
<nav className="navlinks" style={{ display: "flex", gap: "28px", flex: "1", fontSize: "15px", fontWeight: "500" }}>
<Link to="/" style={{ color: navColor("/"), textDecoration: "none" }}>Home</Link>
<Link to="/schedule" style={{ color: navColor("/schedule"), textDecoration: "none" }}>Schedule</Link>
<Link to="/speakers" style={{ color: navColor("/speakers"), textDecoration: "none" }}>Speakers</Link>
<Link to="/tickets" style={{ color: navColor("/tickets"), textDecoration: "none" }}>Tickets</Link>
<Link to="/sponsor" style={{ color: navColor("/sponsor"), textDecoration: "none" }}>Sponsor</Link>
<Link to="/volunteer" style={{ color: navColor("/volunteer"), textDecoration: "none" }}>Volunteer</Link>
</nav>
<div style={{ display: "flex", gap: "14px", alignItems: "center" }}>
<a href="https://www.facebook.com/share/1AKAmdwoEG/" target="_blank" rel="noopener" className="hsocial" aria-label="Ummah Tech Fest on Facebook" style={{ color: "#FFFFFF", display: "flex" }}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 3h-3a4 4 0 0 0-4 4v3H6v4h2v7h4v-7h3l1-4h-4V7a1 1 0 0 1 1-1h3z"></path></svg></a>
<a href="https://chat.whatsapp.com/FvtypTb38Ha6o5Z9n6nzOz" target="_blank" rel="noopener" className="hsocial" aria-label="Ummah Tech Fest on WhatsApp" style={{ color: "#FFFFFF", display: "flex" }}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 21l1.7-4.7A9 9 0 1 1 8 19.6z"></path><path d="M9 8.5c0 3.3 3.2 6.5 6.5 6.5l1-1.5-2.2-1-1 .9c-1-.4-2.3-1.7-2.7-2.7l.9-1-1-2.2z"></path></svg></a>
<a href="https://www.instagram.com/ummahtechfest" target="_blank" rel="noopener" className="hsocial" aria-label="Ummah Tech Fest on Instagram" style={{ color: "#FFFFFF", display: "flex" }}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"></rect><circle cx="12" cy="12" r="4"></circle><circle cx="17.5" cy="6.5" r="1"></circle></svg></a>
<a href="https://www.tiktok.com/@ummahtechfest" target="_blank" rel="noopener" className="hsocial" aria-label="Ummah Tech Fest on TikTok" style={{ color: "#FFFFFF", display: "flex" }}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M14 3v11.5a3.5 3.5 0 1 1-3.5-3.5"></path><path d="M14 3c.6 2.6 2.4 4.4 5 4.8"></path></svg></a>
<a href="https://lnkd.in/p/dguNKWZe" target="_blank" rel="noopener" className="hsocial" aria-label="Ummah Tech Fest on LinkedIn" style={{ color: "#FFFFFF", display: "flex" }}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="3"></rect><path d="M8 10v7M8 7v.01M12 17v-4a2 2 0 0 1 4 0v4M12 10v7"></path></svg></a>
<Link to="/tickets" className="btn-lime" style={{ background: "#A8E00A", color: "#0F3B2E", fontWeight: "700", fontSize: "14px", padding: "12px 20px", textDecoration: "none", letterSpacing: ".5px", clipPath: "polygon(0 0, 100% 0, 100% calc(100% - 12px), calc(100% - 12px) 100%, 0 100%)" }}>REGISTER FREE</Link>
<button type="button" className="mmenu-btn" aria-label="Menu" aria-expanded={open ? "true" : "false"} onClick={() => setOpen(!open)} style={{ display: "none", width: "44px", height: "44px", alignItems: "center", justifyContent: "center", background: "transparent", border: "1.5px solid rgba(255,255,255,0.4)", color: "#FFFFFF", cursor: "pointer", padding: "0" }}><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"></path></svg></button>
</div>
</div>
{open && (<nav className="mmenu" aria-label="Mobile menu" style={{ display: "flex", flexDirection: "column", padding: "8px 20px 20px", background: "#0F3B2E" }}>
<a href="#" style={{ color: "#A8E00A", textDecoration: "none", padding: "14px 4px", borderBottom: "1px solid rgba(255,255,255,0.1)", fontSize: "17px", fontWeight: "600" }}>Home</a>
<Link to="/schedule" style={{ color: navColor("/schedule"), textDecoration: "none", padding: "14px 4px", borderBottom: "1px solid rgba(255,255,255,0.1)", fontSize: "17px", fontWeight: "600" }}>Schedule</Link>
<Link to="/speakers" style={{ color: navColor("/speakers"), textDecoration: "none", padding: "14px 4px", borderBottom: "1px solid rgba(255,255,255,0.1)", fontSize: "17px", fontWeight: "600" }}>Speakers</Link>
<Link to="/tickets" style={{ color: navColor("/tickets"), textDecoration: "none", padding: "14px 4px", borderBottom: "1px solid rgba(255,255,255,0.1)", fontSize: "17px", fontWeight: "600" }}>Tickets</Link>
<Link to="/sponsor" style={{ color: navColor("/sponsor"), textDecoration: "none", padding: "14px 4px", borderBottom: "1px solid rgba(255,255,255,0.1)", fontSize: "17px", fontWeight: "600" }}>Sponsor</Link>
<Link to="/volunteer" style={{ color: navColor("/volunteer"), textDecoration: "none", padding: "14px 4px", borderBottom: "1px solid rgba(255,255,255,0.1)", fontSize: "17px", fontWeight: "600" }}>Volunteer</Link>
</nav>)}
</header>
  )
}
