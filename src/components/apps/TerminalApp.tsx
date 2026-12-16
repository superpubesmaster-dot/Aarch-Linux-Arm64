import React, { useState, useRef, useEffect } from 'react';
import { ArchLogo } from '../desktop/ArchIcons';
import { CommandResult, ShellSession } from '../../system/shell';
import { hostNetwork } from '../../system/hostNetwork';
import { sound } from '../../utils/audio';

interface TerminalAppProps {
  onOpenApp?: (appId: string, customData?: Record<string, any>) => void;
  onReboot?: () => void;
  onPoweroff?: () => void;
}

interface HistoryItem {
  id: string;
  prompt: string;
  command: string;
  output: string;
  isError?: boolean;
}

export const TerminalApp: React.FC<TerminalAppProps> = ({ onOpenApp, onReboot, onPoweroff }) => {
  const [session] = useState(() => new ShellSession());
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [inputVal, setInputVal] = useState('');
  const [historyIndex, setHistoryIndex] = useState(-1);
  const [isMatrixRunning, setIsMatrixRunning] = useState(false);

  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const banner = session.execute('fastfetch');
    setHistory([
      {
        id: 'init-1',
        prompt: session.getPrompt(),
        command: 'fastfetch',
        output: banner.output,
      },
    ]);
  }, [session]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [history, isMatrixRunning]);

  const handleCommandSubmit = (cmdToRun?: string) => {
    const raw = cmdToRun !== undefined ? cmdToRun : inputVal;
    if (!raw.trim()) return;

    sound.playClick();
    const currentPrompt = session.getPrompt();
    const res: CommandResult = session.execute(raw);

    if (res.clear) {
      setHistory([]);
      setInputVal('');
      setHistoryIndex(-1);
      return;
    }

    if (res.action === 'cmatrix') {
      setIsMatrixRunning(true);
      setInputVal('');
      return;
    }

    const itemId = `${Date.now()}-${Math.random()}`;

    if (res.action === 'btop') {
      onOpenApp?.('btop');
    } else if (res.action === 'nano') {
      onOpenApp?.('kate', { filePath: res.actionArg });
    } else if (res.action === 'reboot') {
      onReboot?.();
    } else if (res.action === 'poweroff') {
      onPoweroff?.();
    } else if (res.action === 'open_app' && res.actionArg) {
      onOpenApp?.(res.actionArg);
    }

    setHistory(prev => [
      ...prev,
      {
        id: itemId,
        prompt: currentPrompt,
        command: raw,
        output: res.output,
        isError: res.error,
      },
    ]);

    setInputVal('');
    setHistoryIndex(-1);

    if (res.action === 'net_curl' && res.actionArg) {
      void (async () => {
        try {
          const { url, headOnly } = JSON.parse(res.actionArg!) as { url: string; headOnly?: boolean };
          const fetched = await hostNetwork.fetchWebPage(url, headOnly ? 'head' : 'get', 'terminal');
          let out = '';
          if (!fetched.ok) {
            out = `curl: (${fetched.status || 52}) ${fetched.error || 'Failed to fetch URL'}`;
          } else if (headOnly || fetched.kind === 'head') {
            const hdrs = Object.entries(fetched.headers || {})
              .map(([k, v]) => `${k}: ${v}`)
              .join('\n');
            out = `HTTP/1.1 ${fetched.status} ${fetched.statusText || ''}\nurl: ${fetched.url}\ntime: ${fetched.timingMs}ms\n${hdrs}`;
          } else if (fetched.kind === 'html' && fetched.document) {
            const summary = fetched.document.blocks
              .slice(0, 6)
              .map(b => b.text)
              .join('\n\n');
            out = `HTTP ${fetched.status} (${fetched.timingMs}ms, ${fetched.byteLength} bytes)\nTitle: ${fetched.document.title}\n\n${summary}`;
          } else {
            out = (fetched.text || '').slice(0, 3200);
          }
          setHistory(prev =>
            prev.map(item =>
              item.id === itemId ? { ...item, output: out, isError: !fetched.ok } : item
            )
          );
        } catch (err) {
          setHistory(prev =>
            prev.map(item =>
              item.id === itemId
                ? {
                    ...item,
                    output: `curl: ${err instanceof Error ? err.message : 'Request failed'}`,
                    isError: true,
                  }
                : item
            )
          );
        }
      })();
    } else if (res.action === 'net_ping' && res.actionArg) {
      const targetHost = res.actionArg;
      void (async () => {
        try {
          const pingRes = await hostNetwork.pingHost(targetHost);
          if (!pingRes.ok || !pingRes.stats) {
            setHistory(prev =>
              prev.map(item =>
                item.id === itemId
                  ? { ...item, output: `ping: ${pingRes.error || 'Destination unreachable'}`, isError: true }
                  : item
              )
            );
            return;
          }
          const lines = (pingRes.samples || []).map(
            (ms, idx) =>
              `tcp_seq=${idx + 1} from ${pingRes.resolvedIp}:${pingRes.port} time=${ms} ms`
          );
          const s = pingRes.stats;
          const out = [
            `PING ${pingRes.host} (${pingRes.resolvedIp}) via host device uplink (port ${pingRes.port})`,
            ...lines,
            `--- ${pingRes.host} ping statistics ---`,
            `${s.transmitted} probes transmitted, ${s.received} received, ${s.lossPct}% loss`,
            `rtt min/avg/max = ${s.minMs}/${s.avgMs}/${s.maxMs} ms`,
          ].join('\n');
          setHistory(prev => prev.map(item => (item.id === itemId ? { ...item, output: out } : item)));
        } catch (err) {
          setHistory(prev =>
            prev.map(item =>
              item.id === itemId
                ? {
                    ...item,
                    output: `ping: ${err instanceof Error ? err.message : 'Failed'}`,
                    isError: true,
                  }
                : item
            )
          );
        }
      })();
    } else if (res.action === 'net_dns' && res.actionArg) {
      const targetHost = res.actionArg;
      void (async () => {
        try {
          const dnsRes = await hostNetwork.lookupDns(targetHost);
          if (!dnsRes.ok) {
            setHistory(prev =>
              prev.map(item =>
                item.id === itemId
                  ? { ...item, output: `dig: ${dnsRes.error || 'DNS lookup failed'}`, isError: true }
                  : item
              )
            );
            return;
          }
          const lines = [
            `; <<>> DiG Host-Bridge <<>> ${dnsRes.host}`,
            `;; Query time: ${dnsRes.timingMs} msec`,
            `;; ANSWER SECTION:`,
            ...(dnsRes.a || []).map(ip => `${dnsRes.host}.\t\tIN\tA\t${ip}`),
            ...(dnsRes.aaaa || []).map(ip => `${dnsRes.host}.\t\tIN\tAAAA\t${ip}`),
          ];
          setHistory(prev =>
            prev.map(item => (item.id === itemId ? { ...item, output: lines.join('\n') } : item))
          );
        } catch (err) {
          setHistory(prev =>
            prev.map(item =>
              item.id === itemId
                ? {
                    ...item,
                    output: `dig: ${err instanceof Error ? err.message : 'Lookup failed'}`,
                    isError: true,
                  }
                : item
            )
          );
        }
      })();
    } else if (res.action === 'net_ip') {
      void (async () => {
        const net = await hostNetwork.refreshStatus();
        if (!net.interfaces.length) return;
        const lines = net.interfaces.map(
          (iface, idx) =>
            `${idx + 1}: ${iface.name} (${iface.family}) ${iface.cidr || iface.address}${iface.internal ? ' [loopback]' : ' [host-uplink]'}`
        );
        lines.push(`Bridge Status: ${net.online ? 'ONLINE' : 'OFFLINE'}${net.latencyMs !== null ? ` (${net.latencyMs}ms)` : ''}`);
        setHistory(prev =>
          prev.map(item => (item.id === itemId ? { ...item, output: lines.join('\n') } : item))
        );
      })();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      handleCommandSubmit();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      const list = session.history;
      if (list.length === 0) return;
      const nextIdx = historyIndex === -1 ? list.length - 1 : Math.max(0, historyIndex - 1);
      setHistoryIndex(nextIdx);
      setInputVal(list[nextIdx] || '');
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      const list = session.history;
      if (historyIndex === -1) return;
      const nextIdx = historyIndex + 1;
      if (nextIdx >= list.length) {
        setHistoryIndex(-1);
        setInputVal('');
      } else {
        setHistoryIndex(nextIdx);
        setInputVal(list[nextIdx] || '');
      }
    } else if (e.key === 'Tab') {
      e.preventDefault();
      const completions = session.complete(inputVal);
      if (completions.length === 1) {
        const parts = inputVal.split(' ');
        parts[parts.length - 1] = completions[0];
        setInputVal(parts.join(' '));
      } else if (completions.length > 1) {
        sound.playBell();
        setHistory(prev => [
          ...prev,
          {
            id: `${Date.now()}`,
            prompt: session.getPrompt(),
            command: inputVal,
            output: completions.join('  '),
          },
        ]);
      }
    } else if (e.ctrlKey && e.key === 'c') {
      e.preventDefault();
      setHistory(prev => [
        ...prev,
        {
          id: `${Date.now()}`,
          prompt: session.getPrompt(),
          command: inputVal + '^C',
          output: '',
        },
      ]);
      setInputVal('');
    } else if (e.ctrlKey && e.key === 'l') {
      e.preventDefault();
      setHistory([]);
    }
  };

  const quickCommands = [
    { label: 'fastfetch', cmd: 'fastfetch' },
    { label: 'ping', cmd: 'ping example.com' },
    { label: 'curl', cmd: 'curl https://example.com' },
    { label: 'vulkaninfo', cmd: 'vulkaninfo' },
    { label: 'pacman -Syu', cmd: 'pacman -Syu' },
    { label: 'btop', cmd: 'btop' },
    { label: 'clear', cmd: 'clear' },
  ];

  // Muted Dark Material ANSI palette (safe React token renderer)
  const formatAnsi = (text: string) => {
    const tokenRegex = /(\x1b\[[0-9;]+m)/g;
    const parts = text.split(tokenRegex);
    const nodes: React.ReactNode[] = [];
    let activeClass = '';

    parts.forEach((part, idx) => {
      if (!part) return;
      if (part.startsWith('\x1b[') && part.endsWith('m')) {
        const code = part.slice(2, -1);
        if (code === '0') {
          activeClass = '';
        } else if (code.startsWith('38;2;')) {
          activeClass = 'text-[#7eb3ed]';
        } else if (code === '1;36') {
          activeClass = 'text-zinc-100 font-semibold';
        } else if (code === '1;34') {
          activeClass = 'text-[#7eb3ed] font-semibold';
        } else if (code === '1;32') {
          activeClass = 'text-emerald-400/90 font-semibold';
        } else if (code === '1;31') {
          activeClass = 'text-rose-400/90 font-semibold';
        }
      } else if (activeClass) {
        nodes.push(
          <span key={idx} className={activeClass}>
            {part}
          </span>
        );
      } else {
        nodes.push(part);
      }
    });

    return <div>{nodes}</div>;
  };

  return (
    <div
      onClick={() => inputRef.current?.focus()}
      className="flex-1 flex flex-col bg-[#141416] text-zinc-200 font-terminal text-xs select-text overflow-hidden"
    >
      {/* Quick Action Toolbar */}
      <div className="h-8 bg-[#1e1e22] border-b border-white/[0.06] px-3 flex items-center justify-between shrink-0 select-none">
        <div className="flex items-center gap-1.5 overflow-x-auto py-1">
          <span className="text-[10px] text-zinc-500 font-mono uppercase tracking-wider mr-1 hidden sm:inline">
            Quick:
          </span>
          {quickCommands.map(item => (
            <button
              key={item.label}
              onClick={() => handleCommandSubmit(item.cmd)}
              className="px-2 py-0.5 rounded bg-[#27272c] hover:bg-[#323238] hover:text-zinc-100 border border-white/[0.06] text-[10px] text-zinc-300 transition-colors font-mono cursor-pointer shrink-0"
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 text-[10px] text-zinc-500 font-mono">
          <ArchLogo size={12} />
          <span>bash 5.2</span>
          <span>•</span>
          <span className="text-zinc-300 font-semibold">aarch64</span>
        </div>
      </div>

      {/* Terminal Viewport */}
      {isMatrixRunning ? (
        <MatrixRain onExit={() => setIsMatrixRunning(false)} />
      ) : (
        <div className="flex-1 p-3.5 overflow-y-auto space-y-2.5">
          {history.map(item => (
            <div key={item.id} className="space-y-1">
              <div className="flex items-center gap-1.5">
                <span className="text-emerald-400/90 font-semibold">{item.prompt}</span>
                <span className="text-zinc-100 font-medium">{item.command}</span>
              </div>
              {item.output && (
                <div
                  className={`pl-2 border-l border-white/[0.07] whitespace-pre-wrap leading-relaxed ${
                    item.isError ? 'text-rose-400/90' : 'text-zinc-300'
                  }`}
                >
                  {formatAnsi(item.output)}
                </div>
              )}
            </div>
          ))}

          {/* Current Input Line */}
          <div className="flex items-center gap-1.5 pt-1">
            <span className="text-emerald-400/90 font-semibold shrink-0">{session.getPrompt()}</span>
            <input
              ref={inputRef}
              type="text"
              value={inputVal}
              onChange={e => setInputVal(e.target.value)}
              onKeyDown={handleKeyDown}
              className="flex-1 bg-transparent text-zinc-100 focus:outline-none border-none p-0 font-terminal text-xs"
              autoFocus
              spellCheck={false}
              autoComplete="off"
            />
          </div>

          <div ref={bottomRef} />
        </div>
      )}
    </div>
  );
};

const MatrixRain: React.FC<{ onExit: () => void }> = ({ onExit }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;
    canvas.width = canvas.parentElement?.clientWidth || 600;
    canvas.height = canvas.parentElement?.clientHeight || 400;

    const chars = '0123456789ABCDEFARCHLINUXARM64АБВГДЕЖЗИЙКЛ';
    const fontSize = 14;
    const columns = Math.floor(canvas.width / fontSize);
    const drops: number[] = [];

    for (let i = 0; i < columns; i++) {
      drops[i] = Math.floor(Math.random() * -50);
    }

    const draw = () => {
      ctx.fillStyle = 'rgba(20, 20, 22, 0.1)';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      ctx.font = `${fontSize}px monospace`;

      for (let i = 0; i < drops.length; i++) {
        const text = chars.charAt(Math.floor(Math.random() * chars.length));
        const x = i * fontSize;
        const y = drops[i] * fontSize;

        ctx.fillStyle = Math.random() > 0.8 ? '#7eb3ed' : '#4ade80';
        ctx.fillText(text, x, y);

        if (y > canvas.height && Math.random() > 0.975) {
          drops[i] = 0;
        }
        drops[i]++;
      }

      animationFrameId = requestAnimationFrame(draw);
    };

    draw();

    return () => {
      cancelAnimationFrame(animationFrameId);
    };
  }, []);

  return (
    <div className="relative flex-1 bg-[#141416] flex flex-col items-center justify-center overflow-hidden">
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" />
      <div className="absolute top-3 right-3 z-10">
        <button
          onClick={onExit}
          className="px-3 py-1 rounded-lg bg-[#27272c] hover:bg-[#323238] border border-white/[0.1] text-zinc-200 text-xs font-mono transition-colors shadow-lg"
        >
          Exit cmatrix
        </button>
      </div>
    </div>
  );
};
