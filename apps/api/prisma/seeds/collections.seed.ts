import { type SeedDb, stableId } from './ids'

export const collectionId = (slug: string) => stableId('collection:' + slug)

const collections = [
  { slug: 'moi-ve', name: 'Mới về' },
  { slug: 'chay-bo', name: 'Chạy bộ' },
  { slug: 'tap-luyen', name: 'Tập luyện' },
]

export async function seedCollections(db: SeedDb) {
  const result = await db.collection.createMany({
    skipDuplicates: true,
    data: collections.map((item) => ({ id: collectionId(item.slug), ...item })),
  })
  console.log('Added ' + result.count + ' collections')
}
