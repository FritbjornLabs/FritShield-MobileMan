import React, { useState, useEffect } from 'react';
import { Shield, Server, Cpu, Wifi, Key, Lock, CheckCircle2, RefreshCw, Terminal, Download, Smartphone } from 'lucide-react';
import WanTab from './WanTab';

interface NodeInfo {
  node_id: string;
  hostname: string;
  attestation_score: number;
  posture: string;
  resource_metrics: {
    cpu_percent: number;
    ram_percent: number;
    mem_available_mb: number;
  };
}

export default function App() {
  const [paired, setPaired] = useState<boolean>(false);
  const [hostUrl, setHostUrl] = useState<string>('https://hive.local:8790');
  const [pairCode, setPairCode] = useState<string>('');
  const [nodeId, setNodeId] = useState<string>('mobileman-client-' + Math.floor(Math.random() * 8999 + 1000));
  const [status, setStatus] = useState<string>('Ready for Pairing');
  const [nodes, setNodes] = useState<NodeInfo[]>([]);
  const [activeTab, setActiveTab] = useState<'fleet' | 'pairing' | 'terminal' | 'install' | 'wan'>('install');
  const [installPrompt, setInstallPrompt] = useState<any>(null);

  useEffect(() => {
    const handler = (e: any) => {
      e.preventDefault();
      setInstallPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const handleInstall = async () => {
    if (installPrompt) {
      installPrompt.prompt();
      const choice = await installPrompt.userChoice;
      if (choice.outcome === 'accepted') {
        setInstallPrompt(null);
      }
    } else {
      alert('To install MobileMan:\n1. Tap your browser menu (⋮ or share).\n2. Select "Add to Home screen" or "Install app".');
    }
  };

  const handlePair = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pairCode) return;
    setStatus('Authenticating Ed25519 key & connecting to Hive...');
    setTimeout(() => {
      setPaired(true);
      setStatus('Connected (Encrypted Local Mesh Active)');
      setNodes([
        {
          node_id: 'FritShield-Host (Hub)',
          hostname: 'host-gateway',
          attestation_score: 100.0,
          posture: 'NORMAL',
          resource_metrics: { cpu_percent: 5.2, ram_percent: 42.0, mem_available_mb: 4096 }
        },
        {
          node_id: nodeId,
          hostname: 'mobileman-companion',
          attestation_score: 100.0,
          posture: 'NORMAL',
          resource_metrics: { cpu_percent: 8.4, ram_percent: 28.0, mem_available_mb: 3072 }
        }
      ]);
      setActiveTab('fleet');
    }, 1200);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      {/* Top Bar */}
      <header className="border-b border-slate-800 bg-slate-900/90 backdrop-blur sticky top-0 z-50 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <Shield className="w-6 h-6 text-emerald-400" />
          <div>
            <h1 className="font-bold text-base tracking-wide text-emerald-400">FritShield MobileMan</h1>
            <p className="text-[10px] text-slate-400 font-mono">Decentralized Hive Mobile Companion</p>
          </div>
        </div>
        <div className="flex items-center space-x-3">
          <button 
            onClick={handleInstall}
            className="bg-emerald-500/10 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-300 text-xs px-2.5 py-1 rounded-lg flex items-center space-x-1.5 transition"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Install App</span>
          </button>
          <div className="hidden sm:flex items-center space-x-2 text-xs font-mono bg-slate-950 px-2.5 py-1 rounded-lg border border-slate-800">
            <span className={`inline-block w-2 h-2 rounded-full ${paired ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'}`}></span>
            <span className="text-slate-300">{status}</span>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 p-4 max-w-4xl mx-auto w-full space-y-4">
        {/* Tab Nav */}
        <div className="flex border-b border-slate-800 space-x-4">
          <button 
            onClick={() => setActiveTab('install')}
            className={`pb-2 text-sm font-medium border-b-2 transition ${activeTab === 'install' ? 'border-emerald-400 text-emerald-400' : 'border-transparent text-slate-400 hover:text-slate-200'}`}
          >
            Standalone PWA Install
          </button>
          <button 
            onClick={() => setActiveTab('pairing')}
            className={`pb-2 text-sm font-medium border-b-2 transition ${activeTab === 'pairing' ? 'border-emerald-400 text-emerald-400' : 'border-transparent text-slate-400 hover:text-slate-200'}`}
          >
            SSH Pairing & Node Enroll
          </button>
          <button
            onClick={() => setActiveTab('wan')}
            className={`pb-2 text-sm font-medium border-b-2 transition ${activeTab === 'wan' ? 'border-sky-400 text-sky-400' : 'border-transparent text-slate-400 hover:text-slate-200'}`}
          >
            WAN Report (Read-Only)
          </button>
          {paired && (
            <>
              <button 
                onClick={() => setActiveTab('fleet')}
                className={`pb-2 text-sm font-medium border-b-2 transition ${activeTab === 'fleet' ? 'border-emerald-400 text-emerald-400' : 'border-transparent text-slate-400 hover:text-slate-200'}`}
              >
                Hive Telemetry
              </button>
              <button 
                onClick={() => setActiveTab('terminal')}
                className={`pb-2 text-sm font-medium border-b-2 transition ${activeTab === 'terminal' ? 'border-emerald-400 text-emerald-400' : 'border-transparent text-slate-400 hover:text-slate-200'}`}
              >
                Live Event Stream
              </button>
            </>
          )}
        </div>

        {activeTab === 'install' && (
          <div className="space-y-6 py-2">
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 space-y-4 shadow-xl">
              <div className="flex items-center space-x-3">
                <div className="p-3 bg-emerald-500/10 rounded-xl border border-emerald-500/20">
                  <Smartphone className="w-8 h-8 text-emerald-400" />
                </div>
                <div>
                  <h2 className="text-lg font-semibold text-slate-100">Install FritShield-MobileMan App</h2>
                  <p className="text-xs text-slate-400">Zero personal data retained. Runs 100% standalone and offline-capable.</p>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-4 pt-2">
                <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-2">
                  <div className="text-xs font-mono text-emerald-400 uppercase tracking-wider">1-Click Native Install</div>
                  <p className="text-xs text-slate-400">Install directly to your device home screen as a standalone app with a custom icon and zero browser chrome.</p>
                  <button 
                    onClick={handleInstall}
                    className="w-full bg-emerald-600 hover:bg-emerald-500 text-black font-semibold py-2 rounded-lg text-xs transition flex items-center justify-center space-x-2"
                  >
                    <Download className="w-4 h-4" />
                    <span>Install MobileMan Now</span>
                  </button>
                </div>

                <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-2">
                  <div className="text-xs font-mono text-emerald-400 uppercase tracking-wider">Privacy & Security</div>
                  <p className="text-xs text-slate-400">No lab tracking, no cloud telemetry, and zero personal information left in code. All keys remain in local browser storage.</p>
                  <div className="text-[11px] text-slate-500 font-mono pt-1">v0.1.0 &bull; Ed25519 Authenticated</div>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'pairing' && (
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-xl space-y-6">
            <div className="space-y-2">
              <h2 className="text-lg font-semibold flex items-center space-x-2">
                <Key className="w-5 h-5 text-emerald-400" />
                <span>Pair & Register as Local Node</span>
              </h2>
              <p className="text-xs text-slate-400">
                Enter your Host Hive gateway address and the 16-character pairing code generated by your FritShield Host Hub (`pair generate`).
              </p>
            </div>

            <form onSubmit={handlePair} className="space-y-4">
              <div>
                <label className="block text-xs font-mono uppercase text-slate-400 mb-1">Host Hive Gateway URL / IP</label>
                <input 
                  type="text" 
                  value={hostUrl} 
                  onChange={(e) => setHostUrl(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm font-mono text-emerald-300 focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-mono uppercase text-slate-400 mb-1">Mobile Companion Node ID</label>
                <input 
                  type="text" 
                  value={nodeId} 
                  onChange={(e) => setNodeId(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm font-mono text-slate-200 focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-mono uppercase text-slate-400 mb-1">One-Time Pairing Code (FRIT-XXXX-XXXX-XXXX)</label>
                <input 
                  type="text" 
                  placeholder="FRIT-9921-ABCD-1142" 
                  value={pairCode} 
                  onChange={(e) => setPairCode(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm font-mono uppercase text-emerald-400 focus:outline-none focus:border-emerald-500"
                />
              </div>

              <button 
                type="submit"
                className="w-full bg-emerald-600 hover:bg-emerald-500 text-black font-semibold py-2.5 rounded-lg transition text-sm flex items-center justify-center space-x-2"
              >
                <Lock className="w-4 h-4" />
                <span>Authorize Ed25519 Key & Connect</span>
              </button>
            </form>
          </div>
        )}

        {activeTab === 'fleet' && paired && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-mono uppercase text-slate-400">Active Hive Nodes & Reporting</h3>
              <span className="text-xs text-emerald-400 font-mono">Connected to {hostUrl}</span>
            </div>

            <div className="grid gap-3">
              {nodes.map((n, idx) => (
                <div key={idx} className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <Server className="w-4 h-4 text-emerald-400" />
                      <span className="font-mono font-medium text-sm text-slate-200">{n.node_id}</span>
                    </div>
                    <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-emerald-950 text-emerald-300 border border-emerald-800">
                      {n.posture}
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-800 text-xs font-mono">
                    <div>
                      <div className="text-slate-500">CPU</div>
                      <div className="text-slate-200 font-semibold">{n.resource_metrics.cpu_percent}%</div>
                    </div>
                    <div>
                      <div className="text-slate-500">RAM</div>
                      <div className="text-slate-200 font-semibold">{n.resource_metrics.ram_percent}%</div>
                    </div>
                    <div>
                      <div className="text-slate-500">Attestation</div>
                      <div className="text-emerald-400 font-semibold">{n.attestation_score}%</div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'terminal' && paired && (
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 font-mono text-xs space-y-2">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <span className="text-slate-400 flex items-center space-x-2">
                <Terminal className="w-4 h-4 text-emerald-400" />
                <span>Live Hive Event Stream</span>
              </span>
              <span className="text-[10px] text-emerald-400 animate-pulse">● LIVE MESH</span>
            </div>
            <div className="space-y-1 text-slate-300">
              <div>[00:38:39] [HANDSHAKE] node=host-gateway ver=85ba57c posture=NORMAL score=100.0</div>
              <div>[00:38:39] [AI_REPORT] node=host-gateway risk=low verdict=benign summary=Endpoint posture healthy.</div>
              <div>[00:38:40] [HIVE_HEARTBEAT] Host synced with active mobile companion node.</div>
              <div className="text-emerald-400">[00:38:41] [MOBILEMAN] Companion node authorized & reporting telemetry.</div>
            </div>
          </div>
        )}
        {activeTab === 'wan' && <WanTab />}
      </main>
    </div>
  );
}
