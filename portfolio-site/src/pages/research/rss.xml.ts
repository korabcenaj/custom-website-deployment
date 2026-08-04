import type { APIContext } from 'astro';
import { renderCollectionFeed } from '../../lib/rss';

/**
 * Research-only feed — whitespace for future collection feeds
 * (e.g. /open-source/rss.xml) which reuse the same shared builder.
 */
export async function GET(context: APIContext) {
  return renderCollectionFeed(
    context,
    { collection: 'research', linkPrefix: '/engineering/research/' },
    {
      title: 'AETHEL Cloud Research',
      description:
        'Research papers, benchmarks, whitepapers, and technical analysis from the AETHEL Cloud platform by Korab Cenaj.',
    },
  );
}
