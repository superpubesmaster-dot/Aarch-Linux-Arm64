import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Play,
  Hammer,
  Save,
  FolderPlus,
  FilePlus,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Smartphone,
  RotateCw,
  FileCode2,
  FlaskConical,
  X,
  PanelRightClose,
  PanelRightOpen,
  PackageCheck,
  ShieldCheck,
  Minimize2,
} from 'lucide-react';
import { HostDeployModal } from './HostDeployModal';
import { vfs } from '../../system/filesystem';
import {
  ANDROID_PROJECTS_ROOT,
  ANDROID_TEMPLATES,
  AndroidBuildResult,
  AndroidTemplateId,
  AndroidTestCaseResult,
  BuildVariant,
  DeviceProfileId,
  VIRTUAL_DEVICE_PROFILES,
  compileAndroidProject,
  createProjectFilesMap,
  parseProjectPreview,
  runAndroidUnitTests,
  sanitizeProjectSlug,
  tokenizeCodeLine,
} from '../../utils/androidIde';
import { sound } from '../../utils/audio';

interface AndroidStudioAppProps {
  onNotification?: (title: string, message: string, type?: 'info' | 'success' | 'warning' | 'error') => void;
}

type BottomTab = 'build' | 'problems' | 'logcat' | 'tests';

interface LogcatLine {
  id: string;
  time: string;
  level: 'I' | 'W' | 'E' | 'D';
  tag: string;
  message: string;
}

function listProjectSlugsFromVfs(): string[] {
  if (!vfs.isDir(ANDROID_PROJECTS_ROOT)) {
    vfs.createDir(ANDROID_PROJECTS_ROOT, true, 'alarm');
  }
  return vfs
    .listDir(ANDROID_PROJECTS_ROOT)
    .filter(n => n.type === 'dir')
    .map(n => n.name)
    .sort((a, b) => a.localeCompare(b));
}

function collectProjectFiles(projectSlug: string): Record<string, string> {
  const base = `${ANDROID_PROJECTS_ROOT}/${projectSlug}`;
  const prefix = `${base}/`;
  const allNodes = vfs.getAllNodes();
  const files: Record<string, string> = {};

  for (const [fullPath, node] of Object.entries(allNodes)) {
    if (node.type === 'file' && fullPath.startsWith(prefix)) {
      const rel = fullPath.slice(prefix.length);
      if (!rel.endsWith('.apk')) {
        files[rel] = node.content ?? '';
      }
    }
  }
  return files;
}

function tokenColorClass(kind: ReturnType<typeof tokenizeCodeLine>[number]['kind']): string {
  switch (kind) {
    case 'keyword':
      return 'text-[#7eb3ed] font-medium';
    case 'annotation':
      return 'text-amber-300';
    case 'type':
      return 'text-sky-300';
    case 'string':
      return 'text-emerald-300';
    case 'number':
      return 'text-orange-300';
    case 'comment':
      return 'text-zinc-500 italic';
    default:
      return 'text-zinc-200';
  }
}

