import assert from 'node:assert/strict'
import { test } from 'node:test'

import { checkMove, depthOf, parentMapOf, pathOf, subtreeHeight } from './category-tree'

// a → b → c → d (bốn cấp), e là gốc riêng, f là con của e
const nodes = [
  { id: 'a', parentId: null, slug: 'a' },
  { id: 'b', parentId: 'a', slug: 'b' },
  { id: 'c', parentId: 'b', slug: 'c' },
  { id: 'd', parentId: 'c', slug: 'd' },
  { id: 'e', parentId: null, slug: 'e' },
  { id: 'f', parentId: 'e', slug: 'f' },
]

test('depth and subtree height', () => {
  const parents = parentMapOf(nodes)
  assert.equal(depthOf('a', parents), 0)
  assert.equal(depthOf('d', parents), 3)
  assert.equal(subtreeHeight('a', nodes), 3)
  assert.equal(subtreeHeight('d', nodes), 0)
})

test('moving a node under itself or its descendant is a cycle', () => {
  assert.equal(checkMove('a', 'a', nodes), 'CYCLE')
  assert.equal(checkMove('a', 'c', nodes), 'CYCLE')
  assert.equal(checkMove('b', 'd', nodes), 'CYCLE')
})

test('moving a subtree deeper than four levels is rejected', () => {
  assert.equal(checkMove('e', 'c', nodes), 'TOO_DEEP')
  assert.equal(checkMove('f', 'd', nodes), 'TOO_DEEP')
  assert.equal(checkMove('f', 'c', nodes), null)
  assert.equal(checkMove('b', 'f', nodes), 'TOO_DEEP')
  assert.equal(checkMove('b', 'e', nodes), null)
  assert.equal(checkMove('c', 'e', nodes), null)
  assert.equal(checkMove('b', null, nodes), null)
})

test('path joins slugs from the root', () => {
  assert.equal(pathOf('d', new Map(nodes.map((n) => [n.id, n]))), 'a/b/c/d')
})
