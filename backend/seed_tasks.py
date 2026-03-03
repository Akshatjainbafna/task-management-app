"""
Seed the database with 50 sample tasks. Run from backend directory:
  python seed_tasks.py
Requires at least one user to exist (e.g. create via Register in the app).
"""
import asyncio
import random
from datetime import datetime, timedelta, timezone

# Ensure app is importable when run from backend dir
import sys
from pathlib import Path
if str(Path(__file__).resolve().parent) not in sys.path:
    sys.path.insert(0, str(Path(__file__).resolve().parent))

from sqlalchemy import select
from app.db.database import AsyncSessionLocal
from app.models.task import Task, TaskStatus, TaskPriority
from app.models.user import User


TITLES = [
    "Review pull request for auth module",
    "Update API documentation",
    "Fix login redirect on mobile",
    "Add unit tests for task service",
    "Refactor dashboard components",
    "Implement dark mode toggle",
    "Setup CI/CD pipeline",
    "Database migration for new schema",
    "Optimize task list query",
    "Design settings page mockups",
    "Integrate payment gateway",
    "Write release notes for v1.2",
    "Debug websocket reconnection",
    "Add rate limiting to API",
    "Create onboarding flow",
    "Backup and restore script",
    "Security audit for file uploads",
    "Localization for Spanish",
    "Performance profiling report",
    "Upgrade dependencies",
    "Configure staging environment",
    "User feedback analysis",
    "Email notification templates",
    "Export to PDF feature",
    "Keyboard shortcuts",
    "Accessibility audit",
    "Load testing preparation",
    "Bug triage meeting notes",
    "Sprint planning",
    "Deploy to production",
    "Monitor error rates",
    "Customer support tickets",
    "API versioning strategy",
    "Cache invalidation fix",
    "Log aggregation setup",
    "Password reset flow",
    "Two-factor authentication",
    "Session timeout handling",
    "Data export compliance",
    "Mobile app beta testing",
    "Documentation site update",
    "Dependency vulnerability scan",
    "Feature flag cleanup",
    "A/B test analysis",
    "Search indexing optimization",
    "Webhook retry logic",
    "Billing cycle alignment",
    "Support chatbot integration",
    "Dashboard widget config",
    "Bulk import from CSV",
]

DESCRIPTIONS = [
    "Follow up with the team and ensure all edge cases are covered.",
    "Include examples for the new endpoints.",
    "Test on iOS and Android devices.",
    "Aim for at least 80% coverage on this module.",
    "Reduce duplication and improve readability.",
    "Match the design system tokens.",
    "Use GitHub Actions; document the workflow.",
    "Run migrations in a transaction.",
    "Add indexes where needed; check execution plan.",
    "Get sign-off from product before implementation.",
    None,
    "Summarize changes and migration steps.",
    "Check reconnection after network drop.",
    "Apply to auth and file upload endpoints.",
    "Keep it under 5 steps.",
    "Test restore on a copy of prod DB.",
    "Validate file type and size server-side.",
    "Translate UI strings and date formats.",
    "Identify bottlenecks and suggest fixes.",
    "Update lockfile and run tests.",
]

TAGS_OPTIONS = [
    "frontend,urgent",
    "backend,api",
    "docs",
    "testing",
    "devops",
    "security",
    "ux",
    "bugfix",
    "feature",
    "refactor",
    "mobile",
    "",
]


async def seed_tasks():
    async with AsyncSessionLocal() as session:
        result = await session.execute(select(User).where(User.is_active == True).limit(10))
        users = list(result.scalars().all())
        if not users:
            print("No users found. Create at least one user via the app Register page, then run this script again.")
            return

        statuses = list(TaskStatus)
        priorities = list(TaskPriority)
        used_titles = set()
        tasks_to_add = []

        for i in range(50):
            title = random.choice(TITLES)
            while title in used_titles:
                title = random.choice(TITLES)
            used_titles.add(title)

            creator = random.choice(users)
            assignee = random.choice(users) if random.random() > 0.3 else None
            due = datetime.now(timezone.utc) + timedelta(days=random.randint(-7, 30)) if random.random() > 0.2 else None

            task = Task(
                title=f"{title} #{i + 1}",
                description=random.choice(DESCRIPTIONS),
                status=random.choice(statuses),
                priority=random.choice(priorities),
                due_date=due,
                tags=random.choice(TAGS_OPTIONS) or None,
                created_by=creator.id,
                assigned_to=assignee.id if assignee else None,
            )
            tasks_to_add.append(task)
            session.add(task)

        await session.commit()
        print(f"Created {len(tasks_to_add)} tasks. Users in DB: {len(users)}.")


if __name__ == "__main__":
    asyncio.run(seed_tasks())
