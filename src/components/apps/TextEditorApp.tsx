import React, { useState, useEffect } from 'react';
import { Save, FilePlus, FolderOpen } from 'lucide-react';
import { vfs } from '../../system/filesystem';
import { sound } from '../../utils/audio';

interface TextEditorAppProps {
  initialFilePath?: string;
  onNotification?: (title: string, message: string, type: 'info' | 'success' | 'warning' | 'error') => void;
}

export const TextEditorApp: React.FC<TextEditorAppProps> = ({
  initialFilePath = '/home/alarm/Desktop/Welcome_Arch_ARM.txt',
  onNotification,
}) => {
  const [filePath, setFilePath] = useState(initialFilePath);
  const [content, setContent] = useState('');
  const [isSaved, setIsSaved] = useState(true);
  const [isOpening, setIsOpening] = useState(false);
  const [openInput, setOpenInput] = useState(initialFilePath);

  useEffect(() => {
    if (vfs.exists(filePath)) {
      const data = vfs.readFile(filePath) || '';
      setContent(data);
      setIsSaved(true);
    }
  }, [filePath]);

  const handleSave = () => {
    sound.playClick();
    vfs.writeFile(filePath, content, 'alarm');
    setIsSaved(true);
    sound.playNotification();
    onNotification?.(
      'File Saved',
      `Successfully saved ${filePath} (${content.length} bytes)`,
      'success'
    );
  };

  const handleOpenPrompt = () => {
    if (!vfs.exists(openInput)) {
      onNotification?.('File Not Found', `Cannot find file '${openInput}'`, 'error');
      return;
    }
    setFilePath(openInput);
    setIsOpening(false);
    sound.playClick();
  };

  const lines = content.split('\n');

  return (
    <div className="flex-1 flex flex-col bg-[#141416] text-zinc-100 select-none overflow-hidden">
      {/* Editor Toolbar */}
      <div className="h-10 bg-[#222226] border-b border-white/[0.07] px-3 flex items-center justify-between shrink-0 gap-2">
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => {
              sound.playClick();
              setFilePath('/home/alarm/untitled.txt');
              setContent('');
              setIsSaved(false);
            }}
            className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#2a2a30] hover:bg-[#34343c] text-xs text-zinc-200 transition-colors"
          >
            <FilePlus size={13} className="text-[#7eb3ed]" />
            <span>New</span>
          </button>

          <button
            onClick={() => setIsOpening(true)}
            className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#2a2a30] hover:bg-[#34343c] text-xs text-zinc-200 transition-colors"
          >
            <FolderOpen size={13} className="text-amber-300/90" />
            <span>Open</span>
          </button>

          <button
            onClick={handleSave}
            className="flex items-center gap-1 px-3 py-1 rounded-lg bg-[#649bd4] hover:bg-[#77ace2] text-zinc-950 font-semibold text-xs transition-colors"
          >
            <Save size={13} />
            <span>Save</span>
          </button>
        </div>

        <div className="flex items-center gap-2 text-xs font-mono text-zinc-400 truncate max-w-sm">
          <span className="text-zinc-200 font-semibold">{filePath}</span>
          {!isSaved && <span className="w-2 h-2 rounded-full bg-amber-400" title="Unsaved changes" />}
        </div>
      </div>

      {isOpening && (
        <div className="p-2.5 bg-[#1e1e22] border-b border-white/[0.08] flex items-center gap-2">
          <span className="text-xs text-zinc-300 font-medium">Path:</span>
          <input
            type="text"
            value={openInput}
            onChange={e => setOpenInput(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleOpenPrompt()}
            className="flex-1 bg-[#141416] border border-white/[0.1] rounded-lg px-2.5 py-1 text-xs text-white focus:outline-none focus:border-[#7eb3ed]/60 font-mono"
          />
          <button
            onClick={handleOpenPrompt}
            className="px-3 py-1 bg-[#649bd4] text-zinc-950 font-semibold rounded-lg text-xs hover:bg-[#77ace2]"
          >
            Open
          </button>
          <button
            onClick={() => setIsOpening(false)}
            className="px-2 py-1 bg-[#2a2a30] text-zinc-300 rounded-lg text-xs hover:text-white"
          >
            Cancel
          </button>
        </div>
      )}

      <div className="flex-1 flex overflow-hidden font-terminal text-xs">
        <div className="w-12 bg-[#141416] border-r border-white/[0.06] py-3 text-right pr-3 select-none text-zinc-600 font-mono shrink-0">
          {lines.map((_, i) => (
            <div key={i} className="leading-5 h-5 text-[11px]">
              {i + 1}
            </div>
          ))}
        </div>

        <textarea
          value={content}
          onChange={e => {
            setContent(e.target.value);
            setIsSaved(false);
          }}
          spellCheck={false}
          className="flex-1 bg-transparent p-3 text-zinc-200 focus:outline-none resize-none leading-5 font-terminal text-xs overflow-y-auto selection:bg-[#649bd4]/30 select-text"
        />
      </div>

      <div className="h-6 bg-[#1e1e22] border-t border-white/[0.06] px-3 flex items-center justify-between text-[11px] font-mono text-zinc-400 shrink-0">
        <div className="flex items-center gap-4">
          <span>Lines: {lines.length}</span>
          <span>Characters: {content.length}</span>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-[#7eb3ed]">UTF-8</span>
          <span>Spaces: 4</span>
          <span>Kate (Arch aarch64)</span>
        </div>
      </div>
    </div>
  );
};
