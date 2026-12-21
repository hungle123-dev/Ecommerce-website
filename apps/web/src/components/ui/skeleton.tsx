interface SkeletonProps {
  className: string;
}

export function Skeleton({ className }: SkeletonProps) {
  return (
    <div
      aria-hidden="true"
      className={`rounded-lg bg-neutral-100 motion-safe:animate-pulse ${className}`}
    />
  );
}
