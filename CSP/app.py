"""
app.py — Flask application for the Skill Lift Platform.

Routes are organized into sections:
  • Auth      — register, login, logout, current-user check
  • Profile   — view/update profile, manage user skills
  • Assessment — fetch skill categories, submit assessment
  • Skill Gap — analyse gaps between user skills and job requirements
  • Recommendations — courses and jobs tailored to the user
  • Admin     — CRUD for skills, courses, jobs; analytics
"""

import os
from flask import Flask, request, jsonify, render_template, session
from flask_login import (
    LoginManager, login_user, logout_user,
    login_required, current_user,
)
from models import db, User, Skill, UserSkill, Job, JobSkill, Course

# ─── App factory ─────────────────────────────────────────────────────────────

app = Flask(__name__)
app.config["SECRET_KEY"] = os.environ.get("SECRET_KEY", "slp-dev-secret-key-change-in-prod")
app.config["SQLALCHEMY_DATABASE_URI"] = "sqlite:///slp.db"
app.config["SQLALCHEMY_TRACK_MODIFICATIONS"] = False

db.init_app(app)

login_manager = LoginManager()
login_manager.init_app(app)


@login_manager.user_loader
def load_user(user_id):
    return db.session.get(User, int(user_id))


@login_manager.unauthorized_handler
def unauthorized():
    return jsonify({"error": "Authentication required"}), 401


# ─── Serve SPA ───────────────────────────────────────────────────────────────

@app.route("/")
def index():
    return render_template("index.html")


# ═══════════════════════════════════════════════════════════════════════════════
# AUTH
# ═══════════════════════════════════════════════════════════════════════════════

@app.route("/api/register", methods=["POST"])
def register():
    """Create a new user account."""
    data = request.get_json()
    name = data.get("name", "").strip()
    email = data.get("email", "").strip().lower()
    password = data.get("password", "")

    if not name or not email or not password:
        return jsonify({"error": "Name, email and password are required"}), 400
    if len(password) < 6:
        return jsonify({"error": "Password must be at least 6 characters"}), 400
    if User.query.filter_by(email=email).first():
        return jsonify({"error": "Email already registered"}), 409

    user = User(name=name, email=email)
    user.set_password(password)
    db.session.add(user)
    db.session.commit()

    login_user(user)
    return jsonify({"message": "Registration successful", "user": user.to_dict()}), 201


@app.route("/api/login", methods=["POST"])
def login():
    """Authenticate and log in a user."""
    data = request.get_json()
    email = data.get("email", "").strip().lower()
    password = data.get("password", "")

    user = User.query.filter_by(email=email).first()
    if not user or not user.check_password(password):
        return jsonify({"error": "Invalid email or password"}), 401

    login_user(user)
    return jsonify({"message": "Login successful", "user": user.to_dict()})


@app.route("/api/logout", methods=["POST"])
@login_required
def logout():
    """Log out the current user."""
    logout_user()
    return jsonify({"message": "Logged out"})


@app.route("/api/me")
@login_required
def me():
    """Return current authenticated user data."""
    return jsonify({"user": current_user.to_dict()})


# ═══════════════════════════════════════════════════════════════════════════════
# PROFILE
# ═══════════════════════════════════════════════════════════════════════════════

@app.route("/api/profile", methods=["GET"])
@login_required
def get_profile():
    """Return full profile with skills."""
    user_data = current_user.to_dict()
    user_data["skills"] = [us.to_dict() for us in current_user.skills]
    return jsonify(user_data)


@app.route("/api/profile", methods=["PUT"])
@login_required
def update_profile():
    """Update profile details (name, education, career_interests)."""
    data = request.get_json()
    if "name" in data:
        current_user.name = data["name"].strip()
    if "education" in data:
        current_user.education = data["education"].strip()
    if "career_interests" in data:
        current_user.career_interests = data["career_interests"].strip()
    db.session.commit()
    return jsonify({"message": "Profile updated", "user": current_user.to_dict()})


@app.route("/api/profile/skills", methods=["GET"])
@login_required
def get_user_skills():
    """Return the current user's skills."""
    return jsonify([us.to_dict() for us in current_user.skills])


