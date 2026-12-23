# XPlay

<p align="center">
  <img src="assets/xplay-full.svg" alt="XPlay" width="520">
</p>

**One Library. Every Platform.**

XPlay is an independent cross-platform gaming library for Windows, macOS and Linux. It combines Xbox, Steam, Epic Games, GOG, Ubisoft Connect and EA App into a unified interface with local installation detection, account connection status, subscriptions, launch requests and an extensible integration core.

<p align="center">
  <img src="docs/xplay-library.png" alt="XPlay library interface" width="900">
</p>

## Features

- Unified library with search, platform filters and game details
- Local platform and installation detection
- Xbox, Steam, Epic, GOG, Ubisoft and EA module architecture
- Account connection workflow and persistent local state
- Subscription and ownership indicators
- Platform launch request handling
- Discover/store view and integration modules
- Wine/Proton compatibility preferences
- Native Electron desktop application
- Original XPlay branding and application icon

## Platform integration status

| Platform | Implemented | Authentication and online services |
|---|---|---|
| Xbox | Local detection, metadata, launch protocol, account status | Official Microsoft/Xbox authentication and Xbox services are not credential-implemented in this release |
| Steam | Local detection, Steam AppID launch, account status | Steamworks presence, friends and achievements require the official Steam client and platform SDK |
| Epic | Local detection, launcher protocol, account status | Account sign-in requires Epic's official OAuth flow |
| GOG | Local detection, GOG Galaxy protocol, account status | OAuth and Galaxy APIs require official credentials and a completed integration |
| Ubisoft | Local detection, launcher protocol, account status | Ubisoft Connect OAuth and services require the official client |
| EA | Local detection, launcher protocol, account status | EA/EA Play sign-in requires the official EA OAuth flow |

XPlay does not bypass DRM, anti-cheat, ownership checks or proprietary authentication.

## Subscription information

The interface distinguishes direct ownership, temporary subscription access and bundled catalog access. Xbox Game Pass, EA Play and Ubisoft+ entries are metadata indicators only in this release. Actual entitlement must be verified through the corresponding official account service.

## Online services architecture

The service architecture separates network capability checks from official platform authentication. It supports:

- Platform endpoint reachability checks
- Per-module online capability reporting
- Local account state and errors
- Launch and session handoff
- Future official OAuth, presence, achievements, cloud save and matchmaking adapters

It does not claim universal multiplayer compatibility. Games may require official clients, dedicated services, anti-cheat support or platform-specific runtimes.

## Compatibility

Windows is the primary native target. macOS support depends on the platform and game. Linux supports native launch protocols and Wine/Proton launch configuration, but XBox Gaming Runtime, anti-cheat and game-specific support must be verified per title. XPlay does not reproduce Wine or Proton and does not promise compatibility for every Windows title.

## Installation

Download the appropriate file from the latest GitHub release:

- Windows: `.exe`
- macOS: `.dmg`
- Linux: `.AppImage` or `.deb`

On Linux AppImage:

```bash
chmod +x XPlay-*.AppImage
./XPlay-*.AppImage
```

## Development

```bash
npm ci
npm start
npm test
```

### Linux packages

```bash
npm run dist:linux
```

Build artifacts are written to `dist/`.

Windows and macOS packages are produced by native GitHub Actions runners in `.github/workflows/build.yml`.

## Architecture

```text
src/main.js         Electron process, secure IPC, storage and OS launch handling
src/preload.js      Context-isolated renderer bridge
renderer/           Application UI and module presentation
assets/             Original XPlay logo and icon assets
tests/              Focused structural tests
.github/workflows/  Cross-platform build automation
```

XPlay uses independent platform module identifiers and Electron IPC boundaries. Third-party modules can be added as separate adapters with versioned metadata and activation state.

## Xodus research

Xodus (https://github.com/xodus-gaming/xodus) is an independent GPL-3.0 gaming migration project. It was reviewed for architecture and Xbox limitations. Xodus is not copied or used as a dependency. XPlay does not bundle Xodus code or derived binaries. Relevant findings:

- Xodus is Rust-based and uses separate core, CLI and service crates
- Its service process is intended as an Xbox service/XGamingRuntime integration point
- It implements login, MSIXVC download and license-related workflows
- Its Microsoft/Xbox authorization and package handling remain specialized
- It documents gaps in MSIXVC2 support and Xbox service support
- Xbox PC games need gaming runtime, online service and Wine/Proton integration beyond package download

Xodus is GPL-3.0. This release is independent and MIT-licensed, without reused Xodus source code. No Xodus branding or assets are used.

## Known limitations

- OAuth account sessions are not completed by this release
- No proprietary entitlement or package download implementation
- Store discovery is application metadata, not a purchase backend
- Platform libraries are not fully populated from live official APIs
- Game launch support depends on official clients or OS handlers
- Actual achievements, friends, cloud saves and matchmaking require platform SDK/OAuth integrations

## Testing

Executed locally:

- Node structural tests
- Electron application startup check
- Linux packaging build

The repository does not claim credentials, live API entitlements or cross-platform package success that has not been executed on the target runner.

## License

MIT. Platform names and trademarks belong to their respective owners. XPlay is not affiliated with Microsoft, Xbox, Valve, Epic, GOG, Ubisoft or Electronic Arts.
