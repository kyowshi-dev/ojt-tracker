export interface EntryPreset {
  label: string
  description: string
  startTime: string
  endTime: string
  breakMins: string
}

export const entryPresets: EntryPreset[] = [
  {
    label: 'Full day',
    description: '8:00 AM - 5:00 PM, 1 hour break',
    startTime: '08:00',
    endTime: '17:00',
    breakMins: '60',
  },
  {
    label: 'Morning',
    description: '8:00 AM - 12:00 PM',
    startTime: '08:00',
    endTime: '12:00',
    breakMins: '0',
  },
  {
    label: 'Afternoon',
    description: '1:00 PM - 5:00 PM',
    startTime: '13:00',
    endTime: '17:00',
    breakMins: '0',
  },
]