@app.route("/api/profile/skills", methods=["POST"])
@login_required
def add_user_skill():
    """Add or update a skill for the current user."""
    data = request.get_json()
    skill_id = data.get("skill_id")
    level = data.get("level", "beginner")

    if not skill_id:
        return jsonify({"error": "skill_id is required"}), 400
    if not Skill.query.get(skill_id):
        return jsonify({"error": "Skill not found"}), 404

    existing = UserSkill.query.filter_by(user_id=current_user.id, skill_id=skill_id).first()
    if existing:
        existing.level = level
    else:
        us = UserSkill(user_id=current_user.id, skill_id=skill_id, level=level)
        db.session.add(us)
    db.session.commit()
    return jsonify({"message": "Skill saved"})


@app.route("/api/profile/skills/<int:skill_id>", methods=["DELETE"])
@login_required
def delete_user_skill(skill_id):
    """Remove a skill from the current user."""
    us = UserSkill.query.filter_by(user_id=current_user.id, skill_id=skill_id).first()
    if us:
        db.session.delete(us)
        db.session.commit()
    return jsonify({"message": "Skill removed"})


# ═══════════════════════════════════════════════════════════════════════════════
# ASSESSMENT
# ═══════════════════════════════════════════════════════════════════════════════

@app.route("/api/assessment/skills")
@login_required
def assessment_skills():
    """Return all skills grouped by category for the assessment wizard."""
    skills = Skill.query.order_by(Skill.category, Skill.skill_name).all()
    grouped = {}
    for s in skills:
        grouped.setdefault(s.category, []).append(s.to_dict())

    # Also return user's current skills so the UI can pre-check them
    user_skills = {us.skill_id: us.level for us in current_user.skills}
    return jsonify({"categories": grouped, "user_skills": user_skills})


@app.route("/api/assessment/submit", methods=["POST"])
@login_required
def assessment_submit():
    """
    Submit assessment results.
    Expects: { "skills": [ {"skill_id": 1, "level": "intermediate"}, ... ] }
    Replaces all existing user skills with the submitted set.
    """
    data = request.get_json()
    submitted = data.get("skills", [])

    # Clear existing skills
    UserSkill.query.filter_by(user_id=current_user.id).delete()

    for item in submitted:
        sid = item.get("skill_id")
        level = item.get("level", "beginner")
        if sid and Skill.query.get(sid):
            db.session.add(UserSkill(user_id=current_user.id, skill_id=sid, level=level))

    db.session.commit()
    return jsonify({"message": "Assessment saved", "count": len(submitted)})


# ═══════════════════════════════════════════════════════════════════════════════
# SKILL GAP ANALYSIS
# ═══════════════════════════════════════════════════════════════════════════════

@app.route("/api/skill-gap")
@login_required
def skill_gap():
    """
    Compare the user's skills against every job.
    Returns a list of jobs with their required skills, matching skills,
    and missing skills.
    """
    user_skill_ids = current_user.skill_ids()
    jobs = Job.query.all()
    results = []

    for job in jobs:
        required = job.required_skill_ids()
        matching = user_skill_ids & required
        missing = required - user_skill_ids
        total = len(required) if required else 1
        match_pct = round((len(matching) / total) * 100)

        results.append({
            "job": job.to_dict(),
            "match_percentage": match_pct,
            "matching_skills": [
                Skill.query.get(sid).to_dict() for sid in matching
            ],
            "missing_skills": [
                Skill.query.get(sid).to_dict() for sid in missing
            ],
        })

    # Sort by best match first
    results.sort(key=lambda r: r["match_percentage"], reverse=True)
    return jsonify(results)


# ═══════════════════════════════════════════════════════════════════════════════
# RECOMMENDATIONS
# ═══════════════════════════════════════════════════════════════════════════════

@app.route("/api/recommendations/courses")
@login_required
def recommend_courses():
    """
    Recommend courses that address the user's skill gaps.
    Priority:
      1. Courses for missing skills (skills required by jobs but not in user profile)
      2. Courses to upgrade existing skills
    """
    user_skill_ids = current_user.skill_ids()
    user_skill_levels = {us.skill_id: us.level for us in current_user.skills}

    # Collect all missing skill IDs across all jobs
    all_missing = set()
    for job in Job.query.all():
        required = job.required_skill_ids()
        all_missing |= (required - user_skill_ids)

    # Courses for missing skills (top priority)
    gap_courses = Course.query.filter(Course.skill_id.in_(all_missing)).all() if all_missing else []

    # Courses for upgrading existing skills
    level_order = {"beginner": 0, "intermediate": 1, "advanced": 2}
    upgrade_courses = []
    for us in current_user.skills:
        user_lvl = level_order.get(us.level, 0)
        higher = Course.query.filter(Course.skill_id == us.skill_id).all()
        for c in higher:
            course_lvl = level_order.get(c.level, 0)
            if course_lvl > user_lvl:
                upgrade_courses.append(c)

    # Deduplicate and tag
    seen = set()
    result = []
    for c in gap_courses:
        if c.id not in seen:
            seen.add(c.id)
            d = c.to_dict()
            d["reason"] = "skill_gap"
            result.append(d)
    for c in upgrade_courses:
        if c.id not in seen:
            seen.add(c.id)
            d = c.to_dict()
            d["reason"] = "skill_upgrade"
            result.append(d)

    return jsonify(result)


