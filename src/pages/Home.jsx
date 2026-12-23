import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import site from '../siteConfig.js'

// Ummah Tech Fest 2027 redesign: Home page (built from the design prototype)
export default function Home() {
  // Respect visitors who turn off motion: pause the hero video
  useEffect(() => {
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const v = document.querySelector('video'); if (v) v.pause()
    }
  }, [])
  return (
    <main className="rd" style={{ fontFamily: "Inter, system-ui, sans-serif", color: "#0F3B2E", background: "#FFFFFF", width: "100%" }}>


<section style={{ background: "#0F3B2E", color: "#FFFFFF", position: "relative", minHeight: "720px", display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden" }}>
<video autoPlay muted loop playsInline preload="auto" poster="/assets/images/tickets-hero.jpg" style={{ position: "absolute", inset: "0", background: "#164A3A", width: "100%", height: "100%", objectFit: "cover", display: "block" }}><source src="/assets/videos/hero.mp4" type="video/mp4" /></video>
<div style={{ position: "absolute", inset: "0", background: "linear-gradient(180deg, rgba(15,59,46,0.35) 0%, rgba(15,59,46,0.8) 100%)" }}></div>
<div style={{ position: "relative", maxWidth: "1280px", width: "100%", margin: "0 auto", padding: "72px 32px", boxSizing: "border-box", textAlign: "center", display: "flex", flexDirection: "column", alignItems: "center" }}>
<p style={{ margin: "0 0 28px", color: "#A8E00A", fontWeight: "700", letterSpacing: "2px", fontSize: "14px", background: "rgba(15,59,46,0.85)", border: "1px solid rgba(168,224,10,0.4)", clipPath: "polygon(0 0, 100% 0, 100% calc(100% - 8px), calc(100% - 8px) 100%, 0 100%)", padding: "10px 22px" }}>ACCRA, GHANA · FRI 15 JAN 2027 · 1:30–4:00 PM · AICC</p>
<h1 className="h1" style={{ margin: "0", fontFamily: "'Space Grotesk', sans-serif", fontSize: "96px", lineHeight: "0.98", letterSpacing: "-2px", maxWidth: "980px" }}>The Future of Work <span style={{ color: "#A8E00A" }}>with AI</span></h1>
<p style={{ margin: "24px 0 0", maxWidth: "620px", fontSize: "19px", lineHeight: "1.55", color: "rgba(255,255,255,0.8)" }}>An afternoon of expert talks, a panel discussion and a hands-on AI workshop for students, professionals and founders across Africa.</p>
<div className="hero-btns" style={{ display: "flex", gap: "14px", marginTop: "36px", flexWrap: "wrap", justifyContent: "center" }}>
<Link to="/tickets" className="btn-lime" style={{ background: "#A8E00A", color: "#0F3B2E", fontWeight: "700", padding: "16px 28px", textDecoration: "none", letterSpacing: ".5px", clipPath: "polygon(0 0, 100% 0, 100% calc(100% - 12px), calc(100% - 12px) 100%, 0 100%)" }}>REGISTER FREE</Link>
<Link to="/volunteer" className="btn-out" style={{ border: "1.5px solid #FFFFFF", color: "#FFFFFF", fontWeight: "700", padding: "16px 28px", textDecoration: "none", letterSpacing: ".5px" }}>APPLY TO VOLUNTEER</Link>
<Link to="/schedule" className="btn-out" style={{ border: "1.5px solid #FFFFFF", color: "#FFFFFF", fontWeight: "700", padding: "16px 28px", textDecoration: "none", letterSpacing: ".5px" }}>VIEW AGENDA</Link>
</div>
</div>
</section>

{site.sections.partners && (
<section style={{ borderTop: "1px solid rgba(15,59,46,0.1)", borderBottom: "1px solid rgba(15,59,46,0.1)" }}>
<div style={{ maxWidth: "1280px", margin: "0 auto", padding: "28px 32px", display: "flex", alignItems: "center", justifyContent: "center", gap: "48px", flexWrap: "wrap", WebkitMaskImage: "linear-gradient(to right, transparent, #000 64px, #000 calc(100% - 64px), transparent)", maskImage: "linear-gradient(to right, transparent, #000 64px, #000 calc(100% - 64px), transparent)" }}>
<span style={{ fontSize: "12px", letterSpacing: "2px", color: "#4a5a54", fontWeight: "600" }}>PARTNERS &amp; SUPPORTERS</span>
<span style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: "22px", fontWeight: "700", color: "rgba(15,59,46,0.45)" }}>[PARTNER LOGO]</span>
<span style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: "22px", fontWeight: "700", color: "rgba(15,59,46,0.45)" }}>[PARTNER LOGO]</span>
<span style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: "22px", fontWeight: "700", color: "rgba(15,59,46,0.45)" }}>[PARTNER LOGO]</span>
<span style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: "22px", fontWeight: "700", color: "rgba(15,59,46,0.45)" }}>[PARTNER LOGO]</span>
</div>
</section>
)}

