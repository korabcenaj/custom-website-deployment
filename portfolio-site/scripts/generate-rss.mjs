import { readFile, readdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";

// The legacy flat /articles/* pages were migrated into the engineering blog, so
// the site-wide feeds are now sourced from the same single source of truth as
// the /engineering/rss.xml feed (src/pages/rss.xml.ts).
const root = resolve(new URL("..", import.meta.url).pathname);
const blogDir = resolve(root, "src/content/blog");
const targetRss = resolve(root, "rss.xml");
const targetAtom = resolve(root, "atom.xml");
const checkOnly = process.argv.includes("--check");

/** Minimal frontmatter parser (key: value lines between the leading --- fence). */
function parseFrontmatter(markdown, slug) {
  const match = markdown.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!match) throw new Error(`Post ${slug} has no frontmatter`);
  const fields = {};
  for (const line of match[1].split(/\r?\n/)) {
    const kv = line.match(/^([A-Za-z0-9_-]+)\s*:\s*(.*)$/);
    if (!kv) continue;
    const value = kv[2].trim();
    const quoted = value.match(/^"(.*)"$/s) || value.match(/^'(.*)'$/s);
    fields[kv[1]] = quoted ? quoted[1] : value;
  }
  return fields;
}

const files = (await readdir(blogDir)).filter((f) => f.endsWith(".mdx")).sort();
const articles = [];

for (const f of files) {
  const slug = f.slice(0, -4);
  const content = await readFile(resolve(blogDir, f), "utf8");
  const meta = parseFrontmatter(content, slug);
  if (!meta.title || !meta.date) throw new Error(`Post ${slug} is missing title or date`);
  articles.push({
    title: meta.title,
    description: meta.description || meta.title,
    date: new Date(meta.date),
    url: `https://korab.space/engineering/blog/${slug}/`,
  });
}

// Sort newest first
articles.sort((a, b) => b.date - a.date);

const siteUrl = "https://korab.space";
const siteTitle = "Korab Cenaj - Engineering Blog";
const siteDesc = "Technical writing on platform engineering, reliability, and operations.";
const buildDate = new Date().toUTCString();

// Generate RSS 2.0
const rssOutput = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
<channel>
  <title>${siteTitle}</title>
  <link>${siteUrl}/engineering/blog/</link>
  <description>${siteDesc}</description>
  <language>en-us</language>
  <lastBuildDate>${buildDate}</lastBuildDate>
  <atom:link href="${siteUrl}/rss.xml" rel="self" type="application/rss+xml"/>
${articles.map(article => `  <item>
    <title>${article.title}</title>
    <link>${article.url}</link>
    <guid>${article.url}</guid>
    <pubDate>${article.date.toUTCString()}</pubDate>
    <description><![CDATA[${article.description}]]></description>
  </item>`).join('\n')}
</channel>
</rss>
`;

// Generate Atom
const atomOutput = `<?xml version="1.0" encoding="UTF-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
  <title>${siteTitle}</title>
  <subtitle>${siteDesc}</subtitle>
  <link href="${siteUrl}/atom.xml" rel="self"/>
  <link href="${siteUrl}/engineering/blog/"/>
  <id>${siteUrl}/engineering/blog/</id>
  <updated>${articles.length > 0 ? articles[0].date.toISOString() : new Date().toISOString()}</updated>
${articles.map(article => `  <entry>
    <title>${article.title}</title>
    <link href="${article.url}"/>
    <id>${article.url}</id>
    <updated>${article.date.toISOString()}</updated>
    <summary><![CDATA[${article.description}]]></summary>
    <author><name>Korab Cenaj</name></author>
  </entry>`).join('\n')}
</feed>
`;

if (checkOnly) {
  try {
    await readFile(targetRss, "utf8");
    await readFile(targetAtom, "utf8");
  } catch (e) {
    console.error("Feeds missing; run npm run sitemap");
    process.exit(1);
  }
  console.log(`Feeds are valid for ${articles.length} blog post(s)`);
} else {
  await writeFile(targetRss, rssOutput);
  await writeFile(targetAtom, atomOutput);
  console.log(`generated rss.xml and atom.xml with ${articles.length} blog post(s)`);
}