@app.route("/api/recommendations/jobs")
@login_required
def recommend_jobs():
    """
    Recommend jobs sorted by skill match percentage.
    Formula: Match % = (Matching Skills / Total Required Skills) × 100
    """
    user_skill_ids = current_user.skill_ids()
    jobs = Job.query.all()
    results = []

    for job in jobs:
        required = job.required_skill_ids()
        if not required:
            continue
        matching = user_skill_ids & required
        missing = required - user_skill_ids
        match_pct = round((len(matching) / len(required)) * 100)

        results.append({
            "job": job.to_dict(include_skills=True),
            "match_percentage": match_pct,
            "matching_skills": [Skill.query.get(sid).to_dict() for sid in matching],
            "missing_skills": [Skill.query.get(sid).to_dict() for sid in missing],
        })

    results.sort(key=lambda r: r["match_percentage"], reverse=True)
    return jsonify(results)


# ═══════════════════════════════════════════════════════════════════════════════
# ADMIN
# ═══════════════════════════════════════════════════════════════════════════════

def admin_required(f):
    """Decorator to restrict routes to admin users."""
    from functools import wraps

    @wraps(f)
    @login_required
    def decorated(*args, **kwargs):
        if not current_user.is_admin:
            return jsonify({"error": "Admin access required"}), 403
        return f(*args, **kwargs)
    return decorated


# ─── Admin: Skills CRUD ─────────────────────────────────────────────────────

@app.route("/api/admin/skills", methods=["GET"])
@admin_required
def admin_get_skills():
    return jsonify([s.to_dict() for s in Skill.query.order_by(Skill.category, Skill.skill_name).all()])


@app.route("/api/admin/skills", methods=["POST"])
@admin_required
def admin_add_skill():
    data = request.get_json()
    name = data.get("skill_name", "").strip()
    category = data.get("category", "General").strip()
    if not name:
        return jsonify({"error": "skill_name required"}), 400
    if Skill.query.filter_by(skill_name=name).first():
        return jsonify({"error": "Skill already exists"}), 409
    s = Skill(skill_name=name, category=category)
    db.session.add(s)
    db.session.commit()
    return jsonify(s.to_dict()), 201


@app.route("/api/admin/skills/<int:sid>", methods=["PUT"])
@admin_required
def admin_update_skill(sid):
    s = Skill.query.get_or_404(sid)
    data = request.get_json()
    if "skill_name" in data:
        s.skill_name = data["skill_name"].strip()
    if "category" in data:
        s.category = data["category"].strip()
    db.session.commit()
    return jsonify(s.to_dict())


@app.route("/api/admin/skills/<int:sid>", methods=["DELETE"])
@admin_required
def admin_delete_skill(sid):
    s = Skill.query.get_or_404(sid)
    db.session.delete(s)
    db.session.commit()
    return jsonify({"message": "Skill deleted"})


# ─── Admin: Courses CRUD ────────────────────────────────────────────────────

@app.route("/api/admin/courses", methods=["GET"])
@admin_required
def admin_get_courses():
    return jsonify([c.to_dict() for c in Course.query.order_by(Course.course_name).all()])


@app.route("/api/admin/courses", methods=["POST"])
@admin_required
def admin_add_course():
    data = request.get_json()
    name = data.get("course_name", "").strip()
    skill_id = data.get("skill_id")
    if not name or not skill_id:
        return jsonify({"error": "course_name and skill_id required"}), 400
    c = Course(
        course_name=name,
        skill_id=skill_id,
        level=data.get("level", "beginner"),
        provider=data.get("provider", ""),
        url=data.get("url", ""),
        duration=data.get("duration", ""),
    )
    db.session.add(c)
    db.session.commit()
    return jsonify(c.to_dict()), 201


