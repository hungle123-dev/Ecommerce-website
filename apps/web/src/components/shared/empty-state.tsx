export function EmptyState({ message }: { message: string }) {
  return (
    <p className="rounded-lg border border-dashed border-neutral-300 px-6 py-12 text-center text-neutral-600">
      {message}
    </p>
  );
}
