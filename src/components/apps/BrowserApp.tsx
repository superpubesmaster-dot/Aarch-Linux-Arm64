import React, { useState, useEffect, useRef } from 'react';
import {
  Globe,
  ArrowLeft,
  ArrowRight,
  RotateCcw,
  Home,
  Bookmark,
  Search,
  Shield,
  Plus,
  X,
  Wifi,
  WifiOff,
  Loader2,
  Link2,
  AlertTriangle,
  ExternalLink,
} from 'lucide-react';
import { sound } from '../../utils/audio';
import {
  hostNetwork,
  NetFetchResponse,
  useHostNetworkStatus,
  WebSearchResult,
} from '../../system/hostNetwork';

interface BrowserTab {
  id: string;
  title: string;
  url: string;
  inputUrl: string;
  history: string[];
  historyIndex: number;
  loading: boolean;
  error: string | null;
  mode: 'page' | 'search';
  fetchData: NetFetchResponse | null;
  searchQuery: string;
  searchResults: WebSearchResult[];
  searchTimingMs: number | null;
}

const HOME_URL = 'https://archlinux.org';

const BOOKMARKS = [
  { title: 'Arch Linux', url: 'https://archlinux.org' },
  { title: 'ArchWiki ARM', url: 'https://wiki.archlinux.org/title/Arch_Linux_ARM' },
  { title: 'Wikipedia', url: 'https://en.wikipedia.org/wiki/Arch_Linux' },
  { title: 'Hacker News', url: 'https://news.ycombinator.com' },
  { title: 'Example.com', url: 'https://example.com' },
];

function createEmptyTab(id: string, initialUrl = HOME_URL): BrowserTab {
  let hostLabel = 'New Tab';
  try {
    hostLabel = new URL(initialUrl).hostname;
  } catch {
    hostLabel = initialUrl;
  }
  return {
    id,
    title: hostLabel,
    url: initialUrl,
    inputUrl: initialUrl,
    history: [initialUrl],
    historyIndex: 0,
    loading: false,
    error: null,
    mode: 'page',
    fetchData: null,
    searchQuery: '',
    searchResults: [],
    searchTimingMs: null,
  };
}

function classifyNavigationInput(raw: string): { kind: 'url'; url: string } | { kind: 'search'; query: string } {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { kind: 'url', url: HOME_URL };
  }
  if (/^https?:\/\//i.test(trimmed)) {
    return { kind: 'url', url: trimmed };
  }
  if (/^search:\/\//i.test(trimmed)) {
    return { kind: 'search', query: trimmed.slice(9).trim() };
  }
  // Treat domain-like inputs without spaces (e.g. "example.com" or "archlinux.org/news") as URLs
  if (!trimmed.includes(' ') && /^[a-z0-9.-]+\.[a-z]{2,}(\/.*)?$/i.test(trimmed)) {
    return { kind: 'url', url: `https://${trimmed}` };
  }
  return { kind: 'search', query: trimmed };
}

