import type { APIContext } from 'astro';
import { renderCollectionFeed } from '../../lib/rss';

/**
 * Open-source feed — announces new community contributions and repositories.
 *
 * Item links point to the external repository URLs via the `url` frontmatter
 * field, so this feed links out to GitHub rather than internal pages.
 */
export async function GET(context: APIContext) {
  return renderCollectionFeed(
    context,
    { collection: 'openSource', linkPrefix: '/engineering/open-source/', linkField: 'url' },
    {
      title: 'AETHEL Cloud Engineering — Open Source',
      description:
        'Open source contributions and community projects from Korab Cenaj — Cilium, Terraform, ArgoCD, Prometheus, Backstage, and Kubernetes tooling.',
    },
  );
}
