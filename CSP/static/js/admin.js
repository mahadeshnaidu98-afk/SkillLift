/**
 * admin.js — Admin dashboard: CRUD for skills, courses, jobs; analytics.
 */

let adminSkillsCache = [];

async function loadAdmin() {
    if (!App.user?.is_admin) return;

    try {
        const [analytics, skills, courses, jobs] = await Promise.all([
            api("/api/admin/analytics"),
            api("/api/admin/skills"),
            api("/api/admin/courses"),
            api("/api/admin/jobs"),
        ]);

        adminSkillsCache = skills;

        // Stats
        document.getElementById("admin-stat-users").textContent = analytics.total_users;
        document.getElementById("admin-stat-skills").textContent = analytics.total_skills;
        document.getElementById("admin-stat-courses").textContent = analytics.total_courses;
        document.getElementById("admin-stat-jobs").textContent = analytics.total_jobs;

        renderAdminSkills(skills);
        renderAdminCourses(courses);
        renderAdminJobs(jobs);
        renderAnalytics(analytics);

        bindAdminTabs();
        bindAdminButtons();

    } catch (err) {
        showToast("Failed to load admin data: " + err.message, "error");
    }
}

// ═══════════════════════════════════════════════════════════════════════════
// TABS
// ═══════════════════════════════════════════════════════════════════════════

function bindAdminTabs() {
    document.querySelectorAll("#admin-tabs .tab").forEach(tab => {
        const newTab = tab.cloneNode(true);
        tab.parentNode.replaceChild(newTab, tab);

        newTab.addEventListener("click", () => {
            document.querySelectorAll("#admin-tabs .tab").forEach(t => t.classList.remove("active"));
            newTab.classList.add("active");

            const target = newTab.dataset.tab;
            document.querySelectorAll("#page-admin .tab-content").forEach(tc => {
                tc.classList.toggle("active", tc.id === target);
            });
        });
    });
}

// ═══════════════════════════════════════════════════════════════════════════
// SKILLS TABLE
// ═══════════════════════════════════════════════════════════════════════════

function renderAdminSkills(skills) {
    const tbody = document.querySelector("#admin-skills-table tbody");
    tbody.innerHTML = skills.map(s => `
        <tr>
            <td>${s.id}</td>
            <td>${s.skill_name}</td>
            <td>${s.category}</td>
            <td class="actions-cell">
                <button class="btn-icon" onclick="editSkill(${s.id}, '${escHtml(s.skill_name)}', '${escHtml(s.category)}')" title="Edit">
                    <i data-lucide="pencil"></i>
                </button>
                <button class="btn-icon danger" onclick="deleteSkill(${s.id})" title="Delete">
                    <i data-lucide="trash-2"></i>
                </button>
            </td>
        </tr>
    `).join("");
    lucide.createIcons({ nodes: [tbody] });
}

// ═══════════════════════════════════════════════════════════════════════════
// COURSES TABLE
// ═══════════════════════════════════════════════════════════════════════════

function renderAdminCourses(courses) {
    const tbody = document.querySelector("#admin-courses-table tbody");
    tbody.innerHTML = courses.map(c => `
        <tr>
            <td>${c.id}</td>
            <td>${c.course_name}</td>
            <td>${c.skill_name}</td>
            <td><span class="skill-level level-${c.level}">${c.level}</span></td>
            <td>${c.provider}</td>
            <td class="actions-cell">
                <button class="btn-icon" onclick="editCourse(${c.id})" title="Edit">
                    <i data-lucide="pencil"></i>
                </button>
                <button class="btn-icon danger" onclick="deleteCourse(${c.id})" title="Delete">
                    <i data-lucide="trash-2"></i>
                </button>
            </td>
        </tr>
    `).join("");
    lucide.createIcons({ nodes: [tbody] });
}

// ═══════════════════════════════════════════════════════════════════════════
// JOBS TABLE
// ═══════════════════════════════════════════════════════════════════════════

function renderAdminJobs(jobs) {
    const tbody = document.querySelector("#admin-jobs-table tbody");
    tbody.innerHTML = jobs.map(j => `
        <tr>
            <td>${j.id}</td>
            <td>${j.job_title}</td>
            <td>${j.company}</td>
            <td>${j.location}</td>
            <td>${(j.required_skills || []).map(s => `<span class="skill-tag">${s.skill_name}</span>`).join(" ")}</td>
            <td class="actions-cell">
                <button class="btn-icon" onclick="editJob(${j.id})" title="Edit">
                    <i data-lucide="pencil"></i>
                </button>
                <button class="btn-icon danger" onclick="deleteJob(${j.id})" title="Delete">
                    <i data-lucide="trash-2"></i>
                </button>
            </td>
        </tr>
    `).join("");
    lucide.createIcons({ nodes: [tbody] });
}

