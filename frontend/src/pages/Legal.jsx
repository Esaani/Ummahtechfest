/**
 * Draft policy text. Keep the matching pages switched off in config/pages.js until
 * the organisers have approved the wording.
 */
const CONTACT = 'marketing@ummahtechfest.com'

function LegalPage({ title, sections }) {
  return (
    <main>
      <section className="bg-forest-deep text-white pt-32 md:pt-40 pb-12 md:pb-16 text-center">
        <h1 className="px-margin-mobile text-4xl md:text-5xl font-headline font-bold">{title}</h1>
      </section>
      <section className="bg-white py-14 md:py-20 px-margin-mobile">
        <div className="max-w-2xl mx-auto space-y-10">
          {sections.map((s) => (
            <div key={s.heading}>
              <h2 className="font-headline text-xl font-bold text-primary mb-3">{s.heading}</h2>
              {s.text && <p className="text-on-surface-variant leading-relaxed">{s.text}</p>}
              {s.items && (
                <ul className="list-disc pl-5 space-y-2 text-on-surface-variant leading-relaxed">
                  {s.items.map((i) => <li key={i}>{i}</li>)}
                </ul>
              )}
            </div>
          ))}
          <p className="text-on-surface-variant">
            Questions: <a className="underline text-primary" href={`mailto:${CONTACT}`}>{CONTACT}</a>
          </p>
        </div>
      </section>
    </main>
  )
}

const CONDUCT = [
  { heading: 'Who this covers', text: 'Everyone at Ummah Tech Fest, in the room or online: attendees, speakers, volunteers, partners and organisers.' },
  {
    heading: 'What we expect',
    items: [
      'Treat one another with respect, courtesy and good adab.',
      'Respect prayer times, the venue and the programme.',
      'Ask before photographing or recording someone, and accept a no.',
      'Follow reasonable instructions from organisers and venue staff.',
    ],
  },
  {
    heading: 'What we do not accept',
    items: [
      'Harassment, intimidation or discrimination of any kind.',
      'Abusive, demeaning or unwanted comments or contact.',
      'Disrupting sessions, or damaging equipment or property.',
    ],
  },
  { heading: 'Reporting a concern', text: 'Speak to any organiser or volunteer on the day, or email us. We will treat reports discreetly. Anyone who breaks this code may be asked to leave or be removed from the online session.' },
]

const PRIVACY = [
  {
    heading: 'What we collect',
    items: [
      'Registration: name, email, phone, attendee type, how you will attend, and school or organisation.',
      'Volunteer applications: your contact details, location, occupation, skills, availability, motivation, links, and any CV or photo you upload.',
      'Speaker applications: your contact details, professional profile, session proposal, links, and any CV or photo you upload.',
      'Sponsor enquiries: name, organisation, email, phone and message.',
      'Newsletter: your email address.',
      'Donations: name, email, message and payment reference. Card and mobile money details are entered with Paystack, not stored by us.',
    ],
  },
  { heading: 'Why we use it', text: 'To run the event, reply to you, send your pass and joining details, review applications, and send updates you asked for.' },
  {
    heading: 'Services we rely on',
    items: [
      'Google Analytics, to understand how the site is used. It uses cookies.',
      'Cloudflare, for security checks on forms, site delivery and file storage.',
      'Paystack, to process donations.',
      'An email provider, to deliver our messages.',
      'Telegram, to alert our team about new submissions. Alerts can include your name and email address.',
    ],
  },
  { heading: 'Sharing', text: 'We do not sell your information. Speaker profiles that we publish are visible to the public.' },
  { heading: 'Your choices', text: 'Email us to see, correct or delete your information, or to stop receiving updates.' },
]

const TERMS = [
  { heading: 'Using this site', text: 'Give accurate information in our forms and do not misuse the site or try to disrupt it.' },
  { heading: 'Registration', text: 'Entry is free. Places in the room and online are limited, and registering does not guarantee a seat until it is confirmed.' },
  { heading: 'Programme changes', text: 'Speakers, sessions, times and the venue may change. We will do our best to tell registered attendees.' },
  { heading: 'Photography', text: 'The event may be photographed and recorded. Tell an organiser if you do not want to appear.' },
  { heading: 'Conduct', text: 'Attending means agreeing to our Code of Conduct.' },
]

export const CodeOfConduct = () => <LegalPage title="Code of Conduct" sections={CONDUCT} />
export const Privacy = () => <LegalPage title="Privacy Policy" sections={PRIVACY} />
export const Terms = () => <LegalPage title="Terms" sections={TERMS} />
