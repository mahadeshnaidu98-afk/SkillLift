/**
 * app.js — Core utilities, API helpers, router, and global state
 *          for the Skill Lift Platform SPA.
 */

// ═══════════════════════════════════════════════════════════════════════════
// GLOBAL STATE
// ═══════════════════════════════════════════════════════════════════════════
const App = {
    user: null,
    currentPage: null,
};

// ═══════════════════════════════════════════════════════════════════════════
// API HELPER
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Fetch wrapper that handles JSON and error responses.
 * @param {string} url  - API endpoint (e.g., "/api/login")
 * @param {object} opts - fetch options (method, body, etc.)
 * @returns {Promise<object>}
 */
async function api(url, opts = {}) {
    const headers = { "Content-Type": "application/json", ...opts.headers };
    const res = await fetch(url, { ...opts, headers });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
        throw new Error(data.error || `Request failed (${res.status})`);
    }
    return data;
}

// ═══════════════════════════════════════════════════════════════════════════
// TOAST NOTIFICATIONS
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Display a toast notification.
 * @param {string} message
 * @param {"success"|"error"|"info"} type
 * @param {number} duration — ms before auto-dismiss
 */
function showToast(message, type = "info", duration = 3500) {
    const container = document.getElementById("toast-container");
    const icons = {
        success: "check-circle",
        error: "alert-circle",
        info: "info",
    };
    const toast = document.createElement("div");
    toast.className = `toast toast-${type}`;
    toast.innerHTML = `<i data-lucide="${icons[type]}"></i><span>${message}</span>`;
    container.appendChild(toast);
    lucide.createIcons({ nodes: [toast] });

    setTimeout(() => {
        toast.style.animation = "toastOut 0.3s ease forwards";
        setTimeout(() => toast.remove(), 300);
    }, duration);
}

// ═══════════════════════════════════════════════════════════════════════════
// MODAL HELPER
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Open a modal with given title, body HTML, and a confirm callback.
 */
function openModal(title, bodyHTML, onConfirm, confirmText = "Confirm") {
    const overlay = document.getElementById("modal-overlay");
    document.getElementById("modal-title").textContent = title;
    document.getElementById("modal-body").innerHTML = bodyHTML;
    document.getElementById("modal-confirm").textContent = confirmText;

    overlay.classList.remove("hidden");
    lucide.createIcons({ nodes: [document.getElementById("modal-body")] });

    // Re-bind confirm
    const confirmBtn = document.getElementById("modal-confirm");
    const newBtn = confirmBtn.cloneNode(true);
    confirmBtn.parentNode.replaceChild(newBtn, confirmBtn);
    newBtn.addEventListener("click", () => {
        onConfirm();
        closeModal();
    });
}

function closeModal() {
    document.getElementById("modal-overlay").classList.add("hidden");
}

// ═══════════════════════════════════════════════════════════════════════════
// ROUTER
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Route definitions. Loaders are specified as string names and resolved
 * at runtime via window[name] so that the functions (defined in other
 * script files loaded after app.js) don't need to exist at parse time.
 */
var routes = {
    dashboard:       { page: "page-dashboard",       loader: "loadDashboard",       requiresAuth: true },
    assessment:      { page: "page-assessment",      loader: "loadAssessment",      requiresAuth: true },
    recommendations: { page: "page-recommendations", loader: "loadRecommendations", requiresAuth: true },
    profile:         { page: "page-profile",         loader: "loadProfile",         requiresAuth: true },
    admin:           { page: "page-admin",           loader: "loadAdmin",           requiresAuth: true, requiresAdmin: true },
};

/**
 * Navigate to a page by route name.
 */
function navigateTo(routeName) {
    const route = routes[routeName];
    if (!route) return navigateTo("dashboard");

    if (route.requiresAuth && !App.user) {
        showPage("page-auth");
        return;
    }
    if (route.requiresAdmin && !App.user?.is_admin) {
        showToast("Admin access required", "error");
        return navigateTo("dashboard");
    }

    showPage(route.page);
    App.currentPage = routeName;

    // Update active nav link
    document.querySelectorAll(".nav-link").forEach(link => {
        link.classList.toggle("active", link.dataset.page === routeName);
    });

    // Load page data — resolve loader function by name at runtime
    if (route.loader && typeof window[route.loader] === "function") {
        window[route.loader]();
    }
}

/**
 * Show a single page section, hide all others.
 */
function showPage(pageId) {
    document.querySelectorAll(".page").forEach(p => {
        p.classList.toggle("hidden", p.id !== pageId);
        if (p.id === pageId) p.classList.add("active");
        else p.classList.remove("active");
    });
}

/**
 * Parse hash and navigate.
 */
function handleRoute() {
    const hash = window.location.hash.replace("#/", "").split("?")[0] || "dashboard";
    if (App.user) {
        navigateTo(hash);
    } else {
        showPage("page-auth");
    }
}

// ═══════════════════════════════════════════════════════════════════════════
// AUTH STATE
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Check if the user has an active session.
 */
async function checkAuth() {
    try {
        const data = await api("/api/me");
        App.user = data.user;
        onLoginSuccess();
    } catch {
        App.user = null;
        showPage("page-auth");
    }
}

/**
 * Called after successful login/register.
 */
function onLoginSuccess() {
    document.getElementById("main-nav").classList.remove("hidden");

    // Show/hide admin nav
    const adminNav = document.getElementById("admin-nav-item");
    if (App.user?.is_admin) adminNav.classList.remove("hidden");
    else adminNav.classList.add("hidden");

    handleRoute();
}

/**
 * Logout handler.
 */
async function handleLogout() {
    try {
        await api("/api/logout", { method: "POST" });
    } catch { /* ignore */ }
    App.user = null;
    document.getElementById("main-nav").classList.add("hidden");
    showPage("page-auth");
    showToast("Logged out", "info");
}

// ═══════════════════════════════════════════════════════════════════════════
// INIT
// ═══════════════════════════════════════════════════════════════════════════

document.addEventListener("DOMContentLoaded", () => {
    // Initialize Lucide icons
    lucide.createIcons();

    // Route handler
    window.addEventListener("hashchange", handleRoute);

    // Modal close handlers
    document.getElementById("modal-close").addEventListener("click", closeModal);
    document.getElementById("modal-cancel").addEventListener("click", closeModal);
    document.getElementById("modal-overlay").addEventListener("click", (e) => {
        if (e.target.id === "modal-overlay") closeModal();
    });

    // Mobile nav toggle
    document.getElementById("nav-toggle").addEventListener("click", () => {
        document.getElementById("nav-links").classList.toggle("open");
    });

    // Close mobile nav on link click
    document.querySelectorAll(".nav-link").forEach(link => {
        link.addEventListener("click", () => {
            document.getElementById("nav-links").classList.remove("open");
        });
    });

    // Logout
    document.getElementById("logout-btn").addEventListener("click", (e) => {
        e.preventDefault();
        handleLogout();
    });

    // Check if user is already logged in
    checkAuth();
});
