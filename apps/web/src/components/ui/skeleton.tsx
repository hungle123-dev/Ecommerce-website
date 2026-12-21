export function Skeleton({ className }: { className: string }) {
  return (
    <div
      aria-hidden="true"
      className={`rounded-lg bg-neutral-100 motion-safe:animate-pulse ${className}`}
    />
  );
}
