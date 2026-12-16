export default function ProductIcon({ v, className }) {
  if (typeof v === 'string' && /^#\d{1,2}$/.test(v)) {
    const n = v.slice(1)
    return (
      <span className={(className || '') + ' inline-flex items-center justify-center'}>
        <span aria-hidden="true" className="w-0 overflow-hidden">{'\u200b'}</span>
        <span
          className="flex h-[1em] w-[1em] items-center justify-center rounded-full bg-white font-bold leading-none text-[#1A9A70]"
          style={{ border: '0.07em solid #1A9A70', fontSize: '1em' }}
        >
          <span style={{ fontSize: n.length > 1 ? '0.46em' : '0.6em' }}>{n}</span>
        </span>
      </span>
    )
  }
  return <span className={className}>{v}</span>
}