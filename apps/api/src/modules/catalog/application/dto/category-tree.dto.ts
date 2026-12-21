import { z } from 'zod';

export const categoryNodeSchema = z
  .object({
    id: z.uuid(),
    name: z.string(),
    slug: z.string(),
    /** Các slug từ gốc, dùng cho URL /c/{path}. */
    path: z.string(),
    get children() {
      return z.array(categoryNodeSchema);
    },
  })
  .meta({ id: 'CategoryNode' });

export const categoryTreeSchema = z.object({
  items: z.array(categoryNodeSchema),
});

export type CategoryNode = z.infer<typeof categoryNodeSchema>;
export type CategoryTree = z.infer<typeof categoryTreeSchema>;
