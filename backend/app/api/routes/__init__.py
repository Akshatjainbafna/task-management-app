from fastapi import APIRouter
from app.api.routes import auth, users, tasks, comments, files, analytics

api_router = APIRouter()

api_router.include_router(auth.router, prefix="/auth", tags=["Authentication"])
api_router.include_router(users.router, prefix="/users", tags=["Users"])
api_router.include_router(tasks.router, prefix="/tasks", tags=["Tasks"])
api_router.include_router(comments.router, prefix="/tasks", tags=["Comments"])
api_router.include_router(files.router, prefix="/tasks", tags=["Files"])
api_router.include_router(analytics.router, prefix="/analytics", tags=["Analytics"])
