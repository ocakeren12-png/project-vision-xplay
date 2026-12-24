# XPlay

<p align="center">
  <img src="assets/xplay-full.svg" alt="XPlay" width="520">
</p>

**One Library. Every Platform.**

XPlay is an independent desktop library for Windows, macOS and Linux. It currently imports installed-game manifests from Steam, Epic Games/Legendary and GOG, then hands launch requests back to those official clients. Other platform tiles are explicitly detection-only; there are no sample games or invented ownership/subscription records.

<p align="center">
  <img src="docs/xplay-library.png" alt="XPlay library interface" width="900">
</p>

## Features

- Unified library with search, platform filters and game details
- Installed-game discovery from Steam `appmanifest_*.acf`, Epic `.item` / Legendary `installed.json`, and GOG `goggame-*.info`
- Real install-directory checks; incomplete Epic entries and missing install folders are excluded
- Steam, Epic and GOG official-launcher handoff for discovered installs
- Official account/store pages opened externally; XPlay never stores passwords or reports authentication success
- Persistent module activation and last-launch state
- Native Electron desktop application
- Original XPlay branding and application icon

## Platform integration status

| Platform | Implemented | Authentication and online services |
|---|---|---|
| Steam | Reads installed app manifests and library folders; launches via `steam://rungameid/<id>` | No XPlay Steam Web API/OAuth, Steamworks, presence or friends integration |
| Epic / Legendary | Reads Epic `.item` manifests and Legendary installed-game metadata; launches through Epic URI | No Epic OAuth, entitlement API or online services integration |
| GOG | Reads local `goggame-*.info` manifests; opens GOG Galaxy game URI | No GOG account, cloud save or entitlement API integration |
| Xbox | Limited local path detection only | No Xbox library, entitlement, Gaming Runtime or Xbox Live integration |
| Ubisoft Connect | Limited local path detection only | No installed-game catalog, Ubisoft+ entitlement or online integration |
| EA App | Limited local path detection only | No installed-game catalog, EA Play entitlement or online integration |

XPlay does not bypass DRM, anti-cheat, ownership checks or proprietary authentication.

## Subscription information

XPlay does not determine ownership or subscription access. Game Pass, EA Play and Ubisoft+ entitlement recognition is not implemented; no game is labeled owned or subscription-accessible without a verified API.

## Online services architecture

Online authentication, presence, achievements, cloud saves, invitations, lobbies and matchmaking are not implemented. Supported launch handoff leaves those functions to the platform's official client and the game. There is no generic online-compatibility check that can establish a game's multiplayer support.

## Compatibility

The installed-manifest adapters are shared across operating systems but only see files available to the current user. Steam and Epic URIs need their matching clients installed. GOG launch handoff needs Galaxy registered. Xbox Gaming Runtime, anti-cheat and game-specific Wine/Proton compatibility are not provided by XPlay.

## Installation

Download the appropriate file from the latest GitHub release:

- Windows: `.exe`
- Linux: `.AppImage` or `.deb`

The v1.0.1 release contains the Windows and Linux installers. A macOS `.dmg` has not been built or tested and is not included.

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

- Only Steam, Epic/Legendary and GOG local game manifests are imported
- Xbox, Ubisoft and EA app libraries are not imported
- Account OAuth, ownership/subscription entitlements and game downloads are not implemented
- Store view opens official storefront websites; it is not an in-app catalog or purchase flow
- Achievements, friends, presence, cloud saves and matchmaking are not implemented by XPlay
- Games with missing or nonstandard launcher manifests will not appear
- macOS and Windows runtime behavior needs target-device testing

## Testing

Executed locally:

- Node tests with temporary Steam, Epic and GOG manifest fixtures
- Electron application startup check
- Linux packaging build

The repository does not claim credentials, live API entitlements or cross-platform package success that has not been executed on the target runner.

## License

MIT. Platform names and trademarks belong to their respective owners. XPlay is not affiliated with Microsoft, Xbox, Valve, Epic, GOG, Ubisoft or Electronic Arts.