@app.route("/api/admin/courses/<int:cid>", methods=["PUT"])
@admin_required
def admin_update_course(cid):
    c = Course.query.get_or_404(cid)
    data = request.get_json()
    for field in ("course_name", "skill_id", "level", "provider", "url", "duration"):
        if field in data:
            setattr(c, field, data[field] if field == "skill_id" else data[field].strip() if isinstance(data[field], str) else data[field])
    db.session.commit()
    return jsonify(c.to_dict())


@app.route("/api/admin/courses/<int:cid>", methods=["DELETE"])
@admin_required
def admin_delete_course(cid):
    c = Course.query.get_or_404(cid)
    db.session.delete(c)
    db.session.commit()
    return jsonify({"message": "Course deleted"})


# ─── Admin: Jobs CRUD ───────────────────────────────────────────────────────

@app.route("/api/admin/jobs", methods=["GET"])
@admin_required
def admin_get_jobs():
    return jsonify([j.to_dict(include_skills=True) for j in Job.query.order_by(Job.job_title).all()])


@app.route("/api/admin/jobs", methods=["POST"])
@admin_required
def admin_add_job():
    data = request.get_json()
    title = data.get("job_title", "").strip()
    if not title:
        return jsonify({"error": "job_title required"}), 400
    j = Job(
        job_title=title,
        company=data.get("company", ""),
        description=data.get("description", ""),
        location=data.get("location", "Remote"),
    )
    db.session.add(j)
    db.session.flush()  # get j.id

    for sid in data.get("required_skill_ids", []):
        if Skill.query.get(sid):
            db.session.add(JobSkill(job_id=j.id, skill_id=sid))
    db.session.commit()
    return jsonify(j.to_dict(include_skills=True)), 201


@app.route("/api/admin/jobs/<int:jid>", methods=["PUT"])
@admin_required
def admin_update_job(jid):
    j = Job.query.get_or_404(jid)
    data = request.get_json()
    for field in ("job_title", "company", "description", "location"):
        if field in data:
            setattr(j, field, data[field].strip() if isinstance(data[field], str) else data[field])

    if "required_skill_ids" in data:
        # Replace skill associations
        JobSkill.query.filter_by(job_id=j.id).delete()
        for sid in data["required_skill_ids"]:
            if Skill.query.get(sid):
                db.session.add(JobSkill(job_id=j.id, skill_id=sid))
    db.session.commit()
    return jsonify(j.to_dict(include_skills=True))


@app.route("/api/admin/jobs/<int:jid>", methods=["DELETE"])
@admin_required
def admin_delete_job(jid):
    j = Job.query.get_or_404(jid)
    db.session.delete(j)
    db.session.commit()
    return jsonify({"message": "Job deleted"})


# ─── Admin: Analytics ────────────────────────────────────────────────────────

@app.route("/api/admin/analytics")
@admin_required
def admin_analytics():
    """Return platform-level analytics for the admin dashboard."""
    total_users = User.query.filter_by(is_admin=False).count()
    total_skills = Skill.query.count()
    total_jobs = Job.query.count()
    total_courses = Course.query.count()

    # Top skills (most popular among users)
    from sqlalchemy import func
    top_skills = (
        db.session.query(Skill.skill_name, func.count(UserSkill.id).label("cnt"))
        .join(UserSkill, UserSkill.skill_id == Skill.id)
        .group_by(Skill.skill_name)
        .order_by(func.count(UserSkill.id).desc())
        .limit(10)
        .all()
    )

    # Skill level distribution
    level_dist = (
        db.session.query(UserSkill.level, func.count(UserSkill.id))
        .group_by(UserSkill.level)
        .all()
    )

    return jsonify({
        "total_users": total_users,
        "total_skills": total_skills,
        "total_jobs": total_jobs,
        "total_courses": total_courses,
        "top_skills": [{"skill": s, "count": c} for s, c in top_skills],
        "level_distribution": {level: count for level, count in level_dist},
    })


# ═══════════════════════════════════════════════════════════════════════════════
# RUN
# ═══════════════════════════════════════════════════════════════════════════════

if __name__ == "__main__":
    with app.app_context():
        db.create_all()
    app.run(debug=True, port=5000)