// ═══════════════════════════════════════════════════════════════════════════
// ANALYTICS
// ═══════════════════════════════════════════════════════════════════════════

function renderAnalytics(data) {
    // Top skills bar chart
    const topSkillsEl = document.getElementById("analytics-top-skills");
    const maxCount = data.top_skills.length ? Math.max(...data.top_skills.map(s => s.count)) : 1;

    if (data.top_skills.length === 0) {
        topSkillsEl.innerHTML = `<div class="empty-state"><p>No user skill data yet.</p></div>`;
    } else {
        topSkillsEl.innerHTML = data.top_skills.map(s => `
            <div class="bar-chart-item">
                <span class="bar-chart-label">${s.skill}</span>
                <div class="bar-chart-bar">
                    <div class="bar-chart-fill" style="width: ${(s.count / maxCount) * 100}%">${s.count}</div>
                </div>
            </div>
        `).join("");
    }

    // Level distribution
    const distEl = document.getElementById("analytics-level-dist");
    const levels = data.level_distribution || {};
    const totalLevels = Object.values(levels).reduce((a, b) => a + b, 0) || 1;

    if (Object.keys(levels).length === 0) {
        distEl.innerHTML = `<div class="empty-state"><p>No skill level data yet.</p></div>`;
    } else {
        distEl.innerHTML = ["beginner", "intermediate", "advanced"].map(level => {
            const count = levels[level] || 0;
            const pct = Math.round((count / totalLevels) * 100);
            return `
                <div class="dist-item dist-${level}">
                    <span class="dist-label">${level}</span>
                    <div class="dist-bar">
                        <div class="dist-fill" style="width: ${pct}%">${count} (${pct}%)</div>
                    </div>
                </div>`;
        }).join("");
    }
}

// ═══════════════════════════════════════════════════════════════════════════
// ADD / EDIT / DELETE — SKILLS
// ═══════════════════════════════════════════════════════════════════════════

function bindAdminButtons() {
    bindBtn("admin-add-skill-btn", () => {
        openModal("Add Skill", `
            <div class="form-group">
                <label for="modal-skill-name">Skill Name</label>
                <input type="text" id="modal-skill-name" placeholder="e.g., Python" required>
            </div>
            <div class="form-group">
                <label for="modal-skill-category">Category</label>
                <input type="text" id="modal-skill-category" placeholder="e.g., Programming" value="General">
            </div>
        `, async () => {
            const name = document.getElementById("modal-skill-name").value;
            const category = document.getElementById("modal-skill-category").value;
            try {
                await api("/api/admin/skills", { method: "POST", body: JSON.stringify({ skill_name: name, category }) });
                showToast("Skill added!", "success");
                loadAdmin();
            } catch (err) { showToast(err.message, "error"); }
        }, "Add Skill");
    });

    bindBtn("admin-add-course-btn", () => {
        const skillOpts = adminSkillsCache.map(s => `<option value="${s.id}">${s.skill_name}</option>`).join("");
        openModal("Add Course", `
            <div class="form-group">
                <label for="modal-course-name">Course Name</label>
                <input type="text" id="modal-course-name" required>
            </div>
            <div class="form-group">
                <label for="modal-course-skill">Skill</label>
                <select id="modal-course-skill">${skillOpts}</select>
            </div>
            <div class="form-group">
                <label for="modal-course-level">Level</label>
                <select id="modal-course-level">
                    <option value="beginner">Beginner</option>
                    <option value="intermediate">Intermediate</option>
                    <option value="advanced">Advanced</option>
                </select>
            </div>
            <div class="form-group">
                <label for="modal-course-provider">Provider</label>
                <input type="text" id="modal-course-provider" placeholder="e.g., Coursera">
            </div>
            <div class="form-group">
                <label for="modal-course-duration">Duration</label>
                <input type="text" id="modal-course-duration" placeholder="e.g., 6 weeks">
            </div>
        `, async () => {
            try {
                await api("/api/admin/courses", {
                    method: "POST",
                    body: JSON.stringify({
                        course_name: document.getElementById("modal-course-name").value,
                        skill_id: parseInt(document.getElementById("modal-course-skill").value),
                        level: document.getElementById("modal-course-level").value,
                        provider: document.getElementById("modal-course-provider").value,
                        duration: document.getElementById("modal-course-duration").value,
                    }),
                });
                showToast("Course added!", "success");
                loadAdmin();
            } catch (err) { showToast(err.message, "error"); }
        }, "Add Course");
    });

    bindBtn("admin-add-job-btn", () => {
        const skillChecks = adminSkillsCache.map(s =>
            `<label style="display:flex;align-items:center;gap:8px;margin-bottom:6px;cursor:pointer;">
                <input type="checkbox" value="${s.id}" class="modal-job-skill-check"> ${s.skill_name}
            </label>`
        ).join("");

        openModal("Add Job", `
            <div class="form-group">
                <label for="modal-job-title">Job Title</label>
                <input type="text" id="modal-job-title" required>
            </div>
            <div class="form-group">
                <label for="modal-job-company">Company</label>
                <input type="text" id="modal-job-company">
            </div>
            <div class="form-group">
                <label for="modal-job-location">Location</label>
                <input type="text" id="modal-job-location" value="Remote">
            </div>
            <div class="form-group">
                <label for="modal-job-desc">Description</label>
                <textarea id="modal-job-desc" rows="2"></textarea>
            </div>
            <div class="form-group">
                <label>Required Skills</label>
                <div style="max-height:160px;overflow-y:auto;padding:8px;background:var(--bg-input);border-radius:var(--radius-sm);">
                    ${skillChecks}
                </div>
            </div>
        `, async () => {
            const checkedSkills = Array.from(document.querySelectorAll(".modal-job-skill-check:checked")).map(cb => parseInt(cb.value));
            try {
                await api("/api/admin/jobs", {
                    method: "POST",
                    body: JSON.stringify({
                        job_title: document.getElementById("modal-job-title").value,
                        company: document.getElementById("modal-job-company").value,
                        location: document.getElementById("modal-job-location").value,
                        description: document.getElementById("modal-job-desc").value,
                        required_skill_ids: checkedSkills,
                    }),
                });
                showToast("Job added!", "success");
                loadAdmin();
            } catch (err) { showToast(err.message, "error"); }
        }, "Add Job");
    });
}

