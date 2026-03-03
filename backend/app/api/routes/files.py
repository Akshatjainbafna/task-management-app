import os
import uuid
import aiofiles
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from fastapi.responses import FileResponse
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.db.database import get_db
from app.models.user import User
from app.models.task import Task
from app.models.file import TaskFile
from app.schemas.file import FileResponse as FileResponseSchema
from app.core.security import get_current_user
from app.core.config import get_settings

router = APIRouter()
settings = get_settings()
ALLOWED = set(settings.ALLOWED_EXTENSIONS.lower().split(","))
MAX_BYTES = settings.MAX_FILE_SIZE_MB * 1024 * 1024


@router.get("/{task_id}/files", response_model=list[FileResponseSchema])
async def list_files(
    task_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(select(Task).where(Task.id == task_id, Task.deleted_at.is_(None)))
    if not result.scalar_one_or_none():
        raise HTTPException(status_code=404, detail="Task not found")
    result = await db.execute(select(TaskFile).where(TaskFile.task_id == task_id))
    return list(result.scalars().all())


@router.post("/{task_id}/files", response_model=list[FileResponseSchema])
async def upload_files(
    task_id: int,
    files: list[UploadFile] = File(...),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(select(Task).where(Task.id == task_id, Task.deleted_at.is_(None)))
    if not result.scalar_one_or_none():
        raise HTTPException(status_code=404, detail="Task not found")
    os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
    created = []
    for f in files:
        if not f.filename:
            continue
        ext = f.filename.rsplit(".", 1)[-1].lower() if "." in f.filename else ""
        if ext not in ALLOWED:
            raise HTTPException(status_code=400, detail=f"File type .{ext} not allowed")
        content = await f.read()
        if len(content) > MAX_BYTES:
            raise HTTPException(status_code=400, detail=f"File {f.filename} exceeds {settings.MAX_FILE_SIZE_MB}MB")
        stored = f"{uuid.uuid4().hex}_{f.filename}"
        path = os.path.join(settings.UPLOAD_DIR, stored)
        async with aiofiles.open(path, "wb") as out:
            await out.write(content)
        tf = TaskFile(
            task_id=task_id,
            filename=f.filename,
            stored_filename=stored,
            content_type=f.content_type,
            file_size=len(content),
        )
        db.add(tf)
        await db.flush()
        await db.refresh(tf)
        created.append(tf)
    return created


@router.get("/{task_id}/files/{file_id}")
async def download_file(
    task_id: int,
    file_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(select(TaskFile).where(TaskFile.id == file_id, TaskFile.task_id == task_id))
    tf = result.scalar_one_or_none()
    if not tf:
        raise HTTPException(status_code=404, detail="File not found")
    path = os.path.join(settings.UPLOAD_DIR, tf.stored_filename)
    if not os.path.isfile(path):
        raise HTTPException(status_code=404, detail="File not found on disk")
    return FileResponse(path, filename=tf.filename, media_type=tf.content_type or "application/octet-stream")


@router.delete("/{task_id}/files/{file_id}", status_code=204)
async def delete_file(
    task_id: int,
    file_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(select(TaskFile).where(TaskFile.id == file_id, TaskFile.task_id == task_id))
    tf = result.scalar_one_or_none()
    if not tf:
        raise HTTPException(status_code=404, detail="File not found")
    path = os.path.join(settings.UPLOAD_DIR, tf.stored_filename)
    if os.path.isfile(path):
        os.remove(path)
    await db.delete(tf)
    await db.flush()
