import type { CategoryNode } from '@strideshop/api-client';
import { expect, it } from 'vitest';
import { findCategoryTrail } from './find-category-trail';

const node = (path: string, children: CategoryNode[] = []): CategoryNode => ({
  id: path,
  name: path,
  slug: path.split('/').at(-1)!,
  path,
  children,
});

const tree = [node('shoes', [node('shoes/running')]), node('shoes-care')];

it.each([
  ['shoes/running', ['shoes', 'shoes/running']],
  ['shoes-care', ['shoes-care']],
  ['shoes/khong-co', []],
  ['khong-co', []],
])('%s', (path, expected) => {
  expect(findCategoryTrail(tree, path).map((item) => item.path)).toEqual(
    expected,
  );
});
