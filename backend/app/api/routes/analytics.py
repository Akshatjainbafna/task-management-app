from datetime import datetime, timedelta, timezone
from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func

from app.db.database import get_db
from app.models.user import User
from app.models.task import Task, TaskStatus
from app.core.security import get_current_user

router = APIRouter()


@router.get("/overview")
async def get_overview(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    base = select(Task).where(Task.deleted_at.is_(None))
    status_q = select(Task.status, func.count(Task.id)).where(Task.deleted_at.is_(None)).group_by(Task.status)
    priority_q = select(Task.priority, func.count(Task.id)).where(Task.deleted_at.is_(None)).group_by(Task.priority)
    status_result = await db.execute(status_q)
    priority_result = await db.execute(priority_q)
    by_status = {row[0].value: row[1] for row in status_result.all()}
    by_priority = {row[0].value: row[1] for row in priority_result.all()}
    total = select(func.count(Task.id)).where(Task.deleted_at.is_(None))
    total_result = await db.execute(total)
    total_count = total_result.scalar() or 0
    return {
        "total_tasks": total_count,
        "by_status": by_status,
        "by_priority": by_priority,
    }


@router.get("/performance")
async def get_performance(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    # Tasks created by current user
    created = select(func.count(Task.id)).where(Task.created_by == current_user.id, Task.deleted_at.is_(None))
    created_result = await db.execute(created)
    created_count = created_result.scalar() or 0
    # Tasks assigned to current user
    assigned = select(func.count(Task.id)).where(Task.assigned_to == current_user.id, Task.deleted_at.is_(None))
    assigned_result = await db.execute(assigned)
    assigned_count = assigned_result.scalar() or 0
    # Done tasks (created by user)
    done = select(func.count(Task.id)).where(
        Task.created_by == current_user.id,
        Task.deleted_at.is_(None),
        Task.status == TaskStatus.DONE,
    )
    done_result = await db.execute(done)
    done_count = done_result.scalar() or 0
    completion_rate = (done_count / created_count * 100) if created_count else 0
    return {
        "tasks_created": created_count,
        "tasks_assigned": assigned_count,
        "tasks_completed": done_count,
        "completion_rate": round(completion_rate, 2),
    }


@router.get("/trends")
async def get_trends(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
    days: int = Query(30, ge=7, le=90),
):
    end = datetime.now(timezone.utc)
    start = end - timedelta(days=days)
    # Count tasks created per day
    q = (
        select(func.date(Task.created_at).label("day"), func.count(Task.id).label("count"))
        .where(Task.deleted_at.is_(None), Task.created_at >= start, Task.created_at <= end)
        .group_by(func.date(Task.created_at))
        .order_by(func.date(Task.created_at))
    )
    result = await db.execute(q)
    rows = result.all()
    return {
        "period_days": days,
        "tasks_by_day": [{"date": str(row[0]), "count": row[1]} for row in rows],
    }
