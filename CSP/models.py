"""
models.py — SQLAlchemy database models for the Skill Lift Platform.

Tables:
  - User: registered users (including admins)
  - Skill: master list of skills
  - UserSkill: many-to-many between users and skills, with proficiency level
  - Job: job listings with metadata
  - JobSkill: many-to-many between jobs and required skills
  - Course: learning courses linked to a skill and difficulty level
"""

from datetime import datetime, timezone
from flask_sqlalchemy import SQLAlchemy
from flask_login import UserMixin
from werkzeug.security import generate_password_hash, check_password_hash

db = SQLAlchemy()


# ─── User ────────────────────────────────────────────────────────────────────

class User(UserMixin, db.Model):
    """Registered platform user."""
    __tablename__ = "users"

    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(120), nullable=False)
    email = db.Column(db.String(120), unique=True, nullable=False)
    password_hash = db.Column(db.String(256), nullable=False)
    education = db.Column(db.String(256), default="")
    career_interests = db.Column(db.String(256), default="")
    is_admin = db.Column(db.Boolean, default=False)
    created_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))

    # Relationships
    skills = db.relationship("UserSkill", back_populates="user", cascade="all, delete-orphan")

    def set_password(self, password):
        self.password_hash = generate_password_hash(password)

    def check_password(self, password):
        return check_password_hash(self.password_hash, password)

    def skill_ids(self):
        """Return set of skill IDs this user has."""
        return {us.skill_id for us in self.skills}

    def to_dict(self):
        return {
            "id": self.id,
            "name": self.name,
            "email": self.email,
            "education": self.education,
            "career_interests": self.career_interests,
            "is_admin": self.is_admin,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }


# ─── Skill ───────────────────────────────────────────────────────────────────

class Skill(db.Model):
    """Master skill record."""
    __tablename__ = "skills"

    id = db.Column(db.Integer, primary_key=True)
    skill_name = db.Column(db.String(120), unique=True, nullable=False)
    category = db.Column(db.String(80), default="General")

    # Relationships
    user_skills = db.relationship("UserSkill", back_populates="skill")
    job_skills = db.relationship("JobSkill", back_populates="skill")
    courses = db.relationship("Course", back_populates="skill")

    def to_dict(self):
        return {
            "id": self.id,
            "skill_name": self.skill_name,
            "category": self.category,
        }


# ─── UserSkill (junction) ───────────────────────────────────────────────────

class UserSkill(db.Model):
    """Links a user to a skill with a proficiency level."""
    __tablename__ = "user_skills"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)
    skill_id = db.Column(db.Integer, db.ForeignKey("skills.id"), nullable=False)
    level = db.Column(db.String(20), default="beginner")  # beginner / intermediate / advanced

    # Relationships
    user = db.relationship("User", back_populates="skills")
    skill = db.relationship("Skill", back_populates="user_skills")

    # Unique constraint: one entry per user-skill pair
    __table_args__ = (db.UniqueConstraint("user_id", "skill_id", name="uq_user_skill"),)

    def to_dict(self):
        return {
            "id": self.id,
            "user_id": self.user_id,
            "skill_id": self.skill_id,
            "skill_name": self.skill.skill_name if self.skill else None,
            "category": self.skill.category if self.skill else None,
            "level": self.level,
        }


# ─── Job ─────────────────────────────────────────────────────────────────────

class Job(db.Model):
    """Job listing."""
    __tablename__ = "jobs"

    id = db.Column(db.Integer, primary_key=True)
    job_title = db.Column(db.String(200), nullable=False)
    company = db.Column(db.String(200), default="")
    description = db.Column(db.Text, default="")
    location = db.Column(db.String(120), default="Remote")
    apply_url = db.Column(db.String(500), default="")

    # Relationships
    required_skills = db.relationship("JobSkill", back_populates="job", cascade="all, delete-orphan")

    def required_skill_ids(self):
        """Return set of required skill IDs for this job."""
        return {js.skill_id for js in self.required_skills}

    def to_dict(self, include_skills=False):
        data = {
            "id": self.id,
            "job_title": self.job_title,
            "company": self.company,
            "description": self.description,
            "location": self.location,
            "apply_url": self.apply_url,
        }
        if include_skills:
            data["required_skills"] = [
                {"skill_id": js.skill_id, "skill_name": js.skill.skill_name}
                for js in self.required_skills
            ]
        return data


# ─── JobSkill (junction) ────────────────────────────────────────────────────

class JobSkill(db.Model):
    """Links a job to a required skill."""
    __tablename__ = "job_skills"

    id = db.Column(db.Integer, primary_key=True)
    job_id = db.Column(db.Integer, db.ForeignKey("jobs.id"), nullable=False)
    skill_id = db.Column(db.Integer, db.ForeignKey("skills.id"), nullable=False)

    # Relationships
    job = db.relationship("Job", back_populates="required_skills")
    skill = db.relationship("Skill", back_populates="job_skills")

    __table_args__ = (db.UniqueConstraint("job_id", "skill_id", name="uq_job_skill"),)


# ─── Course ──────────────────────────────────────────────────────────────────

class Course(db.Model):
    """Learning course linked to a skill."""
    __tablename__ = "courses"

    id = db.Column(db.Integer, primary_key=True)
    course_name = db.Column(db.String(200), nullable=False)
    skill_id = db.Column(db.Integer, db.ForeignKey("skills.id"), nullable=False)
    level = db.Column(db.String(20), default="beginner")  # beginner / intermediate / advanced
    provider = db.Column(db.String(120), default="")
    url = db.Column(db.String(500), default="")
    duration = db.Column(db.String(60), default="")

    # Relationships
    skill = db.relationship("Skill", back_populates="courses")

    def to_dict(self):
        return {
            "id": self.id,
            "course_name": self.course_name,
            "skill_id": self.skill_id,
            "skill_name": self.skill.skill_name if self.skill else None,
            "level": self.level,
            "provider": self.provider,
            "url": self.url,
            "duration": self.duration,
        }
