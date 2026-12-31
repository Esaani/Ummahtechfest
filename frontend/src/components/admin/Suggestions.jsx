/** Values already in use, offered while typing so the same thing is not spelt two ways. Any text is still allowed. */
export default function Suggestions({ id, values }) {
  const options = [...new Set(values.map((v) => (v || '').trim()).filter(Boolean))].sort((a, b) => a.localeCompare(b))
  return (
    <datalist id={id}>
      {options.map((value) => (
        <option key={value} value={value} />
      ))}
    </datalist>
  )
}
