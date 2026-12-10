export function TableSkeleton({ label }: { label: string }) {
  return (
    <div className="skeleton-table" role="status" aria-busy="true">
      <span className="visually-hidden">{label}</span>
      <div className="skeleton-row skeleton-row--head" aria-hidden="true">
        <span className="skeleton skeleton--head" />
        <span className="skeleton skeleton--head" />
        <span className="skeleton skeleton--head" />
        <span className="skeleton skeleton--head" />
        <span className="skeleton skeleton--head" />
      </div>
      {Array.from({ length: 6 }, (_, index) => (
        <div className="skeleton-row" key={index} aria-hidden="true">
          <span className="skeleton skeleton--wide" />
          <span className="skeleton skeleton--narrow" />
          <span className="skeleton skeleton--tag" />
          <span className="skeleton skeleton--tag" />
          <span className="skeleton skeleton--narrow" />
        </div>
      ))}
    </div>
  )
}
