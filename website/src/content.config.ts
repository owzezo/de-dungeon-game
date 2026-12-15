import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { releaseSchema } from './lib/release-schema.mjs';

const releases = defineCollection({
  loader: glob({
    pattern: 'v*.md',
    base: './src/content/releases',
    // Standaard haalt Astro de punten weg, dan zouden v1.10.0 en v11.0.0 allebei v1100 heten
    generateId: ({ entry }) => entry.replace(/\.md$/, ''),
  }),
  schema: releaseSchema,
});

export const collections = { releases };
