from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, or_, func
from sqlalchemy.orm import selectinload

from app.db.database import get_db
from app.models.user import User
from app.models.task import Task
from app.schemas.task import TaskCreate, TaskUpdate, TaskResponse, TaskListParams, BulkTaskCreate
from app.core.security import get_current_user

router = APIRouter()


@router.post("", response_model=TaskResponse, status_code=status.HTTP_201_CREATED)
async def create_task(
    data: TaskCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    task = Task(
        **data.model_dump(),
        created_by=current_user.id,
    )
    db.add(task)
    await db.flush()
    await db.refresh(task)
    return task


@router.get("", response_model=list[TaskResponse])
async def list_tasks(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=100),
    status: str | None = None,
    priority: str | None = None,
    search: str | None = None,
    assigned_to_me: bool = Query(False, description="Filter to tasks assigned to current user"),
    sort_by: str = Query("created_at", description="created_at, due_date, title, priority, status"),
    sort_order: str = Query("desc", description="asc or desc"),
):
    from app.models.task import TaskStatus, TaskPriority
    q = select(Task).where(Task.deleted_at.is_(None))
    if assigned_to_me:
        q = q.where(Task.assigned_to == current_user.id)
    if status:
        try:
            q = q.where(Task.status == TaskStatus(status))
        except ValueError:
            pass
    if priority:
        try:
            q = q.where(Task.priority == TaskPriority(priority))
        except ValueError:
            pass
    if search:
        q = q.where(
            or_(
                Task.title.ilike(f"%{search}%"),
                Task.description.ilike(f"%{search}%"),
                Task.tags.ilike(f"%{search}%"),
            )
        )
    order_col = getattr(Task, sort_by, Task.created_at)
    if sort_order == "asc":
        q = q.order_by(order_col.asc())
    else:
        q = q.order_by(order_col.desc())
    q = q.offset(skip).limit(limit)
    result = await db.execute(q)
    tasks = result.scalars().all()
    return list(tasks)


@router.get("/export")
async def export_tasks(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    from fastapi.responses import StreamingResponse
    import csv
    import io
    result = await db.execute(select(Task).where(Task.deleted_at.is_(None)))
    tasks = result.scalars().all()
    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(["id", "title", "description", "status", "priority", "due_date", "tags", "created_by", "assigned_to", "created_at"])
    for t in tasks:
        writer.writerow([t.id, t.title, t.description, t.status.value if t.status else "", t.priority.value if t.priority else "", t.due_date, t.tags, t.created_by, t.assigned_to, t.created_at])
    output.seek(0)
    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=tasks.csv"},
    )


@router.get("/{task_id}", response_model=TaskResponse)
async def get_task(
    task_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(select(Task).where(Task.id == task_id, Task.deleted_at.is_(None)))
    task = result.scalar_one_or_none()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return task


@router.patch("/{task_id}", response_model=TaskResponse)
async def update_task(
    task_id: int,
    data: TaskUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(select(Task).where(Task.id == task_id, Task.deleted_at.is_(None)))
    task = result.scalar_one_or_none()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    update_data = data.model_dump(exclude_unset=True)
    for k, v in update_data.items():
        setattr(task, k, v)
    await db.flush()
    await db.refresh(task)
    return task


@router.delete("/{task_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_task(
    task_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    from datetime import datetime, timezone
    result = await db.execute(select(Task).where(Task.id == task_id, Task.deleted_at.is_(None)))
    task = result.scalar_one_or_none()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    task.deleted_at = datetime.now(timezone.utc)
    await db.flush()


@router.post("/bulk", response_model=list[TaskResponse])
async def bulk_create_tasks(
    data: BulkTaskCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    tasks = []
    for t in data.tasks:
        task = Task(**t.model_dump(), created_by=current_user.id)
        db.add(task)
        await db.flush()
        await db.refresh(task)
        tasks.append(task)
    return tasks
