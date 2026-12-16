export default function ProductIcon({ v, className }) {
  if (typeof v === 'string' && /^#\d{1,2}$/.test(v)) {
    const n = v.slice(1)
    return (
      <span className={className}>
        <span className="inline-flex h-[1em] w-[1em] items-center justify-center rounded-full bg-[#1A9A70] align-middle font-bold leading-none text-white">
          <span style={{ fontSize: n.length > 1 ? '0.5em' : '0.62em' }}>{n}</span>
        </span>
      </span>
    )
  }
  return <span className={className}>{v}</span>
}