export const BrowserApp: React.FC = () => {
  const netStatus = useHostNetworkStatus();
  const [tabs, setTabs] = useState<BrowserTab[]>(() => [createEmptyTab('tab-1', HOME_URL)]);
  const [activeTabId, setActiveTabId] = useState('tab-1');
  const initializedRef = useRef(false);

  const activeTab = tabs.find(t => t.id === activeTabId) || tabs[0];

  const updateTab = (tabId: string, updater: (prev: BrowserTab) => BrowserTab) => {
    setTabs(prev => prev.map(t => (t.id === tabId ? updater(t) : t)));
  };

  const loadEntryInTab = async (tabId: string, entry: string, pushToHistory: boolean) => {
    const classified = classifyNavigationInput(entry);
    const entryToken = classified.kind === 'search' ? `search://${classified.query}` : classified.url;

    updateTab(tabId, prev => {
      const nextHistory = pushToHistory
        ? [...prev.history.slice(0, prev.historyIndex + 1), entryToken]
        : prev.history;
      const nextIndex = pushToHistory ? nextHistory.length - 1 : prev.historyIndex;

      return {
        ...prev,
        url: entryToken,
        inputUrl: classified.kind === 'search' ? classified.query : classified.url,
        history: nextHistory,
        historyIndex: nextIndex,
        loading: true,
        error: null,
        mode: classified.kind === 'search' ? 'search' : 'page',
        title: classified.kind === 'search' ? `Search: ${classified.query}` : classified.url,
      };
    });

    if (classified.kind === 'search') {
      try {
        const res = await hostNetwork.searchWeb(classified.query);
        updateTab(tabId, prev => ({
          ...prev,
          loading: false,
          mode: 'search',
          searchQuery: classified.query,
          searchResults: res.results || [],
          searchTimingMs: res.timingMs ?? null,
          error: res.ok ? null : res.error || 'Search unavailable.',
        }));
      } catch (err) {
        updateTab(tabId, prev => ({
          ...prev,
          loading: false,
          error: err instanceof Error ? err.message : 'Unable to reach host search service.',
        }));
      }
      return;
    }

    try {
      const data = await hostNetwork.fetchWebPage(classified.url, 'get');
      if (!data.ok) {
        updateTab(tabId, prev => ({
          ...prev,
          loading: false,
          fetchData: data,
          error: data.error || `Request failed (${data.status || 'network error'}).`,
        }));
        return;
      }

      const resolvedUrl = data.url || classified.url;
      let nextTitle = resolvedUrl;
      if (data.kind === 'html' && data.document?.title) {
        nextTitle = data.document.title;
      } else {
        try {
          nextTitle = new URL(resolvedUrl).hostname;
        } catch {
          nextTitle = resolvedUrl;
        }
      }

      updateTab(tabId, prev => ({
        ...prev,
        loading: false,
        mode: 'page',
        url: resolvedUrl,
        inputUrl: resolvedUrl,
        title: nextTitle,
        fetchData: data,
        error: null,
      }));
    } catch (err) {
      updateTab(tabId, prev => ({
        ...prev,
        loading: false,
        error: err instanceof Error ? err.message : 'Failed to load web page via host uplink.',
      }));
    }
  };

  useEffect(() => {
    if (!initializedRef.current) {
      initializedRef.current = true;
      void loadEntryInTab('tab-1', HOME_URL, false);
    }
  }, []);

  const handleNavigate = (rawTarget: string) => {
    sound.playClick();
    void loadEntryInTab(activeTab.id, rawTarget, true);
  };

  const handleBack = () => {
    if (activeTab.historyIndex <= 0) return;
    sound.playClick();
    const targetIdx = activeTab.historyIndex - 1;
    const targetEntry = activeTab.history[targetIdx];
    updateTab(activeTab.id, prev => ({ ...prev, historyIndex: targetIdx }));
    void loadEntryInTab(activeTab.id, targetEntry, false);
  };

  const handleForward = () => {
    if (activeTab.historyIndex >= activeTab.history.length - 1) return;
    sound.playClick();
    const targetIdx = activeTab.historyIndex + 1;
    const targetEntry = activeTab.history[targetIdx];
    updateTab(activeTab.id, prev => ({ ...prev, historyIndex: targetIdx }));
    void loadEntryInTab(activeTab.id, targetEntry, false);
  };

  const handleReload = () => {
    sound.playClick();
    void loadEntryInTab(activeTab.id, activeTab.url, false);
  };

  const handleNewTab = (targetUrl = 'https://example.com') => {
    sound.playClick();
    const newId = `tab-${Date.now()}`;
    const newTab = createEmptyTab(newId, targetUrl);
    setTabs(prev => [...prev, newTab]);
    setActiveTabId(newId);
    void loadEntryInTab(newId, targetUrl, false);
  };

  const handleCloseTab = (e: React.MouseEvent, tabId: string) => {
    e.stopPropagation();
    if (tabs.length <= 1) return;
    sound.playClick();
    const nextTabs = tabs.filter(t => t.id !== tabId);
    setTabs(nextTabs);
    if (activeTabId === tabId) {
      setActiveTabId(nextTabs[nextTabs.length - 1].id);
    }
  };

  const canGoBack = activeTab.historyIndex > 0;
  const canGoForward = activeTab.historyIndex < activeTab.history.length - 1;
  const isHttps = activeTab.url.startsWith('https://');

  return (
    <div className="flex-1 flex flex-col bg-[#141416] text-zinc-100 select-none overflow-hidden">
      {/* Chromium Tabs Bar */}
      <div className="h-9 bg-[#222226] border-b border-white/[0.07] px-2 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-1 overflow-x-auto min-w-0">
          {tabs.map(tab => {
            const isActive = tab.id === activeTab.id;
            return (
              <div
                key={tab.id}
                onClick={() => {
                  sound.playClick();
                  setActiveTabId(tab.id);
                }}
                className={`flex items-center gap-2 px-3 py-1 rounded-t-lg text-xs font-medium max-w-[200px] cursor-pointer transition-colors shrink-0 ${
                  isActive
                    ? 'bg-[#141416] border-t-2 border-[#649bd4] text-zinc-100'
                    : 'bg-[#1c1c20] text-zinc-400 hover:text-zinc-200 hover:bg-[#19191d]'
                }`}
              >
                {tab.loading ? (
                  <Loader2 size={12} className="text-[#7eb3ed] animate-spin shrink-0" />
                ) : (
                  <Globe size={12} className={isActive ? 'text-[#7eb3ed] shrink-0' : 'text-zinc-500 shrink-0'} />
                )}
                <span className="truncate">{tab.title}</span>
                {tabs.length > 1 && (
                  <button
                    type="button"
                    onClick={e => handleCloseTab(e, tab.id)}
                    aria-label={`Close tab ${tab.title}`}
                    className="p-0.5 rounded hover:bg-white/10 text-zinc-500 hover:text-zinc-100 ml-auto shrink-0"
                  >
                    <X size={11} />
                  </button>
                )}
              </div>
            );
          })}
          <button
            type="button"
            onClick={() => handleNewTab('https://example.com')}
            title="New Tab"
            aria-label="New Tab"
            className="p-1.5 rounded hover:bg-white/[0.06] text-zinc-400 hover:text-zinc-100 transition-colors cursor-pointer shrink-0"
          >
            <Plus size={14} />
          </button>
        </div>

        {/* Host Internet Uplink Indicator */}
        <button
          type="button"
          onClick={() => void hostNetwork.refreshStatus()}
          title={`Host Bridge (${netStatus.primaryInterface}): ${netStatus.online ? 'Online' : 'Offline'}`}
          className="flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-[#1a1a1e] border border-white/[0.07] text-[10px] font-mono shrink-0 whitespace-nowrap hover:bg-[#25252b] transition-colors cursor-pointer"
        >
          {netStatus.online ? (
            <>
              <Wifi size={11} className="text-emerald-400" />
              <span className="text-emerald-300">Host Uplink</span>
              {netStatus.latencyMs !== null && (
                <span className="text-zinc-400 tabular-nums">{netStatus.latencyMs}ms</span>
              )}
            </>
          ) : (
            <>
              <WifiOff size={11} className="text-rose-400" />
              <span className="text-rose-300">Offline</span>
            </>
          )}
        </button>
      </div>

      {/* Chromium Navigation Toolbar */}
      <div className="h-10 bg-[#1b1b1f] border-b border-white/[0.07] px-3 flex items-center gap-2 shrink-0">
        <div className="flex items-center gap-1 text-zinc-400">
          <button
            type="button"
            onClick={handleBack}
            disabled={!canGoBack}
            title="Back"
            aria-label="Back"
            className={`p-1 rounded transition-colors ${
              canGoBack
                ? 'hover:bg-white/[0.06] hover:text-zinc-100 cursor-pointer'
                : 'text-zinc-600 cursor-not-allowed'
            }`}
          >
            <ArrowLeft size={15} />
          </button>
          <button
            type="button"
            onClick={handleForward}
            disabled={!canGoForward}
            title="Forward"
            aria-label="Forward"
            className={`p-1 rounded transition-colors ${
              canGoForward
                ? 'hover:bg-white/[0.06] hover:text-zinc-100 cursor-pointer'
                : 'text-zinc-600 cursor-not-allowed'
            }`}
          >
            <ArrowRight size={15} />
          </button>
          <button
            type="button"
            onClick={handleReload}
            title="Reload"
            aria-label="Reload"
            className="p-1 rounded hover:bg-white/[0.06] hover:text-zinc-100 transition-colors cursor-pointer"
          >
            <RotateCcw size={14} className={activeTab.loading ? 'animate-spin text-[#7eb3ed]' : ''} />
          </button>
          <button
            type="button"
            onClick={() => handleNavigate(HOME_URL)}
            title="Home"
            aria-label="Home"
            className="p-1 rounded hover:bg-white/[0.06] hover:text-zinc-100 transition-colors cursor-pointer"
          >
            <Home size={15} />
          </button>
        </div>

        {/* Address Bar */}
        <div className="flex-1 flex items-center bg-[#141416] border border-white/[0.08] focus-within:border-[#7eb3ed]/60 rounded-xl px-2.5 py-1 text-xs transition-colors">
          {activeTab.mode === 'search' ? (
            <Search size={12} className="text-[#7eb3ed] mr-2 shrink-0" />
          ) : (
            <Shield
              size={12}
              className={`${isHttps ? 'text-emerald-400' : 'text-zinc-500'} mr-2 shrink-0`}
            />
          )}
          <input
            type="text"
            aria-label="Address bar"
            value={activeTab.inputUrl}
            onChange={e =>
              updateTab(activeTab.id, prev => ({ ...prev, inputUrl: e.target.value }))
            }
            onKeyDown={e => e.key === 'Enter' && handleNavigate(activeTab.inputUrl)}
            placeholder="Search the web or enter URL (e.g. archlinux.org, example.com)"
            className="w-full bg-transparent text-zinc-100 placeholder-zinc-500 focus:outline-none"
          />
          <button
            type="button"
            onClick={() => handleNavigate(activeTab.inputUrl)}
            className="ml-2 px-2 py-0.5 rounded-md bg-[#27272c] hover:bg-[#323238] text-[10px] font-medium text-zinc-200 transition-colors cursor-pointer shrink-0 whitespace-nowrap"
          >
            Go
          </button>
        </div>
      </div>

      {/* Bookmarks Bar */}
      <div className="h-7 bg-[#18181b] border-b border-white/[0.06] px-3 flex items-center gap-3 text-[11px] text-zinc-300 shrink-0 overflow-x-auto">
        {BOOKMARKS.map(bm => (
          <button
            key={bm.title}
            type="button"
            onClick={() => handleNavigate(bm.url)}
            className="flex items-center gap-1 px-1.5 py-0.5 rounded hover:bg-white/[0.06] hover:text-zinc-100 transition-colors shrink-0 whitespace-nowrap cursor-pointer"
          >
            <Bookmark size={11} className="text-[#7eb3ed]" />
            <span>{bm.title}</span>
          </button>
        ))}
      </div>

      {/* Browser Viewport */}
      <div className="flex-1 overflow-y-auto p-6 bg-[#141416] text-zinc-200 select-text">
        {activeTab.loading ? (
          <div className="max-w-3xl mx-auto py-16 flex flex-col items-center justify-center gap-3 text-center">
            <Loader2 size={28} className="text-[#7eb3ed] animate-spin" />
            <div className="space-y-1">
              <p className="text-sm font-semibold text-zinc-100">Loading via Host Internet Connection</p>
              <p className="text-xs text-zinc-400 font-mono break-all">{activeTab.inputUrl}</p>
            </div>
          </div>
        ) : activeTab.error ? (
          <div className="max-w-xl mx-auto my-8 bg-[#1b1b1f] border border-white/[0.08] rounded-2xl p-6 space-y-4">
            <div className="flex items-start gap-3">
              <AlertTriangle size={20} className="text-amber-400 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <h2 className="text-base font-semibold text-zinc-100">Unable to load page</h2>
                <p className="text-xs text-zinc-400 leading-relaxed">{activeTab.error}</p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2 pt-2">
              <button
                type="button"
                onClick={handleReload}
                className="px-3.5 py-1.5 rounded-lg bg-[#649bd4] hover:bg-[#77ace2] text-zinc-950 font-semibold text-xs transition-colors cursor-pointer"
              >
                Retry
              </button>
              <button
                type="button"
                onClick={() => handleNavigate(activeTab.inputUrl.replace(/^https?:\/\//, ''))}
                className="px-3.5 py-1.5 rounded-lg bg-[#27272c] hover:bg-[#323238] border border-white/[0.08] text-zinc-200 text-xs transition-colors cursor-pointer"
              >
                Search Web Instead
              </button>
              <button
                type="button"
                onClick={() => handleNavigate('https://example.com')}
                className="px-3.5 py-1.5 rounded-lg bg-[#27272c] hover:bg-[#323238] border border-white/[0.08] text-zinc-200 text-xs transition-colors cursor-pointer"
              >
                Open Example.com
              </button>
            </div>
          </div>
        ) : activeTab.mode === 'search' ? (
          <div className="max-w-3xl mx-auto space-y-4">
            <div className="border-b border-white/[0.07] pb-3 flex items-center justify-between gap-4">
              <div>
                <h1 className="text-lg font-bold text-zinc-100">
                  Web Search: {activeTab.searchQuery}
                </h1>
                <p className="text-xs text-zinc-400 font-mono">
                  {activeTab.searchResults.length} results fetched live via host uplink
                  {activeTab.searchTimingMs !== null ? ` (${activeTab.searchTimingMs}ms)` : ''}
                </p>
              </div>
            </div>

            {activeTab.searchResults.length === 0 ? (
              <div className="bg-[#1b1b1f] border border-white/[0.07] rounded-2xl p-6 text-xs text-zinc-400">
                No web results returned for "{activeTab.searchQuery}". Try another query or enter a full URL like{' '}
                <button
                  type="button"
                  onClick={() => handleNavigate('https://en.wikipedia.org/wiki/Arch_Linux')}
                  className="text-[#7eb3ed] underline cursor-pointer"
                >
                  en.wikipedia.org/wiki/Arch_Linux
                </button>
                .
              </div>
            ) : (
              <div className="space-y-2.5">
                {activeTab.searchResults.map(item => (
                  <div
                    key={item.url}
                    className="bg-[#1b1b1f] border border-white/[0.07] hover:border-[#7eb3ed]/35 rounded-xl p-4 space-y-1.5 transition-colors"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => handleNavigate(item.url)}
                        className="text-left text-sm font-semibold text-[#7eb3ed] hover:underline cursor-pointer"
                      >
                        {item.title}
                      </button>
                      <span className="text-[10px] font-mono text-zinc-500 shrink-0">{item.source}</span>
                    </div>
                    <p className="text-[11px] font-mono text-emerald-400/80 truncate">{item.url}</p>
                    {item.snippet && (
                      <p className="text-xs text-zinc-300 leading-relaxed">{item.snippet}</p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : activeTab.fetchData?.kind === 'html' && activeTab.fetchData.document ? (
          <div className="max-w-4xl mx-auto space-y-5">
            {/* Page Header Banner */}
            <div className="border-b border-white/[0.07] pb-4 flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1 min-w-0 flex-1">
                <h1 className="text-2xl font-bold text-zinc-100 leading-snug">
                  {activeTab.fetchData.document.title}
                </h1>
                {activeTab.fetchData.document.description && (
                  <p className="text-xs text-zinc-400 leading-relaxed">
                    {activeTab.fetchData.document.description}
                  </p>
                )}
                <p className="text-[11px] text-[#7eb3ed] font-mono truncate">
                  {activeTab.fetchData.url}
                </p>
              </div>
              <div className="flex items-center gap-2 text-[11px] font-mono shrink-0">
                <span className="px-2.5 py-1 rounded-lg bg-[#222226] border border-white/[0.08] text-emerald-300 tabular-nums">
                  HTTP {activeTab.fetchData.status}
                </span>
                {typeof activeTab.fetchData.timingMs === 'number' && (
                  <span className="px-2.5 py-1 rounded-lg bg-[#222226] border border-white/[0.08] text-zinc-300 tabular-nums">
                    {activeTab.fetchData.timingMs}ms
                  </span>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
              {/* Structured Safe Document Content */}
              <div className="lg:col-span-2 bg-[#1b1b1f] border border-white/[0.07] rounded-2xl p-5 space-y-3">
                {activeTab.fetchData.document.blocks.map((block, idx) => {
                  if (block.type === 'heading') {
                    const cls =
                      block.level === 1
                        ? 'text-lg font-bold text-zinc-100 pt-2'
                        : block.level === 2
                        ? 'text-sm font-semibold text-[#7eb3ed] pt-2 border-t border-white/[0.05]'
                        : 'text-xs font-semibold text-zinc-200 pt-1';
                    return (
                      <h2 key={idx} className={cls}>
                        {block.text}
                      </h2>
                    );
                  }
                  if (block.type === 'code') {
                    return (
                      <pre
                        key={idx}
                        className="bg-[#141416] p-3 rounded-xl border border-white/[0.06] font-mono text-[11px] text-[#7eb3ed] overflow-x-auto whitespace-pre-wrap"
                      >
                        {block.text}
                      </pre>
                    );
                  }
                  if (block.type === 'listItem') {
                    return (
                      <div key={idx} className="flex items-start gap-2 text-xs text-zinc-300 leading-relaxed pl-2">
                        <span className="text-[#7eb3ed] mt-0.5">•</span>
                        <span>{block.text}</span>
                      </div>
                    );
                  }
                  return (
                    <p key={idx} className="text-xs text-zinc-300 leading-relaxed">
                      {block.text}
                    </p>
                  );
                })}
              </div>

              {/* Extracted Page Links Sidebar */}
              <aside className="bg-[#1b1b1f] border border-white/[0.07] rounded-2xl p-4 space-y-2.5">
                <div className="flex items-center justify-between border-b border-white/[0.06] pb-2">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-zinc-200">
                    <Link2 size={13} className="text-[#7eb3ed]" />
                    <span>Page Links ({activeTab.fetchData.document.links.length})</span>
                  </div>
                </div>
                <div className="space-y-1 max-h-[420px] overflow-y-auto pr-1">
                  {activeTab.fetchData.document.links.length === 0 ? (
                    <p className="text-[11px] text-zinc-500">No outbound links extracted.</p>
                  ) : (
                    activeTab.fetchData.document.links.map(link => (
                      <button
                        key={link.href}
                        type="button"
                        onClick={() => handleNavigate(link.href)}
                        title={link.href}
                        className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-white/[0.06] text-[11px] text-zinc-300 hover:text-[#7eb3ed] flex items-center justify-between gap-2 transition-colors cursor-pointer"
                      >
                        <span className="truncate">{link.text}</span>
                        <ExternalLink size={10} className="text-zinc-500 shrink-0" />
                      </button>
                    ))
                  )}
                </div>
              </aside>
            </div>
          </div>
        ) : activeTab.fetchData ? (
          <div className="max-w-4xl mx-auto space-y-3">
            <div className="flex items-center justify-between border-b border-white/[0.07] pb-2 text-xs">
              <span className="font-mono text-[#7eb3ed] truncate">{activeTab.fetchData.url}</span>
              <span className="font-mono text-zinc-400">
                {activeTab.fetchData.contentType} • {activeTab.fetchData.timingMs}ms
              </span>
            </div>
            <pre className="bg-[#1b1b1f] border border-white/[0.07] rounded-2xl p-4 text-xs font-mono text-zinc-200 overflow-x-auto whitespace-pre-wrap leading-relaxed">
              {activeTab.fetchData.text}
            </pre>
          </div>
        ) : null}
      </div>
    </div>
  );
};
