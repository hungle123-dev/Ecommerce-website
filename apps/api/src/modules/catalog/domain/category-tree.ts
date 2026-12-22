/** Độ sâu tối đa, tính gốc là 0 (BR-CA01: bốn cấp 0 đến 3) */
export const MAX_CATEGORY_DEPTH = 3

export interface TreeNode {
  id: string
  parentId: string | null
}

type ParentMap = ReadonlyMap<string, string | null>

export function parentMapOf(nodes: readonly TreeNode[]): ParentMap {
  return new Map(nodes.map((node) => [node.id, node.parentId]))
}

/** Độ sâu của nút, gốc là 0 */
export function depthOf(id: string, parents: ParentMap): number {
  let depth = 0
  let current = parents.get(id) ?? null
  while (current !== null) {
    depth++
    current = parents.get(current) ?? null
    if (depth > parents.size) throw new Error('Category tree contains a cycle')
  }
  return depth
}

/** Chiều cao cây con tính từ nút (lá là 0) */
export function subtreeHeight(id: string, nodes: readonly TreeNode[]): number {
  const children = nodes.filter((node) => node.parentId === id)
  return children.length === 0
    ? 0
    : 1 + Math.max(...children.map((c) => subtreeHeight(c.id, nodes)))
}

/** BR-CA03: cha mới là chính nút hoặc nằm trong cây con của nút thì tạo vòng */
export function wouldCreateCycle(
  id: string,
  newParentId: string | null,
  parents: ParentMap,
): boolean {
  let current = newParentId
  let steps = 0
  while (current !== null) {
    if (current === id) return true
    current = parents.get(current) ?? null
    if (++steps > parents.size) return true
  }
  return false
}

export type MoveProblem = 'CYCLE' | 'TOO_DEEP' | null

/** Kiểm tra đặt nút (cùng cây con của nó) dưới cha mới */
export function checkMove(
  id: string,
  newParentId: string | null,
  nodes: readonly TreeNode[],
): MoveProblem {
  const parents = parentMapOf(nodes)
  if (wouldCreateCycle(id, newParentId, parents)) return 'CYCLE'
  const depth = newParentId === null ? 0 : depthOf(newParentId, parents) + 1
  return depth + subtreeHeight(id, nodes) > MAX_CATEGORY_DEPTH ? 'TOO_DEEP' : null
}

/** Đường dẫn slug từ gốc, ví dụ giay/running */
export function pathOf(
  id: string,
  nodes: ReadonlyMap<string, { parentId: string | null; slug: string }>,
): string {
  const parts: string[] = []
  let current: string | null = id
  while (current !== null) {
    const node = nodes.get(current)
    if (!node) break
    parts.unshift(node.slug)
    current = node.parentId
  }
  return parts.join('/')
}
