// The API still expects the value under `website`, but the input itself must not be named
// anything a browser or password manager recognises, or autofill makes real people look like bots.
export default function HoneypotField({ value, onChange }) {
  return (
    <div
      style={{ position: 'absolute', left: '-9999px', top: 'auto', width: 1, height: 1, overflow: 'hidden' }}
      aria-hidden="true"
      tabIndex={-1}
    >
      <label htmlFor="utf-hp">Leave this empty</label>
      <input
        type="text"
        id="utf-hp"
        name="utf-hp"
        autoComplete="off"
        tabIndex={-1}
        data-1p-ignore
        data-lpignore="true"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  )
}
