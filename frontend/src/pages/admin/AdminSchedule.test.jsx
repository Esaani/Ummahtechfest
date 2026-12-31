import { describe, it, expect, vi, beforeEach } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import AdminSchedule from './AdminSchedule'

const update = vi.fn()
const SESSION = {
  id: 's1', item_type: 'session', event_day: 1, day_label: '01', starts_at_time: '14:15', time_label: 'After Asr',
  title: 'Panel', location: 'Main hall', track: 'retired_track', is_published: true, sort_order: 0,
}

vi.mock('../../api/client', () => {
  class ApiError extends Error {}
  return {
    ApiError,
    cmsApi: {
      adminSchedule: () => Promise.resolve({ data: [SESSION] }),
      updateScheduleSession: (...a) => update(...a),
    },
  }
})

describe('Schedule form', () => {
  beforeEach(() => update.mockReset().mockResolvedValue({}))

  it('keeps a saved time, wording and track that are not on any list', async () => {
    const user = userEvent.setup()
    const { container } = render(<AdminSchedule />)
    await user.click(await screen.findByRole('button', { name: 'Edit' }))
    expect(screen.getByLabelText('Start time (for sorting)')).toHaveValue('14:15')
    expect(screen.getByLabelText('Track')).toHaveValue('retired_track')
    expect(container.querySelector('#schedule-locations option')).toHaveValue('Main hall')

    fireEvent.change(screen.getByLabelText('Start time (for sorting)'), { target: { value: '15:00' } })
    await user.click(screen.getByRole('button', { name: 'Update' }))
    await waitFor(() => expect(update).toHaveBeenCalled())
    expect(update.mock.calls[0][1]).toMatchObject({ starts_at_time: '15:00', time_label: 'After Asr', track: 'retired_track' })
  })

  it('writes the public time from the start time when the label is only a time', async () => {
    const user = userEvent.setup()
    render(<AdminSchedule />)
    fireEvent.change(screen.getByLabelText('Start time (for sorting)'), { target: { value: '16:45' } })
    expect(screen.getByLabelText('Custom time label')).toHaveValue('04:45 PM')
    await user.click(await screen.findByRole('button', { name: 'Edit' }))
  })
})