<section style={{ position: "relative", overflow: "hidden", background: "#F2F3EC", color: "#0F3B2E" }}><img src="/assets/images/ghana-2026-event.jpg" alt="" style={{ position: "absolute", inset: "0", background: "#164A3A", width: "100%", height: "100%", objectFit: "cover", display: "block" }} /><div aria-hidden="true" style={{ position: "absolute", inset: "0", pointerEvents: "none", background: "rgba(242,243,236,0.9)" }}></div>
<div style={{ position: "relative", maxWidth: "1280px", margin: "0 auto", padding: "96px 32px" }}>
<p style={{ margin: "0", fontSize: "13px", letterSpacing: "2px", fontWeight: "700", textAlign: "center" }}>WHO'S IN THE ROOM</p>
<h2 style={{ textAlign: "center", margin: "12px auto 48px", fontFamily: "'Space Grotesk', sans-serif", fontSize: "52px", letterSpacing: "-1px", lineHeight: "1.05", maxWidth: "760px" }}>Built for everyone shaping Africa's AI future.</h2>
<div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "20px" }}>
<div className="hcard" style={{ background: "#FFFFFF", clipPath: "polygon(0 0, 100% 0, 100% calc(100% - 28px), calc(100% - 28px) 100%, 0 100%)", textAlign: "center" }}><img src="/assets/images/guardians-of-tech.jpg" alt="" style={{ width: "100%", aspectRatio: "16 / 10", background: "#164A3A", objectFit: "cover", display: "block" }} /><div style={{ padding: "28px" }}><h3 style={{ margin: "0 0 10px", fontFamily: "'Space Grotesk', sans-serif", fontSize: "24px" }}>Students</h3><p style={{ margin: "0 0 18px", fontSize: "15px", lineHeight: "1.55", color: "#3a3a3a" }}>Getting ready for a job market reshaped by AI.</p><p style={{ margin: "0", fontSize: "14px", fontWeight: "600" }}>You'll leave with: a practical AI skill you can use tomorrow.</p></div></div>
<div className="hcard" style={{ background: "#FFFFFF", clipPath: "polygon(0 0, 100% 0, 100% calc(100% - 28px), calc(100% - 28px) 100%, 0 100%)", textAlign: "center" }}><img src="/assets/images/platform-shift.jpg" alt="" style={{ width: "100%", aspectRatio: "16 / 10", background: "#164A3A", objectFit: "cover", display: "block" }} /><div style={{ padding: "28px" }}><h3 style={{ margin: "0 0 10px", fontFamily: "'Space Grotesk', sans-serif", fontSize: "24px" }}>Young professionals</h3><p style={{ margin: "0 0 18px", fontSize: "15px", lineHeight: "1.55", color: "#3a3a3a" }}>Using AI to work smarter in the roles they have today.</p><p style={{ margin: "0", fontSize: "14px", fontWeight: "600" }}>You'll leave with: tools to save hours every week.</p></div></div>
<div className="hcard" style={{ background: "#FFFFFF", clipPath: "polygon(0 0, 100% 0, 100% calc(100% - 28px), calc(100% - 28px) 100%, 0 100%)", textAlign: "center" }}><img src="/assets/images/tickets-event.jpg" alt="" style={{ width: "100%", aspectRatio: "16 / 10", background: "#164A3A", objectFit: "cover", display: "block" }} /><div style={{ padding: "28px" }}><h3 style={{ margin: "0 0 10px", fontFamily: "'Space Grotesk', sans-serif", fontSize: "24px" }}>Founders</h3><p style={{ margin: "0 0 18px", fontSize: "15px", lineHeight: "1.55", color: "#3a3a3a" }}>Building products and businesses with AI at the core.</p><p style={{ margin: "0", fontSize: "14px", fontWeight: "600" }}>You'll leave with: ideas and contacts to grow faster.</p></div></div>
<div className="hcard" style={{ background: "#FFFFFF", clipPath: "polygon(0 0, 100% 0, 100% calc(100% - 28px), calc(100% - 28px) 100%, 0 100%)", textAlign: "center" }}><img src="/assets/images/ummah-standard.jpg" alt="" style={{ width: "100%", aspectRatio: "16 / 10", background: "#164A3A", objectFit: "cover", display: "block" }} /><div style={{ padding: "28px" }}><h3 style={{ margin: "0 0 10px", fontFamily: "'Space Grotesk', sans-serif", fontSize: "24px" }}>Community leaders</h3><p style={{ margin: "0 0 18px", fontSize: "15px", lineHeight: "1.55", color: "#3a3a3a" }}>Bringing digital skills to the people they serve.</p><p style={{ margin: "0", fontSize: "14px", fontWeight: "600" }}>You'll leave with: a network of partners to work with.</p></div></div>
</div>
</div>
</section>

