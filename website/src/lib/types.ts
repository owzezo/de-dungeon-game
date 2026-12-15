import type { CollectionEntry } from 'astro:content';

export type Release = CollectionEntry<'releases'>['data'];

export type Os = 'windows' | 'macos' | 'linux';
