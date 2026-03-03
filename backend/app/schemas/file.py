from datetime import datetime
from pydantic import BaseModel


class FileResponse(BaseModel):
    id: int
    task_id: int
    filename: str
    content_type: str | None
    file_size: int | None
    created_at: datetime

    class Config:
        from_attributes = True
