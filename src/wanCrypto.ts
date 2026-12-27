/**
 * WebCrypto client for FritShield MobileMan WAN Read-Only Pilot (Stage 1C).
 *
 * - Signs device requests with per-device HMAC-SHA256 (`FRITSHIELD_WAN_REQ_V1\0`).
 * - Verifies Host Ed25519 signatures (`FRITSHIELD_WAN_RESP_V1\0`) bound to
 *   `request_nonce`, `device_id`, `zone === "wan"`, and `issued_at` freshness.
 * - Fails closed: never returns unverified data to the UI.
 */

const WAN_REQ_DOMAIN = 'FRITSHIELD_WAN_REQ_V1\0';
const WAN_RESP_DOMAIN = 'FRITSHIELD_WAN_RESP_V1\0';

export interface WanStatusData {
  schema_version: string;
  zone: string;
  host_posture: string;
  safe_mode: boolean;
  nodes_total: number;
  nodes_online: number;
  rule_version: number;
  generated_at: string;
}

export interface WanNodeItem {
  node_id: string;
  online: boolean;
  posture: string;
  attestation_score: number;
  verdict: string;
  escalated_count: number;
}

export interface WanEventItem {
  event_id: string;
  timestamp: string;
  severity: string;
  category: string;
  title: string;
}

export interface SignedWanEnvelope<T = unknown> {
  schema_version: string;
  zone: string;
  route: string;
  device_id: string;
  request_nonce: string;
  host_fingerprint: string;
  issued_at: number;
  data: T;
  host_signature_b64: string;
}

function bytesToHex(buf: ArrayBuffer | Uint8Array): string {
  const arr = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  return Array.from(arr, (b) => b.toString(16).padStart(2, '0')).join('');
}

function base64ToBytes(b64: string): Uint8Array {
  const bin = atob(b64.trim());
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    out[i] = bin.charCodeAt(i);
  }
  return out;
}

function canonicalJson(value: unknown): string {
  if (value === null || typeof value !== 'object') {
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return '[' + value.map((v) => canonicalJson(v)).join(',') + ']';
  }
  const obj = value as Record<string, unknown>;
  const keys = Object.keys(obj).sort();
  return '{' + keys.map((k) => JSON.stringify(k) + ':' + canonicalJson(obj[k])).join(',') + '}';
}

export function generateNonceHex(bytes = 16): string {
  const arr = new Uint8Array(bytes);
  crypto.getRandomValues(arr);
  return bytesToHex(arr);
}

export async function signWanDeviceRequest(params: {
  method: string;
  route: string;
  deviceId: string;
  nonce: string;
  timestamp: number;
  body?: Record<string, unknown>;
  deviceHmacKey: string;
}): Promise<string> {
  const enc = new TextEncoder();
  const bodyJson = canonicalJson(params.body || {});
  const bodyHashBuf = await crypto.subtle.digest('SHA-256', enc.encode(bodyJson));
  const bodySha = bytesToHex(bodyHashBuf);
  const tsRounded = Math.round(params.timestamp * 1000) / 1000;
  const msg = `${WAN_REQ_DOMAIN}${params.method.toUpperCase()}|${params.route}|${params.deviceId}|${params.nonce}|${tsRounded}|${bodySha}`;

  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(params.deviceHmacKey),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(msg));
  return bytesToHex(sig);
}

export async function verifyWanHostResponse<T>(
  envelope: SignedWanEnvelope<T>,
  params: {
    hostPubkeyB64: string;
    expectedRequestNonce: string;
    expectedDeviceId: string;
    maxAgeSec?: number;
  }
): Promise<{ ok: boolean; reason: string }> {
  if (!envelope || typeof envelope !== 'object') {
    return { ok: false, reason: 'invalid_response_envelope' };
  }
  if (envelope.zone !== 'wan') {
    return { ok: false, reason: 'invalid_zone' };
  }
  if (envelope.device_id !== params.expectedDeviceId) {
    return { ok: false, reason: 'device_id_mismatch' };
  }
  if (envelope.request_nonce !== params.expectedRequestNonce) {
    return { ok: false, reason: 'request_nonce_mismatch' };
  }
  const maxAge = params.maxAgeSec ?? 120;
  const nowSec = Date.now() / 1000;
  if (typeof envelope.issued_at !== 'number' || Math.abs(nowSec - envelope.issued_at) > maxAge) {
    return { ok: false, reason: 'response_stale_or_skewed' };
  }
  if (!envelope.host_signature_b64) {
    return { ok: false, reason: 'missing_host_signature' };
  }

  try {
    const pubBytes = base64ToBytes(params.hostPubkeyB64);
    const sigBytes = base64ToBytes(envelope.host_signature_b64);
    const pubKey = await crypto.subtle.importKey('raw', pubBytes, { name: 'Ed25519' }, false, ['verify']);

    const { host_signature_b64: _drop, ...unsignedBody } = envelope;
    const payloadBytes = new TextEncoder().encode(WAN_RESP_DOMAIN + canonicalJson(unsignedBody));
    const valid = await crypto.subtle.verify('Ed25519', pubKey, sigBytes, payloadBytes);
    if (!valid) {
      return { ok: false, reason: 'invalid_host_ed25519_signature' };
    }
    return { ok: true, reason: 'verified' };
  } catch (err) {
    return { ok: false, reason: `verify_error:${String(err)}` };
  }
}

