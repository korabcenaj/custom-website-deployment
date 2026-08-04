import { access, readFile } from "node:fs/promises";
import Ajv2020 from "ajv/dist/2020.js";
import addFormats from "ajv-formats";

const [schemaText, projectsText] = await Promise.all([
  readFile(new URL("../projects.schema.json", import.meta.url), "utf8"),
  readFile(new URL("../projects.json", import.meta.url), "utf8")
]);

const schema = JSON.parse(schemaText);
const projectData = JSON.parse(projectsText);
const ajv = new Ajv2020({ allErrors: true, strict: true });
addFormats(ajv);

const validate = ajv.compile(schema);
if (!validate(projectData)) {
  console.error("projects.json failed projects.schema.json validation:");
  for (const error of validate.errors ?? []) {
    console.error(`- ${error.instancePath || "/"} ${error.message ?? "is invalid"}`);
  }
  process.exit(1);
}

const slugs = projectData.projects.map((project) => project.slug);
const duplicateSlugs = slugs.filter((slug, index) => slugs.indexOf(slug) !== index);
if (duplicateSlugs.length > 0) {
  console.error(`Duplicate project slugs: ${[...new Set(duplicateSlugs)].join(", ")}`);
  process.exit(1);
}

const canonicalCategories = new Set([
  "Automation", "Go", "Infrastructure Tools", "Kubernetes", "Machine Learning", "Networking",
  "Platform", "Python", "Recovery", "Reliability", "Security"
]);
for (const project of projectData.projects) {
  const unknown = project.categories.filter((category) => !canonicalCategories.has(category));
  if (unknown.length) throw new Error(`Project ${project.slug} has unknown categories: ${unknown.join(", ")}`);
  for (const link of project.links ?? []) {
    if (new URL(link.href).protocol !== "https:") throw new Error(`Project ${project.slug} has a non-HTTPS link`);
  }
}

const publicData = JSON.stringify(projectData);
const privatePatterns = [
  /\b10(?:\.\d{1,3}){3}\b/,
  /\b192\.168(?:\.\d{1,3}){2}\b/,
  /\b172\.(?:1[6-9]|2\d|3[01])(?:\.\d{1,3}){2}\b/,
  /(?:\.local|\.lan|\.internal|cluster\.local)\b/i,
  /(?:^|["'\s])\/(?:home|Users)\//
];
if (privatePatterns.some((pattern) => pattern.test(publicData))) {
  throw new Error("projects.json contains a private address, internal domain, or local path");
}

const featuredProjects = projectData.projects.filter((project) => project.featured && project.status === "Validated");
if (featuredProjects.length === 0) throw new Error("No validated featured projects exist");
const incompleteFeatured = projectData.projects.filter((project) => project.featured && project.status !== "Validated");
if (incompleteFeatured.length) throw new Error("Featured projects must have Validated status");
const featuredFields = [
  "domain", "context", "language", "architecture", "architectureSteps", "mainCapability",
  "validationStatus", "recruiterResult", "capabilities", "validation", "decisions", "kubernetesConcepts",
  "operationalControls", "evidence", "limitations", "lessonsLearned", "nextImprovement", "caseStudy"
];
await Promise.all(featuredProjects.map(async (project) => {
  const missing = featuredFields.filter((field) => project[field] === undefined);
  if (missing.length) throw new Error(`Featured project ${project.slug} is missing: ${missing.join(", ")}`);
  if (!project.caseStudy) throw new Error(`Featured project ${project.slug} has no case study`);
  await access(new URL(`..${project.caseStudy}`, import.meta.url));
}));

const ociProject = projectData.projects.find((project) => project.slug === "oci-k3s-dr");
if (!ociProject) throw new Error("OCI disaster-recovery case study is missing");
const ociEvidenceFields = [
  "constraints", "foundation", "costGovernance", "backupWorkflow", "challenges",
  "currentResult", "remainingWork"
];
const missingOciEvidence = ociEvidenceFields.filter((field) => ociProject[field] === undefined);
if (missingOciEvidence.length) {
  throw new Error(`OCI case study is missing evidence fields: ${missingOciEvidence.join(", ")}`);
}

console.log(`projects.json: ${projectData.projects.length} project records and ${featuredProjects.length} featured case studies validated`);
