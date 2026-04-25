import { useEffect, useRef, useState } from "react";
import Phaser from "phaser";
import { mountRookieCopGame } from "./game/RookieCopGame";

type Telemetry = {
  cpu: number;
  memory: number;
  network: number;
};

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export default function App() {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const frameRef = useRef<HTMLDivElement | null>(null);
  const terminalRef = useRef<HTMLElement | null>(null);
  const previousTickRef = useRef(performance.now());
  const lastFullscreenRequestRef = useRef(0);
  const [booting, setBooting] = useState(true);
  const [bootText, setBootText] = useState<string[]>([]);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [telemetry, setTelemetry] = useState<Telemetry>({ cpu: 22, memory: 54, network: 78 });
  const [liveLogs, setLiveLogs] = useState<string[]>([]);

  useEffect(() => {
    // Fake boot sequence
    const bootLines = [
      "INITIALIZING ROOKIE OS v9.4...",
      "CONNECTING TO DISTRICT 7 MAINFRAME...",
      "BYPASSING SECURITY PROTOCOLS...",
      "ESTABLISHING SECURE CONNECTION...",
      "LOADING CRIMINAL DATABASE...",
      "ACCESS GRANTED."
    ];
    
    let i = 0;
    const interval = setInterval(() => {
      setBootText(prev => [...prev, bootLines[i]]);
      i++;
      if (i >= bootLines.length) {
        clearInterval(interval);
        setTimeout(() => setBooting(false), 500);
      }
    }, 300);

    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (booting || !hostRef.current) return undefined;
    const game = mountRookieCopGame(hostRef.current);
    return () => {
      game.destroy(true);
    };
  }, [booting]);

  useEffect(() => {
    const logLine = (message: string) => {
      const stamp = new Date().toLocaleTimeString([], { hour12: false });
      setLiveLogs((prev) => [...prev.slice(-13), `[${stamp}] ${message}`]);
    };
    logLine("TERMINAL BOOT STARTED");

    const interval = window.setInterval(() => {
      const now = performance.now();
      const drift = Math.max(0, now - previousTickRef.current - 1200);
      previousTickRef.current = now;

      const randomNudge = () => Math.random() * 10 - 5;
      const longTaskPressure = clamp((drift / 280) * 100, 0, 100);
      const memoryApi = (performance as { memory?: { usedJSHeapSize: number; jsHeapSizeLimit: number } }).memory;
      const heapRatio = memoryApi ? (memoryApi.usedJSHeapSize / memoryApi.jsHeapSizeLimit) * 100 : null;
      const connection = (navigator as { connection?: { downlink?: number; rtt?: number } }).connection;
      const connectionQuality = connection?.downlink ? clamp((connection.downlink / 15) * 100, 0, 100) : null;

      setTelemetry((prev) => {
        const cpu = clamp(prev.cpu * 0.7 + (15 + longTaskPressure * 0.75 + randomNudge()), 5, 98);
        const memory = clamp(prev.memory * 0.65 + ((heapRatio ?? prev.memory) * 0.35 + randomNudge() * 0.5), 12, 97);
        const networkBase = connectionQuality ?? prev.network;
        const networkPenalty = connection?.rtt ? clamp(connection.rtt / 10, 0, 25) : Math.random() * 6;
        const network = clamp(networkBase * 0.6 + (88 - networkPenalty + randomNudge()), 8, 99);
        return { cpu, memory, network };
      });

      const roll = Math.random();
      if (roll < 0.22) logLine(`CPU LOAD ${Math.round(telemetry.cpu)}%`);
      else if (roll < 0.44) logLine(`MEMORY HEAP ${Math.round(telemetry.memory)}%`);
      else if (roll < 0.66) logLine(`NETWORK LINK ${Math.round(telemetry.network)}%`);
      else if (roll < 0.8) logLine(`PACKET ${Math.floor(Math.random() * 9000 + 1000)} ACK`);
      else logLine("WATCHDOG: SYSTEM HEALTHY");
    }, 1200);

    return () => window.clearInterval(interval);
  }, []);

  useEffect(() => {
    const onFullscreenChange = () => {
      const fullscreenElement = document.fullscreenElement;
      const active = Boolean(
        fullscreenElement &&
        terminalRef.current &&
        (fullscreenElement === terminalRef.current || terminalRef.current.contains(fullscreenElement))
      );
      setIsFullscreen(active);
    };

    document.addEventListener("fullscreenchange", onFullscreenChange);
    return () => {
      document.removeEventListener("fullscreenchange", onFullscreenChange);
    };
  }, []);

  const enterFullscreen = async () => {
    if (!terminalRef.current) return;
    if (document.fullscreenElement) return;
    const now = Date.now();
    if (now - lastFullscreenRequestRef.current < 800) {
      return;
    }
    lastFullscreenRequestRef.current = now;
    await terminalRef.current.requestFullscreen();
  };

  return (
    <main className="relative min-h-screen bg-[#020202] text-[#f0b34d] font-mono overflow-hidden flex items-center justify-center p-2 lg:p-4">
      {/* Background Animated Rain */}
      <div className="rain-container opacity-20">
        {Array.from({ length: 50 }).map((_, i) => (
          <div 
            key={i} 
            className="rain-drop" 
            style={{ 
              left: `${Math.random() * 100}%`, 
              animationDelay: `${Math.random() * 2}s`,
              animationDuration: `${0.5 + Math.random() * 0.5}s`
            }} 
          />
        ))}
      </div>

      {/* Cyberpunk Vignette */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,_transparent_0%,_#000000_100%)] z-0" />

      {/* The 3D Terminal Monitor */}
      <section ref={terminalRef} className="terminal-monitor w-full max-w-[110rem] z-10 flex flex-col h-[96vh]">
        {/* Terminal Header Bar */}
        <header className="flex-none bg-[#0a0c10] border-b border-[#1a1c20] px-6 py-3 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="flex gap-2">
              <div className="h-3 w-3 rounded-full bg-red-500/80 shadow-[0_0_10px_rgba(239,68,68,0.6)]" />
              <div className="h-3 w-3 rounded-full bg-amber-500/80 shadow-[0_0_10px_rgba(245,158,11,0.6)]" />
              <div className="h-3 w-3 rounded-full bg-emerald-500/80 shadow-[0_0_10px_rgba(16,185,129,0.6)] animate-pulse" />
            </div>
            <div className="h-4 w-px bg-white/10" />
            <span className="text-xs tracking-[0.3em] text-[#f0b34d]/60 font-bold">DISTRICT 7 TERMINAL</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-[10px] tracking-widest text-emerald-400 font-bold bg-emerald-400/10 px-2 py-1 rounded">SECURE CONNECTION</span>
          </div>
        </header>

        {/* Terminal Screen Area */}
        <div className="flex-1 relative bg-[#07090e] overflow-hidden flex">
          
          {/* Left Side Data Feed */}
          <aside className="hidden lg:flex w-56 border-r border-[#1a1c20] bg-black/40 p-4 flex-col gap-4 font-mono text-[10px] text-[#f0b34d]/40">
            <div className="uppercase tracking-widest text-[#f0b34d]/80 border-b border-[#f0b34d]/20 pb-2 mb-2">Live Logs</div>
            <div className="flex-1 overflow-hidden relative">
              <div className="absolute inset-0 flex flex-col justify-end gap-1 animate-flicker">
                {liveLogs.map((line, i) => (
                  <div key={`${line}-${i}`} className="whitespace-nowrap opacity-65">{`> ${line}`}</div>
                ))}
              </div>
            </div>
          </aside>

          {/* Main Game Container */}
          <div className="flex-1 flex flex-col p-2 lg:p-4 items-center justify-center relative">
            {booting ? (
              <div className="w-full h-full flex flex-col justify-start items-start text-emerald-500 text-sm md:text-base font-mono p-8">
                {bootText.map((line, i) => (
                  <div key={i} className="mb-2">{line}</div>
                ))}
                <div className="mt-4 animate-pulse">_</div>
              </div>
            ) : (
              <div ref={frameRef} className="relative w-full max-w-[96rem] aspect-[4/3] game-frame shadow-[0_0_50px_rgba(0,0,0,0.8)] border border-white/5 bg-black">
                {!isFullscreen ? (
                  <button
                    type="button"
                    onClick={(event) => {
                      event.preventDefault();
                      event.stopPropagation();
                      void enterFullscreen();
                    }}
                    className="absolute top-3 right-3 z-[80] rounded border border-[#f0b34d]/70 bg-black/75 px-3 py-1 text-[11px] font-bold tracking-wide text-[#f0b34d] hover:bg-[#f0b34d]/20 hover:text-[#fff3d4] focus:outline-none focus:ring-2 focus:ring-[#f0b34d]/70"
                  >
                    FULLSCREEN
                  </button>
                ) : (
                  <div className="absolute top-3 right-3 z-[80] rounded border border-white/20 bg-black/65 px-3 py-1 text-[10px] font-bold tracking-wide text-white/80">
                    PRESS ESC TO EXIT
                  </div>
                )}
                <div ref={hostRef} className="w-full h-full" />
              </div>
            )}
          </div>
          
          {/* Right Side Tools */}
          <aside className="hidden lg:flex w-56 border-l border-[#1a1c20] bg-black/40 p-4 flex-col gap-6">
            <div className="uppercase tracking-widest text-[#f0b34d]/80 border-b border-[#f0b34d]/20 pb-2">Hardware Specs</div>
            
            <div className="flex flex-col gap-4">
              <div className="bg-black/50 border border-white/5 p-3 rounded">
                <div className="text-[10px] text-slate-500 uppercase">CPU Usage</div>
                <div className="h-1.5 w-full bg-[#1a1c20] rounded-full mt-2 overflow-hidden">
                  <div className="h-full bg-emerald-500 transition-all duration-700" style={{ width: `${telemetry.cpu}%` }} />
                </div>
              </div>
              
              <div className="bg-black/50 border border-white/5 p-3 rounded">
                <div className="text-[10px] text-slate-500 uppercase">Memory</div>
                <div className="h-1.5 w-full bg-[#1a1c20] rounded-full mt-2 overflow-hidden">
                  <div className="h-full bg-[#f0b34d] transition-all duration-700" style={{ width: `${telemetry.memory}%` }} />
                </div>
              </div>
              
              <div className="bg-black/50 border border-white/5 p-3 rounded">
                <div className="text-[10px] text-slate-500 uppercase">Network</div>
                <div className="h-1.5 w-full bg-[#1a1c20] rounded-full mt-2 overflow-hidden">
                  <div className="h-full bg-blue-500 transition-all duration-700" style={{ width: `${telemetry.network}%` }} />
                </div>
              </div>
            </div>
            
            <div className="mt-auto">
              <div className="glass-card rounded p-3 flex items-center justify-between border-[#f0b34d]/30">
                <span className="text-xs font-bold text-[#f0b34d]">SYSTEM READY</span>
                <div className="h-2 w-2 rounded-full bg-[#f0b34d] animate-pulse" />
              </div>
            </div>
          </aside>
        </div>
      </section>
    </main>
  );
}

export type PhaserGame = Phaser.Game;
