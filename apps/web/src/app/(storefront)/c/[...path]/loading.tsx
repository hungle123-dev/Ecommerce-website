import { Skeleton } from '@/components/ui/skeleton';
import { CategoryListSkeleton } from '@/features/catalog';

export default function Loading() {
  return (
    <>
      <Skeleton className="mb-8 h-16 w-64" />
      <CategoryListSkeleton />
    </>
  );
}