// ─── Edit/Delete Skills ─────────────────────────────────────────────────

function editSkill(id, name, category) {
    openModal("Edit Skill", `
        <div class="form-group">
            <label for="modal-skill-name">Skill Name</label>
            <input type="text" id="modal-skill-name" value="${escHtml(name)}">
        </div>
        <div class="form-group">
            <label for="modal-skill-category">Category</label>
            <input type="text" id="modal-skill-category" value="${escHtml(category)}">
        </div>
    `, async () => {
        try {
            await api(`/api/admin/skills/${id}`, {
                method: "PUT",
                body: JSON.stringify({
                    skill_name: document.getElementById("modal-skill-name").value,
                    category: document.getElementById("modal-skill-category").value,
                }),
            });
            showToast("Skill updated!", "success");
            loadAdmin();
        } catch (err) { showToast(err.message, "error"); }
    }, "Save");
}

async function deleteSkill(id) {
    if (!confirm("Delete this skill? This may affect users and jobs.")) return;
    try {
        await api(`/api/admin/skills/${id}`, { method: "DELETE" });
        showToast("Skill deleted", "info");
        loadAdmin();
    } catch (err) { showToast(err.message, "error"); }
}

// ─── Edit/Delete Courses ────────────────────────────────────────────────

async function editCourse(id) {
    try {
        const courses = await api("/api/admin/courses");
        const c = courses.find(x => x.id === id);
        if (!c) return;
        const skillOpts = adminSkillsCache.map(s =>
            `<option value="${s.id}" ${s.id === c.skill_id ? 'selected' : ''}>${s.skill_name}</option>`
        ).join("");

        openModal("Edit Course", `
            <div class="form-group">
                <label for="modal-course-name">Course Name</label>
                <input type="text" id="modal-course-name" value="${escHtml(c.course_name)}">
            </div>
            <div class="form-group">
                <label for="modal-course-skill">Skill</label>
                <select id="modal-course-skill">${skillOpts}</select>
            </div>
            <div class="form-group">
                <label for="modal-course-level">Level</label>
                <select id="modal-course-level">
                    <option value="beginner" ${c.level === 'beginner' ? 'selected' : ''}>Beginner</option>
                    <option value="intermediate" ${c.level === 'intermediate' ? 'selected' : ''}>Intermediate</option>
                    <option value="advanced" ${c.level === 'advanced' ? 'selected' : ''}>Advanced</option>
                </select>
            </div>
            <div class="form-group">
                <label for="modal-course-provider">Provider</label>
                <input type="text" id="modal-course-provider" value="${escHtml(c.provider)}">
            </div>
            <div class="form-group">
                <label for="modal-course-duration">Duration</label>
                <input type="text" id="modal-course-duration" value="${escHtml(c.duration)}">
            </div>
        `, async () => {
            try {
                await api(`/api/admin/courses/${id}`, {
                    method: "PUT",
                    body: JSON.stringify({
                        course_name: document.getElementById("modal-course-name").value,
                        skill_id: parseInt(document.getElementById("modal-course-skill").value),
                        level: document.getElementById("modal-course-level").value,
                        provider: document.getElementById("modal-course-provider").value,
                        duration: document.getElementById("modal-course-duration").value,
                    }),
                });
                showToast("Course updated!", "success");
                loadAdmin();
            } catch (err) { showToast(err.message, "error"); }
        }, "Save");
    } catch (err) { showToast(err.message, "error"); }
}

