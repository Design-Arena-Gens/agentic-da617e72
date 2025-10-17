import { useState, useEffect } from 'react';
import { Upload, Folder, File, FolderPlus, Trash2, Download, Grid, List } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

interface FileMetadata {
  id: string;
  name: string;
  size: number;
  type: string;
  folder_id: string | null;
  created_at: string;
  thumbnail: string | null;
}

interface FolderData {
  id: string;
  name: string;
  parent_id: string | null;
  created_at: string;
}

function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i];
}

function App() {
  const [files, setFiles] = useState<FileMetadata[]>([]);
  const [folders, setFolders] = useState<FolderData[]>([]);
  const [currentFolderId, setCurrentFolderId] = useState<string | null>(null);
  const [folderPath, setFolderPath] = useState<FolderData[]>([]);
  const [newFolderName, setNewFolderName] = useState('');
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [createFolderOpen, setCreateFolderOpen] = useState(false);

  useEffect(() => {
    loadFiles();
    loadFolders();
  }, [currentFolderId]);

  const loadFiles = async () => {
    try {
      const params = currentFolderId ? `?folder_id=${currentFolderId}` : '';
      const response = await fetch(`${API_URL}/api/files${params}`);
      const data = await response.json();
      setFiles(data.files);
    } catch (err) {
      setError('Failed to load files');
      console.error(err);
    }
  };

  const loadFolders = async () => {
    try {
      const params = currentFolderId ? `?parent_id=${currentFolderId}` : '';
      const response = await fetch(`${API_URL}/api/folders${params}`);
      const data = await response.json();
      setFolders(data.folders);
    } catch (err) {
      setError('Failed to load folders');
      console.error(err);
    }
  };

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = event.target.files;
    if (!fileList || fileList.length === 0) return;

    setUploading(true);
    setError(null);

    try {
      for (let i = 0; i < fileList.length; i++) {
        const file = fileList[i];
        const formData = new FormData();
        formData.append('file', file);
        if (currentFolderId) {
          formData.append('folder_id', currentFolderId);
        }

        await fetch(`${API_URL}/api/upload`, {
          method: 'POST',
          body: formData,
        });
      }

      await loadFiles();
    } catch (err) {
      setError('Failed to upload files');
      console.error(err);
    } finally {
      setUploading(false);
      event.target.value = '';
    }
  };

  const handleCreateFolder = async () => {
    if (!newFolderName.trim()) return;

    try {
      const params = new URLSearchParams();
      params.append('name', newFolderName);
      if (currentFolderId) {
        params.append('parent_id', currentFolderId);
      }

      await fetch(`${API_URL}/api/folders?${params.toString()}`, {
        method: 'POST',
      });

      setNewFolderName('');
      setCreateFolderOpen(false);
      await loadFolders();
    } catch (err) {
      setError('Failed to create folder');
      console.error(err);
    }
  };

  const handleDeleteFile = async (fileId: string) => {
    try {
      await fetch(`${API_URL}/api/files/${fileId}`, {
        method: 'DELETE',
      });
      await loadFiles();
    } catch (err) {
      setError('Failed to delete file');
      console.error(err);
    }
  };

  const handleDeleteFolder = async (folderId: string) => {
    try {
      await fetch(`${API_URL}/api/folders/${folderId}`, {
        method: 'DELETE',
      });
      await loadFolders();
    } catch (err) {
      setError('Failed to delete folder');
      console.error(err);
    }
  };

  const handleDownloadFile = (fileId: string, fileName: string) => {
    const link = document.createElement('a');
    link.href = `${API_URL}/api/files/${fileId}`;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const openFolder = (folder: FolderData) => {
    setCurrentFolderId(folder.id);
    setFolderPath([...folderPath, folder]);
  };

  const navigateToFolder = (index: number) => {
    if (index === -1) {
      setCurrentFolderId(null);
      setFolderPath([]);
    } else {
      const folder = folderPath[index];
      setCurrentFolderId(folder.id);
      setFolderPath(folderPath.slice(0, index + 1));
    }
  };

  const isImageFile = (type: string) => type.startsWith('image/');
  const isVideoFile = (type: string) => type.startsWith('video/');

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      <header className="bg-white border-b border-slate-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg flex items-center justify-center">
                <Folder className="w-6 h-6 text-white" />
              </div>
              <h1 className="text-2xl font-bold text-slate-900">Brand Assets</h1>
            </div>
            <div className="flex items-center space-x-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setViewMode(viewMode === 'grid' ? 'list' : 'grid')}
              >
                {viewMode === 'grid' ? <List className="w-4 h-4" /> : <Grid className="w-4 h-4" />}
              </Button>
              <Dialog open={createFolderOpen} onOpenChange={setCreateFolderOpen}>
                <DialogTrigger asChild>
                  <Button variant="outline" size="sm">
                    <FolderPlus className="w-4 h-4 mr-2" />
                    New Folder
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Create New Folder</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4 py-4">
                    <div className="space-y-2">
                      <Label htmlFor="folder-name">Folder Name</Label>
                      <Input
                        id="folder-name"
                        value={newFolderName}
                        onChange={(e) => setNewFolderName(e.target.value)}
                        placeholder="Enter folder name"
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            handleCreateFolder();
                          }
                        }}
                      />
                    </div>
                    <Button onClick={handleCreateFolder} className="w-full">
                      Create Folder
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>
              <Button size="sm" asChild>
                <label className="cursor-pointer">
                  <Upload className="w-4 h-4 mr-2" />
                  {uploading ? 'Uploading...' : 'Upload Files'}
                  <input
                    type="file"
                    multiple
                    className="hidden"
                    onChange={handleFileUpload}
                    disabled={uploading}
                  />
                </label>
              </Button>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {error && (
          <Alert variant="destructive" className="mb-4">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        <div className="flex items-center space-x-2 mb-6 text-sm">
          <button
            onClick={() => navigateToFolder(-1)}
            className="text-blue-600 hover:text-blue-800 font-medium"
          >
            Home
          </button>
          {folderPath.map((folder, index) => (
            <div key={folder.id} className="flex items-center space-x-2">
              <span className="text-slate-400">/</span>
              <button
                onClick={() => navigateToFolder(index)}
                className="text-blue-600 hover:text-blue-800 font-medium"
              >
                {folder.name}
              </button>
            </div>
          ))}
        </div>

        {folders.length === 0 && files.length === 0 && (
          <Card className="border-2 border-dashed border-slate-300">
            <CardContent className="flex flex-col items-center justify-center py-16">
              <Folder className="w-16 h-16 text-slate-400 mb-4" />
              <p className="text-lg font-medium text-slate-700 mb-2">No files or folders yet</p>
              <p className="text-sm text-slate-500 mb-4">Upload your first ad assets to get started</p>
              <Button asChild>
                <label className="cursor-pointer">
                  <Upload className="w-4 h-4 mr-2" />
                  Upload Files
                  <input
                    type="file"
                    multiple
                    className="hidden"
                    onChange={handleFileUpload}
                  />
                </label>
              </Button>
            </CardContent>
          </Card>
        )}

        {viewMode === 'grid' ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
            {folders.map((folder) => (
              <Card
                key={folder.id}
                className="cursor-pointer hover:shadow-lg transition-shadow group"
              >
                <CardContent className="p-4">
                  <div className="relative" onClick={() => openFolder(folder)}>
                    <div className="w-full aspect-square bg-gradient-to-br from-blue-100 to-purple-100 rounded-lg flex items-center justify-center mb-3">
                      <Folder className="w-12 h-12 text-blue-600" />
                    </div>
                    <p className="font-medium text-sm text-slate-900 truncate">{folder.name}</p>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="w-full mt-2 opacity-0 group-hover:opacity-100 transition-opacity"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDeleteFolder(folder.id);
                    }}
                  >
                    <Trash2 className="w-4 h-4 text-red-500" />
                  </Button>
                </CardContent>
              </Card>
            ))}

            {files.map((file) => (
              <Card key={file.id} className="hover:shadow-lg transition-shadow group">
                <CardContent className="p-4">
                  <div className="w-full aspect-square bg-slate-100 rounded-lg flex items-center justify-center mb-3 overflow-hidden">
                    {isImageFile(file.type) ? (
                      <img
                        src={`${API_URL}/api/files/${file.id}`}
                        alt={file.name}
                        className="w-full h-full object-cover"
                      />
                    ) : isVideoFile(file.type) ? (
                      <video
                        src={`${API_URL}/api/files/${file.id}`}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <File className="w-12 h-12 text-slate-400" />
                    )}
                  </div>
                  <p className="font-medium text-sm text-slate-900 truncate mb-1">{file.name}</p>
                  <p className="text-xs text-slate-500">{formatFileSize(file.size)}</p>
                  <div className="flex space-x-1 mt-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    <Button
                      variant="ghost"
                      size="sm"
                      className="flex-1"
                      onClick={() => handleDownloadFile(file.id, file.name)}
                    >
                      <Download className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="flex-1"
                      onClick={() => handleDeleteFile(file.id)}
                    >
                      <Trash2 className="w-4 h-4 text-red-500" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <div className="space-y-2">
            {folders.map((folder) => (
              <Card key={folder.id} className="hover:bg-slate-50 transition-colors">
                <CardContent className="p-4 flex items-center justify-between">
                  <div
                    className="flex items-center space-x-3 flex-1 cursor-pointer"
                    onClick={() => openFolder(folder)}
                  >
                    <Folder className="w-8 h-8 text-blue-600" />
                    <div>
                      <p className="font-medium text-slate-900">{folder.name}</p>
                      <p className="text-xs text-slate-500">
                        {new Date(folder.created_at).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleDeleteFolder(folder.id)}
                  >
                    <Trash2 className="w-4 h-4 text-red-500" />
                  </Button>
                </CardContent>
              </Card>
            ))}

            {files.map((file) => (
              <Card key={file.id} className="hover:bg-slate-50 transition-colors">
                <CardContent className="p-4 flex items-center justify-between">
                  <div className="flex items-center space-x-3 flex-1">
                    <div className="w-12 h-12 bg-slate-100 rounded flex items-center justify-center overflow-hidden">
                      {isImageFile(file.type) ? (
                        <img
                          src={`${API_URL}/api/files/${file.id}`}
                          alt={file.name}
                          className="w-full h-full object-cover"
                        />
                      ) : isVideoFile(file.type) ? (
                        <video
                          src={`${API_URL}/api/files/${file.id}`}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <File className="w-6 h-6 text-slate-400" />
                      )}
                    </div>
                    <div>
                      <p className="font-medium text-slate-900">{file.name}</p>
                      <p className="text-xs text-slate-500">
                        {formatFileSize(file.size)} • {new Date(file.created_at).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                  <div className="flex space-x-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDownloadFile(file.id, file.name)}
                    >
                      <Download className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDeleteFile(file.id)}
                    >
                      <Trash2 className="w-4 h-4 text-red-500" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}

export default App;
