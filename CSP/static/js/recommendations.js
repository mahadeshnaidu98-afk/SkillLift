/**
 * recommendations.js — Course and job recommendation pages.
 */

let cachedCourses = [];
let cachedJobs = [];

async function loadRecommendations() {
    try {
        const [courses, jobs] = await Promise.all([
            api("/api/recommendations/courses"),
            api("/api/recommendations/jobs"),
        ]);
        cachedCourses = courses;
        cachedJobs = jobs;

        renderCourses(courses);
        renderJobs(jobs);
        bindRecTabs();
        bindCourseFilters();

    } catch (err) {
        showToast("Failed to load recommendations: " + err.message, "error");
    }
}

// ═══════════════════════════════════════════════════════════════════════════
// TABS
// ═══════════════════════════════════════════════════════════════════════════

function bindRecTabs() {
    document.querySelectorAll("#rec-tabs .tab").forEach(tab => {
        // Clone to remove old listeners
        const newTab = tab.cloneNode(true);
        tab.parentNode.replaceChild(newTab, tab);

        newTab.addEventListener("click", () => {
            document.querySelectorAll("#rec-tabs .tab").forEach(t => t.classList.remove("active"));
            newTab.classList.add("active");

            const target = newTab.dataset.tab;
            document.querySelectorAll("#page-recommendations .tab-content").forEach(tc => {
                tc.classList.toggle("active", tc.id === target);
            });
        });
    });
}

// ═══════════════════════════════════════════════════════════════════════════
// COURSE FILTERS
// ═══════════════════════════════════════════════════════════════════════════

function bindCourseFilters() {
    document.querySelectorAll("#course-filters .filter-btn").forEach(btn => {
        const newBtn = btn.cloneNode(true);
        btn.parentNode.replaceChild(newBtn, btn);

        newBtn.addEventListener("click", () => {
            document.querySelectorAll("#course-filters .filter-btn").forEach(b => b.classList.remove("active"));
            newBtn.classList.add("active");
            const filter = newBtn.dataset.filter;

            if (filter === "all") {
                renderCourses(cachedCourses);
            } else {
                renderCourses(cachedCourses.filter(c => c.reason === filter));
            }
        });
    });
}

// ═══════════════════════════════════════════════════════════════════════════
// RENDER COURSES
// ═══════════════════════════════════════════════════════════════════════════

function renderCourses(courses) {
    const list = document.getElementById("rec-courses-list");

    if (courses.length === 0) {
        list.innerHTML = `
            <div class="empty-state" style="grid-column:1/-1">
                <i data-lucide="book-open"></i>
                <p>No course recommendations yet. Take an assessment first!</p>
            </div>`;
        lucide.createIcons({ nodes: [list] });
        return;
    }

    list.innerHTML = courses.map((c, i) => `
        <div class="course-card" style="animation-delay: ${i * 0.05}s">
            <div class="course-card-header">
                <h3 class="course-card-title">${c.course_name}</h3>
                <span class="course-reason ${c.reason === 'skill_gap' ? 'reason-gap' : 'reason-upgrade'}">
                    ${c.reason === 'skill_gap' ? 'Skill Gap' : 'Upgrade'}
                </span>
            </div>
            <div class="course-card-meta">
                <span><i data-lucide="brain"></i> ${c.skill_name}</span>
                <span><i data-lucide="bar-chart-2"></i> ${capitalize(c.level)}</span>
                <span><i data-lucide="building-2"></i> ${c.provider}</span>
                <span><i data-lucide="clock"></i> ${c.duration}</span>
            </div>
            <div class="course-card-footer">
                <span class="skill-level level-${c.level}">${capitalize(c.level)}</span>
                <a href="${c.url}" target="_blank" rel="noopener noreferrer" class="btn btn-primary btn-sm">
                    <i data-lucide="external-link"></i> Learn Now
                </a>
            </div>
        </div>
    `).join("");

    lucide.createIcons({ nodes: [list] });
}

// ═══════════════════════════════════════════════════════════════════════════
// RENDER JOBS
// ═══════════════════════════════════════════════════════════════════════════

function renderJobs(jobs) {
    const list = document.getElementById("rec-jobs-list");

    if (jobs.length === 0) {
        list.innerHTML = `
            <div class="empty-state" style="grid-column:1/-1">
                <i data-lucide="briefcase"></i>
                <p>No job matches yet. Complete your assessment!</p>
            </div>`;
        lucide.createIcons({ nodes: [list] });
        return;
    }

    list.innerHTML = jobs.map((j, i) => {
        const matchClass = j.match_percentage >= 70 ? "match-high"
                         : j.match_percentage >= 40 ? "match-medium"
                         : "match-low";

        const matchingIds = new Set(j.matching_skills.map(s => s.id));

        const skillTags = (j.job.required_skills || []).map(rs => {
            const isMatched = matchingIds.has(rs.skill_id);
            return `<span class="skill-tag ${isMatched ? 'matched' : 'missing'}">${rs.skill_name}</span>`;
        }).join("");

        const applyUrl = j.job.apply_url || `https://www.linkedin.com/jobs/search/?keywords=${encodeURIComponent(j.job.job_title)}`;

        return `
        <div class="job-card" style="animation-delay: ${i * 0.05}s">
            <div class="job-card-header">
                <h3 class="job-card-title">${j.job.job_title}</h3>
                <span class="match-badge ${matchClass}">${j.match_percentage}% match</span>
            </div>
            <div class="job-card-company">${j.job.company}</div>
            <div class="job-card-location"><i data-lucide="map-pin"></i> ${j.job.location}</div>
            <p style="font-size:0.85rem;color:var(--text-secondary);margin-bottom:var(--space-sm)">${j.job.description}</p>
            <div class="job-card-skills">${skillTags}</div>
            <div class="job-card-footer">
                <a href="${applyUrl}" target="_blank" rel="noopener noreferrer" class="btn btn-primary btn-sm">
                    <i data-lucide="external-link"></i> Apply Now
                </a>
            </div>
        </div>`;
    }).join("");

    lucide.createIcons({ nodes: [list] });
}

// ═══════════════════════════════════════════════════════════════════════════
// UTILS
// ═══════════════════════════════════════════════════════════════════════════

function capitalize(str) {
    return str ? str.charAt(0).toUpperCase() + str.slice(1) : "";
}
