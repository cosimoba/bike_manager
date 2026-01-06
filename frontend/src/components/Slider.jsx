function Slider({ label, value, onChange, min, max, unit, step = 1 }) {
  return (
    <div className="space-y-2">
      <div className="flex justify-between items-center">
        <span className="text-sm font-medium text-text-light dark:text-text-dark">
          {label}
        </span>
        <span className="text-sm font-semibold text-primary-light dark:text-primary-dark tabular-nums">
          {value} {unit}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full"
        aria-label={`${label}: ${value} ${unit}`}
      />
      <div className="flex justify-between text-xs text-gray-500 dark:text-gray-400">
        <span>{min} {unit}</span>
        <span>{max} {unit}</span>
      </div>
    </div>
  )
}

export default Slider
