"use strict";
const navToggle = document.getElementById("nav-toggle");
const siteMenu = document.getElementById("site-menu");
const projectGrid = document.getElementById("project-grid");
const projectFilter = document.getElementById("project-filter");
const projectResultCount = document.getElementById("project-result-count");
const projectCountMetrics = document.querySelectorAll("[data-project-count]");
const featuredGrid = document.getElementById("featured-case-studies");
let loadedProjects = [];
let activeProjectFilter = projectFilter?.dataset.defaultFilter ?? "featured";
const projectStatuses = new Set([
    "Validated",
    "Implemented",
    "Professional",
    "Historical",
    "In progress",
    "Planned"
]);
const publishedProjectStatuses = new Set([
    "Validated",
    "Implemented",
    "Professional",
    "Historical"
]);
const canonicalCategories = new Set([
    "Automation",
    "Go",
    "Infrastructure Tools",
    "Kubernetes",
    "Machine Learning",
    "Networking",
    "Platform",
    "Python",
    "Recovery",
    "Reliability",
    "Security"
]);
const canonicalDomains = new Set([
    "Reliability and operations",
    "Networking and service delivery",
    "Security",
    "Data protection and recovery",
    "Capacity and efficiency",
    "Machine learning infrastructure"
]);
function closeMenu() {
    if (!navToggle || !siteMenu)
        return;
    siteMenu.classList.remove("is-open");
    navToggle.setAttribute("aria-expanded", "false");
    // Return focus to the toggle button when menu closes
    navToggle.focus();
}
function trapFocus(container, event) {
    const focusable = Array.from(container.querySelectorAll('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'));
    if (focusable.length === 0)
        return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey) {
        if (document.activeElement === first) {
            event.preventDefault();
            last.focus();
        }
    }
    else {
        if (document.activeElement === last) {
            event.preventDefault();
            first.focus();
        }
    }
}
function initNavigation() {
    if (!navToggle || !siteMenu)
        return;
    navToggle.addEventListener("click", () => {
        const isOpen = siteMenu.classList.toggle("is-open");
        navToggle.setAttribute("aria-expanded", String(isOpen));
        if (isOpen) {
            // Move focus into the menu on open
            const firstLink = siteMenu.querySelector("a, button");
            firstLink?.focus();
        }
    });
    siteMenu.querySelectorAll("a").forEach((link) => link.addEventListener("click", closeMenu));
    document.addEventListener("keydown", (event) => {
        if (event.key === "Escape" && siteMenu.classList.contains("is-open")) {
            closeMenu();
        }
        if (event.key === "Tab" && siteMenu.classList.contains("is-open")) {
            trapFocus(siteMenu, event);
        }
    });
}
function initCvLinks() {
    document.querySelectorAll("[data-cv-link]").forEach((link) => {
        link.setAttribute("aria-label", "Download Korab Cenaj's resume as a PDF");
    });
}
function createTextElement(tagName, text, className) {
    const element = document.createElement(tagName);
    element.textContent = text;
    if (className)
        element.className = className;
    return element;
}
function appendDefinitionList(container, fields) {
    fields.forEach(([label, value]) => {
        if (!value)
            return;
        const group = document.createElement("div");
        group.append(createTextElement("dt", label));
        group.append(createTextElement("dd", value));
        container.append(group);
    });
}
function createEvidenceList(title, items, className) {
    const section = document.createElement("section");
    section.className = className;
    section.append(createTextElement("h4", title));
    const list = document.createElement("ul");
    list.className = "evidence-list";
    items.forEach((item) => list.append(createTextElement("li", item)));
    section.append(list);
    return section;
}
function createSafeAnchor(href, label, className) {
    if (!isSafeLink(href))
        return null;
    const anchor = document.createElement("a");
    anchor.href = href;
    anchor.textContent = label;
    if (className)
        anchor.className = className;
    const target = new URL(href, window.location.origin);
    if (target.origin !== window.location.origin) {
        anchor.target = "_blank";
        anchor.rel = "noopener noreferrer";
    }
    return anchor;
}
function isSafeLink(href) {
    try {
        const url = new URL(href, window.location.origin);
        return url.protocol === "https:" || (url.origin === window.location.origin && url.protocol === window.location.protocol);
    }
    catch {
        return false;
    }
}
function renderProject(project, index) {
    const card = document.createElement("article");
    card.className = `project-card${project.featured ? " is-featured" : ""}`;
    card.id = `project-${project.slug}`;
    card.tabIndex = -1;
    const cardHeader = document.createElement("div");
    cardHeader.className = "project-card-header";
    const identity = document.createElement("div");
    identity.append(createTextElement("span", project.type, "mini-label"));
    identity.append(createTextElement("h3", project.title));
    const badges = document.createElement("div");
    badges.className = "project-badges";
    badges.append(createTextElement("span", project.status, "status-badge"));
    if (project.language)
        badges.append(createTextElement("span", project.language, "language-badge"));
    if (project.featured)
        badges.append(createTextElement("span", "Featured project", "suite-badge"));
    if (project.context)
        badges.append(createTextElement("span", project.context, "context-badge"));
    cardHeader.append(identity, badges);
    card.append(cardHeader, createTextElement("p", project.summary, "project-summary"));
    const preview = document.createElement("dl");
    preview.className = "project-meta project-preview";
    appendDefinitionList(preview, [
        ["Outcome", project.outcome]
    ]);
    card.append(preview);
    const details = document.createElement("details");
    details.className = "project-details";
    const detailsSummary = document.createElement("summary");
    detailsSummary.textContent = "Engineering detail and validation";
    details.append(detailsSummary);
    const detailBody = document.createElement("div");
    detailBody.className = "project-details-body";
    const detailMeta = document.createElement("dl");
    detailMeta.className = "project-meta";
    appendDefinitionList(detailMeta, [
        ["Problem", project.problem],
        ["Solution", project.solution],
        ["Architecture", project.architecture],
        ["Scope", project.scope]
    ]);
    detailBody.append(detailMeta);
    if (project.capabilities?.length) {
        detailBody.append(createEvidenceList("Core capabilities", project.capabilities, "capability-block"));
    }
    if (project.validation?.length) {
        detailBody.append(createEvidenceList("Validation evidence", project.validation, "validation-block"));
    }
    details.append(detailBody);
    card.append(details);
    const tags = document.createElement("ul");
    tags.className = "tag-list";
    tags.setAttribute("aria-label", `Technologies used by ${project.title}`);
    project.tags.slice(0, 6).forEach((tag) => tags.append(createTextElement("li", tag)));
    card.append(tags);
    if (project.links?.length) {
        const links = document.createElement("div");
        links.className = "project-links";
        project.links.filter((link) => isSafeLink(link.href)).forEach((link) => {
            const anchor = document.createElement("a");
            anchor.href = link.href;
            anchor.textContent = link.label;
            anchor.target = "_blank";
            anchor.rel = "noopener noreferrer";
            anchor.setAttribute("aria-label", `${link.label} for ${project.title} (opens in a new tab)`);
            links.append(anchor);
        });
        if (links.childElementCount)
            card.append(links);
    }
    if (project.confidential) {
        const note = document.createElement("span");
        note.className = "confidential-note";
        note.textContent = "Internal migration · source not public";
        note.setAttribute("aria-label", `${project.title} is confidential internal work without a public repository`);
        card.append(note);
    }
    if (project.caseStudy) {
        const caseStudy = createSafeAnchor(`/projects/${project.slug}/`, `Read ${project.title} case study`, "case-study-link");
        if (caseStudy)
            card.append(caseStudy);
    }
    card.dataset.projectIndex = String(index);
    return card;
}
function matchesProjectFilter(project, filter) {
    if (filter === "all")
        return true;
    if (filter === "featured")
        return project.featured;
    if (filter === "professional")
        return project.status === "Professional";
    return project.categories.some((category) => category.toLowerCase() === filter.toLowerCase());
}
function createEmptyProjectState(filter) {
    const card = document.createElement("article");
    card.className = "project-card project-empty";
    card.append(createTextElement("span", "No matches", "mini-label"));
    card.append(createTextElement("h3", "No projects in this category"));
    card.append(createTextElement("p", `Choose another filter to view more project evidence than “${filter}”.`));
    return card;
}
function renderProjects(projects, filter = "all") {
    if (!projectGrid)
        return;
    const updateDOM = () => {
        const visibleProjects = projects.filter((project) => matchesProjectFilter(project, filter));
        const projectCards = projects.length === 0
            ? [createUnavailableProjectState()]
            : visibleProjects.length
                ? visibleProjects.map((project) => renderProject(project, projects.indexOf(project)))
                : [createEmptyProjectState(filter)];
        projectGrid.replaceChildren(...projectCards);
        if (projectResultCount) {
            projectResultCount.textContent = projects.length
                ? `${visibleProjects.length} of ${projects.length} published project records shown`
                : "Project data is temporarily unavailable.";
        }
    };
    // View Transitions API is not yet in lib.dom typings; narrow Document to the
    // optional method instead of escaping with `any`.
    const withViewTransitions = document;
    if (withViewTransitions.startViewTransition) {
        withViewTransitions.startViewTransition(() => updateDOM());
    }
    else {
        updateDOM();
    }
}
function createUnavailableProjectState() {
    const card = document.createElement("article");
    card.className = "project-card project-empty";
    card.setAttribute("role", "status");
    card.append(createTextElement("span", "Unavailable", "mini-label"));
    card.append(createTextElement("h3", "Project catalogue could not be loaded"));
    card.append(createTextElement("p", "Reload when online to view the validated project catalogue."));
    return card;
}
function setProjectFilter(filter) {
    activeProjectFilter = filter;
    if (projectFilter)
        projectFilter.value = filter;
    renderProjects(loadedProjects, activeProjectFilter);
}
function initProjectFilter() {
    projectFilter?.addEventListener("change", () => setProjectFilter(projectFilter.value));
}
function projectSlugFromHash(hash) {
    const match = /^#project-([a-z0-9]+(?:-[a-z0-9]+)*)$/.exec(hash);
    return match?.[1] ?? null;
}
function announceMissingProject() {
    if (projectResultCount)
        projectResultCount.textContent = "The requested project is unavailable.";
}
async function revealProjectFragment(hash, projectsReady, historyMode = "none") {
    const slug = projectSlugFromHash(hash);
    if (!slug)
        return false;
    await projectsReady;
    if (!loadedProjects.some((project) => project.slug === slug)) {
        announceMissingProject();
        return false;
    }
    let target = document.getElementById(`project-${slug}`);
    if (!target) {
        setProjectFilter("all");
        target = document.getElementById(`project-${slug}`);
    }
    if (!target) {
        announceMissingProject();
        return false;
    }
    if (historyMode === "push" && window.location.hash !== hash) {
        window.history.pushState(null, "", hash);
    }
    target.scrollIntoView({ behavior: "smooth", block: "start" });
    target.focus({ preventScroll: true });
    return true;
}
function initProjectFragmentNavigation(projectsReady) {
    document.addEventListener("click", (event) => {
        if (!(event.target instanceof Element))
            return;
        const link = event.target.closest('a[href^="#project-"]');
        if (!link || !projectSlugFromHash(link.hash))
            return;
        event.preventDefault();
        void revealProjectFragment(link.hash, projectsReady, "push");
    });
    window.addEventListener("hashchange", () => {
        void revealProjectFragment(window.location.hash, projectsReady);
    });
    if (projectSlugFromHash(window.location.hash)) {
        void revealProjectFragment(window.location.hash, projectsReady);
    }
}
function renderFeaturedCaseStudies(projects) {
    if (!featuredGrid)
        return;
    // The Astro homepage server-renders these cards; skip the redundant client
    // re-render so the first paint is never swapped out after load.
    if (featuredGrid.querySelector(".case-preview"))
        return;
    const priority = [
        "secure-always-on-git-platform",
        "k8s-infrastructure-analyzer",
        "oci-k3s-dr",
        "dual-gpu-ai-orchestrator",
        "high-throughput-data-stream-processor"
    ];
    const cards = projects
        .filter((project) => project.featured && project.caseStudy)
        .sort((left, right) => {
        const leftRank = priority.indexOf(left.slug);
        const rightRank = priority.indexOf(right.slug);
        return (leftRank < 0 ? Number.MAX_SAFE_INTEGER : leftRank) -
            (rightRank < 0 ? Number.MAX_SAFE_INTEGER : rightRank);
    })
        .slice(0, 4)
        .map((project, index) => {
        const card = document.createElement("article");
        card.className = "case-preview";
        card.append(createTextElement("span", String(index + 1).padStart(2, "0"), "case-index"));
        card.append(createTextElement("span", project.domain ?? project.type, "mini-label"));
        card.append(createTextElement("h3", project.title));
        card.append(createTextElement("p", project.summary, "case-preview-summary"));
        const result = document.createElement("p");
        result.className = "case-proof";
        result.append(createTextElement("strong", "Verified result"));
        result.append(document.createTextNode(project.recruiterResult ?? project.validationStatus ?? project.outcome));
        card.append(result);
        const evidence = document.createElement("ul");
        evidence.className = "evidence-bar case-tags";
        const cardTags = [];
        [project.language, ...project.tags].filter((item) => Boolean(item)).forEach((item) => {
            const normalized = item.toLowerCase();
            if (cardTags.some((existing) => existing.toLowerCase().includes(normalized) || normalized.includes(existing.toLowerCase())))
                return;
            if (cardTags.length < 3)
                cardTags.push(item);
        });
        cardTags.forEach((item) => {
            evidence.append(createTextElement("li", item));
        });
        card.append(evidence);
        const link = createSafeAnchor(`/projects/${project.slug}/`, "Read case study", "case-study-link");
        if (link)
            card.append(link);
        return card;
    });
    if (cards.length) {
        featuredGrid.replaceChildren(...cards);
    }
    else {
        const fallback = createTextElement("p", "Case studies are temporarily unavailable.", "loading-note");
        fallback.setAttribute("role", "status");
        featuredGrid.replaceChildren(fallback);
    }
}
function requiredString(value) {
    if (typeof value !== "string")
        return null;
    const normalized = value.trim();
    return normalized.length ? normalized : null;
}
function optionalString(value) {
    return requiredString(value) ?? undefined;
}
function normalizeStringArray(value) {
    if (!Array.isArray(value))
        return [];
    return [...new Set(value.map(requiredString).filter((item) => Boolean(item)))];
}
function normalizeCategories(value) {
    if (!Array.isArray(value) || value.length === 0)
        return null;
    const categories = normalizeStringArray(value);
    if (categories.length !== value.length || categories.some((category) => !canonicalCategories.has(category)))
        return null;
    return categories;
}
function normalizeLinks(value) {
    if (!Array.isArray(value))
        return [];
    return value.flatMap((candidate) => {
        if (!candidate || typeof candidate !== "object")
            return [];
        const link = candidate;
        const label = requiredString(link.label);
        const href = requiredString(link.href);
        if (!label || !href)
            return [];
        try {
            if (new URL(href).protocol !== "https:")
                return [];
        }
        catch {
            return [];
        }
        return [{ label, href }];
    });
}
function normalizeCaseStudy(value) {
    const path = optionalString(value);
    return path && /^\/projects\/[a-z0-9]+(?:-[a-z0-9]+)*\.html$/.test(path) ? path : undefined;
}
function normalizeProject(value) {
    if (!value || typeof value !== "object")
        return null;
    const candidate = value;
    const title = requiredString(candidate.title);
    const slug = requiredString(candidate.slug);
    const type = requiredString(candidate.type);
    const status = requiredString(candidate.status);
    const summary = requiredString(candidate.summary);
    const problem = requiredString(candidate.problem);
    const solution = requiredString(candidate.solution);
    const outcome = requiredString(candidate.outcome);
    const demonstrates = requiredString(candidate.demonstrates);
    const categories = normalizeCategories(candidate.categories);
    const tags = Array.isArray(candidate.tags) ? normalizeStringArray(candidate.tags) : null;
    if (!title ||
        !slug ||
        !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) ||
        typeof candidate.featured !== "boolean" ||
        !type ||
        !status ||
        !projectStatuses.has(status) ||
        !summary ||
        !problem ||
        !solution ||
        !outcome ||
        !demonstrates ||
        !categories ||
        !tags ||
        tags.length === 0)
        return null;
    const domain = optionalString(candidate.domain);
    if (domain && !canonicalDomains.has(domain))
        return null;
    return {
        title,
        slug,
        featured: candidate.featured,
        type,
        status: status,
        summary,
        problem,
        solution,
        outcome,
        demonstrates,
        categories,
        tags,
        domain,
        context: optionalString(candidate.context),
        language: optionalString(candidate.language),
        architecture: optionalString(candidate.architecture),
        architectureSteps: normalizeStringArray(candidate.architectureSteps),
        mainCapability: optionalString(candidate.mainCapability),
        validationStatus: optionalString(candidate.validationStatus),
        recruiterResult: optionalString(candidate.recruiterResult),
        capabilities: normalizeStringArray(candidate.capabilities),
        validation: normalizeStringArray(candidate.validation),
        kubernetesConcepts: normalizeStringArray(candidate.kubernetesConcepts),
        limitations: normalizeStringArray(candidate.limitations),
        nextImprovement: optionalString(candidate.nextImprovement),
        caseStudy: normalizeCaseStudy(candidate.caseStudy),
        scope: optionalString(candidate.scope),
        confidential: candidate.confidential === true,
        links: normalizeLinks(candidate.links)
    };
}
function normalizeProjectPayload(value) {
    if (!value || typeof value !== "object")
        return [];
    const candidates = value.projects;
    if (!Array.isArray(candidates) || candidates.length === 0)
        return [];
    const slugs = new Set();
    const projects = [];
    let skipped = 0;
    candidates.forEach((candidate) => {
        const project = normalizeProject(candidate);
        if (!project || slugs.has(project.slug)) {
            skipped += 1;
            return;
        }
        slugs.add(project.slug);
        projects.push(project);
    });
    if (skipped)
        console.warn(`Skipped ${skipped} invalid project record${skipped === 1 ? "" : "s"}.`);
    return projects;
}
function updateProjectMetrics(projects) {
    const completedCount = projects.filter((project) => publishedProjectStatuses.has(project.status)).length;
    projectCountMetrics.forEach((metric) => {
        metric.textContent = String(completedCount);
    });
}
async function initProjects() {
    try {
        const response = await fetch("/projects.json");
        if (!response.ok)
            throw new Error(`Project request failed: ${response.status}`);
        const data = await response.json();
        loadedProjects = normalizeProjectPayload(data).filter((project) => publishedProjectStatuses.has(project.status));
        if (loadedProjects.length === 0)
            throw new Error("No valid published projects");
    }
    catch {
        console.warn("Project data unavailable; showing an accessible fallback.");
        loadedProjects = [];
    }
    updateProjectMetrics(loadedProjects);
    // Astro pages server-render the default (featured) view; skip the redundant
    // initial client render so already-present cards are not swapped out.
    const hasSsrProjectCards = Boolean(projectGrid?.querySelector(".project-card-header"));
    if (!hasSsrProjectCards) {
        renderProjects(loadedProjects, activeProjectFilter);
    }
    renderFeaturedCaseStudies(loadedProjects);
}
function initSpecialtyFilters() {
    const container = document.getElementById("specialty-filter-bar");
    if (!container)
        return;
    const buttons = container.querySelectorAll(".specialty-btn");
    buttons.forEach((button) => {
        button.addEventListener("click", () => {
            const specialty = button.dataset.specialty || "all";
            buttons.forEach((b) => {
                const isActive = b === button;
                b.classList.toggle("is-active", isActive);
                b.setAttribute("aria-pressed", String(isActive));
            });
            applySpecialtyHighlight(specialty);
        });
    });
}
function applySpecialtyHighlight(specialty) {
    const capabilityCards = document.querySelectorAll("#capabilities .capability-grid article");
    const cardSpecialties = ["operations", "kubernetes", "cloud-dr", "security"];
    capabilityCards.forEach((card, idx) => {
        const matches = specialty === "all" || cardSpecialties[idx] === specialty;
        const isDimmed = !matches && specialty !== "all";
        card.classList.toggle("is-specialty-highlighted", matches && specialty !== "all");
        card.classList.toggle("is-specialty-dimmed", isDimmed);
        if (isDimmed) {
            card.setAttribute("aria-hidden", "true");
        }
        else {
            card.removeAttribute("aria-hidden");
        }
    });
    const featuredCards = document.querySelectorAll("#featured-case-studies .case-preview");
    featuredCards.forEach((card) => {
        if (specialty === "all") {
            card.classList.remove("is-specialty-highlighted", "is-specialty-dimmed");
            card.removeAttribute("aria-hidden");
            return;
        }
        const cardText = card.textContent?.toLowerCase() || "";
        const isMatch = ((specialty === "operations" && (cardText.includes("audit") || cardText.includes("reliability") || cardText.includes("git"))) ||
            (specialty === "kubernetes" && (cardText.includes("kubernetes") || cardText.includes("gpu") || cardText.includes("orchestrator"))) ||
            (specialty === "cloud-dr" && (cardText.includes("disaster recovery") || cardText.includes("oci") || cardText.includes("hybrid-cloud"))) ||
            (specialty === "security" && (cardText.includes("secure") || cardText.includes("git") || cardText.includes("audit") || cardText.includes("hardening"))));
        const isDimmed = !isMatch;
        card.classList.toggle("is-specialty-highlighted", isMatch);
        card.classList.toggle("is-specialty-dimmed", isDimmed);
        if (isDimmed) {
            card.setAttribute("aria-hidden", "true");
        }
        else {
            card.removeAttribute("aria-hidden");
        }
    });
    if (specialty !== "all") {
        const targetSection = document.getElementById("capabilities");
        targetSection?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
}
const SENTINEL_PERSONAS = {
    admin: {
        id: "admin",
        name: "Enterprise Admin",
        email: "admin@opsdesk.live",
        permissions: ["Read/Write Health", "Audit Logs", "Trigger Chaos", "Manage Keys"],
        accessBadge: "FULL RBAC ACCESS"
    },
    ops: {
        id: "ops",
        name: "Ops Lead",
        email: "ops@opsdesk.live",
        permissions: ["Read Health", "Trigger Chaos", "View Metrics"],
        accessBadge: "OPS CONTROLLER"
    },
    auditor: {
        id: "auditor",
        name: "Security Auditor",
        email: "auditor@opsdesk.live",
        permissions: ["Read-Only Audits", "Verify Backup Hashes"],
        accessBadge: "READ-ONLY AUDITOR"
    },
    user: {
        id: "user",
        name: "Standard User",
        email: "user@opsdesk.live",
        permissions: ["Execute Workloads"],
        accessBadge: "STANDARD RBAC"
    }
};
function initSentinelConsole() {
    const container = document.getElementById("sentinel-console");
    if (!container)
        return;
    const uptimeEl = container.querySelector("#sentinel-uptime");
    const latencyEl = container.querySelector("#sentinel-latency");
    const rpsEl = container.querySelector("#sentinel-rps");
    const backupEl = container.querySelector("#sentinel-backup");
    const badgeEl = container.querySelector("#sentinel-access-badge");
    const personaEmailEl = container.querySelector("#sentinel-persona-email");
    const logStreamEl = container.querySelector("#sentinel-log-stream");
    const personaBtns = container.querySelectorAll(".sentinel-persona-btn");
    const chaosBtns = container.querySelectorAll(".sentinel-chaos-btn");
    const verifyBackupBtn = container.querySelector("#sentinel-verify-backup-btn");
    let activePersona = SENTINEL_PERSONAS.admin;
    let isChaosActive = false;
    let p95LatencyMs = 28;
    let throughputRps = 88;
    let backupAgoMins = 4;
    const logs = [
        "[SYSTEM] OpsDesk Live Sentinel engine initialized.",
        "[AUTH] Authenticated as Enterprise Admin (admin@opsdesk.live). RBAC policy active.",
        "[BACKUP] Age client-side encrypted snapshot verified on OCI Object Storage. Checksum PASS.",
        "[SYNTHETIC] Synthetic load generator active at 88 req/sec."
    ];
    function addLog(msg) {
        const timestamp = new Date().toISOString().substring(11, 19);
        logs.unshift(`[${timestamp}] ${msg}`);
        if (logs.length > 15)
            logs.pop();
    }
    function render() {
        if (uptimeEl)
            uptimeEl.textContent = "99.98%";
        if (latencyEl)
            latencyEl.textContent = `${p95LatencyMs}ms`;
        if (rpsEl)
            rpsEl.textContent = `${throughputRps} rps`;
        if (backupEl)
            backupEl.textContent = `${backupAgoMins} mins ago`;
        if (badgeEl)
            badgeEl.textContent = activePersona.accessBadge;
        if (personaEmailEl)
            personaEmailEl.textContent = `${activePersona.name} (${activePersona.email})`;
        personaBtns.forEach((btn) => {
            const isSelected = btn.dataset.persona === activePersona.id;
            btn.classList.toggle("is-active", isSelected);
            btn.setAttribute("aria-pressed", String(isSelected));
        });
        chaosBtns.forEach((btn) => {
            btn.disabled = isChaosActive;
        });
        if (logStreamEl) {
            logStreamEl.innerHTML = logs
                .map((log) => {
                let colorClass = "sentinel-log-info";
                if (log.includes("[CHAOS") || log.includes("[ALERT"))
                    colorClass = "sentinel-log-warn";
                if (log.includes("[SELF-HEALING") || log.includes("[RECOVERY") || log.includes("[BACKUP PASSED"))
                    colorClass = "sentinel-log-success";
                if (log.includes("[SECURITY DENIED"))
                    colorClass = "sentinel-log-danger";
                return `<div class="${colorClass}">${log}</div>`;
            })
                .join("");
        }
    }
    personaBtns.forEach((btn) => {
        btn.addEventListener("click", () => {
            const personaId = btn.dataset.persona || "admin";
            activePersona = SENTINEL_PERSONAS[personaId] || SENTINEL_PERSONAS.admin;
            addLog(`[AUTH] Switched session persona to ${activePersona.name} (${activePersona.email}).`);
            render();
        });
    });
    chaosBtns.forEach((btn) => {
        btn.addEventListener("click", () => {
            if (isChaosActive)
                return;
            if (!activePersona.permissions.includes("Trigger Chaos")) {
                addLog(`[SECURITY DENIED] Persona '${activePersona.name}' lacks 'Trigger Chaos' permission.`);
                render();
                return;
            }
            const chaos = btn.dataset.chaos;
            isChaosActive = true;
            if (chaos === "failover") {
                p95LatencyMs = 185;
                throughputRps = 42;
                addLog("[CHAOS INJECTED] Primary PostgreSQL container SIGKILL.");
                addLog("[ALERT] Health probe failed. Promoting Redis read-replica...");
                render();
                setTimeout(() => {
                    p95LatencyMs = 32;
                    throughputRps = 94;
                    isChaosActive = false;
                    addLog("[SELF-HEALING] Redis read-replica promoted to Primary in 1.4s.");
                    addLog("[RECOVERY] 0 HTTP transactions dropped. Cluster healthy.");
                    render();
                }, 2200);
            }
            else if (chaos === "crash-worker") {
                addLog("[CHAOS INJECTED] Killed Celery background worker Quadlet.");
                addLog("[ALERT] Worker heartbeat lost. Queue depth rising...");
                render();
                setTimeout(() => {
                    isChaosActive = false;
                    addLog("[SYSTEMD QUADLET] Watchdog detected worker crash. Auto-restarted in 1.1s.");
                    addLog("[RECOVERY] Worker re-registered to queue. Pending jobs processed.");
                    render();
                }, 2000);
            }
        });
    });
    if (verifyBackupBtn) {
        verifyBackupBtn.addEventListener("click", () => {
            addLog("[BACKUP DRILL] Decrypting age client-side snapshot on OCI...");
            render();
            setTimeout(() => {
                backupAgoMins = 0;
                addLog("[BACKUP PASSED] Decrypted archive into clean container namespace. 48/48 checksums matched.");
                render();
            }, 1100);
        });
    }
    render();
}
function initServiceWorker() {
    if ("serviceWorker" in navigator && window.isSecureContext) {
        window.addEventListener("load", () => {
            navigator.serviceWorker.register("/sw.js").catch((error) => {
                console.warn("Service worker registration failed.", error);
            });
        });
    }
}
initNavigation();
initCvLinks();
initSpecialtyFilters();
initProjectFilter();
const projectsReady = initProjects();
initProjectFragmentNavigation(projectsReady);
initSentinelConsole();
initServiceWorker();