<section id="speakers">
<div style={{ maxWidth: "1280px", margin: "0 auto", padding: "96px 32px" }}>
<div style={{ display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", gap: "24px", marginBottom: "44px" }}>
<div><p style={{ margin: "0", fontSize: "13px", letterSpacing: "2px", fontWeight: "700", color: "#4F7A00" }}>SPEAKERS</p><h2 style={{ margin: "12px 0 0", fontFamily: "'Space Grotesk', sans-serif", fontSize: "52px", letterSpacing: "-1px" }}>Inspiring voices, real impact</h2></div>
<a href="#" className="btn-out" style={{ border: "1.5px solid #0F3B2E", color: "#0F3B2E", fontWeight: "700", padding: "14px 24px", textDecoration: "none", fontSize: "14px" }}>APPLY TO SPEAK</a>
</div>
<div className="rd-marquee-wrap"><div className="rd-marquee">
<Link to="/speakers" style={{ flex: "0 0 260px", textDecoration: "none", color: "#0F3B2E", textAlign: "center" }}><div className="pxf"><img src="/assets/speakers/zakaria.jpg" alt="Zakaria Abdul Rauf" style={{ width: "100%", aspectRatio: "1 / 1", objectFit: "cover", display: "block" }} /></div><p style={{ margin: "14px 0 4px", fontWeight: "700", fontSize: "17px" }}>Zakaria Abdul Rauf</p><p style={{ margin: "0", fontSize: "14px", color: "#4a5a54" }}>President, Mujahid Charity Foundation</p><p style={{ margin: "8px 0 0", fontSize: "12px", color: "#4F7A00", fontWeight: "700", letterSpacing: "1px" }}>PANELIST</p></Link>
<Link to="/speakers" style={{ flex: "0 0 260px", textDecoration: "none", color: "#0F3B2E", textAlign: "center" }}><div className="pxf"><img src="/assets/speakers/nura.jpg" alt="Nura Mohammed" style={{ width: "100%", aspectRatio: "1 / 1", objectFit: "cover", display: "block" }} /></div><p style={{ margin: "14px 0 4px", fontWeight: "700", fontSize: "17px" }}>Nura Mohammed</p><p style={{ margin: "0", fontSize: "14px", color: "#4a5a54" }}>Digital Creator</p><p style={{ margin: "8px 0 0", fontSize: "12px", color: "#4F7A00", fontWeight: "700", letterSpacing: "1px" }}>PANELIST</p></Link>
<Link to="/speakers" style={{ flex: "0 0 260px", textDecoration: "none", color: "#0F3B2E", textAlign: "center" }}><div className="pxf"><img src="/assets/speakers/ibrahim.jpg" alt="Ibrahim Mohammed Hallibu" style={{ width: "100%", aspectRatio: "1 / 1", objectFit: "cover", display: "block" }} /></div><p style={{ margin: "14px 0 4px", fontWeight: "700", fontSize: "17px" }}>Ibrahim Mohammed Hallibu</p><p style={{ margin: "0", fontSize: "14px", color: "#4a5a54" }}>Digital Platform &amp; Ecosystem Growth Strategist</p><p style={{ margin: "8px 0 0", fontSize: "12px", color: "#4F7A00", fontWeight: "700", letterSpacing: "1px" }}>PANELIST</p></Link>
<Link to="/speakers" style={{ flex: "0 0 260px", textDecoration: "none", color: "#0F3B2E", textAlign: "center" }}><div className="pxf"><img src="/assets/speakers/habib.jpg" alt="Habib Ibrahim" style={{ width: "100%", aspectRatio: "1 / 1", objectFit: "cover", display: "block" }} /></div><p style={{ margin: "14px 0 4px", fontWeight: "700", fontSize: "17px" }}>Habib Ibrahim</p><p style={{ margin: "0", fontSize: "14px", color: "#4a5a54" }}>Cybersecurity Analyst &amp; Educator</p><p style={{ margin: "8px 0 0", fontSize: "12px", color: "#4F7A00", fontWeight: "700", letterSpacing: "1px" }}>WORKSHOP FACILITATOR</p></Link>
<Link to="/speakers" style={{ flex: "0 0 260px", textDecoration: "none", color: "#0F3B2E", textAlign: "center" }}><div className="pxf"><img src="/assets/speakers/halimatu.jpg" alt="Halimatu Mohammed Gali" style={{ width: "100%", aspectRatio: "1 / 1", objectFit: "cover", display: "block" }} /></div><p style={{ margin: "14px 0 4px", fontWeight: "700", fontSize: "17px" }}>Halimatu Mohammed Gali</p><p style={{ margin: "0", fontSize: "14px", color: "#4a5a54" }}>WiDS Accra Ambassador</p><p style={{ margin: "8px 0 0", fontSize: "12px", color: "#4F7A00", fontWeight: "700", letterSpacing: "1px" }}>WORKSHOP FACILITATOR</p></Link>

<Link to="/speakers" tabIndex={-1} aria-hidden="true" style={{ flex: "0 0 260px", textDecoration: "none", color: "#0F3B2E", textAlign: "center" }}><div className="pxf"><img src="/assets/speakers/zakaria.jpg" alt="Zakaria Abdul Rauf" style={{ width: "100%", aspectRatio: "1 / 1", objectFit: "cover", display: "block" }} /></div><p style={{ margin: "14px 0 4px", fontWeight: "700", fontSize: "17px" }}>Zakaria Abdul Rauf</p><p style={{ margin: "0", fontSize: "14px", color: "#4a5a54" }}>President, Mujahid Charity Foundation</p><p style={{ margin: "8px 0 0", fontSize: "12px", color: "#4F7A00", fontWeight: "700", letterSpacing: "1px" }}>PANELIST</p></Link>
<Link to="/speakers" tabIndex={-1} aria-hidden="true" style={{ flex: "0 0 260px", textDecoration: "none", color: "#0F3B2E", textAlign: "center" }}><div className="pxf"><img src="/assets/speakers/nura.jpg" alt="Nura Mohammed" style={{ width: "100%", aspectRatio: "1 / 1", objectFit: "cover", display: "block" }} /></div><p style={{ margin: "14px 0 4px", fontWeight: "700", fontSize: "17px" }}>Nura Mohammed</p><p style={{ margin: "0", fontSize: "14px", color: "#4a5a54" }}>Digital Creator</p><p style={{ margin: "8px 0 0", fontSize: "12px", color: "#4F7A00", fontWeight: "700", letterSpacing: "1px" }}>PANELIST</p></Link>
<Link to="/speakers" tabIndex={-1} aria-hidden="true" style={{ flex: "0 0 260px", textDecoration: "none", color: "#0F3B2E", textAlign: "center" }}><div className="pxf"><img src="/assets/speakers/ibrahim.jpg" alt="Ibrahim Mohammed Hallibu" style={{ width: "100%", aspectRatio: "1 / 1", objectFit: "cover", display: "block" }} /></div><p style={{ margin: "14px 0 4px", fontWeight: "700", fontSize: "17px" }}>Ibrahim Mohammed Hallibu</p><p style={{ margin: "0", fontSize: "14px", color: "#4a5a54" }}>Digital Platform &amp; Ecosystem Growth Strategist</p><p style={{ margin: "8px 0 0", fontSize: "12px", color: "#4F7A00", fontWeight: "700", letterSpacing: "1px" }}>PANELIST</p></Link>
<Link to="/speakers" tabIndex={-1} aria-hidden="true" style={{ flex: "0 0 260px", textDecoration: "none", color: "#0F3B2E", textAlign: "center" }}><div className="pxf"><img src="/assets/speakers/habib.jpg" alt="Habib Ibrahim" style={{ width: "100%", aspectRatio: "1 / 1", objectFit: "cover", display: "block" }} /></div><p style={{ margin: "14px 0 4px", fontWeight: "700", fontSize: "17px" }}>Habib Ibrahim</p><p style={{ margin: "0", fontSize: "14px", color: "#4a5a54" }}>Cybersecurity Analyst &amp; Educator</p><p style={{ margin: "8px 0 0", fontSize: "12px", color: "#4F7A00", fontWeight: "700", letterSpacing: "1px" }}>WORKSHOP FACILITATOR</p></Link>
<Link to="/speakers" tabIndex={-1} aria-hidden="true" style={{ flex: "0 0 260px", textDecoration: "none", color: "#0F3B2E", textAlign: "center" }}><div className="pxf"><img src="/assets/speakers/halimatu.jpg" alt="Halimatu Mohammed Gali" style={{ width: "100%", aspectRatio: "1 / 1", objectFit: "cover", display: "block" }} /></div><p style={{ margin: "14px 0 4px", fontWeight: "700", fontSize: "17px" }}>Halimatu Mohammed Gali</p><p style={{ margin: "0", fontSize: "14px", color: "#4a5a54" }}>WiDS Accra Ambassador</p><p style={{ margin: "8px 0 0", fontSize: "12px", color: "#4F7A00", fontWeight: "700", letterSpacing: "1px" }}>WORKSHOP FACILITATOR</p></Link>
</div></div>
</div>
</section>

<section id="schedule" style={{ position: "relative", overflow: "hidden", background: "#F2F3EC", color: "#0F3B2E" }}><img src="/assets/images/tickets-hero.jpg" alt="" style={{ position: "absolute", inset: "0", background: "#164A3A", width: "100%", height: "100%", objectFit: "cover", display: "block" }} /><div aria-hidden="true" style={{ position: "absolute", inset: "0", pointerEvents: "none", background: "rgba(242,243,236,0.9)" }}></div>
<div style={{ position: "relative", maxWidth: "1280px", margin: "0 auto", padding: "96px 32px", display: "flex", flexDirection: "column", alignItems: "center", gap: "48px" }}>
<div style={{ textAlign: "center", maxWidth: "720px" }}><p style={{ margin: "0", fontSize: "13px", letterSpacing: "2px", fontWeight: "700" }}>PROGRAMME</p><h2 style={{ margin: "12px 0 16px", fontFamily: "'Space Grotesk', sans-serif", fontSize: "52px", letterSpacing: "-1px", lineHeight: "1.05" }}>One afternoon. Real skills.</h2><p style={{ margin: "0", fontSize: "16px", lineHeight: "1.6", color: "#3a3a3a" }}>Friday 15 January 2027 at the Accra AI Community Centre (AICC). Doors open at 1:30 PM.</p></div>
<div style={{ width: "100%", maxWidth: "900px", display: "flex", flexDirection: "column" }}>

<div style={{ display: "flex", gap: "24px", padding: "18px 0", borderBottom: "1px solid rgba(15,59,46,0.15)", flexWrap: "wrap" }}>
<span style={{ flex: "0 0 150px", fontWeight: "700", fontSize: "15px" }}>1:30 – 1:45 PM</span>
<div style={{ flex: "1 1 280px" }}><p style={{ margin: "0", fontWeight: "700", fontSize: "17px" }}>Registration &amp; arrival</p><p style={{ margin: "4px 0 0", fontSize: "14px", color: "#3a3a3a" }}>Sign in, collect your badge and take your seat.</p></div>
</div>

<div style={{ display: "flex", gap: "24px", padding: "18px 0", borderBottom: "1px solid rgba(15,59,46,0.15)", flexWrap: "wrap" }}>
<span style={{ flex: "0 0 150px", fontWeight: "700", fontSize: "15px" }}>1:45 – 2:00 PM</span>
<div style={{ flex: "1 1 280px" }}><p style={{ margin: "0", fontWeight: "700", fontSize: "17px" }}>Opening ceremony</p><p style={{ margin: "4px 0 0", fontSize: "14px", color: "#3a3a3a" }}>Call to order, opening prayer and welcome remarks.</p></div>
</div>

<div style={{ display: "flex", gap: "24px", padding: "18px 0", borderBottom: "1px solid rgba(15,59,46,0.15)", flexWrap: "wrap" }}>
<span style={{ flex: "0 0 150px", fontWeight: "700", fontSize: "15px" }}>2:00 – 2:20 PM</span>
<div style={{ flex: "1 1 280px" }}><p style={{ margin: "0", fontWeight: "700", fontSize: "17px" }}>Keynote: AI &amp; Africa&#x27;s Workforce</p><p style={{ margin: "4px 0 0", fontSize: "14px", color: "#3a3a3a" }}>How automation and generative AI are reshaping work.</p></div>
</div>

<div style={{ display: "flex", gap: "24px", padding: "18px 0", borderBottom: "1px solid rgba(15,59,46,0.15)", flexWrap: "wrap" }}>
<span style={{ flex: "0 0 150px", fontWeight: "700", fontSize: "15px" }}>2:20 – 2:30 PM</span>
<div style={{ flex: "1 1 280px" }}><p style={{ margin: "0", fontWeight: "700", fontSize: "17px" }}>Lightning talk: Skills That Endure</p><p style={{ margin: "4px 0 0", fontSize: "14px", color: "#3a3a3a" }}>Human skills that stay valuable in an AI world.</p></div>
</div>

<div style={{ display: "flex", gap: "24px", padding: "18px 0", borderBottom: "1px solid rgba(15,59,46,0.15)", flexWrap: "wrap" }}>
<span style={{ flex: "0 0 150px", fontWeight: "700", fontSize: "15px" }}>2:30 – 3:10 PM</span>
<div style={{ flex: "1 1 280px" }}><p style={{ margin: "0", fontWeight: "700", fontSize: "17px" }}>Panel: AI, Jobs &amp; Opportunity in Africa</p><p style={{ margin: "4px 0 0", fontSize: "14px", color: "#3a3a3a" }}>Industry, community and creator voices, with Q&amp;A.</p></div>
</div>

<div style={{ display: "flex", gap: "24px", padding: "18px 0", borderBottom: "1px solid rgba(15,59,46,0.15)", flexWrap: "wrap" }}>
<span style={{ flex: "0 0 150px", fontWeight: "700", fontSize: "15px" }}>3:10 – 3:15 PM</span>
<div style={{ flex: "1 1 280px" }}><p style={{ margin: "0", fontWeight: "700", fontSize: "17px" }}>Coffee break &amp; networking</p><p style={{ margin: "4px 0 0", fontSize: "14px", color: "#3a3a3a" }}>Grab a coffee and meet other attendees.</p></div>
</div>

<div style={{ display: "flex", gap: "24px", padding: "18px 0", borderBottom: "1px solid rgba(15,59,46,0.15)", flexWrap: "wrap" }}>
<span style={{ flex: "0 0 150px", fontWeight: "700", fontSize: "15px" }}>3:15 – 3:52 PM</span>
<div style={{ flex: "1 1 280px" }}><p style={{ margin: "0", fontWeight: "700", fontSize: "17px" }}>Workshop: Hands-On with AI Tools</p><p style={{ margin: "4px 0 0", fontSize: "14px", color: "#3a3a3a" }}>Bring your laptop or phone and build with AI.</p></div>
</div>

<div style={{ display: "flex", gap: "24px", padding: "18px 0", borderBottom: "1px solid rgba(15,59,46,0.15)", flexWrap: "wrap" }}>
<span style={{ flex: "0 0 150px", fontWeight: "700", fontSize: "15px" }}>3:52 – 4:00 PM</span>
<div style={{ flex: "1 1 280px" }}><p style={{ margin: "0", fontWeight: "700", fontSize: "17px" }}>Closing ceremony</p><p style={{ margin: "4px 0 0", fontSize: "14px", color: "#3a3a3a" }}>Appreciation of partners, vote of thanks and closing prayer.</p></div>
</div>

<div style={{ display: "flex", gap: "24px", padding: "18px 0", borderBottom: "1px solid rgba(15,59,46,0.15)", flexWrap: "wrap" }}>
<span style={{ flex: "0 0 150px", fontWeight: "700", fontSize: "15px" }}>4:00 PM</span>
<div style={{ flex: "1 1 280px" }}><p style={{ margin: "0", fontWeight: "700", fontSize: "17px" }}>Group photo &amp; networking</p><p style={{ margin: "4px 0 0", fontSize: "14px", color: "#3a3a3a" }}>Official photo, media interviews and open networking.</p></div>
</div>

</div>
</div>
</section>

<section id="tickets">
<div style={{ maxWidth: "1280px", margin: "0 auto", padding: "96px 32px", display: "flex", flexDirection: "column", gap: "40px", alignItems: "center" }}>
<div style={{ textAlign: "center", maxWidth: "720px" }}><p style={{ margin: "0", fontSize: "13px", letterSpacing: "2px", fontWeight: "700", color: "#4F7A00" }}>TICKETS</p><h2 style={{ margin: "12px 0 16px", fontFamily: "'Space Grotesk', sans-serif", fontSize: "52px", letterSpacing: "-1px", lineHeight: "1.05" }}>Entry is free. Seats are limited.</h2><p style={{ margin: "0", fontSize: "16px", lineHeight: "1.6", color: "#3a4a44" }}>70–80 seats in the conference room, plus about 100 places online.</p></div>
<div style={{ width: "100%", maxWidth: "1040px", display: "flex", flexDirection: "column", alignItems: "center" }}><img src="/assets/images/ghana-2026-event.jpg" alt="" style={{ width: "100%", aspectRatio: "16 / 7", background: "#164A3A", clipPath: "polygon(0 0, 100% 0, 100% calc(100% - 40px), calc(100% - 40px) 100%, 0 100%)", objectFit: "cover", display: "block" }} /><div style={{ position: "relative", marginTop: "-140px", width: "calc(100% - 48px)", maxWidth: "520px", boxSizing: "border-box", background: "#FFFFFF", border: "1.5px solid #A8E00A", clipPath: "polygon(0 0, 100% 0, 100% calc(100% - 28px), calc(100% - 28px) 100%, 0 100%)", background: "#F2F3EC", padding: "36px" }}>
<div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px" }}><h3 style={{ margin: "0", fontFamily: "'Space Grotesk', sans-serif", fontSize: "26px" }}>General Attendee Pass</h3><span style={{ background: "#A8E00A", color: "#0F3B2E", fontWeight: "700", fontSize: "13px", padding: "6px 12px" }}>FREE</span></div>
<p style={{ margin: "20px 0 8px", fontSize: "15px", color: "#3a4a44" }}>Includes:</p>
<p style={{ margin: "0", fontSize: "15px", lineHeight: "1.9", color: "#3a4a44" }}>✓ Keynote and lightning talk<br />✓ Panel discussion<br />✓ Hands-on AI tools workshop<br />✓ Coffee break and networking</p>
<Link to="/tickets" className="btn-lime" style={{ display: "block", textAlign: "center", marginTop: "28px", background: "#A8E00A", color: "#0F3B2E", fontWeight: "700", padding: "16px", textDecoration: "none", letterSpacing: ".5px", clipPath: "polygon(0 0, 100% 0, 100% calc(100% - 12px), calc(100% - 12px) 100%, 0 100%)" }}>REGISTER FOR FREE</Link>
</div>
</div>
</div>
</section>

<section style={{ background: "#A8E00A", color: "#0F3B2E" }}>
<div style={{ maxWidth: "1280px", margin: "0 auto", padding: "96px 32px" }}>
<p style={{ margin: "0", fontSize: "13px", letterSpacing: "2px", fontWeight: "700", textAlign: "center" }}>FROM OUR TEAM</p>
<h2 style={{ textAlign: "center", margin: "12px 0 44px", fontFamily: "'Space Grotesk', sans-serif", fontSize: "52px", letterSpacing: "-1px" }}>What we're building for you</h2>
<div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: "20px" }}>
<figure className="hcard" style={{ margin: "0", background: "#FFFFFF", padding: "36px", clipPath: "polygon(0 0, 100% 0, 100% calc(100% - 28px), calc(100% - 28px) 100%, 0 100%)" }}><blockquote style={{ margin: "0", fontSize: "19px", lineHeight: "1.55" }}>“We're building Ummah Tech Fest 2027 so that every participant leaves with at least one AI skill they can use the very next day, not just inspiration.”</blockquote><figcaption style={{ marginTop: "24px", fontSize: "15px" }}><strong>Saani Eliasu</strong><br /><span style={{ color: "#3a3a3a" }}>Co-founder &amp; Chief Developer Engineer</span></figcaption></figure>
<figure className="hcard" style={{ margin: "0", background: "#FFFFFF", padding: "36px", clipPath: "polygon(0 0, 100% 0, 100% calc(100% - 28px), calc(100% - 28px) 100%, 0 100%)" }}><blockquote style={{ margin: "0", fontSize: "19px", lineHeight: "1.55" }}>“On 15 January we want every guest to feel welcome, learn something hands-on and leave with a new connection.”</blockquote><figcaption style={{ marginTop: "24px", fontSize: "15px" }}><strong>Salma</strong><br /><span style={{ color: "#3a3a3a" }}>Event Lead</span></figcaption></figure>
</div>
</div>
</section>

