/**
 * Speaker groups. `value` must match backend apps.cms.models.SpeakerGroup.
 * Order here is the order of the headings on the public Speakers page.
 */
export const SPEAKER_GROUPS = [
  { value: 'keynote', option: 'Keynote speaker', heading: 'Keynote speaker', eyebrow: 'Opening the afternoon', tag: 'Keynote speaker' },
  { value: 'panelist', tag: 'Panelist', option: 'Panelist', heading: 'Panelists', eyebrow: 'Panel discussion' },
  { value: 'workshop', tag: 'Workshop facilitator', option: 'Workshop facilitator', heading: 'Workshop facilitators', eyebrow: 'Hands-on practical session' },
  { value: 'moderator', option: 'MC & moderator', heading: 'MC & moderator', eyebrow: 'Hosting the day' },
  { value: 'speaker', option: 'Speaker (no group)', heading: 'Speakers', eyebrow: 'On our stage' },
]

export function groupSpeakers(speakers) {
  const known = new Set(SPEAKER_GROUPS.map((g) => g.value))
  return SPEAKER_GROUPS
    .map((g) => ({
      ...g,
      speakers: speakers.filter((s) => (known.has(s.group) ? s.group : 'speaker') === g.value),
    }))
    .filter((g) => g.speakers.length > 0)
}

/** Role tag shown on a speaker card; empty for groups without one. */
export function speakerTag(speaker) {
  return SPEAKER_GROUPS.find((g) => g.value === speaker?.group)?.tag || ''
}

/** Keynote speakers first, otherwise the order set by staff. */
export function keynoteFirst(speakers) {
  return [...speakers].sort((a, b) => Number(b.group === 'keynote') - Number(a.group === 'keynote'))
}
