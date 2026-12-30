import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

// Cada entrada del blog es un archivo .md dentro de src/content/blog
const blog = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/blog' }),
  schema: z.object({ titulo: z.string(), fecha: z.coerce.date(), tags: z.array(z.string()) }),
});
export const collections = { blog };