{site.sections.pastEvents && (
<section style={{ borderTop: "1px solid rgba(15,59,46,0.1)" }}>
<div style={{ maxWidth: "1280px", margin: "0 auto", padding: "96px 32px" }}>
<p style={{ margin: "0", fontSize: "13px", letterSpacing: "2px", fontWeight: "700", color: "#4F7A00", textAlign: "center" }}>PAST EVENTS</p>
<h2 style={{ textAlign: "center", margin: "12px 0 14px", fontFamily: "'Space Grotesk', sans-serif", fontSize: "52px", letterSpacing: "-1px" }}>You've already missed</h2>
<p style={{ margin: "0 0 44px", textAlign: "center" }}><Link to="/archive" style={{ color: "#0F3B2E", fontWeight: "700", fontSize: "16px", textDecoration: "underline", textUnderlineOffset: "6px" }}>The archive →</Link></p>
<div style={{ display: "flex", gap: "20px", overflowX: "auto", scrollSnapType: "x mandatory", paddingBottom: "12px" }}><Link to="/archive" className="hcard" style={{ position: "relative", display: "block", flex: "0 0 300px", height: "400px", clipPath: "polygon(0 0, 100% 0, 100% calc(100% - 28px), calc(100% - 28px) 100%, 0 100%)", scrollSnapAlign: "start", textDecoration: "none", color: "#FFFFFF" }}>
<img src="/assets/images/guardians-of-tech.jpg" alt="" style={{ position: "absolute", inset: "0", background: "#164A3A", width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
<div aria-hidden="true" style={{ position: "absolute", inset: "0", pointerEvents: "none", background: "linear-gradient(180deg, rgba(15,59,46,0) 40%, rgba(15,59,46,0.95) 100%)" }}></div>
<div style={{ position: "absolute", left: "24px", right: "24px", bottom: "24px", textAlign: "left" }}>
<p style={{ margin: "0 0 6px", color: "#A8E00A", fontSize: "12px", fontWeight: "700", letterSpacing: "2px" }}>[YEAR]</p>
<p style={{ margin: "0 0 6px", fontFamily: "'Space Grotesk', sans-serif", fontSize: "26px", fontWeight: "700" }}>[Past event 1]</p>
<p style={{ margin: "0", fontSize: "14px", color: "rgba(255,255,255,0.8)" }}>[Venue, city]</p>
</div></Link><Link to="/archive" className="hcard" style={{ position: "relative", display: "block", flex: "0 0 300px", height: "400px", clipPath: "polygon(0 0, 100% 0, 100% calc(100% - 28px), calc(100% - 28px) 100%, 0 100%)", scrollSnapAlign: "start", textDecoration: "none", color: "#FFFFFF" }}>
<img src="/assets/images/platform-shift.jpg" alt="" style={{ position: "absolute", inset: "0", background: "#164A3A", width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
<div aria-hidden="true" style={{ position: "absolute", inset: "0", pointerEvents: "none", background: "linear-gradient(180deg, rgba(15,59,46,0) 40%, rgba(15,59,46,0.95) 100%)" }}></div>
<div style={{ position: "absolute", left: "24px", right: "24px", bottom: "24px", textAlign: "left" }}>
<p style={{ margin: "0 0 6px", color: "#A8E00A", fontSize: "12px", fontWeight: "700", letterSpacing: "2px" }}>[YEAR]</p>
<p style={{ margin: "0 0 6px", fontFamily: "'Space Grotesk', sans-serif", fontSize: "26px", fontWeight: "700" }}>[Past event 2]</p>
<p style={{ margin: "0", fontSize: "14px", color: "rgba(255,255,255,0.8)" }}>[Venue, city]</p>
</div></Link><Link to="/archive" className="hcard" style={{ position: "relative", display: "block", flex: "0 0 300px", height: "400px", clipPath: "polygon(0 0, 100% 0, 100% calc(100% - 28px), calc(100% - 28px) 100%, 0 100%)", scrollSnapAlign: "start", textDecoration: "none", color: "#FFFFFF" }}>
<img src="/assets/images/tickets-event.jpg" alt="" style={{ position: "absolute", inset: "0", background: "#164A3A", width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
<div aria-hidden="true" style={{ position: "absolute", inset: "0", pointerEvents: "none", background: "linear-gradient(180deg, rgba(15,59,46,0) 40%, rgba(15,59,46,0.95) 100%)" }}></div>
<div style={{ position: "absolute", left: "24px", right: "24px", bottom: "24px", textAlign: "left" }}>
<p style={{ margin: "0 0 6px", color: "#A8E00A", fontSize: "12px", fontWeight: "700", letterSpacing: "2px" }}>[YEAR]</p>
<p style={{ margin: "0 0 6px", fontFamily: "'Space Grotesk', sans-serif", fontSize: "26px", fontWeight: "700" }}>[Past event 3]</p>
<p style={{ margin: "0", fontSize: "14px", color: "rgba(255,255,255,0.8)" }}>[Venue, city]</p>
</div></Link><Link to="/archive" className="hcard" style={{ position: "relative", display: "block", flex: "0 0 300px", height: "400px", clipPath: "polygon(0 0, 100% 0, 100% calc(100% - 28px), calc(100% - 28px) 100%, 0 100%)", scrollSnapAlign: "start", textDecoration: "none", color: "#FFFFFF" }}>
<img src="/assets/images/ummah-standard.jpg" alt="" style={{ position: "absolute", inset: "0", background: "#164A3A", width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
<div aria-hidden="true" style={{ position: "absolute", inset: "0", pointerEvents: "none", background: "linear-gradient(180deg, rgba(15,59,46,0) 40%, rgba(15,59,46,0.95) 100%)" }}></div>
<div style={{ position: "absolute", left: "24px", right: "24px", bottom: "24px", textAlign: "left" }}>
<p style={{ margin: "0 0 6px", color: "#A8E00A", fontSize: "12px", fontWeight: "700", letterSpacing: "2px" }}>[YEAR]</p>
<p style={{ margin: "0 0 6px", fontFamily: "'Space Grotesk', sans-serif", fontSize: "26px", fontWeight: "700" }}>[Past event 4]</p>
<p style={{ margin: "0", fontSize: "14px", color: "rgba(255,255,255,0.8)" }}>[Venue, city]</p>
</div></Link><Link to="/archive" className="hcard" style={{ position: "relative", display: "block", flex: "0 0 300px", height: "400px", clipPath: "polygon(0 0, 100% 0, 100% calc(100% - 28px), calc(100% - 28px) 100%, 0 100%)", scrollSnapAlign: "start", textDecoration: "none", color: "#FFFFFF" }}>
<img src="/assets/images/tickets-hero.jpg" alt="" style={{ position: "absolute", inset: "0", background: "#164A3A", width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
<div aria-hidden="true" style={{ position: "absolute", inset: "0", pointerEvents: "none", background: "linear-gradient(180deg, rgba(15,59,46,0) 40%, rgba(15,59,46,0.95) 100%)" }}></div>
<div style={{ position: "absolute", left: "24px", right: "24px", bottom: "24px", textAlign: "left" }}>
<p style={{ margin: "0 0 6px", color: "#A8E00A", fontSize: "12px", fontWeight: "700", letterSpacing: "2px" }}>[YEAR]</p>
<p style={{ margin: "0 0 6px", fontFamily: "'Space Grotesk', sans-serif", fontSize: "26px", fontWeight: "700" }}>[Past event 5]</p>
<p style={{ margin: "0", fontSize: "14px", color: "rgba(255,255,255,0.8)" }}>[Venue, city]</p>
</div></Link></div>
</div>
</section>
)}
{site.sections.gallery && (
<section>
<div style={{ maxWidth: "1280px", margin: "0 auto", padding: "96px 32px" }}>
<p style={{ margin: "0", fontSize: "13px", letterSpacing: "2px", fontWeight: "700", color: "#4F7A00", textAlign: "center" }}>GALLERY</p>
<h2 style={{ textAlign: "center", margin: "12px 0 44px", fontFamily: "'Space Grotesk', sans-serif", fontSize: "52px", letterSpacing: "-1px" }}>Moments from our community</h2>
<div className="rd-marquee-wrap"><div className="rd-marquee rd-marquee-slow">
<img src="/assets/images/ghana-2026-event.jpg" alt="" className="hzoom" style={{ flex: "0 0 380px", width: "380px", aspectRatio: "4 / 3", clipPath: "polygon(0 0, 100% 0, 100% calc(100% - 28px), calc(100% - 28px) 100%, 0 100%)", background: "#164A3A", objectFit: "cover", display: "block" }} />
<img src="/assets/images/guardians-of-tech.jpg" alt="" className="hzoom" style={{ flex: "0 0 380px", width: "380px", aspectRatio: "4 / 3", clipPath: "polygon(0 0, 100% 0, 100% calc(100% - 28px), calc(100% - 28px) 100%, 0 100%)", background: "#164A3A", objectFit: "cover", display: "block" }} />
<img src="/assets/images/platform-shift.jpg" alt="" className="hzoom" style={{ flex: "0 0 380px", width: "380px", aspectRatio: "4 / 3", clipPath: "polygon(0 0, 100% 0, 100% calc(100% - 28px), calc(100% - 28px) 100%, 0 100%)", background: "#164A3A", objectFit: "cover", display: "block" }} />
<img src="/assets/images/tickets-event.jpg" alt="" className="hzoom" style={{ flex: "0 0 380px", width: "380px", aspectRatio: "4 / 3", clipPath: "polygon(0 0, 100% 0, 100% calc(100% - 28px), calc(100% - 28px) 100%, 0 100%)", background: "#164A3A", objectFit: "cover", display: "block" }} />
<img src="/assets/images/ummah-standard.jpg" alt="" className="hzoom" style={{ flex: "0 0 380px", width: "380px", aspectRatio: "4 / 3", clipPath: "polygon(0 0, 100% 0, 100% calc(100% - 28px), calc(100% - 28px) 100%, 0 100%)", background: "#164A3A", objectFit: "cover", display: "block" }} />
<img src="/assets/images/tickets-hero.jpg" alt="" className="hzoom" style={{ flex: "0 0 380px", width: "380px", aspectRatio: "4 / 3", clipPath: "polygon(0 0, 100% 0, 100% calc(100% - 28px), calc(100% - 28px) 100%, 0 100%)", background: "#164A3A", objectFit: "cover", display: "block" }} />

<img aria-hidden="true" src="/assets/images/ghana-2026-event.jpg" alt="" className="hzoom" style={{ flex: "0 0 380px", width: "380px", aspectRatio: "4 / 3", clipPath: "polygon(0 0, 100% 0, 100% calc(100% - 28px), calc(100% - 28px) 100%, 0 100%)", background: "#164A3A", objectFit: "cover", display: "block" }} />
<img aria-hidden="true" src="/assets/images/guardians-of-tech.jpg" alt="" className="hzoom" style={{ flex: "0 0 380px", width: "380px", aspectRatio: "4 / 3", clipPath: "polygon(0 0, 100% 0, 100% calc(100% - 28px), calc(100% - 28px) 100%, 0 100%)", background: "#164A3A", objectFit: "cover", display: "block" }} />
<img aria-hidden="true" src="/assets/images/platform-shift.jpg" alt="" className="hzoom" style={{ flex: "0 0 380px", width: "380px", aspectRatio: "4 / 3", clipPath: "polygon(0 0, 100% 0, 100% calc(100% - 28px), calc(100% - 28px) 100%, 0 100%)", background: "#164A3A", objectFit: "cover", display: "block" }} />
<img aria-hidden="true" src="/assets/images/tickets-event.jpg" alt="" className="hzoom" style={{ flex: "0 0 380px", width: "380px", aspectRatio: "4 / 3", clipPath: "polygon(0 0, 100% 0, 100% calc(100% - 28px), calc(100% - 28px) 100%, 0 100%)", background: "#164A3A", objectFit: "cover", display: "block" }} />
<img aria-hidden="true" src="/assets/images/ummah-standard.jpg" alt="" className="hzoom" style={{ flex: "0 0 380px", width: "380px", aspectRatio: "4 / 3", clipPath: "polygon(0 0, 100% 0, 100% calc(100% - 28px), calc(100% - 28px) 100%, 0 100%)", background: "#164A3A", objectFit: "cover", display: "block" }} />
<img aria-hidden="true" src="/assets/images/tickets-hero.jpg" alt="" className="hzoom" style={{ flex: "0 0 380px", width: "380px", aspectRatio: "4 / 3", clipPath: "polygon(0 0, 100% 0, 100% calc(100% - 28px), calc(100% - 28px) 100%, 0 100%)", background: "#164A3A", objectFit: "cover", display: "block" }} />
</div></div>
</div>
</section>
)}

<section style={{ position: "relative", overflow: "hidden", background: "#A8E00A", color: "#0F3B2E" }}><img src="/assets/images/ghana-2026-event.jpg" alt="" style={{ position: "absolute", inset: "0", background: "#164A3A", width: "100%", height: "100%", objectFit: "cover", display: "block" }} /><div aria-hidden="true" style={{ position: "absolute", inset: "0", pointerEvents: "none", background: "rgba(168,224,10,0.9)" }}></div>
<div style={{ position: "relative", maxWidth: "1280px", margin: "0 auto", padding: "96px 32px" }}>
<h2 style={{ textAlign: "center", margin: "0 0 44px", fontFamily: "'Space Grotesk', sans-serif", fontSize: "52px", letterSpacing: "-1px" }}>Build it with us</h2>
<div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "20px" }}>
<Link to="/sponsor" className="hcard" style={{ textDecoration: "none", color: "#0F3B2E", border: "1px solid rgba(15,59,46,0.15)", clipPath: "polygon(0 0, 100% 0, 100% calc(100% - 28px), calc(100% - 28px) 100%, 0 100%)", background: "#FFFFFF", padding: "32px", display: "block", textAlign: "center" }}><h3 style={{ margin: "0 0 10px", fontFamily: "'Space Grotesk', sans-serif", fontSize: "26px" }}>Sponsor →</h3><p style={{ margin: "0", fontSize: "15px", lineHeight: "1.55", color: "#4a5a54" }}>Put your brand in front of Africa's next AI talent.</p></Link>
<Link to="/speakers" className="hcard" style={{ textDecoration: "none", color: "#0F3B2E", border: "1px solid rgba(15,59,46,0.15)", clipPath: "polygon(0 0, 100% 0, 100% calc(100% - 28px), calc(100% - 28px) 100%, 0 100%)", background: "#FFFFFF", padding: "32px", display: "block", textAlign: "center" }}><h3 style={{ margin: "0 0 10px", fontFamily: "'Space Grotesk', sans-serif", fontSize: "26px" }}>Speak →</h3><p style={{ margin: "0", fontSize: "15px", lineHeight: "1.55", color: "#4a5a54" }}>Share what you know on stage or in a workshop.</p></Link>
<Link to="/volunteer" className="hcard" style={{ textDecoration: "none", color: "#0F3B2E", border: "1px solid rgba(15,59,46,0.15)", clipPath: "polygon(0 0, 100% 0, 100% calc(100% - 28px), calc(100% - 28px) 100%, 0 100%)", background: "#FFFFFF", padding: "32px", display: "block", textAlign: "center" }}><h3 style={{ margin: "0 0 10px", fontFamily: "'Space Grotesk', sans-serif", fontSize: "26px" }}>Volunteer →</h3><p style={{ margin: "0", fontSize: "15px", lineHeight: "1.55", color: "#4a5a54" }}>Help run the day and meet the community.</p></Link>
</div>
</div>
</section>


    </main>
  )
}