export const AndroidStudioApp: React.FC<AndroidStudioAppProps> = ({ onNotification }) => {
  const [projects, setProjects] = useState<string[]>(() => listProjectSlugsFromVfs());
  const [activeProject, setActiveProject] = useState<string>(() => {
    const list = listProjectSlugsFromVfs();
    return list.includes('ArchComposeStarter') ? 'ArchComposeStarter' : list[0] || 'ArchComposeStarter';
  });

  const [filesMap, setFilesMap] = useState<Record<string, string>>(() =>
    collectProjectFiles(activeProject)
  );
  const [openTabs, setOpenTabs] = useState<string[]>([]);
  const [activeFile, setActiveFile] = useState<string>('');
  const [dirtyFiles, setDirtyFiles] = useState<Record<string, boolean>>({});
  const [cursorPos, setCursorPos] = useState({ ln: 1, col: 1 });

  // Build, variant, emulator & panels state
  const [variant, setVariant] = useState<BuildVariant>('debug');
  const [deviceProfileId, setDeviceProfileId] = useState<DeviceProfileId>('pixel-9-arm64');
  const [isLandscape, setIsLandscape] = useState(false);
  const [showEmulator, setShowEmulator] = useState(true);
  const [bottomTab, setBottomTab] = useState<BottomTab>('build');
  const [isBuilding, setIsBuilding] = useState(false);

  const [buildResult, setBuildResult] = useState<AndroidBuildResult | null>(null);
  const [deployedPreview, setDeployedPreview] = useState(() =>
    parseProjectPreview(collectProjectFiles(activeProject))
  );
  const [emulatorCounter, setEmulatorCounter] = useState(1);
  const [testResults, setTestResults] = useState<AndroidTestCaseResult[]>([]);
  const [logcat, setLogcat] = useState<LogcatLine[]>([]);
  const [logLevelFilter, setLogLevelFilter] = useState<'ALL' | 'I' | 'W' | 'E'>('ALL');

  // Inline modals for New Project & New File
  const [showNewProjectModal, setShowNewProjectModal] = useState(false);
  const [newProjName, setNewProjName] = useState('PocketTrackerApp');
  const [newProjPkg, setNewProjPkg] = useState('org.archarm.pockettracker');
  const [newProjTemplate, setNewProjTemplate] = useState<AndroidTemplateId>('compose-app');

  const [showNewFileInput, setShowNewFileInput] = useState(false);
  const [newFileName, setNewFileName] = useState('Helper.kt');
  const [showHostDeployModal, setShowHostDeployModal] = useState(false);
  const [isHostFullscreen, setIsHostFullscreen] = useState(false);

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const highlightRef = useRef<HTMLDivElement>(null);
  const gutterRef = useRef<HTMLDivElement>(null);

  const appendLog = (level: LogcatLine['level'], tag: string, message: string) => {
    const now = new Date();
    const time = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(
      2,
      '0'
    )}:${String(now.getSeconds()).padStart(2, '0')}`;
    setLogcat(prev =>
      [{ id: `${Date.now()}-${Math.random()}`, time, level, tag, message }, ...prev].slice(0, 80)
    );
  };

  // Load project files cleanly when switching active project
  useEffect(() => {
    const loaded = collectProjectFiles(activeProject);
    setFilesMap(loaded);
    setDirtyFiles({});
    const keys = Object.keys(loaded).sort((a, b) => a.localeCompare(b));
    const defaultFile =
      keys.find(k => k.endsWith('MainActivity.kt')) ||
      keys.find(k => k === 'app/build.gradle.kts') ||
      keys[0] ||
      '';
    setActiveFile(defaultFile);
    setOpenTabs(defaultFile ? [defaultFile] : []);
    setDeployedPreview(parseProjectPreview(loaded));
    const initialBuild = compileAndroidProject(activeProject, loaded, variant);
    setBuildResult(initialBuild);
    appendLog('I', 'GradleSync', `Project ${activeProject} synced on aarch64 (Gradle 8.11.1).`);
  }, [activeProject]);

  const sortedFilePaths = useMemo(() => {
    return Object.keys(filesMap).sort((a, b) => a.localeCompare(b));
  }, [filesMap]);

  const currentCode = activeFile ? filesMap[activeFile] ?? '' : '';
  const codeLines = useMemo(() => currentCode.split('\n'), [currentCode]);

  const activeErrorLines = useMemo(() => {
    const set = new Set<number>();
    if (!buildResult || !activeFile) return set;
    for (const d of buildResult.diagnostics) {
      if (d.file === activeFile && d.severity === 'error') {
        set.add(d.line);
      }
    }
    return set;
  }, [buildResult, activeFile]);

  const handleSelectFile = (relPath: string) => {
    sound.playClick();
    setActiveFile(relPath);
    setOpenTabs(prev => (prev.includes(relPath) ? prev : [...prev, relPath]));
    setCursorPos({ ln: 1, col: 1 });
  };

  const handleCloseTab = (relPath: string, e: React.MouseEvent) => {
    e.stopPropagation();
    sound.playClick();
    const remaining = openTabs.filter(t => t !== relPath);
    setOpenTabs(remaining);
    if (activeFile === relPath) {
      setActiveFile(remaining[remaining.length - 1] || '');
    }
  };

  const handleCodeChange = (nextVal: string) => {
    if (!activeFile) return;
    setFilesMap(prev => ({ ...prev, [activeFile]: nextVal }));
    setDirtyFiles(prev => ({ ...prev, [activeFile]: true }));
  };

  const saveAllDirtyToVfs = (targetMap = filesMap) => {
    const base = `${ANDROID_PROJECTS_ROOT}/${activeProject}`;
    for (const [relPath, content] of Object.entries(targetMap)) {
      if (dirtyFiles[relPath] || !vfs.exists(`${base}/${relPath}`)) {
        vfs.writeFile(`${base}/${relPath}`, content, 'alarm');
      }
    }
    setDirtyFiles({});
  };

  const handleSaveCurrent = () => {
    if (!activeFile) return;
    sound.playClick();
    const fullPath = `${ANDROID_PROJECTS_ROOT}/${activeProject}/${activeFile}`;
    vfs.writeFile(fullPath, filesMap[activeFile] ?? '', 'alarm');
    setDirtyFiles(prev => ({ ...prev, [activeFile]: false }));
    appendLog('D', 'VFS', `Saved ${activeFile} to Arch Linux ARM filesystem.`);
  };

  const handleBuildOrRun = (deployToEmulator: boolean) => {
    sound.playClick();
    setIsBuilding(true);
    saveAllDirtyToVfs();

    const result = compileAndroidProject(activeProject, filesMap, variant);
    setBuildResult(result);

    if (result.success && result.outputApkPath) {
      const apkStub = `PK\x03\x04 Arch ARM64 APK (${result.applicationId} v${result.versionName}, ${result.apkSizeKb} KB, abi=${result.abi})`;
      vfs.writeFile(result.outputApkPath, apkStub, 'alarm');
      appendLog(
        'I',
        'GradleBuild',
        `${variant} APK packaged in ${result.durationMs}ms -> ${result.outputApkPath.split('/').pop()}`
      );

      if (deployToEmulator) {
        const preview = parseProjectPreview(filesMap);
        setDeployedPreview(preview);
        setShowEmulator(true);
        appendLog(
          'I',
          'ActivityManager',
          `Launched ${preview.applicationId}/.MainActivity on ${deviceProfileId} (arm64-v8a)`
        );
        onNotification?.(
          'APK Built & Launched',
          `${preview.appName} deployed to ARM64 Virtual Device (${result.durationMs}ms).`,
          'success'
        );
      } else {
        setBottomTab('build');
        onNotification?.(
          'Gradle Build Succeeded',
          `Compiled ${activeProject} (${result.apkSizeKb} KB arm64-v8a APK).`,
          'success'
        );
      }
    } else {
      setBottomTab('problems');
      const firstErr = result.diagnostics.find(d => d.severity === 'error');
      appendLog(
        'E',
        'Kotlinc',
        firstErr ? `${firstErr.file}:${firstErr.line} - ${firstErr.message}` : 'Compilation failed.'
      );
      onNotification?.('Build Failed', firstErr?.message || 'Check Problems tab for syntax errors.', 'error');
    }

    setIsBuilding(false);
  };

  const handleRunTests = () => {
    sound.playClick();
    saveAllDirtyToVfs();
    const res = runAndroidUnitTests(filesMap);
    setTestResults(res);
    setBottomTab('tests');
    const passed = res.filter(r => r.passed).length;
    appendLog('I', 'JUnitRunner', `Executed ${res.length} tests (${passed} passed).`);
  };

  const handleCreateProject = (e: React.FormEvent) => {
    e.preventDefault();
    const slug = sanitizeProjectSlug(newProjName);
    const createdFiles = createProjectFilesMap(newProjName, newProjTemplate, newProjPkg);
    const base = `${ANDROID_PROJECTS_ROOT}/${slug}`;
    for (const [relPath, content] of Object.entries(createdFiles)) {
      vfs.writeFile(`${base}/${relPath}`, content, 'alarm');
    }
    sound.playWindowAction();
    setProjects(listProjectSlugsFromVfs());
    setActiveProject(slug);
    setShowNewProjectModal(false);
    onNotification?.('Android Project Created', `Scaffolded ${slug} at ${base}.`, 'success');
  };

  const handleCreateFile = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = newFileName.trim().replace(/^\/+/, '');
    if (!cleanName) return;
    sound.playClick();

    const pkgMatch = (filesMap['app/build.gradle.kts'] || '').match(/applicationId\s*=\s*"([^"]+)"/);
    const pkg = pkgMatch?.[1] || 'org.archarm.portableapp';
    const pkgPath = pkg.replace(/\./g, '/');

    const relPath = cleanName.includes('/')
      ? cleanName
      : cleanName.endsWith('.xml')
      ? `app/src/main/res/values/${cleanName}`
      : `app/src/main/java/${pkgPath}/${cleanName.endsWith('.kt') ? cleanName : `${cleanName}.kt`}`;

    const starterContent = relPath.endsWith('.xml')
      ? `<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <string name="custom_label">Hello ARM64</string>\n</resources>\n`
      : `package ${pkg}\n\nclass ${cleanName.replace(/\.kt$/i, '').replace(/[^A-Za-z0-9_]/g, '') || 'Helper'} {\n    fun info(): String = "Built on Arch Linux ARM"\n}\n`;

    vfs.writeFile(`${ANDROID_PROJECTS_ROOT}/${activeProject}/${relPath}`, starterContent, 'alarm');
    setFilesMap(prev => ({ ...prev, [relPath]: starterContent }));
    setOpenTabs(prev => (prev.includes(relPath) ? prev : [...prev, relPath]));
    setActiveFile(relPath);
    setShowNewFileInput(false);
    setNewFileName('Helper.kt');
  };

  const handleEditorScroll = () => {
    if (!textareaRef.current) return;
    const { scrollTop, scrollLeft } = textareaRef.current;
    if (highlightRef.current) {
      highlightRef.current.scrollTop = scrollTop;
      highlightRef.current.scrollLeft = scrollLeft;
    }
    if (gutterRef.current) {
      gutterRef.current.scrollTop = scrollTop;
    }
  };

  const handleCursorUpdate = () => {
    const el = textareaRef.current;
    if (!el) return;
    const before = el.value.slice(0, el.selectionStart);
    const lines = before.split('\n');
    setCursorPos({ ln: lines.length, col: (lines[lines.length - 1]?.length || 0) + 1 });
  };

  const handleEditorKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
      e.preventDefault();
      handleSaveCurrent();
      return;
    }
    if (e.key === 'Tab') {
      e.preventDefault();
      const el = e.currentTarget;
      const start = el.selectionStart;
      const end = el.selectionEnd;
      const next = el.value.slice(0, start) + '    ' + el.value.slice(end);
      handleCodeChange(next);
      requestAnimationFrame(() => {
        if (textareaRef.current) {
          textareaRef.current.selectionStart = textareaRef.current.selectionEnd = start + 4;
        }
      });
    }
  };

  const activeDevice =
    VIRTUAL_DEVICE_PROFILES.find(d => d.id === deviceProfileId) || VIRTUAL_DEVICE_PROFILES[0];
  const problemCount = buildResult?.diagnostics.filter(d => d.severity !== 'info').length || 0;
  const filteredLogcat = useMemo(
    () => logcat.filter(l => logLevelFilter === 'ALL' || l.level === logLevelFilter),
    [logcat, logLevelFilter]
  );

  const handleLaunchHostFullscreen = () => {
    saveAllDirtyToVfs();
    const compiled = compileAndroidProject(activeProject, filesMap, variant);
    setBuildResult(compiled);
    if (!compiled.success) {
      setBottomTab('problems');
      onNotification?.(
        'Cannot Launch Host Screen',
        'Fix compilation errors in Problems tab before launching natively.',
        'error'
      );
      return;
    }
    const preview = parseProjectPreview(filesMap);
    setDeployedPreview(preview);
    setIsHostFullscreen(true);
    appendLog(
      'I',
      'HostRuntime',
      `Launched sandboxed fullscreen host screen for ${preview.applicationId} (0 host data permissions).`
    );
    try {
      if (document.documentElement.requestFullscreen && !document.fullscreenElement) {
        void document.documentElement.requestFullscreen().catch(() => {});
      }
    } catch {
      // ignore iframe fullscreen restriction; fixed inset-0 overlay remains active
    }
  };

  const handleExitHostFullscreen = () => {
    sound.playClick();
    setIsHostFullscreen(false);
    try {
      if (document.fullscreenElement && document.exitFullscreen) {
        void document.exitFullscreen().catch(() => {});
      }
    } catch {
      // ignore
    }
  };

  return (
    <div className="flex-1 flex flex-col bg-[#141416] text-zinc-100 select-none overflow-hidden relative">
      {/* Top IDE Toolbar */}
      <header className="h-11 bg-[#1b1b1f] border-b border-white/[0.07] px-3 flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <select
            aria-label="Active Android Project"
            value={activeProject}
            onChange={e => setActiveProject(e.target.value)}
            className="bg-[#141416] border border-white/[0.08] rounded-lg px-2.5 py-1 text-xs font-medium text-zinc-100 focus:outline-none focus:border-[#7eb3ed]/60 cursor-pointer max-w-[180px]"
          >
            {projects.map(p => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => {
              sound.playClick();
              setShowNewProjectModal(true);
            }}
            title="Create New Android Project"
            className="px-2.5 py-1 rounded-lg bg-[#25252b] hover:bg-[#303038] border border-white/[0.07] text-xs text-zinc-200 flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <FolderPlus size={13} className="text-[#7eb3ed]" />
            <span>New Project</span>
          </button>

          <div className="h-4 w-[1px] bg-white/[0.08] mx-0.5" />

          <div className="flex items-center bg-[#141416] border border-white/[0.07] rounded-lg p-0.5">
            {(['debug', 'release'] as const).map(v => (
              <button
                key={v}
                type="button"
                onClick={() => {
                  sound.playClick();
                  setVariant(v);
                }}
                className={`px-2 py-0.5 rounded-md text-[11px] font-medium capitalize transition-colors cursor-pointer whitespace-nowrap ${
                  variant === v ? 'bg-[#2a2a31] text-zinc-100' : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                {v}
              </button>
            ))}
          </div>

          <select
            aria-label="Target Virtual Android Device"
            value={deviceProfileId}
            onChange={e => setDeviceProfileId(e.target.value as DeviceProfileId)}
            className="hidden xl:block bg-[#141416] border border-white/[0.08] rounded-lg px-2 py-1 text-[11px] text-zinc-300 focus:outline-none cursor-pointer"
          >
            {VIRTUAL_DEVICE_PROFILES.map(d => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
        </div>

        {/* Right Primary Build / Run Controls */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={handleSaveCurrent}
            disabled={!activeFile || !dirtyFiles[activeFile]}
            className="px-2.5 py-1.5 rounded-lg bg-[#25252b] hover:bg-[#303038] disabled:opacity-45 border border-white/[0.07] text-xs text-zinc-200 flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Save size={12} />
            <span>Save</span>
          </button>

          <button
            type="button"
            onClick={() => handleBuildOrRun(false)}
            disabled={isBuilding}
            className="px-2.5 py-1.5 rounded-lg bg-[#25252b] hover:bg-[#303038] border border-white/[0.07] text-xs text-zinc-100 flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Hammer size={12} className="text-[#7eb3ed]" />
            <span>Build APK</span>
          </button>

          <button
            type="button"
            onClick={handleRunTests}
            className="px-2.5 py-1.5 rounded-lg bg-[#25252b] hover:bg-[#303038] border border-white/[0.07] text-xs text-zinc-100 flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
          >
            <FlaskConical size={12} className="text-amber-300" />
            <span>Test</span>
          </button>

          <button
            type="button"
            onClick={() => handleBuildOrRun(true)}
            disabled={isBuilding}
            className="px-3 py-1.5 rounded-lg bg-[#4ade80] hover:bg-[#65e896] text-zinc-950 font-semibold text-xs flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Play size={12} fill="currentColor" />
            <span>Run App</span>
          </button>

          <button
            type="button"
            onClick={() => {
              sound.playClick();
              setShowHostDeployModal(true);
            }}
            title="Deploy safely to host phone environment"
            className="px-2.5 py-1.5 rounded-lg bg-[#25252b] hover:bg-[#303038] border border-white/[0.08] text-xs text-zinc-100 flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
          >
            <ShieldCheck size={12} className="text-emerald-400" />
            <span>Deploy Host</span>
          </button>

          <button
            type="button"
            onClick={() => setShowEmulator(prev => !prev)}
            title={showEmulator ? 'Hide Virtual Device Emulator' : 'Show Virtual Device Emulator'}
            className="p-1.5 rounded-lg bg-[#25252b] hover:bg-[#303038] border border-white/[0.07] text-zinc-300 cursor-pointer"
          >
            {showEmulator ? <PanelRightClose size={14} /> : <PanelRightOpen size={14} />}
          </button>
        </div>
      </header>

      {/* Main Three-Column IDE Body */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        {/* 1. Left Project Explorer */}
        <aside className="w-56 shrink-0 bg-[#18181b] border-r border-white/[0.06] flex flex-col min-h-0">
          <div className="px-3 py-2 border-b border-white/[0.06] flex items-center justify-between">
            <span className="text-xs font-semibold text-zinc-200 truncate">Project Files</span>
            <button
              type="button"
              onClick={() => setShowNewFileInput(prev => !prev)}
              title="Add Kotlin or XML file"
              aria-label="New file"
              className="p-1 rounded hover:bg-white/[0.08] text-zinc-400 hover:text-zinc-100 cursor-pointer"
            >
              <FilePlus size={13} />
            </button>
          </div>

          {showNewFileInput && (
            <form onSubmit={handleCreateFile} className="p-2 border-b border-white/[0.06] flex gap-1.5">
              <input
                type="text"
                aria-label="New filename"
                value={newFileName}
                onChange={e => setNewFileName(e.target.value)}
                placeholder="Screen.kt"
                className="flex-1 min-w-0 bg-[#141416] border border-white/[0.1] rounded px-2 py-1 text-[11px] text-zinc-100 focus:outline-none"
              />
              <button
                type="submit"
                className="px-2 py-1 rounded bg-[#649bd4] text-zinc-950 font-semibold text-[11px] cursor-pointer"
              >
                Add
              </button>
            </form>
          )}

          <div className="flex-1 overflow-y-auto p-1.5 space-y-0.5">
            {sortedFilePaths.map(relPath => {
              const fileName = relPath.split('/').pop() || relPath;
              const shortDir = relPath.includes('/')
                ? relPath.substring(0, relPath.lastIndexOf('/'))
                : '';
              const isSelected = activeFile === relPath;
              const isDirty = Boolean(dirtyFiles[relPath]);

              return (
                <button
                  key={relPath}
                  type="button"
                  onClick={() => handleSelectFile(relPath)}
                  title={relPath}
                  className={`w-full px-2.5 py-1.5 rounded-lg text-left transition-colors cursor-pointer flex items-center gap-2 ${
                    isSelected
                      ? 'bg-[#649bd4]/18 text-[#93c5fd]'
                      : 'text-zinc-300 hover:bg-white/[0.05] hover:text-zinc-100'
                  }`}
                >
                  <FileCode2
                    size={13}
                    className={`shrink-0 ${
                      relPath.endsWith('.kt')
                        ? 'text-[#7eb3ed]'
                        : relPath.endsWith('.xml')
                        ? 'text-emerald-400'
                        : 'text-amber-300'
                    }`}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-medium truncate">
                      {fileName}
                      {isDirty ? ' *' : ''}
                    </div>
                    {shortDir && (
                      <div className="text-[10px] text-zinc-500 font-mono truncate">{shortDir}</div>
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          {/* SDK & Toolchain Summary */}
          <div className="p-2.5 border-t border-white/[0.06] text-[11px] text-zinc-400 space-y-1 font-mono tabular-nums">
            <div className="flex justify-between">
              <span>Toolchain</span>
              <span className="text-zinc-200">ARM64 JDK 21</span>
            </div>
            <div className="flex justify-between">
              <span>Gradle</span>
              <span className="text-zinc-200">8.11.1</span>
            </div>
            <div className="flex justify-between">
              <span>Target ABI</span>
              <span className="text-emerald-400">arm64-v8a</span>
            </div>
          </div>
        </aside>

        {/* 2. Center Editor + Bottom Tool Drawer */}
        <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
          {/* Open File Tabs */}
          <div className="h-9 bg-[#18181b] border-b border-white/[0.06] px-2 flex items-center gap-1 overflow-x-auto shrink-0">
            {openTabs.map(tabPath => {
              const name = tabPath.split('/').pop() || tabPath;
              const isTabActive = tabPath === activeFile;
              return (
                <div
                  key={tabPath}
                  onClick={() => setActiveFile(tabPath)}
                  className={`h-7 px-2.5 rounded-md flex items-center gap-2 text-xs cursor-pointer transition-colors shrink-0 ${
                    isTabActive
                      ? 'bg-[#26262c] text-zinc-100 border border-white/[0.08]'
                      : 'text-zinc-400 hover:text-zinc-200 hover:bg-white/[0.04]'
                  }`}
                >
                  <span className="truncate max-w-[140px]">
                    {name}
                    {dirtyFiles[tabPath] ? ' •' : ''}
                  </span>
                  <button
                    type="button"
                    aria-label={`Close ${name}`}
                    onClick={e => handleCloseTab(tabPath, e)}
                    className="text-zinc-500 hover:text-zinc-200 cursor-pointer"
                  >
                    <X size={11} />
                  </button>
                </div>
              );
            })}

            {activeFile && (
              <span className="ml-auto text-[11px] font-mono text-zinc-500 tabular-nums px-2 shrink-0">
                Ln {cursorPos.ln}, Col {cursorPos.col}
              </span>
            )}
          </div>

          {/* Syntax-Highlighted Source Editor */}
          <div className="flex-1 relative flex bg-[#121215] min-h-0 overflow-hidden select-text">
            {!activeFile ? (
              <div className="flex-1 flex flex-col items-center justify-center text-xs text-zinc-500 p-6">
                <p>Select a Kotlin, Gradle, or XML file from Project Files to start coding.</p>
              </div>
            ) : (
              <>
                {/* Line Numbers Gutter */}
                <div
                  ref={gutterRef}
                  aria-hidden="true"
                  className="w-11 shrink-0 bg-[#16161a] border-r border-white/[0.05] py-3 pr-2 text-right font-mono text-[12px] leading-6 text-zinc-500 overflow-hidden tabular-nums select-none"
                >
                  {codeLines.map((_, idx) => {
                    const lineNum = idx + 1;
                    const hasErr = activeErrorLines.has(lineNum);
                    return (
                      <div
                        key={lineNum}
                        className={hasErr ? 'text-rose-400 font-semibold bg-rose-500/15 pr-1' : ''}
                      >
                        {lineNum}
                      </div>
                    );
                  })}
                </div>

                {/* Syntax Backdrop + Editable Textarea */}
                <div className="flex-1 relative min-w-0 overflow-hidden">
                  <div
                    ref={highlightRef}
                    aria-hidden="true"
                    className="absolute inset-0 p-3 font-mono text-[12.5px] leading-6 whitespace-pre overflow-hidden pointer-events-none"
                  >
                    {codeLines.map((line, i) => (
                      <div
                        key={i}
                        className={activeErrorLines.has(i + 1) ? 'bg-rose-500/12' : ''}
                      >
                        {tokenizeCodeLine(line, activeFile).map((tok, tIdx) => (
                          <span key={tIdx} className={tokenColorClass(tok.kind)}>
                            {tok.text}
                          </span>
                        ))}
                      </div>
                    ))}
                  </div>

                  <textarea
                    ref={textareaRef}
                    aria-label="Android source code editor"
                    value={currentCode}
                    onChange={e => handleCodeChange(e.target.value)}
                    onScroll={handleEditorScroll}
                    onKeyDown={handleEditorKeyDown}
                    onClick={handleCursorUpdate}
                    onKeyUp={handleCursorUpdate}
                    spellCheck={false}
                    className="absolute inset-0 w-full h-full p-3 font-mono text-[12.5px] leading-6 whitespace-pre overflow-auto bg-transparent text-transparent caret-zinc-100 focus:outline-none resize-none selection:bg-[#649bd4]/30"
                  />
                </div>
              </>
            )}
          </div>

          {/* Bottom Tool Window (Build, Problems, Logcat, Tests) */}
          <div className="h-44 shrink-0 bg-[#18181b] border-t border-white/[0.08] flex flex-col">
            <div className="h-8 px-2 border-b border-white/[0.06] flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-1">
                {(
                  [
                    { id: 'build' as BottomTab, label: 'Build Output' },
                    { id: 'problems' as BottomTab, label: `Problems (${problemCount})` },
                    { id: 'logcat' as BottomTab, label: 'Logcat' },
                    { id: 'tests' as BottomTab, label: 'Unit Tests' },
                  ]
                ).map(tab => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setBottomTab(tab.id)}
                    className={`px-2.5 py-1 rounded text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                      bottomTab === tab.id
                        ? 'bg-[#282830] text-zinc-100'
                        : 'text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {buildResult && (
                <div className="text-[11px] font-mono tabular-nums flex items-center gap-2 pr-1">
                  {buildResult.success ? (
                    <span className="text-emerald-400 flex items-center gap-1">
                      <CheckCircle2 size={12} /> Built in {buildResult.durationMs}ms
                    </span>
                  ) : (
                    <span className="text-rose-400 flex items-center gap-1">
                      <XCircle size={12} /> Build failed
                    </span>
                  )}
                </div>
              )}
            </div>

            <div className="flex-1 overflow-y-auto p-2.5 font-mono text-[11.5px] select-text">
              {bottomTab === 'build' && buildResult && (
                <div className="space-y-1.5">
                  <div className="divide-y divide-white/[0.04]">
                    {buildResult.tasks.map(t => (
                      <div key={t.name} className="py-1 flex items-center justify-between gap-3 tabular-nums">
                        <span className="text-zinc-200">{t.name}</span>
                        <div className="flex items-center gap-3">
                          <span
                            className={
                              t.status === 'FAILED'
                                ? 'text-rose-400'
                                : t.status === 'UP-TO-DATE'
                                ? 'text-zinc-400'
                                : 'text-emerald-400'
                            }
                          >
                            {t.status}
                          </span>
                          <span className="text-zinc-500 w-14 text-right">{t.ms}ms</span>
                        </div>
                      </div>
                    ))}
                  </div>
                  {buildResult.outputApkPath && (
                    <div className="mt-2 pt-2 border-t border-white/[0.06] flex items-center gap-2 text-emerald-300">
                      <PackageCheck size={13} className="shrink-0" />
                      <span className="truncate">
                        Artifact: {buildResult.outputApkPath} ({buildResult.apkSizeKb} KB · {buildResult.abi})
                      </span>
                    </div>
                  )}
                </div>
              )}

              {bottomTab === 'problems' && (
                <div className="space-y-1">
                  {!buildResult || buildResult.diagnostics.length === 0 ? (
                    <div className="text-zinc-400 py-4 text-center">No warnings or errors detected.</div>
                  ) : (
                    buildResult.diagnostics.map((d, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => {
                          if (filesMap[d.file] !== undefined) {
                            handleSelectFile(d.file);
                          }
                        }}
                        className="w-full text-left px-2 py-1.5 rounded hover:bg-white/[0.04] flex items-start gap-2 cursor-pointer"
                      >
                        {d.severity === 'error' ? (
                          <XCircle size={13} className="text-rose-400 mt-0.5 shrink-0" />
                        ) : d.severity === 'warning' ? (
                          <AlertTriangle size={13} className="text-amber-300 mt-0.5 shrink-0" />
                        ) : (
                          <CheckCircle2 size={13} className="text-emerald-400 mt-0.5 shrink-0" />
                        )}
                        <div className="min-w-0">
                          <span className="text-zinc-200">{d.message}</span>
                          <span className="text-zinc-500 ml-2">
                            {d.file}:{d.line}
                          </span>
                        </div>
                      </button>
                    ))
                  )}
                </div>
              )}

              {bottomTab === 'logcat' && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between pb-1 border-b border-white/[0.05]">
                    <div className="flex items-center gap-1">
                      {(['ALL', 'I', 'W', 'E'] as const).map(lvl => (
                        <button
                          key={lvl}
                          type="button"
                          onClick={() => setLogLevelFilter(lvl)}
                          className={`px-2 py-0.5 rounded text-[10px] cursor-pointer ${
                            logLevelFilter === lvl ? 'bg-[#2a2a32] text-zinc-100' : 'text-zinc-400'
                          }`}
                        >
                          {lvl === 'ALL' ? 'All' : lvl}
                        </button>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() => setLogcat([])}
                      className="text-[10px] text-zinc-400 hover:text-zinc-200 cursor-pointer"
                    >
                      Clear
                    </button>
                  </div>
                  {filteredLogcat.map(line => (
                    <div key={line.id} className="flex gap-2 tabular-nums leading-relaxed">
                      <span className="text-zinc-500 shrink-0">{line.time}</span>
                      <span
                        className={`shrink-0 font-semibold ${
                          line.level === 'E'
                            ? 'text-rose-400'
                            : line.level === 'W'
                            ? 'text-amber-300'
                            : 'text-[#7eb3ed]'
                        }`}
                      >
                        {line.level}/{line.tag}:
                      </span>
                      <span className="text-zinc-300 break-words">{line.message}</span>
                    </div>
                  ))}
                </div>
              )}

              {bottomTab === 'tests' && (
                <div className="space-y-1">
                  {testResults.length === 0 ? (
                    <div className="text-zinc-400 py-4 text-center">
                      Click Test in the top toolbar to run JUnit tests for {activeProject}.
                    </div>
                  ) : (
                    testResults.map((t, i) => (
                      <div key={i} className="flex items-center justify-between py-1 border-b border-white/[0.04]">
                        <div className="flex items-center gap-2">
                          {t.passed ? (
                            <CheckCircle2 size={13} className="text-emerald-400" />
                          ) : (
                            <XCircle size={13} className="text-rose-400" />
                          )}
                          <span className="text-zinc-200">
                            {t.suite}.{t.name}()
                          </span>
                          {t.message && <span className="text-rose-300 text-[11px]">{t.message}</span>}
                        </div>
                        <span className="text-zinc-500 tabular-nums">{t.durationMs}ms</span>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* 3. Right Live Android Virtual Device Emulator */}
        {showEmulator && (
          <aside className="w-[310px] shrink-0 bg-[#18181b] border-l border-white/[0.07] p-3 flex flex-col items-center justify-between overflow-y-auto">
            <div className="w-full flex items-center justify-between pb-2 border-b border-white/[0.06]">
              <div className="min-w-0">
                <div className="text-xs font-semibold text-zinc-100 truncate">
                  {activeDevice.name}
                </div>
                <div className="text-[10px] text-zinc-400 font-mono">
                  API {activeDevice.apiLevel} · {activeDevice.abi}
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  setIsLandscape(prev => !prev);
                }}
                title="Rotate Virtual Device"
                className="p-1.5 rounded-lg bg-[#25252b] hover:bg-[#303038] border border-white/[0.07] text-zinc-300 cursor-pointer"
              >
                <RotateCw size={13} />
              </button>
            </div>

            {/* Simulated Device Bezel */}
            <div className="my-2 flex-1 flex items-center justify-center w-full">
              <div
                style={{
                  width: isLandscape ? Math.min(286, activeDevice.heightPx * 0.72) : Math.min(256, activeDevice.widthPx),
                  height: isLandscape ? 256 : 420,
                }}
                className="rounded-[24px] bg-[#0e0f12] border-[3px] border-[#33343b] shadow-2xl p-2 flex flex-col overflow-hidden transition-all duration-200"
              >
                {/* Android Status Bar */}
                <div className="h-5 px-2 flex items-center justify-between text-[10px] font-mono text-zinc-400 shrink-0 tabular-nums">
                  <span>01:08</span>
                  <div className="w-10 h-2 rounded-full bg-[#1e1f26]" />
                  <span>5G · 100%</span>
                </div>

                {/* Live Compiled Jetpack Compose Screen */}
                <div
                  className={`flex-1 rounded-2xl ${isLandscape ? 'p-2.5 gap-2' : 'p-3.5 gap-3'} flex flex-col justify-between overflow-y-auto ${
                    deployedPreview.darkSurface
                      ? 'bg-[#16181d] text-zinc-100'
                      : 'bg-zinc-100 text-zinc-900'
                  }`}
                >
                  <div className="space-y-0.5 shrink-0">
                    <div className="text-[10px] font-mono opacity-65 truncate">
                      {deployedPreview.applicationId}
                    </div>
                    <h3 className={`${isLandscape ? 'text-xs' : 'text-sm'} font-bold leading-snug`}>{deployedPreview.appName}</h3>
                  </div>

                  <div className={`rounded-xl bg-black/20 border border-white/[0.08] ${isLandscape ? 'p-2.5 space-y-1.5' : 'p-3 space-y-2'} shrink-0`}>
                    <div className="text-xs font-semibold">{deployedPreview.greetingText}</div>
                    {!isLandscape && (
                      <p className="text-[11px] opacity-75 leading-relaxed">
                        {deployedPreview.subtitleText}
                      </p>
                    )}
                    <div className="text-[11px] font-mono tabular-nums pt-0.5 opacity-90">
                      Compose State Count: {emulatorCounter}
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        sound.playClick();
                        setEmulatorCounter(c => c + 1);
                        appendLog(
                          'I',
                          'ComposeUI',
                          `${deployedPreview.buttonText} tapped -> state=${emulatorCounter + 1}`
                        );
                      }}
                      style={{ backgroundColor: deployedPreview.accentHex }}
                      className={`w-full ${isLandscape ? 'py-1.5' : 'py-2'} px-3 rounded-lg text-zinc-950 font-semibold text-xs cursor-pointer transition-opacity hover:opacity-90`}
                    >
                      {deployedPreview.buttonText}
                    </button>
                  </div>

                  <div className="space-y-1 text-[10px] font-mono opacity-70 shrink-0">
                    <div className="truncate">
                      Composables:{' '}
                      {deployedPreview.composables.length
                        ? deployedPreview.composables.join(', ')
                        : 'MainActivity'}
                    </div>
                  </div>
                </div>

                {/* Android Gesture Bar */}
                <div className="h-3.5 flex items-center justify-center shrink-0">
                  <div className="w-16 h-1 rounded-full bg-zinc-600" />
                </div>
              </div>
            </div>

            <div className="w-full pt-2 border-t border-white/[0.06] flex items-center justify-between text-[11px] text-zinc-400 font-mono">
              <span className="flex items-center gap-1.5">
                <Smartphone size={12} className="text-[#7eb3ed]" />
                <span>adb: emulator-5554</span>
              </span>
              <span className="text-emerald-400">Online</span>
            </div>
          </aside>
        )}
      </div>

      {/* New Project Modal */}
      {showNewProjectModal && (
        <div
          onClick={() => setShowNewProjectModal(false)}
          className="absolute inset-0 z-30 bg-black/60 flex items-center justify-center p-4"
        >
          <form
            onSubmit={handleCreateProject}
            onClick={e => e.stopPropagation()}
            className="w-full max-w-md bg-[#1b1b1f] border border-white/[0.1] rounded-xl p-5 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-zinc-100">Create New Android Project</h2>
              <button
                type="button"
                onClick={() => setShowNewProjectModal(false)}
                className="text-zinc-400 hover:text-zinc-200 cursor-pointer"
              >
                <X size={15} />
              </button>
            </div>

            <div className="space-y-2">
              <label className="block text-xs text-zinc-400">Choose Template</label>
              <div className="space-y-1.5">
                {ANDROID_TEMPLATES.map(tpl => (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => {
                      setNewProjTemplate(tpl.id);
                      setNewProjPkg(tpl.defaultPackage);
                    }}
                    className={`w-full p-2.5 rounded-lg text-left border transition-colors cursor-pointer ${
                      newProjTemplate === tpl.id
                        ? 'bg-[#649bd4]/15 border-[#649bd4]/45 text-zinc-100'
                        : 'bg-[#141416] border-white/[0.06] text-zinc-300'
                    }`}
                  >
                    <div className="text-xs font-semibold">{tpl.name}</div>
                    <div className="text-[11px] text-zinc-400">{tpl.subtitle}</div>
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3">
              <div>
                <label className="block text-xs text-zinc-400 mb-1">Application Name</label>
                <input
                  type="text"
                  required
                  value={newProjName}
                  onChange={e => setNewProjName(e.target.value)}
                  className="w-full bg-[#141416] border border-white/[0.08] rounded-lg px-3 py-1.5 text-xs text-zinc-100 focus:outline-none focus:border-[#7eb3ed]"
                />
              </div>
              <div>
                <label className="block text-xs text-zinc-400 mb-1">Package ID</label>
                <input
                  type="text"
                  required
                  value={newProjPkg}
                  onChange={e => setNewProjPkg(e.target.value)}
                  className="w-full bg-[#141416] border border-white/[0.08] rounded-lg px-3 py-1.5 text-xs font-mono text-zinc-100 focus:outline-none focus:border-[#7eb3ed]"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setShowNewProjectModal(false)}
                className="px-3 py-1.5 rounded-lg bg-[#27272c] text-xs text-zinc-300 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 rounded-lg bg-[#649bd4] hover:bg-[#77ace2] text-zinc-950 font-semibold text-xs cursor-pointer"
              >
                Create Project
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Privacy-First Host Phone Deployment Modal */}
      <HostDeployModal
        isOpen={showHostDeployModal}
        onClose={() => setShowHostDeployModal(false)}
        projectSlug={activeProject}
        filesMap={filesMap}
        preview={deployedPreview}
        variant={variant}
        onLaunchHostFullscreen={handleLaunchHostFullscreen}
        onLogMessage={appendLog}
        onNotify={onNotification}
      />

      {/* Fullscreen Sandboxed Host Phone Runtime Overlay */}
      {isHostFullscreen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="region"
            aria-label="Host Native Screen Runtime"
            className={`fixed inset-0 z-[100] flex flex-col ${
              deployedPreview.darkSurface
                ? 'bg-[#121318] text-zinc-100'
                : 'bg-zinc-50 text-zinc-900'
            }`}
          >
            <div className="px-4 py-3 border-b border-white/[0.08] bg-black/25 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <ShieldCheck size={16} className="text-emerald-400 shrink-0" />
                <div className="min-w-0">
                  <div className="text-xs font-semibold truncate">{deployedPreview.appName}</div>
                  <div className="text-[11px] font-mono opacity-65 truncate">
                    {deployedPreview.applicationId} · Sandboxed Host Preview (0 data permissions)
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={handleExitHostFullscreen}
                className="px-3 py-1.5 rounded-lg bg-[#27272e] hover:bg-[#32323b] border border-white/[0.1] text-xs font-medium text-zinc-100 flex items-center gap-1.5 cursor-pointer shrink-0"
              >
                <Minimize2 size={13} />
                <span>Exit to IDE</span>
              </button>
            </div>

            <div className="flex-1 flex items-center justify-center p-6">
              <div className="w-full max-w-md rounded-2xl bg-black/20 border border-white/[0.1] p-6 space-y-4 shadow-2xl">
                <div className="space-y-1">
                  <div className="text-[11px] font-mono opacity-65">
                    Native Host Viewport · ARM64 Compose Runtime
                  </div>
                  <h2 className="text-xl font-bold">{deployedPreview.greetingText}</h2>
                  <p className="text-sm opacity-80 leading-relaxed">{deployedPreview.subtitleText}</p>
                </div>

                <div className="rounded-xl bg-black/25 border border-white/[0.07] px-4 py-3 flex items-center justify-between text-xs font-mono tabular-nums">
                  <span className="opacity-75">Compose State Count</span>
                  <span className="text-base font-bold text-[#7eb3ed]">{emulatorCounter}</span>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    setEmulatorCounter(c => c + 1);
                    appendLog(
                      'I',
                      'HostRuntime',
                      `${deployedPreview.buttonText} tapped natively -> state=${emulatorCounter + 1}`
                    );
                  }}
                  style={{ backgroundColor: deployedPreview.accentHex }}
                  className="w-full py-3 px-4 rounded-xl text-zinc-950 font-semibold text-sm cursor-pointer transition-opacity hover:opacity-90"
                >
                  {deployedPreview.buttonText}
                </button>

                <div className="text-[11px] font-mono opacity-65">
                  Composables: {deployedPreview.composables.join(', ') || 'MainActivity'}
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};
