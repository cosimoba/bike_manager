import { useStore } from '../store/useStore'

function DateTimePicker() {
  const { departureDate, setDepartureDate } = useStore()

  // Format date for datetime-local input
  const formatDateTimeLocal = (date) => {
    const d = new Date(date)
    const year = d.getFullYear()
    const month = String(d.getMonth() + 1).padStart(2, '0')
    const day = String(d.getDate()).padStart(2, '0')
    const hours = String(d.getHours()).padStart(2, '0')
    const minutes = String(d.getMinutes()).padStart(2, '0')
    return `${year}-${month}-${day}T${hours}:${minutes}`
  }

  const handleChange = (e) => {
    const newDate = new Date(e.target.value)
    if (!isNaN(newDate.getTime())) {
      setDepartureDate(newDate)
    }
  }

  // Min date is now
  const now = new Date()
  const minDate = formatDateTimeLocal(now)

  // Max date is 14 days from now (weather forecast limit)
  const maxDate = formatDateTimeLocal(new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000))

  return (
    <input
      type="datetime-local"
      value={formatDateTimeLocal(departureDate)}
      onChange={handleChange}
      min={minDate}
      max={maxDate}
      className="input"
      aria-label="Data e ora di partenza"
    />
  )
}

export default DateTimePicker
