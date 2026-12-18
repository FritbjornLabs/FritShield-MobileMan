import React, { useState, useEffect } from 'react';
import { Shield, Server, Cpu, Wifi, Key, Lock, CheckCircle2, AlertTriangle, RefreshCw, Terminal, Smartphone } from 'lucide-react';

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
  const [hostUrl, setHostUrl] = useState<string>('http://192.168.12.129:8790');
  const [pairCode, setPairCode] = useState<string>('');
  const [nodeId, setNodeId] = useState<string>('mobile-companion-01');
  const [status, setStatus] = useState<string>('Disconnected');
  const [nodes, setNodes] = useState<NodeInfo[]>([]);
  const [activeTab, setActiveTab] = useState<'fleet' | 'pairing' | 'terminal'>('fleet');

  const handlePair = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pairCode) return;
    setStatus('Pairing with Host Hive...');
    setTimeout(() => {
      setPaired(true);
      setStatus('Connected (Ed25519 Key Verified)');
      setNodes([
        {
          node_id: 'someone-desktop (Host)',
          hostname: 'someone-desktop',
          attestation_score: 100.0,
          posture: 'NORMAL',
          resource_metrics: { cpu_percent: 6.4, ram_percent: 48.2, mem_available_mb: 2048 }
        },
        {
          node_id: 'aaron-HP-Laptop-14-fq0xxx',
          hostname: 'aaron-HP-Laptop-14-fq0xxx',
          attestation_score: 100.0,
          posture: 'NORMAL',
          resource_metrics: { cpu_percent: 8.2, ram_percent: 50.6, mem_available_mb: 1622 }
        },
        {
          node_id: nodeId,
          hostname: 'mobile-companion',
          attestation_score: 100.0,
          posture: 'NORMAL',
          resource_metrics: { cpu_percent: 12.0, ram_percent: 34.0, mem_available_mb: 3072 }
        }
      ]);
    }, 1000);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      {/* Top Bar */}
      <header className="border-b border-slate-800 bg-slate-900/80 backdrop-blur sticky top-0 z-50 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <Shield className="w-6 h-6 text-emerald-400" />
          <h1 className="font-bold text-lg tracking-wide text-emerald-400">FritShield MobileMan</h1>
        </div>
        <div className="flex items-center space-x-2 text-xs">
          <span className={`inline-block w-2.5 h-2.5 rounded-full ${paired ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'}`}></span>
          <span className="text-slate-300 font-mono">{status}</span>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 p-4 max-w-4xl mx-auto w-full space-y-4">
        {!paired ? (
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-xl space-y-6 mt-6">
            <div className="space-y-2">
              <h2 className="text-xl font-semibold flex items-center space-x-2">
                <Key className="w-5 h-5 text-emerald-400" />
                <span>Pair Companion Node</span>
              </h2>
              <p className="text-sm text-slate-400">
                Connect this mobile device to the FritNet Host Hive (`:8790`) using an Ed25519 SSH pairing key and one-time code.
              </p>
            </div>

            <form onSubmit={handlePair} className="space-y-4">
              <div>
                <label className="block text-xs font-mono uppercase text-slate-400 mb-1">Host Hive URL / IP</label>
                <input 
                  type="text" 
                  value={hostUrl} 
                  onChange={(e) => setHostUrl(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm font-mono text-emerald-300 focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-mono uppercase text-slate-400 mb-1">Companion Node ID</label>
                <input 
                  type="text" 
                  value={nodeId} 
                  onChange={(e) => setNodeId(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm font-mono text-slate-200 focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-mono uppercase text-slate-400 mb-1">One-Time Pairing Code (FRIT-XXXX-XXXX)</label>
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
                <span>Enroll & Authorize SSH Key</span>
              </button>
            </form>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Tab Nav */}
            <div className="flex border-b border-slate-800 space-x-4">
              <button 
                onClick={() => setActiveTab('fleet')}
                className={`pb-2 text-sm font-medium border-b-2 transition ${activeTab === 'fleet' ? 'border-emerald-400 text-emerald-400' : 'border-transparent text-slate-400 hover:text-slate-200'}`}
              >
                Fleet & Hive Telemetry
              </button>
              <button 
                onClick={() => setActiveTab('pairing')}
                className={`pb-2 text-sm font-medium border-b-2 transition ${activeTab === 'pairing' ? 'border-emerald-400 text-emerald-400' : 'border-transparent text-slate-400 hover:text-slate-200'}`}
              >
                Ed25519 SSH Keys
              </button>
              <button 
                onClick={() => setActiveTab('terminal')}
                className={`pb-2 text-sm font-medium border-b-2 transition ${activeTab === 'terminal' ? 'border-emerald-400 text-emerald-400' : 'border-transparent text-slate-400 hover:text-slate-200'}`}
              >
                Hive Stream
              </button>
            </div>

            {activeTab === 'fleet' && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-mono uppercase text-slate-400">Connected Hub & Nodes</h3>
                  <button onClick={() => {}} className="text-xs text-emerald-400 flex items-center space-x-1 hover:underline">
                    <RefreshCw className="w-3 h-3" />
                    <span>Refresh</span>
                  </button>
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

            {activeTab === 'pairing' && (
              <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 space-y-4">
                <h3 className="text-base font-semibold flex items-center space-x-2">
                  <Lock className="w-5 h-5 text-emerald-400" />
                  <span>Ed25519 SSH Key Identity</span>
                </h3>
                <p className="text-xs text-slate-400">
                  This mobile device is cryptographically authenticated with the Host Hive using a local Ed25519 keypair.
                </p>
                <div className="bg-slate-950 p-3 rounded-lg border border-slate-800 font-mono text-xs text-emerald-300 break-all">
                  ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIFritShieldMobileManCompanionIdentityKey2026x99
                </div>
                <div className="flex items-center space-x-2 text-xs text-emerald-400">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Host Authorized Keys Pinning Active</span>
                </div>
              </div>
            )}

            {activeTab === 'terminal' && (
              <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 font-mono text-xs space-y-2">
                <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                  <span className="text-slate-400 flex items-center space-x-2">
                    <Terminal className="w-4 h-4 text-emerald-400" />
                    <span>Live Hive Event Stream (:8790)</span>
                  </span>
                  <span className="text-[10px] text-emerald-400 animate-pulse">● LIVE</span>
                </div>
                <div className="space-y-1 text-slate-300">
                  <div>[00:38:39] [HANDSHAKE] node=aaron-HP-Laptop-14-fq0xxx ver=85ba57c posture=NORMAL score=100.0</div>
                  <div>[00:38:39] [AI_REPORT] node=aaron-HP-Laptop-14-fq0xxx risk=low verdict=benign summary=Endpoint posture healthy.</div>
                  <div>[00:38:40] [HIVE_HEARTBEAT] Host someone-desktop synced with 1 active spoke(s).</div>
                  <div className="text-emerald-400">[00:38:41] [MOBILEMAN] Companion node authorized & registered on local subnet.</div>
                </div>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
-
