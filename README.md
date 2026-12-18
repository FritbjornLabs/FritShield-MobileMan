# FritShield-MobileMan (`fritshield-mobileman`)

Secure **TypeScript Progressive Web App (PWA) / Mobile Companion** for the FritShield Suite. 

FritShield-MobileMan enables mobile devices, tablets, and operator laptops on the local network (`192.168.12.0/24` or mesh VPN) to securely connect to the FritShield Host Hub (`:8790`) and individual nodes (`fritnet-node`) via **Ed25519-authenticated SSH/HTTPS tunnels** and cryptographic pairing keys, functioning as an active secure node on the network.

---

## Key Capabilities

1. **Browser-Installable PWA (Chrome / Safari / Edge)**:
   - Install directly from a Chrome browser prompt (`Add to Home Screen` / PWA Web App manifest) with zero app store overhead.
   - Fully responsive mobile-first UI with dark tactical HUD styling.
2. **Ed25519 / SSH Key Authentication & Pairing**:
   - Pair with the Host Hub via secure 16-character pairing codes (`FRIT-XXXX-XXXX-XXXX`).
   - Generates or imports local Ed25519 keypairs for cryptographic challenge-response authentication.
3. **Live Fleet Telemetry & Hive Reporting**:
   - Real-time polling of Host Hub snapshot (`/hive/v1/status`) and Node telemetry (CPU, RAM, disk, EDR status, active posture).
   - Instant visual alerts for Kernel EDR anomalies, FIM drift, or quarantined files.
4. **Active Local Network Node**:
   - Publishes device health, battery/network state, and security attestation back to the Host Hive while connected to Wi-Fi/LAN.
5. **Pull-Only Security Boundary**:
   - Strictly adheres to the FritShield end-user pull-only security invariant (zero push/release/mirror capabilities).

---

## Architecture & Tech Stack

- **Frontend**: TypeScript, Vite, Tailwind CSS / Custom Tactical HUD Styles, Lucide Icons.
- **PWA Runtime**: Service Worker (`sw.ts`), Web App Manifest (`manifest.json`), IndexedDB for local cryptographic key storage.
- **Backend / API Client**: Zero-dependency REST & SSE client interfacing with FritNet Host Hive (`:8790`).

---

## Development & Installation

```bash
# Install dependencies
bun install   # or npm install

# Run development server
bun dev       # or npm run dev

# Build for production PWA deployment
bun build     # or npm run build
```
