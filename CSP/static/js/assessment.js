/**
 * assessment.js — Skill assessment wizard: select skills, set levels, submit.
 */

// Track selected skills: { skill_id: level }
let assessmentSelection = {};

async function loadAssessment() {
    const container = document.getElementById("assessment-categories");
    container.innerHTML = '<div class="spinner"></div>';

    try {
        const data = await api("/api/assessment/skills");
        const categories = data.categories;     // { "Programming": [...], ... }
        const userSkills = data.user_skills;     // { skill_id: level }

        // Pre-populate with existing user skills
        assessmentSelection = {};
        for (const [sid, level] of Object.entries(userSkills)) {
            assessmentSelection[parseInt(sid)] = level;
        }

        renderAssessment(categories);
        updateAssessmentProgress();

    } catch (err) {
        container.innerHTML = `<div class="empty-state"><p>Failed to load skills: ${err.message}</p></div>`;
        showToast("Failed to load assessment", "error");
    }
}

function renderAssessment(categories) {
    const container = document.getElementById("assessment-categories");
    container.innerHTML = "";

    for (const [catName, skills] of Object.entries(categories)) {
        const group = document.createElement("div");
        group.className = "category-group";
        group.dataset.category = catName;

        group.innerHTML = `
            <h3 class="category-title">${catName}</h3>
            <div class="skills-grid">
                ${skills.map(s => {
                    const selected = assessmentSelection[s.id] !== undefined;
                    const level = assessmentSelection[s.id] || "beginner";
                    return `
                    <div class="skill-select-card ${selected ? 'selected' : ''}" data-skill-id="${s.id}">
                        <div class="skill-checkbox">
                            <i data-lucide="check"></i>
                        </div>
                        <div class="skill-select-info">
                            <div class="skill-select-name">${s.skill_name}</div>
                        </div>
                        <select class="skill-level-select" data-skill-id="${s.id}" ${!selected ? 'style="opacity:0.3"' : ''}>
                            <option value="beginner" ${level === 'beginner' ? 'selected' : ''}>Beginner</option>
                            <option value="intermediate" ${level === 'intermediate' ? 'selected' : ''}>Intermediate</option>
                            <option value="advanced" ${level === 'advanced' ? 'selected' : ''}>Advanced</option>
                        </select>
                    </div>`;
                }).join("")}
            </div>
        `;
        container.appendChild(group);
    }

    lucide.createIcons({ nodes: [container] });
    bindAssessmentEvents();
}

function bindAssessmentEvents() {
    // Toggle skill selection
    document.querySelectorAll(".skill-select-card").forEach(card => {
        card.addEventListener("click", (e) => {
            // Don't toggle when clicking the level select
            if (e.target.closest(".skill-level-select")) return;

            const sid = parseInt(card.dataset.skillId);
            if (assessmentSelection[sid] !== undefined) {
                delete assessmentSelection[sid];
                card.classList.remove("selected");
                card.querySelector(".skill-level-select").style.opacity = "0.3";
            } else {
                const level = card.querySelector(".skill-level-select").value;
                assessmentSelection[sid] = level;
                card.classList.add("selected");
                card.querySelector(".skill-level-select").style.opacity = "1";
            }
            updateAssessmentProgress();
        });
    });

    // Level change
    document.querySelectorAll(".skill-level-select").forEach(sel => {
        sel.addEventListener("change", () => {
            const sid = parseInt(sel.dataset.skillId);
            if (assessmentSelection[sid] !== undefined) {
                assessmentSelection[sid] = sel.value;
            }
        });
    });

    // Search
    const searchInput = document.getElementById("assessment-search");
    searchInput.value = "";
    searchInput.addEventListener("input", () => {
        const q = searchInput.value.toLowerCase();
        document.querySelectorAll(".skill-select-card").forEach(card => {
            const name = card.querySelector(".skill-select-name").textContent.toLowerCase();
            card.style.display = name.includes(q) ? "" : "none";
        });
        // Hide empty categories
        document.querySelectorAll(".category-group").forEach(grp => {
            const visible = grp.querySelectorAll('.skill-select-card[style=""], .skill-select-card:not([style])');
            // Check if any cards are visible
            const hasVisible = Array.from(grp.querySelectorAll(".skill-select-card")).some(c => c.style.display !== "none");
            grp.style.display = hasVisible ? "" : "none";
        });
    });

    // Submit
    const submitBtn = document.getElementById("assessment-submit-btn");
    // Clone to remove old listeners
    const newBtn = submitBtn.cloneNode(true);
    submitBtn.parentNode.replaceChild(newBtn, submitBtn);
    newBtn.addEventListener("click", submitAssessment);
}

function updateAssessmentProgress() {
    const count = Object.keys(assessmentSelection).length;
    document.getElementById("assessment-progress-text").textContent = `${count} skill${count !== 1 ? 's' : ''} selected`;
    // Assume 20 total skills for the progress bar
    const pct = Math.min((count / 20) * 100, 100);
    document.getElementById("assessment-progress-fill").style.width = pct + "%";
}

async function submitAssessment() {
    const skills = Object.entries(assessmentSelection).map(([sid, level]) => ({
        skill_id: parseInt(sid),
        level,
    }));

    if (skills.length === 0) {
        showToast("Please select at least one skill", "error");
        return;
    }

    try {
        await api("/api/assessment/submit", {
            method: "POST",
            body: JSON.stringify({ skills }),
        });
        showToast(`Assessment saved! ${skills.length} skill(s) recorded.`, "success");
        window.location.hash = "#/dashboard";
    } catch (err) {
        showToast("Failed to save: " + err.message, "error");
    }
}
