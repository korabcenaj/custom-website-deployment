import rss from '@astrojs/rss';
import { getCollection } from 'astro:content';
import type { APIContext } from 'astro';

/**
 * Shared RSS feed builder for the engineering portal.
 *
 * Design goals:
 *  - One canonical implementation; feeds are declared, not duplicated.
 *  - New feeds (e.g. /open-source/rss.xml) are added by declaring a source list,
 *    not by copying a template.
 *  - No hardcoded assumptions about collection schemas: each source can specify
 *    which frontmatter field holds its date, and items without a description
 *    fall back gracefully.
 */

export interface FeedSource {
  /** Content collection name (e.g. 'blog', 'research', 'rfc'). */
  collection: string;
  /** URL prefix used to build item links, e.g. '/engineering/blog/'. */
  linkPrefix: string;
  /** Frontmatter field holding the item date (defaults to 'date'). */
  dateField?: string;
  /**
   * When set, the item link is taken from this frontmatter field (e.g. an
   * external `url` for the open-source feed) instead of the prefix pattern.
   */
  linkField?: string;
  /** Include draft items (defaults to false). */
  includeDrafts?: boolean;
}

export interface FeedOptions {
  title: string;
  description: string;
  /** Site origin used for absolute links (falls back to context.site). */
  site?: string;
  /** Feed language tag (defaults to 'en-gb'). */
  language?: string;
}

interface FeedItem {
  title: string;
  description: string;
  pubDate: Date;
  link: string;
  categories: string[];
}

/** Minimal shape of a content-collection entry used by the feed builder. */
interface CollectionEntryLike {
  id: string;
  data: Record<string, unknown>;
}

const DEFAULT_LANGUAGE = 'en-gb';

/**
 * Load and normalise items from a single content collection.
 * Filters drafts (unless opted in), resolves the configured date field,
 * and sorts newest-first.
 */
async function loadSourceItems(source: FeedSource): Promise<FeedItem[]> {
  const dateField = source.dateField ?? 'date';
  // Astro types getCollection with a union of known collections; a dynamic
  // string is intentional here to keep the feed registry data-driven.
  const entries = (await getCollection(source.collection as never, (entry: CollectionEntryLike) =>
    source.includeDrafts ? true : !(entry.data as { draft?: boolean }).draft,
  )) as unknown as CollectionEntryLike[];

  return entries
    .filter((entry) => entry.data[dateField] instanceof Date)
    .map((entry) => {
      const title = entry.data.title ? String(entry.data.title) : 'Untitled';
      const link = source.linkField
        ? String(entry.data[source.linkField] ?? `${source.linkPrefix}${entry.id}/`)
        : `${source.linkPrefix}${entry.id}/`;
      return {
        title,
        description: entry.data.description ? String(entry.data.description) : title,
        pubDate: entry.data[dateField] as Date,
        link,
        categories: Array.isArray(entry.data.tags) ? (entry.data.tags as string[]) : [],
      };
    })
    .sort((a, b) => b.pubDate.valueOf() - a.pubDate.valueOf());
}

/**
 * Build a full RSS document from a list of sources.
 * Items from all sources are merged and sorted by date descending.
 */
export async function renderFeed(
  context: APIContext,
  sources: FeedSource[],
  options: FeedOptions,
) {
  const items = (await Promise.all(sources.map(loadSourceItems))).flat();
  items.sort((a, b) => b.pubDate.valueOf() - a.pubDate.valueOf());

  return rss({
    title: options.title,
    description: options.description,
    site: options.site ?? context.site ?? 'https://korab.space',
    items,
    customData: `<language>${options.language ?? DEFAULT_LANGUAGE}</language>`,
    stylesheet: false,
  });
}

/**
 * Convenience wrapper for a single-collection feed.
 */
export async function renderCollectionFeed(
  context: APIContext,
  source: FeedSource,
  options: FeedOptions,
) {
  return renderFeed(context, [source], options);
}
