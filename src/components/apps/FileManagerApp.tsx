import React, { useState, useEffect } from 'react';
import {
  Folder,
  File,
  HardDrive,
  Home,
  ChevronRight,
  ArrowUp,
  RotateCcw,
  FolderPlus,
  FilePlus,
  Trash2,
  FileEdit,
  Info,
  Grid,
  List,
  Search,
  FileText,
  FileCode,
  Image,
  Music,
  Download,
  Gamepad2,
} from 'lucide-react';
import {
  ArchHomeFolderIcon,
  ArchDocumentIcon,
} from '../desktop/ArchIcons';
import { FSNode } from '../../types/system';
import { vfs } from '../../system/filesystem';
import { sound } from '../../utils/audio';

interface FileManagerAppProps {
  initialPath?: string;
  onOpenFile?: (filePath: string) => void;
}

export const FileManagerApp: React.FC<FileManagerAppProps> = ({
  initialPath = '/home/alarm',
  onOpenFile,
}) => {
  const [currentPath, setCurrentPath] = useState(initialPath);
  const [items, setItems] = useState<FSNode[]>([]);
  const [selectedItem, setSelectedItem] = useState<FSNode | null>(null);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [searchQuery, setSearchQuery] = useState('');
  const [history, setHistory] = useState<string[]>([initialPath]);
  const [historyIdx, setHistoryIdx] = useState(0);
  const [showProperties, setShowProperties] = useState<FSNode | null>(null);

  const [isCreatingFolder, setIsCreatingFolder] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [isCreatingFile, setIsCreatingFile] = useState(false);
  const [newFileName, setNewFileName] = useState('');

  const refreshItems = (path: string) => {
    const list = vfs.listDir(path);
    setItems(list);
    setSelectedItem(null);
  };

  useEffect(() => {
    refreshItems(currentPath);
  }, [currentPath]);

  const navigateTo = (path: string) => {
    const resolved = vfs.normalizePath(path);
    if (!vfs.isDir(resolved)) return;
    sound.playClick();
    setCurrentPath(resolved);
    const newHist = history.slice(0, historyIdx + 1);
    newHist.push(resolved);
    setHistory(newHist);
    setHistoryIdx(newHist.length - 1);
  };

  const navigateUp = () => {
    if (currentPath === '/') return;
    const parts = currentPath.split('/').filter(Boolean);
    parts.pop();
    const parent = parts.length === 0 ? '/' : '/' + parts.join('/');
    navigateTo(parent);
  };

  const handleItemClick = (item: FSNode) => {
    sound.playClick();
    setSelectedItem(item);
  };

  const handleItemDoubleClick = (item: FSNode) => {
    if (item.type === 'dir') {
      navigateTo(item.path);
    } else {
      sound.playWindowAction();
      onOpenFile?.(item.path);
    }
  };

  const handleDelete = (item: FSNode) => {
    sound.playWindowAction();
    vfs.deleteNode(item.path, true);
    refreshItems(currentPath);
  };

  const handleCreateFolder = () => {
    if (!newFolderName.trim()) return;
    const path = vfs.resolvePath(currentPath, newFolderName.trim());
    vfs.createDir(path, true, 'alarm');
    setIsCreatingFolder(false);
    setNewFolderName('');
    refreshItems(currentPath);
    sound.playClick();
  };

  const handleCreateFile = () => {
    if (!newFileName.trim()) return;
    const path = vfs.resolvePath(currentPath, newFileName.trim());
    vfs.writeFile(path, '# Arch Linux file\n', 'alarm');
    setIsCreatingFile(false);
    setNewFileName('');
    refreshItems(currentPath);
    sound.playClick();
  };

  const getFileIcon = (item: FSNode) => {
    if (item.type === 'dir') {
      return <ArchHomeFolderIcon size={viewMode === 'grid' ? 36 : 18} />;
    }
    const name = item.name.toLowerCase();
    if (name.endsWith('.sh') || name.endsWith('.py') || name.endsWith('.js') || name.endsWith('.ts')) {
      return <FileCode size={viewMode === 'grid' ? 32 : 18} className="text-amber-300/90" />;
    }
    if (name.endsWith('.txt') || name.endsWith('.md') || name.endsWith('.conf')) {
      return <ArchDocumentIcon size={viewMode === 'grid' ? 34 : 18} />;
    }
    if (name.endsWith('.png') || name.endsWith('.jpg') || name.endsWith('.svg')) {
      return <Image size={viewMode === 'grid' ? 32 : 18} className="text-zinc-300" />;
    }
    if (name.endsWith('.mp3') || name.endsWith('.flac')) {
      return <Music size={viewMode === 'grid' ? 32 : 18} className="text-zinc-300" />;
    }
    return <File size={viewMode === 'grid' ? 32 : 18} className="text-zinc-400" />;
  };

  const sidebarShortcuts = [
    { label: 'Home', path: '/home/alarm', icon: Home },
    { label: 'Desktop', path: '/home/alarm/Desktop', icon: HardDrive },
    { label: 'Games', path: '/home/alarm/Games', icon: Gamepad2 },
    { label: 'Documents', path: '/home/alarm/Documents', icon: FileText },
    { label: 'Downloads', path: '/home/alarm/Downloads', icon: Download },
    { label: 'Root (/)', path: '/', icon: HardDrive },
    { label: 'Boot (/boot)', path: '/boot', icon: Folder },
    { label: 'Etc (/etc)', path: '/etc', icon: Folder },
    { label: 'Logs (/var/log)', path: '/var/log', icon: Folder },
  ];

  const pathParts = currentPath.split('/').filter(Boolean);

  const filteredItems = items.filter(i =>
    i.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="flex-1 flex flex-col bg-[#18181b] text-zinc-100 select-none overflow-hidden">
      {/* Top Control Toolbar */}
      <div className="h-10 bg-[#222226] border-b border-white/[0.07] px-3 flex items-center justify-between shrink-0 gap-2">
        <div className="flex items-center gap-1.5 flex-1 min-w-0">
          <button
            onClick={navigateUp}
            disabled={currentPath === '/'}
            title="Go to Parent Folder"
            className="p-1.5 rounded-lg hover:bg-white/[0.08] disabled:opacity-30 text-zinc-300 hover:text-white transition-colors"
          >
            <ArrowUp size={16} />
          </button>
          <button
            onClick={() => refreshItems(currentPath)}
            title="Refresh"
            className="p-1.5 rounded-lg hover:bg-white/[0.08] text-zinc-300 hover:text-white transition-colors"
          >
            <RotateCcw size={15} />
          </button>

          {/* Breadcrumb Path Bar */}
          <div className="flex items-center gap-1 px-2.5 py-1 bg-[#18181b] border border-white/[0.08] rounded-lg text-xs flex-1 max-w-md overflow-x-auto">
            <button
              onClick={() => navigateTo('/')}
              className="text-[#7eb3ed] font-semibold hover:underline"
            >
              /
            </button>
            {pathParts.map((part, idx) => {
              const fullPartPath = '/' + pathParts.slice(0, idx + 1).join('/');
              const isLast = idx === pathParts.length - 1;
              return (
                <React.Fragment key={fullPartPath}>
                  <ChevronRight size={12} className="text-zinc-600 shrink-0" />
                  <button
                    onClick={() => navigateTo(fullPartPath)}
                    className={`truncate hover:underline ${
                      isLast ? 'text-zinc-100 font-semibold' : 'text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    {part}
                  </button>
                </React.Fragment>
              );
            })}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            onClick={() => setIsCreatingFolder(true)}
            title="New Folder"
            className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#2a2a30] hover:bg-[#34343c] border border-white/[0.07] text-xs text-zinc-200 transition-colors"
          >
            <FolderPlus size={14} className="text-[#7eb3ed]" />
            <span className="hidden sm:inline">Folder</span>
          </button>

          <button
            onClick={() => setIsCreatingFile(true)}
            title="New File"
            className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#2a2a30] hover:bg-[#34343c] border border-white/[0.07] text-xs text-zinc-200 transition-colors"
          >
            <FilePlus size={14} className="text-amber-300/90" />
            <span className="hidden sm:inline">File</span>
          </button>

          <div className="h-4 w-[1px] bg-white/[0.08] mx-0.5" />

          <button
            onClick={() => setViewMode(viewMode === 'grid' ? 'list' : 'grid')}
            title={`Switch to ${viewMode === 'grid' ? 'List' : 'Grid'} view`}
            className="p-1.5 rounded-lg hover:bg-white/[0.08] text-zinc-400 hover:text-zinc-100 transition-colors"
          >
            {viewMode === 'grid' ? <List size={16} /> : <Grid size={16} />}
          </button>

          <div className="relative">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-zinc-500" />
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Search..."
              className="w-28 focus:w-36 transition-all bg-[#18181b] border border-white/[0.08] rounded-lg pl-7 pr-2 py-1 text-xs text-zinc-200 placeholder-zinc-600 focus:outline-none focus:border-[#7eb3ed]/60"
            />
          </div>
        </div>
      </div>

      {/* Main Body */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left Sidebar */}
        <div className="w-44 bg-[#141416] border-r border-white/[0.06] p-2 flex flex-col gap-1 overflow-y-auto shrink-0">
          <span className="text-[10px] font-semibold text-zinc-500 uppercase tracking-wider px-2 py-1">
            Places
          </span>
          {sidebarShortcuts.map(item => {
            const Icon = item.icon;
            const isCurr = currentPath === item.path;
            return (
              <button
                key={item.label}
                onClick={() => navigateTo(item.path)}
                className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs font-medium text-left transition-colors ${
                  isCurr
                    ? 'bg-white/10 text-zinc-100 font-semibold'
                    : 'text-zinc-400 hover:bg-white/[0.05] hover:text-zinc-200'
                }`}
              >
                <Icon size={14} className={isCurr ? 'text-[#7eb3ed]' : 'text-zinc-500'} />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}

          <div className="mt-auto p-2 border-t border-white/[0.06] text-[10px] text-zinc-500 font-mono">
            Arch Linux ext4<br />
            49.2 GiB Free
          </div>
        </div>

        {/* Right Content Area */}
        <div
          onClick={() => setSelectedItem(null)}
          className="flex-1 p-3 overflow-y-auto bg-[#18181b]"
        >
          {isCreatingFolder && (
            <div className="mb-3 p-3 bg-[#222226] border border-white/[0.1] rounded-xl flex items-center gap-2">
              <FolderPlus size={18} className="text-[#7eb3ed]" />
              <input
                type="text"
                autoFocus
                value={newFolderName}
                onChange={e => setNewFolderName(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleCreateFolder()}
                placeholder="New Folder Name"
                className="flex-1 bg-[#18181b] border border-white/[0.1] rounded-lg px-2.5 py-1 text-xs text-white focus:outline-none focus:border-[#7eb3ed]/60"
              />
              <button
                onClick={handleCreateFolder}
                className="px-3 py-1 rounded-lg bg-[#649bd4] text-zinc-950 font-semibold text-xs hover:bg-[#77ace2]"
              >
                Create
              </button>
              <button
                onClick={() => setIsCreatingFolder(false)}
                className="px-2 py-1 rounded-lg bg-[#2e2e34] text-zinc-300 text-xs hover:text-white"
              >
                Cancel
              </button>
            </div>
          )}

          {isCreatingFile && (
            <div className="mb-3 p-3 bg-[#222226] border border-white/[0.1] rounded-xl flex items-center gap-2">
              <FilePlus size={18} className="text-amber-300/90" />
              <input
                type="text"
                autoFocus
                value={newFileName}
                onChange={e => setNewFileName(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleCreateFile()}
                placeholder="New File Name (e.g. script.sh, notes.txt)"
                className="flex-1 bg-[#18181b] border border-white/[0.1] rounded-lg px-2.5 py-1 text-xs text-white focus:outline-none focus:border-[#7eb3ed]/60"
              />
              <button
                onClick={handleCreateFile}
                className="px-3 py-1 rounded-lg bg-[#649bd4] text-zinc-950 font-semibold text-xs hover:bg-[#77ace2]"
              >
                Create
              </button>
              <button
                onClick={() => setIsCreatingFile(false)}
                className="px-2 py-1 rounded-lg bg-[#2e2e34] text-zinc-300 text-xs hover:text-white"
              >
                Cancel
              </button>
            </div>
          )}

          {filteredItems.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center text-zinc-500">
              <Folder size={36} className="opacity-30 text-zinc-400 mb-2" />
              <p className="text-xs">Folder is empty</p>
            </div>
          ) : viewMode === 'grid' ? (
            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-2.5">
              {filteredItems.map(item => {
                const isSelected = selectedItem?.path === item.path;
                return (
                  <div
                    key={item.path}
                    onClick={e => {
                      e.stopPropagation();
                      handleItemClick(item);
                    }}
                    onDoubleClick={e => {
                      e.stopPropagation();
                      handleItemDoubleClick(item);
                    }}
                    className={`p-3 rounded-xl flex flex-col items-center text-center cursor-pointer transition-colors border ${
                      isSelected
                        ? 'bg-white/10 border-white/20'
                        : 'hover:bg-white/[0.04] border-transparent'
                    }`}
                  >
                    <div className="mb-2">{getFileIcon(item)}</div>
                    <span className="text-xs font-medium text-zinc-200 line-clamp-2 break-all leading-tight">
                      {item.name}
                    </span>
                    <span className="text-[10px] text-zinc-500 font-mono mt-1">
                      {item.type === 'dir' ? 'Folder' : `${item.size} B`}
                    </span>
                  </div>
                );
              })}
            </div>
          ) : (
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="border-b border-white/[0.06] text-zinc-500 font-mono text-[11px]">
                  <th className="py-2 px-3">Name</th>
                  <th className="py-2 px-3">Size</th>
                  <th className="py-2 px-3">Permissions</th>
                  <th className="py-2 px-3">Owner</th>
                  <th className="py-2 px-3">Modified</th>
                </tr>
              </thead>
              <tbody>
                {filteredItems.map(item => {
                  const isSelected = selectedItem?.path === item.path;
                  return (
                    <tr
                      key={item.path}
                      onClick={e => {
                        e.stopPropagation();
                        handleItemClick(item);
                      }}
                      onDoubleClick={e => {
                        e.stopPropagation();
                        handleItemDoubleClick(item);
                      }}
                      className={`cursor-pointer transition-colors border-b border-white/[0.04] ${
                        isSelected
                          ? 'bg-white/10 text-zinc-100'
                          : 'hover:bg-white/[0.04] text-zinc-300'
                      }`}
                    >
                      <td className="py-2 px-3 flex items-center gap-2">
                        {getFileIcon(item)}
                        <span className="font-medium text-zinc-100">{item.name}</span>
                      </td>
                      <td className="py-2 px-3 font-mono text-zinc-400">
                        {item.type === 'dir' ? '-' : `${item.size} B`}
                      </td>
                      <td className="py-2 px-3 font-mono text-zinc-500">{item.permissions}</td>
                      <td className="py-2 px-3 font-mono text-zinc-500">{item.owner}</td>
                      <td className="py-2 px-3 font-mono text-zinc-500">{item.modified}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Bottom Statusbar */}
      <div className="h-8 bg-[#1e1e22] border-t border-white/[0.06] px-3 flex items-center justify-between text-xs font-mono text-zinc-400">
        <div>
          {items.length} items ({filteredItems.filter(i => i.type === 'file').length} files, {filteredItems.filter(i => i.type === 'dir').length} folders)
        </div>

        {selectedItem && (
          <div className="flex items-center gap-3">
            <span className="text-zinc-200 truncate max-w-xs">{selectedItem.name}</span>
            {selectedItem.type === 'file' && (
              <button
                onClick={() => onOpenFile?.(selectedItem.path)}
                className="text-[#7eb3ed] hover:underline flex items-center gap-1"
              >
                <FileEdit size={12} />
                Edit
              </button>
            )}
            <button
              onClick={() => setShowProperties(selectedItem)}
              className="text-zinc-300 hover:underline flex items-center gap-1"
            >
              <Info size={12} />
              Properties
            </button>
            <button
              onClick={() => handleDelete(selectedItem)}
              className="text-rose-400 hover:underline flex items-center gap-1"
            >
              <Trash2 size={12} />
              Delete
            </button>
          </div>
        )}
      </div>

      {showProperties && (
        <div
          onClick={() => setShowProperties(null)}
          className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4"
        >
          <div
            onClick={e => e.stopPropagation()}
            className="w-80 bg-[#222226] border border-white/[0.1] rounded-2xl p-4 flex flex-col gap-3 shadow-2xl"
          >
            <div className="flex items-center gap-2 pb-2 border-b border-white/[0.07]">
              <Info size={16} className="text-[#7eb3ed]" />
              <span className="font-semibold text-sm text-zinc-100">Item Properties</span>
            </div>

            <div className="space-y-1.5 text-xs">
              <div className="flex justify-between">
                <span className="text-zinc-400">Name:</span>
                <span className="text-zinc-100 font-medium">{showProperties.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-400">Path:</span>
                <span className="text-[#7eb3ed] font-mono truncate max-w-[160px]">{showProperties.path}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-400">Type:</span>
                <span className="text-zinc-200">{showProperties.type === 'dir' ? 'Directory' : 'File'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-400">Size:</span>
                <span className="text-zinc-200 font-mono">{showProperties.size} bytes</span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-400">Permissions:</span>
                <span className="text-zinc-200 font-mono">{showProperties.permissions}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-400">Owner:</span>
                <span className="text-zinc-200 font-mono">{showProperties.owner}:{showProperties.group}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-400">Modified:</span>
                <span className="text-zinc-200 font-mono">{showProperties.modified}</span>
              </div>
            </div>

            <button
              onClick={() => setShowProperties(null)}
              className="mt-2 w-full py-1.5 rounded-xl bg-[#2e2e34] hover:bg-[#383840] text-xs font-semibold text-zinc-100 transition-colors"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
