/** Pilihan tunggal berbentuk deretan tombol. options: { id: { label } } */
export default function OptionGroup({ label, options, value, onChange }) {
  return (
    <div className="option-group" role="group" aria-label={label}>
      <span className="option-label">{label}</span>
      <div className="option-buttons">
        {Object.entries(options).map(([id, option]) => (
          <button key={id} type="button" aria-pressed={value === id} onClick={() => onChange(id)}>
            {option.label}
          </button>
        ))}
      </div>
    </div>
  )
}
