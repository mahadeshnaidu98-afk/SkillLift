"""
seed_data.py — Populate the database with sample data for the Skill Lift Platform.

Run this script once after setting up the project:
    python seed_data.py

Creates:
  • 1 admin user   (admin@slp.com / admin123)
  • 2 demo users   (alice@example.com / alice123, bob@example.com / bob123)
  • 20 skills across 5 categories
  • 15 job listings with required skills
  • 30 courses mapped to skills at various levels
"""

from app import app, db
from models import User, Skill, UserSkill, Job, JobSkill, Course


def seed():
    with app.app_context():
        db.create_all()

        # Don't re-seed if data already exists
        if User.query.first():
            print("Database already seeded. Skipping.")
            return

        # ──────────────────────────────────────────────────────────────────
        # SKILLS
        # ──────────────────────────────────────────────────────────────────
        skills_data = [
            # Programming
            ("Python", "Programming"),
            ("JavaScript", "Programming"),
            ("Java", "Programming"),
            ("C++", "Programming"),
            ("TypeScript", "Programming"),
            # Web Development
            ("HTML/CSS", "Web Development"),
            ("React", "Web Development"),
            ("Node.js", "Web Development"),
            ("SQL", "Web Development"),
            ("REST APIs", "Web Development"),
            # Data Science
            ("Machine Learning", "Data Science"),
            ("Data Analysis", "Data Science"),
            ("Statistics", "Data Science"),
            ("TensorFlow", "Data Science"),
            # Design
            ("UI/UX Design", "Design"),
            ("Figma", "Design"),
            ("Adobe Photoshop", "Design"),
            # Business
            ("Project Management", "Business"),
            ("Communication", "Business"),
            ("Agile/Scrum", "Business"),
        ]

        skills = {}
        for name, cat in skills_data:
            s = Skill(skill_name=name, category=cat)
            db.session.add(s)
            db.session.flush()
            skills[name] = s.id

        # ──────────────────────────────────────────────────────────────────
        # USERS
        # ──────────────────────────────────────────────────────────────────
        admin = User(name="Admin", email="admin@slp.com", is_admin=True,
                     education="Computer Science", career_interests="Platform Management")
        admin.set_password("admin123")
        db.session.add(admin)

        alice = User(name="Alice Johnson", email="alice@example.com",
                     education="BSc Computer Science", career_interests="Full-Stack Development, Data Science")
        alice.set_password("alice123")
        db.session.add(alice)

        bob = User(name="Bob Williams", email="bob@example.com",
                   education="BBA Marketing", career_interests="Product Management, UX Design")
        bob.set_password("bob123")
        db.session.add(bob)
        db.session.flush()

        # Alice's skills
        alice_skills = [
            ("Python", "intermediate"), ("JavaScript", "beginner"),
            ("HTML/CSS", "intermediate"), ("SQL", "beginner"),
            ("Communication", "advanced"),
        ]
        for sname, level in alice_skills:
            db.session.add(UserSkill(user_id=alice.id, skill_id=skills[sname], level=level))

        # Bob's skills
        bob_skills = [
            ("Communication", "advanced"), ("Project Management", "intermediate"),
            ("Figma", "beginner"), ("UI/UX Design", "beginner"),
        ]
        for sname, level in bob_skills:
            db.session.add(UserSkill(user_id=bob.id, skill_id=skills[sname], level=level))

        # ──────────────────────────────────────────────────────────────────
        # JOBS
        # ──────────────────────────────────────────────────────────────────
        jobs_data = [
            {
                "title": "Full-Stack Developer",
                "company": "TechNova Inc.",
                "desc": "Build and maintain web applications using modern frameworks.",
                "location": "San Francisco, CA",
                "skills": ["Python", "JavaScript", "React", "Node.js", "SQL", "REST APIs", "HTML/CSS"],
                "apply_url": "https://www.linkedin.com/jobs/search/?keywords=Full+Stack+Developer",
            },
            {
                "title": "Frontend Developer",
                "company": "PixelCraft Studios",
                "desc": "Develop responsive, accessible user interfaces.",
                "location": "Remote",
                "skills": ["JavaScript", "React", "TypeScript", "HTML/CSS", "UI/UX Design"],
                "apply_url": "https://www.linkedin.com/jobs/search/?keywords=Frontend+Developer",
            },
            {
                "title": "Backend Developer",
                "company": "CloudBase Systems",
                "desc": "Design scalable server-side architectures and APIs.",
                "location": "Austin, TX",
                "skills": ["Python", "Java", "SQL", "REST APIs", "Node.js"],
                "apply_url": "https://www.linkedin.com/jobs/search/?keywords=Backend+Developer",
            },
            {
                "title": "Data Scientist",
                "company": "DataMinds Analytics",
                "desc": "Analyse large datasets and build predictive models.",
                "location": "New York, NY",
                "skills": ["Python", "Machine Learning", "Data Analysis", "Statistics", "TensorFlow", "SQL"],
                "apply_url": "https://www.linkedin.com/jobs/search/?keywords=Data+Scientist",
            },
            {
                "title": "Machine Learning Engineer",
                "company": "AI Frontier Labs",
                "desc": "Deploy ML models at scale in production systems.",
                "location": "Seattle, WA",
                "skills": ["Python", "Machine Learning", "TensorFlow", "Statistics", "C++"],
                "apply_url": "https://www.linkedin.com/jobs/search/?keywords=Machine+Learning+Engineer",
            },
            {
                "title": "UI/UX Designer",
                "company": "DesignHub Co.",
                "desc": "Create intuitive and visually appealing user experiences.",
                "location": "Remote",
                "skills": ["UI/UX Design", "Figma", "Adobe Photoshop", "HTML/CSS", "Communication"],
                "apply_url": "https://www.linkedin.com/jobs/search/?keywords=UI+UX+Designer",
            },
            {
                "title": "Product Manager",
                "company": "Launchpad Ventures",
                "desc": "Drive product strategy and manage cross-functional teams.",
                "location": "Boston, MA",
                "skills": ["Project Management", "Communication", "Agile/Scrum", "Data Analysis"],
                "apply_url": "https://www.linkedin.com/jobs/search/?keywords=Product+Manager",
            },
            {
                "title": "DevOps Engineer",
                "company": "InfraScale Tech",
                "desc": "Build and manage CI/CD pipelines and cloud infrastructure.",
                "location": "Denver, CO",
                "skills": ["Python", "Node.js", "SQL", "REST APIs", "Agile/Scrum"],
                "apply_url": "https://www.linkedin.com/jobs/search/?keywords=DevOps+Engineer",
            },
            {
                "title": "Data Analyst",
                "company": "InsightMetrics",
                "desc": "Transform raw data into actionable business intelligence.",
                "location": "Chicago, IL",
                "skills": ["SQL", "Data Analysis", "Statistics", "Python", "Communication"],
                "apply_url": "https://www.linkedin.com/jobs/search/?keywords=Data+Analyst",
            },
            {
                "title": "Mobile App Developer",
                "company": "AppForge Solutions",
                "desc": "Build cross-platform mobile applications.",
                "location": "Remote",
                "skills": ["JavaScript", "React", "TypeScript", "REST APIs", "UI/UX Design"],
                "apply_url": "https://www.linkedin.com/jobs/search/?keywords=Mobile+App+Developer",
            },
            {
                "title": "Software Engineer (Java)",
                "company": "Enterprise Solutions Ltd.",
                "desc": "Develop enterprise-grade Java applications.",
                "location": "Dallas, TX",
                "skills": ["Java", "SQL", "REST APIs", "Agile/Scrum", "C++"],
                "apply_url": "https://www.linkedin.com/jobs/search/?keywords=Java+Software+Engineer",
            },
            {
                "title": "Technical Project Manager",
                "company": "AgileWorks Consulting",
                "desc": "Lead agile development teams and manage delivery.",
                "location": "Remote",
                "skills": ["Project Management", "Agile/Scrum", "Communication", "JavaScript", "Python"],
                "apply_url": "https://www.linkedin.com/jobs/search/?keywords=Technical+Project+Manager",
            },
            {
                "title": "AI Research Intern",
                "company": "DeepThink Labs",
                "desc": "Assist with cutting-edge AI research projects.",
                "location": "Mountain View, CA",
                "skills": ["Python", "Machine Learning", "TensorFlow", "Statistics"],
                "apply_url": "https://www.linkedin.com/jobs/search/?keywords=AI+Research+Intern",
            },
            {
                "title": "Web Designer",
                "company": "CreativeEdge Agency",
                "desc": "Design modern, responsive websites for clients.",
                "location": "Miami, FL",
                "skills": ["HTML/CSS", "UI/UX Design", "Figma", "JavaScript", "Adobe Photoshop"],
                "apply_url": "https://www.linkedin.com/jobs/search/?keywords=Web+Designer",
            },
            {
                "title": "Business Analyst",
                "company": "StratCorp Advisory",
                "desc": "Analyse business processes and recommend improvements.",
                "location": "Washington, DC",
                "skills": ["Data Analysis", "Communication", "SQL", "Project Management"],
                "apply_url": "https://www.linkedin.com/jobs/search/?keywords=Business+Analyst",
            },
        ]

        for jd in jobs_data:
            job = Job(
                job_title=jd["title"],
                company=jd["company"],
                description=jd["desc"],
                location=jd["location"],
                apply_url=jd["apply_url"],
            )
            db.session.add(job)
            db.session.flush()
            for skill_name in jd["skills"]:
                db.session.add(JobSkill(job_id=job.id, skill_id=skills[skill_name]))

        # ──────────────────────────────────────────────────────────────────
        # COURSES
        # ──────────────────────────────────────────────────────────────────
        courses_data = [
            # Python
            ("Python for Everybody", "Python", "beginner", "Coursera", "8 weeks",
             "https://www.coursera.org/specializations/python"),
            ("Intermediate Python Programming", "Python", "intermediate", "Udemy", "6 weeks",
             "https://www.udemy.com/course/python-beyond-the-basics/"),
            ("Advanced Python: Design Patterns", "Python", "advanced", "Pluralsight", "4 weeks",
             "https://www.pluralsight.com/courses/python-design-patterns"),
            # JavaScript
            ("JavaScript Basics", "JavaScript", "beginner", "freeCodeCamp", "6 weeks",
             "https://www.freecodecamp.org/learn/javascript-algorithms-and-data-structures/"),
            ("Modern JavaScript (ES6+)", "JavaScript", "intermediate", "Udemy", "8 weeks",
             "https://www.udemy.com/course/modern-javascript/"),
            ("Advanced JavaScript Patterns", "JavaScript", "advanced", "Frontend Masters", "5 weeks",
             "https://frontendmasters.com/courses/javascript-hard-parts-v2/"),
            # React
            ("React for Beginners", "React", "beginner", "Scrimba", "4 weeks",
             "https://scrimba.com/learn/learnreact"),
            ("Advanced React & Redux", "React", "advanced", "Udemy", "10 weeks",
             "https://www.udemy.com/course/react-redux/"),
            # Java
            ("Java Programming Masterclass", "Java", "beginner", "Udemy", "12 weeks",
             "https://www.udemy.com/course/java-the-complete-java-developer-course/"),
            ("Java Design Patterns", "Java", "advanced", "Pluralsight", "6 weeks",
             "https://www.pluralsight.com/courses/design-patterns-java"),
            # SQL
            ("SQL for Data Science", "SQL", "beginner", "Coursera", "4 weeks",
             "https://www.coursera.org/learn/sql-for-data-science"),
            ("Advanced SQL Queries", "SQL", "advanced", "LinkedIn Learning", "3 weeks",
             "https://www.linkedin.com/learning/advanced-sql-for-query-tuning-and-performance-optimization"),
            # Node.js
            ("Node.js Crash Course", "Node.js", "beginner", "Traversy Media", "2 weeks",
             "https://www.youtube.com/watch?v=fBNz5xF-Kx4"),
            ("Building REST APIs with Node.js", "REST APIs", "intermediate", "Udemy", "6 weeks",
             "https://www.udemy.com/course/nodejs-the-complete-guide/"),
            # Data Science
            ("Intro to Machine Learning", "Machine Learning", "beginner", "Coursera", "8 weeks",
             "https://www.coursera.org/learn/machine-learning"),
            ("Deep Learning Specialization", "TensorFlow", "advanced", "Coursera", "16 weeks",
             "https://www.coursera.org/specializations/deep-learning"),
            ("Data Analysis with Python", "Data Analysis", "beginner", "edX", "6 weeks",
             "https://www.edx.org/learn/data-analysis/ibm-data-analysis-with-python"),
            ("Statistics Fundamentals", "Statistics", "beginner", "Khan Academy", "4 weeks",
             "https://www.khanacademy.org/math/statistics-probability"),
            ("Applied Statistics", "Statistics", "intermediate", "Coursera", "8 weeks",
             "https://www.coursera.org/learn/statistical-inference"),
            # Design
            ("UI/UX Design Fundamentals", "UI/UX Design", "beginner", "Google UX Certificate", "6 weeks",
             "https://www.coursera.org/professional-certificates/google-ux-design"),
            ("Advanced UX Research", "UI/UX Design", "advanced", "Coursera", "4 weeks",
             "https://www.coursera.org/learn/ux-research-at-scale"),
            ("Figma Masterclass", "Figma", "beginner", "Udemy", "3 weeks",
             "https://www.udemy.com/course/figma-ux-ui-design-user-experience-tutorial-course/"),
            ("Adobe Photoshop Essentials", "Adobe Photoshop", "beginner", "Skillshare", "4 weeks",
             "https://www.skillshare.com/en/classes/Adobe-Photoshop-CC-Essentials-Training-Course/1527192826"),
            # Business
            ("Project Management Professional", "Project Management", "intermediate", "Coursera", "10 weeks",
             "https://www.coursera.org/professional-certificates/google-project-management"),
            ("Agile & Scrum Master", "Agile/Scrum", "beginner", "Udemy", "4 weeks",
             "https://www.udemy.com/course/scrum-master-certification/"),
            ("Business Communication Skills", "Communication", "beginner", "LinkedIn Learning", "3 weeks",
             "https://www.linkedin.com/learning/communication-foundations-2"),
            # HTML/CSS
            ("HTML & CSS for Beginners", "HTML/CSS", "beginner", "freeCodeCamp", "4 weeks",
             "https://www.freecodecamp.org/learn/2022/responsive-web-design/"),
            ("Advanced CSS & Sass", "HTML/CSS", "advanced", "Udemy", "6 weeks",
             "https://www.udemy.com/course/advanced-css-and-sass/"),
            # TypeScript
            ("TypeScript Fundamentals", "TypeScript", "beginner", "Pluralsight", "4 weeks",
             "https://www.pluralsight.com/courses/typescript-fundamentals"),
            ("TypeScript Advanced Patterns", "TypeScript", "advanced", "Frontend Masters", "3 weeks",
             "https://frontendmasters.com/courses/typescript-v4/"),
        ]

        for cname, skill_name, level, provider, duration, url in courses_data:
            db.session.add(Course(
                course_name=cname,
                skill_id=skills[skill_name],
                level=level,
                provider=provider,
                url=url,
                duration=duration,
            ))

        db.session.commit()
        print("[OK] Database seeded successfully!")
        print(f"   {len(skills_data)} skills")
        print(f"   {len(jobs_data)} jobs")
        print(f"   {len(courses_data)} courses")
        print(f"   3 users (admin@slp.com / admin123)")


if __name__ == "__main__":
    seed()
