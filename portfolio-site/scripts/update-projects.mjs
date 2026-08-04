import fs from "node:fs/promises";
import path from "node:path";

async function run() {
  const file = path.resolve("./projects.json");
  const data = JSON.parse(await fs.readFile(file, "utf8"));
  
  for (const project of data.projects) {
    if (!project.caseStudy) {
      project.caseStudy = `/projects/${project.slug}.html`;
    }
  }
  
  await fs.writeFile(file, JSON.stringify(data, null, 2) + "\n");
  console.log("Updated projects.json");
}
run();
