const isWebUrl = (u) => typeof u === 'string' && /^https?:\/\//i.test(u.trim())

const NETWORKS = [
  {
    key: 'linkedin_url',
    label: 'LinkedIn',
    icon: (
      <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M20.45 20.45h-3.56v-5.57c0-1.33-.03-3.04-1.85-3.04-1.86 0-2.14 1.45-2.14 2.94v5.67H9.34V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28zM5.34 7.43a2.06 2.06 0 1 1 0-4.12 2.06 2.06 0 0 1 0 4.12zM7.12 20.45H3.56V9h3.56v11.45z" /></svg>
    ),
  },
  {
    key: 'x_url',
    label: 'X (Twitter)',
    icon: (
      <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" /></svg>
    ),
  },
  {
    key: 'instagram_url',
    label: 'Instagram',
    icon: (
      <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="2" y="2" width="20" height="20" rx="5" ry="5" /><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" /><line x1="17.5" y1="6.5" x2="17.51" y2="6.5" /></svg>
    ),
  },
]

/** Square social buttons under a speaker. Renders nothing when the speaker has no links. */
export default function SpeakerSocials({ speaker }) {
  const links = NETWORKS.filter((n) => isWebUrl(speaker?.[n.key]))
  if (links.length === 0) return null
  return (
    <ul className="flex justify-center gap-2 mt-3">
      {links.map((n) => (
        <li key={n.key}>
          <a
            href={speaker[n.key].trim()}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`${speaker.name} on ${n.label}`}
            className="w-9 h-9 flex items-center justify-center border border-outline-variant text-primary hover:bg-primary-fixed hover:border-primary-fixed hover:text-on-primary-fixed transition-colors"
          >
            {n.icon}
          </a>
        </li>
      ))}
    </ul>
  )
}
