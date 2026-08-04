import fs from "node:fs/promises";
import path from "node:path";

function escapeHtml(str) {
  if (!str) return "";
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

async function generateCaseStudyShells() {
  const projectsData = JSON.parse(await fs.readFile("./projects.json", "utf8"));
  
  for (const project of projectsData.projects) {
    if (!project.caseStudy) continue;
    const filename = project.caseStudy.replace("/projects/", "");
    const filepath = path.join("./projects", filename);
    const prettyPath = `/projects/${project.slug}/`;
    
    // The pretty URL (/projects/{slug}/) is now the canonical case-study page.
    // These legacy flat shells are redirect stubs for backward compatibility
    // with existing links, the sitemap history, and search-engine crawl URLs.
    const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeHtml(project.title)} | Korab Cenaj</title>
  <link rel="canonical" href="https://korab.space${prettyPath}">
  <meta http-equiv="refresh" content="0; url=${prettyPath}">
  <meta name="robots" content="noindex,follow">
  <link rel="icon" href="/icon.svg" type="image/svg+xml">
</head>
<body data-pagefind-ignore>
  <p>This case study has moved to <a href="${prettyPath}">${escapeHtml(project.title)}</a>.</p>
</body>
</html>
`;
    await fs.writeFile(filepath, html);
  }
  console.log("Re-generated all case study shell files as redirect stubs.");
}

generateCaseStudyShells();
