from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from typing import Optional, List
import io
import uuid
from datetime import datetime
from pydantic import BaseModel

app = FastAPI()

# Disable CORS. Do not remove this for full-stack development.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Allows all origins
    allow_credentials=True,
    allow_methods=["*"],  # Allows all methods
    allow_headers=["*"],  # Allows all headers
)

class FileMetadata(BaseModel):
    id: str
    name: str
    size: int
    type: str
    folder_id: Optional[str] = None
    created_at: str
    thumbnail: Optional[str] = None

class Folder(BaseModel):
    id: str
    name: str
    parent_id: Optional[str] = None
    created_at: str

file_storage = {}
file_metadata = {}
folders = {}

@app.get("/healthz")
async def healthz():
    return {"status": "ok"}

@app.get("/api/files")
async def list_files(folder_id: Optional[str] = None):
    files = [
        meta for meta in file_metadata.values()
        if meta["folder_id"] == folder_id
    ]
    return {"files": files}

@app.get("/api/folders")
async def list_folders(parent_id: Optional[str] = None):
    folder_list = [
        folder for folder in folders.values()
        if folder["parent_id"] == parent_id
    ]
    return {"folders": folder_list}

@app.post("/api/folders")
async def create_folder(name: str, parent_id: Optional[str] = None):
    folder_id = str(uuid.uuid4())
    folder = {
        "id": folder_id,
        "name": name,
        "parent_id": parent_id,
        "created_at": datetime.now().isoformat()
    }
    folders[folder_id] = folder
    return folder

@app.post("/api/upload")
async def upload_file(file: UploadFile = File(...), folder_id: Optional[str] = None):
    file_id = str(uuid.uuid4())
    contents = await file.read()
    
    file_storage[file_id] = contents
    
    metadata = {
        "id": file_id,
        "name": file.filename,
        "size": len(contents),
        "type": file.content_type or "application/octet-stream",
        "folder_id": folder_id,
        "created_at": datetime.now().isoformat(),
        "thumbnail": None
    }
    
    file_metadata[file_id] = metadata
    
    return metadata

@app.get("/api/files/{file_id}")
async def get_file(file_id: str):
    if file_id not in file_storage:
        raise HTTPException(status_code=404, detail="File not found")
    
    content = file_storage[file_id]
    metadata = file_metadata[file_id]
    
    return StreamingResponse(
        io.BytesIO(content),
        media_type=metadata["type"],
        headers={"Content-Disposition": f'attachment; filename="{metadata["name"]}"'}
    )

@app.get("/api/files/{file_id}/metadata")
async def get_file_metadata(file_id: str):
    if file_id not in file_metadata:
        raise HTTPException(status_code=404, detail="File not found")
    return file_metadata[file_id]

@app.delete("/api/files/{file_id}")
async def delete_file(file_id: str):
    if file_id not in file_storage:
        raise HTTPException(status_code=404, detail="File not found")
    
    del file_storage[file_id]
    del file_metadata[file_id]
    
    return {"message": "File deleted successfully"}

@app.delete("/api/folders/{folder_id}")
async def delete_folder(folder_id: str):
    if folder_id not in folders:
        raise HTTPException(status_code=404, detail="Folder not found")
    
    folder_files = [f for f in file_metadata.values() if f["folder_id"] == folder_id]
    for f in folder_files:
        if f["id"] in file_storage:
            del file_storage[f["id"]]
        if f["id"] in file_metadata:
            del file_metadata[f["id"]]
    
    child_folders = [f for f in folders.values() if f["parent_id"] == folder_id]
    for cf in child_folders:
        if cf["id"] in folders:
            del folders[cf["id"]]
    
    del folders[folder_id]
    
    return {"message": "Folder deleted successfully"}
