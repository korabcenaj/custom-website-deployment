import type { APIContext } from 'astro';
import { renderFeed, type FeedSource } from '../../lib/rss';

/**
 * Engineering-only feed — articles, research and release notes.
 *
 * RFCs, ADRs, runbooks and incidents are engineering knowledge that now
 * originates ONLY from the AETHEL Knowledge Graph (see /engineering/kg/*), so
 * they are not part of the authored feed.
 */
const sources: FeedSource[] = [
  { collection: 'blog', linkPrefix: '/engineering/blog/' },
  { collection: 'research', linkPrefix: '/engineering/research/' },
  { collection: 'releases', linkPrefix: '/engineering/releases/' },
];

export async function GET(context: APIContext) {
  return renderFeed(context, sources, {
    title: 'AETHEL Cloud Engineering',
    description:
      'Engineering content from Korab Cenaj — articles, research and release notes covering Platform Engineering, Kubernetes, GitOps, SRE, observability, and cloud infrastructure. RFCs, ADRs and incidents are explored via the Knowledge Graph portal.',
  });
}