async function deleteCourse(id) {
    if (!confirm("Delete this course?")) return;
    try {
        await api(`/api/admin/courses/${id}`, { method: "DELETE" });
        showToast("Course deleted", "info");
        loadAdmin();
    } catch (err) { showToast(err.message, "error"); }
}

// ─── Edit/Delete Jobs ───────────────────────────────────────────────────

async function editJob(id) {
    try {
        const jobs = await api("/api/admin/jobs");
        const j = jobs.find(x => x.id === id);
        if (!j) return;
        const reqSkillIds = new Set((j.required_skills || []).map(s => s.skill_id));
        const skillChecks = adminSkillsCache.map(s =>
            `<label style="display:flex;align-items:center;gap:8px;margin-bottom:6px;cursor:pointer;">
                <input type="checkbox" value="${s.id}" class="modal-job-skill-check" ${reqSkillIds.has(s.id) ? 'checked' : ''}> ${s.skill_name}
            </label>`
        ).join("");

        openModal("Edit Job", `
            <div class="form-group">
                <label for="modal-job-title">Job Title</label>
                <input type="text" id="modal-job-title" value="${escHtml(j.job_title)}">
            </div>
            <div class="form-group">
                <label for="modal-job-company">Company</label>
                <input type="text" id="modal-job-company" value="${escHtml(j.company)}">
            </div>
            <div class="form-group">
                <label for="modal-job-location">Location</label>
                <input type="text" id="modal-job-location" value="${escHtml(j.location)}">
            </div>
            <div class="form-group">
                <label for="modal-job-desc">Description</label>
                <textarea id="modal-job-desc" rows="2">${escHtml(j.description)}</textarea>
            </div>
            <div class="form-group">
                <label>Required Skills</label>
                <div style="max-height:160px;overflow-y:auto;padding:8px;background:var(--bg-input);border-radius:var(--radius-sm);">
                    ${skillChecks}
                </div>
            </div>
        `, async () => {
            const checkedSkills = Array.from(document.querySelectorAll(".modal-job-skill-check:checked")).map(cb => parseInt(cb.value));
            try {
                await api(`/api/admin/jobs/${id}`, {
                    method: "PUT",
                    body: JSON.stringify({
                        job_title: document.getElementById("modal-job-title").value,
                        company: document.getElementById("modal-job-company").value,
                        location: document.getElementById("modal-job-location").value,
                        description: document.getElementById("modal-job-desc").value,
                        required_skill_ids: checkedSkills,
                    }),
                });
                showToast("Job updated!", "success");
                loadAdmin();
            } catch (err) { showToast(err.message, "error"); }
        }, "Save");
    } catch (err) { showToast(err.message, "error"); }
}

async function deleteJob(id) {
    if (!confirm("Delete this job listing?")) return;
    try {
        await api(`/api/admin/jobs/${id}`, { method: "DELETE" });
        showToast("Job deleted", "info");
        loadAdmin();
    } catch (err) { showToast(err.message, "error"); }
}

// ═══════════════════════════════════════════════════════════════════════════
// UTILS
// ═══════════════════════════════════════════════════════════════════════════

function escHtml(str) {
    const div = document.createElement("div");
    div.textContent = str || "";
    return div.innerHTML;
}

/**
 * Bind a click handler to a button, removing any previous handlers.
 */
function bindBtn(id, handler) {
    const btn = document.getElementById(id);
    if (!btn) return;
    const newBtn = btn.cloneNode(true);
    btn.parentNode.replaceChild(newBtn, btn);
    newBtn.addEventListener("click", handler);
    lucide.createIcons({ nodes: [newBtn] });
}
