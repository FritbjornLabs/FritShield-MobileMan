import React, { useState, useEffect, useCallback } from 'react';
import { Globe, ShieldCheck, ShieldAlert, RefreshCw, Server, AlertTriangle, Bell } from 'lucide-react';
import {
  fetchVerifiedWanEndpoint,
  registerWanWebPush,
  WanEventItem,
  WanNodeItem,
  WanStatusData,
} from './wanCrypto';

export default function WanTab() {
  const [relayUrl, setRelayUrl] = useState<string>('');
  const [deviceId, setDeviceId] = useState<string>('');
  const [deviceKey, setDeviceKey] = useState<string>('');
  const [hostPubkeyB64, setHostPubkeyB64] = useState<string>('');
  const [vapidPubkey, setVapidPubkey] = useState<string>('');
  const [pushStatus, setPushStatus] = useState<string>('');

  const [autoPoll, setAutoPoll] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [verifiedFp, setVerifiedFp] = useState<string>('');
  const [lastSync, setLastSync] = useState<string>('');

  const [wanStatus, setWanStatus] = useState<WanStatusData | null>(null);
  const [wanNodes, setWanNodes] = useState<WanNodeItem[]>([]);
  const [wanEvents, setWanEvents] = useState<WanEventItem[]>([]);

  const isConfigured = Boolean(
    relayUrl.trim() && deviceId.trim() && deviceKey.trim() && hostPubkeyB64.trim()
  );

  const pollWan = useCallback(async () => {
    if (!isConfigured) {
      setError('Enter your HTTPS Relay URL, paired Device ID, Device HMAC Key, and pinned Host Ed25519 Public Key.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const creds = {
        relayBaseUrl: relayUrl.trim(),
        deviceId: deviceId.trim(),
        deviceHmacKey: deviceKey.trim(),
        hostPubkeyB64: hostPubkeyB64.trim(),
      };
      const [stRes, ndRes, evRes] = await Promise.all([
        fetchVerifiedWanEndpoint<WanStatusData>({ ...creds, route: '/wan/v1/status' }),
        fetchVerifiedWanEndpoint<{ nodes: WanNodeItem[] }>({ ...creds, route: '/wan/v1/nodes' }),
        fetchVerifiedWanEndpoint<{ events: WanEventItem[] }>({ ...creds, route: '/wan/v1/events' }),
      ]);

      if (!stRes.ok) {
        setWanStatus(null);
        setWanNodes([]);
        setWanEvents([]);
        setError(stRes.error);
        return;
      }
      if (!ndRes.ok) {
        setError(ndRes.error);
        return;
      }
      if (!evRes.ok) {
        setError(evRes.error);
        return;
      }

      setWanStatus(stRes.data);
      setWanNodes(ndRes.data.nodes || []);
      setWanEvents(evRes.data.events || []);
      setVerifiedFp(stRes.hostFingerprint);
      setLastSync(new Date().toLocaleTimeString());
    } catch (err) {
      setError(`WAN poll failed: ${String(err)}`);
    } finally {
      setLoading(false);
    }
  }, [isConfigured, relayUrl, deviceId, deviceKey, hostPubkeyB64]);

  useEffect(() => {
    if (!autoPoll || !isConfigured) return;
    const id = window.setInterval(() => {
      void pollWan();
    }, 30000);
    return () => window.clearInterval(id);
  }, [autoPoll, isConfigured, pollWan]);

  return (
    <div className="space-y-4">
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center space-x-2">
            <Globe className="w-5 h-5 text-sky-400" />
            <div>
              <h2 className="text-sm font-semibold text-slate-100">WAN Read-Only Reporting Pilot</h2>
              <p className="text-[11px] text-slate-400">
                Isolated read-only zone. No mutating actions. Responses must pass pinned Host Ed25519 verification.
              </p>
            </div>
          </div>
          {verifiedFp ? (
            <span className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-lg text-[11px] font-mono bg-emerald-950 text-emerald-300 border border-emerald-700">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Ed25519 VERIFIED • {verifiedFp.slice(0, 12)}</span>
            </span>
          ) : (
            <span className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-lg text-[11px] font-mono bg-slate-950 text-slate-400 border border-slate-700">
              <span>READ-ONLY • UNCONNECTED</span>
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <label className="space-y-1">
            <span className="text-slate-400">Single-Tenant Relay URL (HTTPS)</span>
            <input
              type="url"
              value={relayUrl}
              onChange={(e) => setRelayUrl(e.target.value)}
              placeholder="https://relay.example.com"
              className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 font-mono text-slate-200"
            />
          </label>
          <label className="space-y-1">
            <span className="text-slate-400">Paired Device ID</span>
            <input
              type="text"
              value={deviceId}
              onChange={(e) => setDeviceId(e.target.value)}
              placeholder="phone-01"
              className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 font-mono text-slate-200"
            />
          </label>
          <label className="space-y-1">
            <span className="text-slate-400">Device HMAC Key (kept in memory only)</span>
            <input
              type="password"
              value={deviceKey}
              onChange={(e) => setDeviceKey(e.target.value)}
              placeholder="paired device key"
              className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 font-mono text-slate-200"
            />
          </label>
          <label className="space-y-1">
            <span className="text-slate-400">Pinned Host Ed25519 Public Key (Base64)</span>
            <input
              type="text"
              value={hostPubkeyB64}
              onChange={(e) => setHostPubkeyB64(e.target.value)}
              placeholder="pinned during LAN pairing"
              className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 font-mono text-slate-200"
            />
          </label>
          <label className="space-y-1 sm:col-span-2">
            <span className="text-slate-400">Relay VAPID Public Key (Optional — for generic wake-up push alerts)</span>
            <div className="flex gap-2">
              <input
                type="text"
                value={vapidPubkey}
                onChange={(e) => setVapidPubkey(e.target.value)}
                placeholder="VAPID public key from your self-hosted relay"
                className="flex-1 bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 font-mono text-slate-200"
              />
              <button
                type="button"
                disabled={!isConfigured || !vapidPubkey.trim()}
                onClick={async () => {
                  setPushStatus('Registering wake-up push...');
                  const res = await registerWanWebPush({
                    relayBaseUrl: relayUrl.trim(),
                    vapidPublicKey: vapidPubkey.trim(),
                    deviceId: deviceId.trim(),
                    deviceHmacKey: deviceKey.trim(),
                    hostPubkeyB64: hostPubkeyB64.trim(),
                  });
                  setPushStatus(res.ok ? 'Wake-up push enabled (generic lock-screen-safe alerts only).' : `Push failed: ${res.error}`);
                }}
                className="bg-emerald-700 hover:bg-emerald-600 disabled:opacity-40 text-white text-xs px-3 py-1.5 rounded-lg inline-flex items-center space-x-1.5 shrink-0 transition"
              >
                <Bell className="w-3.5 h-3.5" />
                <span>Enable Push</span>
              </button>
            </div>
            {pushStatus && <p className="text-[11px] font-mono text-emerald-300">{pushStatus}</p>}
          </label>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <div className="flex items-center space-x-2">
            <button
              type="button"
              onClick={() => void pollWan()}
              disabled={loading}
              className="bg-sky-600 hover:bg-sky-500 disabled:opacity-50 text-white text-xs font-medium px-3 py-1.5 rounded-lg inline-flex items-center space-x-1.5 transition"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>{loading ? 'Verifying...' : 'Refresh Signed Snapshot'}</span>
            </button>
            <label className="inline-flex items-center space-x-1.5 text-xs text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={autoPoll}
                onChange={(e) => setAutoPoll(e.target.checked)}
                className="rounded border-slate-600"
              />
              <span>Foreground poll (30s)</span>
            </label>
          </div>
          {lastSync && <span className="text-[11px] font-mono text-slate-400">Last verified sync: {lastSync}</span>}
        </div>
      </div>

      {error && (
        <div className="bg-red-950/70 border border-red-700 text-red-200 rounded-xl p-3 text-xs font-mono flex items-start space-x-2">
          <ShieldAlert className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {wanStatus && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono">
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-3">
            <div className="text-slate-500">Host Posture</div>
            <div className="text-emerald-400 font-bold text-sm mt-1">{wanStatus.host_posture}</div>
          </div>
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-3">
            <div className="text-slate-500">Safe Mode</div>
            <div className={`font-bold text-sm mt-1 ${wanStatus.safe_mode ? 'text-amber-400' : 'text-slate-200'}`}>
              {wanStatus.safe_mode ? 'ENGAGED' : 'OFF'}
            </div>
          </div>
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-3">
            <div className="text-slate-500">Nodes Online</div>
            <div className="text-slate-100 font-bold text-sm mt-1">
              {wanStatus.nodes_online} / {wanStatus.nodes_total}
            </div>
          </div>
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-3">
            <div className="text-slate-500">Rule Version</div>
            <div className="text-slate-100 font-bold text-sm mt-1">v{wanStatus.rule_version}</div>
          </div>
        </div>
      )}

      {wanNodes.length > 0 && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-2">
          <div className="text-xs font-semibold text-slate-300 flex items-center space-x-1.5">
            <Server className="w-4 h-4 text-emerald-400" />
            <span>Fleet Nodes (Allowlisted Fields Only)</span>
          </div>
          <div className="divide-y divide-slate-800 text-xs font-mono">
            {wanNodes.map((n) => (
              <div key={n.node_id} className="py-2 flex items-center justify-between">
                <div>
                  <span className="text-slate-100 font-semibold">{n.node_id}</span>
                  <span className="ml-2 text-slate-400">score={n.attestation_score}</span>
                </div>
                <div className="flex items-center space-x-2">
                  <span className="px-2 py-0.5 rounded bg-slate-950 border border-slate-700 text-slate-300">
                    {n.verdict}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-emerald-950 border border-emerald-800 text-emerald-300">
                    {n.posture}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {wanEvents.length > 0 && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-2">
          <div className="text-xs font-semibold text-slate-300 flex items-center space-x-1.5">
            <AlertTriangle className="w-4 h-4 text-amber-400" />
            <span>Recent Scrubbed Alerts</span>
          </div>
          <div className="space-y-1.5 text-xs font-mono">
            {wanEvents.map((ev, i) => (
              <div key={ev.event_id || i} className="bg-slate-950 border border-slate-800 rounded-lg p-2 flex items-center justify-between gap-2">
                <span className="text-slate-200 truncate">{ev.title}</span>
                <span className="text-[10px] uppercase px-1.5 py-0.5 rounded bg-slate-800 text-amber-300 shrink-0">
                  {ev.severity}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
