/**
 * auth.js — Login and registration form handlers.
 */

document.addEventListener("DOMContentLoaded", () => {
    const loginForm = document.getElementById("login-form");
    const registerForm = document.getElementById("register-form");
    const showRegisterLink = document.getElementById("show-register");
    const showLoginLink = document.getElementById("show-login");
    const loginSection = document.getElementById("login-form-section");
    const registerSection = document.getElementById("register-form-section");

    // ─── Toggle between login / register ────────────────────────────────
    showRegisterLink.addEventListener("click", (e) => {
        e.preventDefault();
        loginSection.classList.add("hidden");
        registerSection.classList.remove("hidden");
    });

    showLoginLink.addEventListener("click", (e) => {
        e.preventDefault();
        registerSection.classList.add("hidden");
        loginSection.classList.remove("hidden");
    });

    // ─── Login ──────────────────────────────────────────────────────────
    loginForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        const btn = document.getElementById("login-submit-btn");
        btn.disabled = true;

        const email = document.getElementById("login-email").value;
        const password = document.getElementById("login-password").value;

        try {
            const data = await api("/api/login", {
                method: "POST",
                body: JSON.stringify({ email, password }),
            });
            App.user = data.user;
            showToast("Welcome back, " + data.user.name + "!", "success");
            onLoginSuccess();
            loginForm.reset();
        } catch (err) {
            showToast(err.message, "error");
        } finally {
            btn.disabled = false;
        }
    });

    // ─── Register ───────────────────────────────────────────────────────
    registerForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        const btn = document.getElementById("register-submit-btn");
        btn.disabled = true;

        const name = document.getElementById("register-name").value;
        const email = document.getElementById("register-email").value;
        const password = document.getElementById("register-password").value;

        try {
            const data = await api("/api/register", {
                method: "POST",
                body: JSON.stringify({ name, email, password }),
            });
            App.user = data.user;
            showToast("Account created! Welcome, " + data.user.name + "!", "success");
            onLoginSuccess();
            registerForm.reset();
        } catch (err) {
            showToast(err.message, "error");
        } finally {
            btn.disabled = false;
        }
    });

    // ─── Password Strength Indicator ────────────────────────────────────
    const passwordInput = document.getElementById("register-password");
    const strengthBar = document.getElementById("strength-bar");

    passwordInput.addEventListener("input", () => {
        const val = passwordInput.value;
        let strength = 0;
        if (val.length >= 6) strength++;
        if (val.length >= 10) strength++;
        if (/[A-Z]/.test(val)) strength++;
        if (/[0-9]/.test(val)) strength++;
        if (/[^A-Za-z0-9]/.test(val)) strength++;

        const pct = Math.min((strength / 5) * 100, 100);
        const colors = ["#f43f5e", "#f59e0b", "#f59e0b", "#06b6d4", "#10b981"];
        strengthBar.style.width = pct + "%";
        strengthBar.style.background = colors[Math.min(strength, 4)] || colors[0];
    });
});