export async function fetchVerifiedWanEndpoint<T>(params: {
  relayBaseUrl: string;
  route: '/wan/v1/status' | '/wan/v1/nodes' | '/wan/v1/events';
  deviceId: string;
  deviceHmacKey: string;
  hostPubkeyB64: string;
}): Promise<{ ok: true; data: T; hostFingerprint: string } | { ok: false; error: string }> {
  const base = params.relayBaseUrl.trim().replace(/\/+$/, '');
  if (!base.startsWith('https://')) {
    return { ok: false, error: 'Relay URL must use https:// (publicly trusted TLS required).' };
  }
  const nonce = generateNonceHex(16);
  const timestamp = Date.now() / 1000;
  const sig = await signWanDeviceRequest({
    method: 'GET',
    route: params.route,
    deviceId: params.deviceId,
    nonce,
    timestamp,
    body: {},
    deviceHmacKey: params.deviceHmacKey,
  });

  const resp = await fetch(`${base}${params.route}`, {
    method: 'GET',
    headers: {
      'X-FS-Device-Id': params.deviceId,
      'X-FS-Nonce': nonce,
      'X-FS-Timestamp': String(Math.round(timestamp * 1000) / 1000),
      'X-FS-Signature': sig,
    },
    cache: 'no-store',
  });

  const rawJson = await resp.json();
  if (!resp.ok) {
    return { ok: false, error: String(rawJson?.error || `HTTP ${resp.status}`) };
  }

  const envelope = rawJson as SignedWanEnvelope<T>;
  const check = await verifyWanHostResponse(envelope, {
    hostPubkeyB64: params.hostPubkeyB64,
    expectedRequestNonce: nonce,
    expectedDeviceId: params.deviceId,
  });
  if (!check.ok) {
    return { ok: false, error: `UNVERIFIED / POSSIBLE RELAY TAMPERING (${check.reason})` };
  }
  return { ok: true, data: envelope.data, hostFingerprint: envelope.host_fingerprint };
}

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  return base64ToBytes(base64);
}

export async function registerWanWebPush(params: {
  relayBaseUrl: string;
  vapidPublicKey: string;
  deviceId: string;
  deviceHmacKey: string;
  hostPubkeyB64: string;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
    return { ok: false, error: 'Web Push is not supported in this browser.' };
  }
  const base = params.relayBaseUrl.trim().replace(/\/+$/, '');
  if (!base.startsWith('https://')) {
    return { ok: false, error: 'Relay URL must use https://.' };
  }
  const perm = await Notification.requestPermission();
  if (perm !== 'granted') {
    return { ok: false, error: 'Notification permission was not granted.' };
  }
  const reg = await navigator.serviceWorker.register('/sw.js');
  const sub = await reg.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: urlBase64ToUint8Array(params.vapidPublicKey.trim()),
  });
  const subJson = sub.toJSON();
  const body: Record<string, unknown> = {
    endpoint: subJson.endpoint || '',
    keys: subJson.keys || {},
  };

  const nonce = generateNonceHex(16);
  const timestamp = Date.now() / 1000;
  const sig = await signWanDeviceRequest({
    method: 'POST',
    route: '/wan/v1/push/register',
    deviceId: params.deviceId,
    nonce,
    timestamp,
    body,
    deviceHmacKey: params.deviceHmacKey,
  });

  const resp = await fetch(`${base}/wan/v1/push/register`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-FS-Device-Id': params.deviceId,
      'X-FS-Nonce': nonce,
      'X-FS-Timestamp': String(Math.round(timestamp * 1000) / 1000),
      'X-FS-Signature': sig,
    },
    body: JSON.stringify(body),
    cache: 'no-store',
  });
  const rawJson = await resp.json();
  if (!resp.ok) {
    return { ok: false, error: String(rawJson?.error || `HTTP ${resp.status}`) };
  }
  const check = await verifyWanHostResponse(rawJson as SignedWanEnvelope, {
    hostPubkeyB64: params.hostPubkeyB64,
    expectedRequestNonce: nonce,
    expectedDeviceId: params.deviceId,
  });
  if (!check.ok) {
    return { ok: false, error: `UNVERIFIED push registration response (${check.reason})` };
  }
  return { ok: true };
}
