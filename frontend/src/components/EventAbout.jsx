// The picture and text staff gave an event. Renders nothing when they gave neither.
// It is a <section> with a background so the slanted section edges leave room for it instead of covering it.
export default function EventAbout({ event, className = '' }) {
  if (!event?.image_url && !event?.description) return null
  return (
    <section className={`bg-white ${className}`} aria-label="About the event">
      <div className="mx-auto max-w-3xl">
      {event.image_url && <img src={event.image_url} alt={event.name} className="card-cut w-full max-h-[28rem] object-cover" />}
      {event.description && (
        <p className="mt-6 whitespace-pre-line text-center body-md md:body-lg text-on-surface-variant">{event.description}</p>
      )}
      </div>
    </section>
  )
}
