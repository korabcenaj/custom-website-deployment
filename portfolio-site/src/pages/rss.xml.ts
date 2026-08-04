import type { APIContext } from 'astro';
import { renderFeed, type FeedSource } from '../lib/rss';

/**
 * Unified site feed — contains all public articles.
 *
 * Add a new article-like collection to `sources` to extend the unified feed;
 * no other changes are required.
 */
const sources: FeedSource[] = [
  { collection: 'blog', linkPrefix: '/engineering/blog/' },
  { collection: 'research', linkPrefix: '/engineering/research/' },
];

export async function GET(context: APIContext) {
  return renderFeed(context, sources, {
    title: 'Korab Cenaj — Engineering',
    description:
      'All public articles from the engineering knowledge base of Korab Cenaj — Platform Engineering, Kubernetes, GitOps, SRE, observability, cloud infrastructure, and research.',
  });
}
