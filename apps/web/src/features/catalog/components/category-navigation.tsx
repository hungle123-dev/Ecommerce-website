import { getCategoryTree } from '../api/get-category-tree';
import { MegaMenu } from './mega-menu';
import { MobileNavigation } from './mobile-navigation';

export async function CategoryNavigation() {
  // Menu lỗi thì chỉ ẩn menu, phần còn lại của trang vẫn dùng được.
  const categories = await getCategoryTree().catch(() => []);
  if (categories.length === 0) return null;

  return (
    <>
      <MegaMenu categories={categories} />
      <MobileNavigation categories={categories} />
    </>
  );
}
