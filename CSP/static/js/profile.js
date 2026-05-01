/**
 * profile.js — Profile management: edit personal details and view skills.
 */

async function loadProfile() {
    try {
        const data = await api("/api/profile");

        // Fill form fields
        document.getElementById("profile-name").value = data.name || "";
        document.getElementById("profile-email").value = data.email || "";
        document.getElementById("profile-education").value = data.education || "";
        document.getElementById("profile-interests").value = data.career_interests || "";

        // Render skills list
        const skillsList = document.getElementById("profile-skills-list");
        const skills = data.skills || [];

        if (skills.length === 0) {
            skillsList.innerHTML = `
                <div class="empty-state">
                    <i data-lucide="clipboard-list"></i>
                    <p>No skills added yet. Take the assessment!</p>
                </div>`;
        } else {
            skillsList.innerHTML = skills.map(s => `
                <div class="skill-item">
                    <div>
                        <span class="skill-name">${s.skill_name}</span>
                        <span style="font-size:0.78rem;color:var(--text-muted);margin-left:8px">${s.category}</span>
                    </div>
                    <div style="display:flex;align-items:center;gap:8px">
                        <span class="skill-level level-${s.level}">${s.level}</span>
                        <button class="btn-icon danger" onclick="removeSkill(${s.skill_id})" title="Remove skill">
                            <i data-lucide="trash-2"></i>
                        </button>
                    </div>
                </div>
            `).join("");
        }

        lucide.createIcons();

    } catch (err) {
        showToast("Failed to load profile: " + err.message, "error");
    }
}

// ─── Save profile changes ───────────────────────────────────────────────

document.addEventListener("DOMContentLoaded", () => {
    const profileForm = document.getElementById("profile-form");
    profileForm.addEventListener("submit", async (e) => {
        e.preventDefault();

        const payload = {
            name: document.getElementById("profile-name").value,
            education: document.getElementById("profile-education").value,
            career_interests: document.getElementById("profile-interests").value,
        };

        try {
            const data = await api("/api/profile", {
                method: "PUT",
                body: JSON.stringify(payload),
            });
            App.user = data.user;
            showToast("Profile updated!", "success");
        } catch (err) {
            showToast("Failed to update profile: " + err.message, "error");
        }
    });
});

// ─── Remove a skill ─────────────────────────────────────────────────────

async function removeSkill(skillId) {
    try {
        await api(`/api/profile/skills/${skillId}`, { method: "DELETE" });
        showToast("Skill removed", "info");
        loadProfile();
    } catch (err) {
        showToast("Failed to remove skill: " + err.message, "error");
    }
}
