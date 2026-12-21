import { buildCategoryTree } from './category-tree.js';

const row = (id: string, parentId: string | null = null) => ({
  id,
  parentId,
  name: id,
  slug: id,
});

describe('buildCategoryTree', () => {
  it('lồng con vào cha, giữ thứ tự và nối đường dẫn', () => {
    const tree = buildCategoryTree([
      row('shoes'),
      row('trail', 'running'),
      row('running', 'shoes'),
      row('apparel'),
    ]);

    expect(tree.map((node) => node.path)).toEqual(['shoes', 'apparel']);
    expect(tree[0].children[0].children[0].path).toBe('shoes/running/trail');
  });

  it('bỏ cả nhánh khi cha bị ẩn', () => {
    // "shoes" bị ẩn nên không có trong danh sách.
    const tree = buildCategoryTree([
      row('running', 'shoes'),
      row('trail', 'running'),
      row('apparel'),
    ]);

    expect(tree.map((node) => node.path)).toEqual(['apparel']);
  });

  it('trả mảng rỗng khi chưa có danh mục', () => {
    expect(buildCategoryTree([])).toEqual([]);
  });
});
