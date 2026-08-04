import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

// Note: project case studies are NOT a content collection. Their single source
// of truth is projects.json, rendered by case-study.js (and pre-rendered at
// build time). The `projects` collection was removed — it previously contained
// "coming soon" placeholder files.

// -- Engineering Blog ---------------------------------------------------------
const blog = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/blog' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    date: z.coerce.date(),
    updated: z.coerce.date().optional(),
    author: z.string().default('Korab Cenaj'),
    categories: z.array(z.string()).default([]),
    tags: z.array(z.string()).default([]),
    series: z.string().optional(),
    seriesOrder: z.number().optional(),
    featured: z.boolean().default(false),
    draft: z.boolean().default(false),
    readingTime: z.number().optional(),
    image: z.string().optional(),
    imageAlt: z.string().optional(),
  }),
});

// -- Research -----------------------------------------------------------------
const research = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/research' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    date: z.coerce.date(),
    author: z.string().default('Korab Cenaj'),
    tags: z.array(z.string()).default([]),
    type: z.enum(['whitepaper', 'analysis', 'experiment', 'benchmark']).default('analysis'),
    draft: z.boolean().default(false),
  }),
});

// -- Docs (Platform Documentation) --------------------------------------------
const docs = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/docs' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    slug: z.string(),
    category: z.string(),
    tags: z.array(z.string()).default([]),
    order: z.number().optional(),
    draft: z.boolean().default(false),
    updated: z.coerce.date().optional(),
  }),
});

// -- Releases (Release Notes) -------------------------------------------------
const releases = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/releases' }),
  schema: z.object({
    title: z.string(),
    version: z.string(),
    date: z.coerce.date(),
    description: z.string(),
    author: z.string().default('AETHEL Cloud'),
    tags: z.array(z.string()).default([]),
    type: z.enum(['major', 'minor', 'patch', 'hotfix']),
    draft: z.boolean().default(false),
  }),
});

// -- Open Source (community contributions) -------------------------------------
const openSource = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/open-source' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    date: z.coerce.date(),
    repo: z.string(),
    url: z.string(),
    tags: z.array(z.string()).default([]),
    draft: z.boolean().default(false),
  }),
});

// RFC / ADR / Runbook / Incident content collections were REMOVED: those are
// engineering knowledge that now originates ONLY from the AETHEL Knowledge
// Graph (see src/data/kg/ + /engineering/kg/* explorers). The portfolio is a
// read-only portal and never duplicates catalog content.
export const collections = { blog, research, docs, releases, openSource };
