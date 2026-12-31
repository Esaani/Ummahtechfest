def event_when(event):
    """Only what the event record holds: dates and venue are never made up."""
    parts = []
    if event.starts_on:
        day = event.starts_on.strftime('%-d %B %Y')
        if event.ends_on and event.ends_on != event.starts_on:
            day = f"{event.starts_on.strftime('%-d %B')} to {event.ends_on.strftime('%-d %B %Y')}"
        parts.append(day)
    if event.venue:
        parts.append(event.venue)
    return ', '.join(parts)
