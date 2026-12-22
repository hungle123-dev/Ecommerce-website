import { type SeedDb, stableId } from './ids'

export const categoryId = (path: string) => stableId('category:' + path)

// Cha đứng trước con để khóa ngoại luôn thỏa
const categories: { path: string; name: string; order: number }[] = [
  { path: 'giay', name: 'Giày', order: 1 },
  { path: 'giay/running', name: 'Running', order: 1 },
  { path: 'thoi-trang', name: 'Thời trang', order: 2 },
  { path: 'phu-kien', name: 'Phụ kiện', order: 3 },
]

export async function seedCategories(db: SeedDb) {
  const result = await db.category.createMany({
    skipDuplicates: true,
    data: categories.map(({ path, name, order }) => {
      const parts = path.split('/')
      return {
        id: categoryId(path),
        parentId: parts.length > 1 ? categoryId(parts.slice(0, -1).join('/')) : null,
        name,
        slug: parts[parts.length - 1],
        displayOrder: order,
      }
    }),
  })
  console.log('Added ' + result.count + ' categories')
}
