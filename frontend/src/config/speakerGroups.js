/**
 * Speaker groups. `value` must match backend apps.cms.models.SpeakerGroup.
 * Order here is the order of the headings on the public Speakers page.
 */
export const SPEAKER_GROUPS = [
  { value: 'panelist', option: 'Panelist', heading: 'Panelists', eyebrow: 'Panel discussion' },
  { value: 'workshop', option: 'Workshop facilitator', heading: 'Workshop facilitators', eyebrow: 'Hands-on practical session' },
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
