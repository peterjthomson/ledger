# Build & Release Checklist

## Targets
- macOS arm64 (DMG and ZIP; signed and notarized per `electron-builder.yml`)
- Linux x64 (deb, AppImage)
- Linux arm64 (deb, AppImage)
- Windows x64 (NSIS installer; build on Windows runner preferred)

## Commands
- macOS arm64: `npm run build:mac:arm64`
- Linux x64: `npm run vite:build:app && npm exec electron-builder -- --linux --x64`
- Linux arm64: `npm run build:linux`
- Windows x64: `npm exec electron-builder -- --win --x64` (run on Windows; on macOS requires Wine + freetype and a valid `.ico`)

## Packaging Notes
- Do **not** exclude `node_modules`; native deps (`better-sqlite3`) must be present in `app.asar.unpacked`.
- electron-builder prunes devDependencies automatically; packaged `app.asar` is ~33MB.
- AppImage may need `fuse3` on some distros; deb is the primary Linux format (Ubuntu/Debian).

## Smoke Checks (per build)
- Run `npm ci`, `npm run typecheck` and `npm run test:smoke` using the committed lockfile before packaging.
- Verify `app.asar.unpacked/node_modules/better-sqlite3/build/Release/better_sqlite3.node` exists.
- Run `ELECTRON_RUN_AS_NODE=1 <app> -e "console.log('ok')"` to sanity-check the binary.
- On macOS, run `npm run test:packaged` with `LEDGER_PACKAGED_EXECUTABLE` pointing to the unsigned local package; then check one Git operation against a disposable fixture repo.
- On Linux, launch AppImage/deb and open the window (xvfb OK) and hit one IPC call.
- On Windows, install NSIS and launch once; verify window and a simple git op.

## App icon

The package uses the legacy `.icns` asset under `resources/build` for compatibility. The 1024 × 1024 foreground and background layer SVGs under `docs/brand/icon-composer` preserve the Ledger mark and can be imported into [Apple Icon Composer](https://developer.apple.com/icon-composer/). Follow the [Apple HIG app-icon guidance](https://developer.apple.com/design/human-interface-guidelines/app-icons/): square source, system masking, and review default, dark, clear and tinted appearances. Do not bake in the old inset rounded rectangle for the layered source. Electron-builder currently uses the checked-in flattened icon; verify a compiled asset and fallback on supported macOS versions before changing its packaging format.

## Publish
- Upload artifacts to GitHub Releases with SHA256 checksums.
- Update README download links (already generic to Releases).
- macOS notarization is enabled in config and requires release credentials.
- Verify the final artifacts and run the packaged-app checks in [RELEASE-PROTOCOL.md](../RELEASE-PROTOCOL.md) before uploading.
