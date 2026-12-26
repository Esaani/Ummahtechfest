import { useEffect, useRef } from 'react'
import { useLocation } from 'react-router-dom'

/**
 * Site-wide scroll motion for the public pages (no per-page markup needed):
 *  - scrolls to the top on every route change
 *  - hero blocks slide in on load
 *  - sections, headings, grid cards, forms and tables fade and rise as they scroll into view, staggered per row
 *  - a thin lime progress bar tracks the scroll position
 *
 * State lives in a data-reveal attribute (pending → in → removed) so React re-renders never wipe it,
 * and the attribute is removed once the animation ends so the element's own hover styles come back.
 * Elements already on screen are never hidden, and nothing runs under prefers-reduced-motion.
 */
const ITEMS = '.section-eyebrow, h2, .grid > *, form, table, details, aside, figure'
const HERO_ITEMS = '.section-eyebrow, h1, p, a, button'
const MAX_STAGGER = 6
const STEP_MS = 80

const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

export default function ScrollMotion() {
  const { pathname, hash } = useLocation()
  const barRef = useRef(null)

  useEffect(() => {
    if (!hash) window.scrollTo(0, 0)
  }, [pathname, hash])

  useEffect(() => {
    if (reducedMotion() || typeof IntersectionObserver === 'undefined') return undefined

    const finish = (el, delay) => {
      window.setTimeout(() => {
        el.removeAttribute('data-reveal')
        el.style.removeProperty('--rd')
      }, 900 + delay)
    }

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return
          const el = entry.target
          io.unobserve(el)
          el.setAttribute('data-reveal', 'in')
          finish(el, parseInt(el.style.getPropertyValue('--rd') || '0', 10))
        })
      },
      { threshold: 0.1, rootMargin: '0px 0px -6% 0px' },
    )

    const stagger = (els) => {
      const rows = new Map()
      els.forEach((el) => {
        const n = (rows.get(el.parentElement) || 0)
        rows.set(el.parentElement, n + 1)
        el.style.setProperty('--rd', `${Math.min(n, MAX_STAGGER) * STEP_MS}ms`)
      })
    }

    const tag = () => {
      const main = document.querySelector('main')
      if (!main) return
      const sections = [...main.querySelectorAll(':scope > section')]
      sections.forEach((section, index) => {
        if (section.dataset.motion) return
        const all = [...section.querySelectorAll(index === 0 ? HERO_ITEMS : ITEMS)]
        const targets = all.filter((el) => !el.parentElement.closest(index === 0 ? HERO_ITEMS : ITEMS)
          && !el.closest('[role="dialog"]'))
        if (!targets.length) return
        section.dataset.motion = '1'
        stagger(targets)
        targets.forEach((el) => {
          const top = el.getBoundingClientRect().top
          if (index === 0) {
            el.setAttribute('data-reveal', 'load')
            finish(el, parseInt(el.style.getPropertyValue('--rd') || '0', 10) + 400)
          } else if (top > window.innerHeight * 0.92) {
            el.setAttribute('data-reveal', 'pending')
            io.observe(el)
          }
        })
      })
    }

    tag()
    let timer = 0
    const main = document.querySelector('main')
    const mo = new MutationObserver(() => {
      window.clearTimeout(timer)
      timer = window.setTimeout(tag, 120)
    })
    if (main) mo.observe(main, { childList: true, subtree: true })

    return () => {
      window.clearTimeout(timer)
      mo.disconnect()
      io.disconnect()
      // Undo our tagging so a re-run (route change, React StrictMode) starts clean and nothing stays hidden
      document.querySelectorAll('[data-reveal]').forEach((el) => {
        el.removeAttribute('data-reveal')
        el.style.removeProperty('--rd')
      })
      document.querySelectorAll('[data-motion]').forEach((el) => delete el.dataset.motion)
    }
  }, [pathname])

  useEffect(() => {
    if (reducedMotion()) return undefined
    let frame = 0
    const update = () => {
      frame = 0
      const el = barRef.current
      if (!el) return
      const max = document.documentElement.scrollHeight - window.innerHeight
      el.style.transform = `scaleX(${max > 0 ? Math.min(window.scrollY / max, 1) : 0})`
      // Parallax: the hero background drifts slower than the page (clamped so its edge never shows)
      const bg = document.querySelector('main > section:first-child img.absolute.inset-0, main > section:first-child video.absolute.inset-0')
      if (bg) bg.style.transform = `translate3d(0, ${Math.min(window.scrollY * 0.12, 40)}px, 0) scale(1.1)`
    }
    const onScroll = () => { if (!frame) frame = window.requestAnimationFrame(update) }
    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      if (frame) window.cancelAnimationFrame(frame)
    }
  }, [pathname])

  return <div ref={barRef} className="scroll-progress" aria-hidden="true" />
}
