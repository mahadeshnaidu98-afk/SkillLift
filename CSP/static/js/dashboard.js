/**
 * dashboard.js — User dashboard: skill summary, gaps, top courses & jobs.
 */

async function loadDashboard() {
    const greeting = document.getElementById("dashboard-greeting");
    if (App.user) {
        const hour = new Date().getHours();
        const timeGreeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
        greeting.textContent = `${timeGreeting}, ${App.user.name}! 🚀`;
    }

    try {
        // Fetch all data in parallel
        const [profile, gapData, courses, jobs] = await Promise.all([
            api("/api/profile"),
            api("/api/skill-gap"),
            api("/api/recommendations/courses"),
            api("/api/recommendations/jobs"),
        ]);

        // ─── Stats ──────────────────────────────────────
        const userSkills = profile.skills || [];
        const allMissing = new Set();
        gapData.forEach(g => g.missing_skills.forEach(s => allMissing.add(s.id)));

        document.getElementById("stat-my-skills").textContent = userSkills.length;
        document.getElementById("stat-gaps").textContent = allMissing.size;
        document.getElementById("stat-courses").textContent = courses.length;
        document.getElementById("stat-jobs").textContent = jobs.length;

        // ─── Skills List ────────────────────────────────
        const skillsList = document.getElementById("dashboard-skills-list");
        if (userSkills.length === 0) {
            skillsList.innerHTML = `
                <div class="empty-state">
                    <i data-lucide="clipboard-list"></i>
                    <p>No skills yet. Take an assessment to get started!</p>
                </div>`;
        } else {
            const levelPct = { beginner: 33, intermediate: 66, advanced: 100 };
            skillsList.innerHTML = userSkills.map(s => `
                <div class="skill-progress-wrap">
                    <div class="skill-progress-info">
                        <div class="skill-name">${s.skill_name}</div>
                        <div class="skill-category">${s.category}</div>
                    </div>
                    <span class="skill-level level-${s.level}">${s.level}</span>
                    <div class="progress-bar-mini">
                        <div class="fill" style="width: ${levelPct[s.level] || 33}%"></div>
                    </div>
                </div>
            `).join("");
        }

        // ─── Skill Gaps ────────────────────────────────
        const gapsList = document.getElementById("dashboard-gaps-list");
        if (allMissing.size === 0 && userSkills.length > 0) {
            gapsList.innerHTML = `
                <div class="empty-state">
                    <i data-lucide="check-circle-2"></i>
                    <p>You have no skill gaps! 🎉</p>
                </div>`;
        } else if (allMissing.size > 0) {
            // Collect unique missing skill objects
            const missingMap = {};
            gapData.forEach(g => g.missing_skills.forEach(s => { missingMap[s.id] = s; }));
            const missingSkills = Object.values(missingMap).slice(0, 8);

            gapsList.innerHTML = missingSkills.map(s => `
                <div class="skill-item">
                    <span class="skill-name">${s.skill_name}</span>
                    <span class="skill-level" style="background: rgba(244,63,94,0.12); color: var(--accent-rose);">Missing</span>
                </div>
            `).join("") + (Object.keys(missingMap).length > 8
                ? `<p style="text-align:center;color:var(--text-muted);padding-top:8px;">+${Object.keys(missingMap).length - 8} more</p>`
                : "");
        } else {
            gapsList.innerHTML = `
                <div class="empty-state">
                    <i data-lucide="check-circle-2"></i>
                    <p>Complete an assessment to see your skill gaps.</p>
                </div>`;
        }

        // ─── Top Courses ───────────────────────────────
        const coursesList = document.getElementById("dashboard-courses-list");
        const topCourses = courses.slice(0, 3);
        if (topCourses.length === 0) {
            coursesList.innerHTML = `
                <div class="empty-state">
                    <i data-lucide="book-open"></i>
                    <p>Course recommendations will appear here.</p>
                </div>`;
        } else {
            coursesList.innerHTML = topCourses.map(c => `
                <div class="skill-item">
                    <div>
                        <div class="skill-name">${c.course_name}</div>
                        <div style="font-size:0.78rem;color:var(--text-muted)">${c.provider} · ${c.duration}</div>
                    </div>
                    <span class="skill-level level-${c.level}">${c.level}</span>
                </div>
            `).join("");
        }

        // ─── Top Jobs ──────────────────────────────────
        const jobsList = document.getElementById("dashboard-jobs-list");
        const topJobs = jobs.slice(0, 3);
        if (topJobs.length === 0) {
            jobsList.innerHTML = `
                <div class="empty-state">
                    <i data-lucide="briefcase"></i>
                    <p>Job matches will appear after your assessment.</p>
                </div>`;
        } else {
            jobsList.innerHTML = topJobs.map(j => {
                const matchClass = j.match_percentage >= 70 ? "match-high" : j.match_percentage >= 40 ? "match-medium" : "match-low";
                return `
                <div class="skill-item">
                    <div>
                        <div class="skill-name">${j.job.job_title}</div>
                        <div style="font-size:0.78rem;color:var(--text-muted)">${j.job.company} · ${j.job.location}</div>
                    </div>
                    <span class="match-badge ${matchClass}">${j.match_percentage}%</span>
                </div>`;
            }).join("");
        }

        // Re-render icons
        lucide.createIcons();

    } catch (err) {
        showToast("Failed to load dashboard: " + err.message, "error");
    }
}
