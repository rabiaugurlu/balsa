/** Short facts as a real list of terms, so a screen reader reads "Length, 50 min". */
export function Facts({ items, className }: { items: [string, string][]; className?: string }) {
  return (
    <dl className={className ?? "grid grid-cols-2 gap-x-6 gap-y-4 wide:grid-cols-4"}>
      {items.map(([name, value]) => (
        <div key={name}>
          <dt className="text-small text-muted">{name}</dt>
          <dd className="font-[550]">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
