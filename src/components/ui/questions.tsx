/** Questions that open on click. <details> works without any script. */
export function Questions({ items }: { items: { q: string; a: string }[] }) {
  return (
    <div>
      {items.map(({ q, a }, i) => (
        <details key={q} open={i === 0} className="group border-b border-line">
          <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-5 py-4 font-display text-24 leading-tight font-[450]">
            {q}
            <svg viewBox="0 0 22 22" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true" className="w-6 flex-none transition-transform group-open:rotate-45">
              <path d="M11 3v16M3 11h16" />
            </svg>
          </summary>
          <p className="pb-6 text-muted tablet:pr-12">{a}</p>
        </details>
      ))}
    </div>
  );
}
