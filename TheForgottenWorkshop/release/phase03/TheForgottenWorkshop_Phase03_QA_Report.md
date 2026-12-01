# The Forgotten Workshop — Phase 03 QA Report

Build v0.3.0 · content p03.1 · schema 3 · generated 2026-12-01T23:49:23.873Z
Overall: **ALL AUTOMATED GATES PASSED**

## 1. Commands and exit status

| Command | Exit | Result |
|---|---|---|
| `npm run validate:content` | 0 | OK |
| `npm run test` (Vitest 4.1.12) | 0 | 104 passed / 0 failed / 0 skipped of 104 |
| `npm run test:browser` (Playwright, chromium 158.0.8127.36 headless (SwiftShader software WebGL)) | 0 | 56 passed / 0 failed of 56 scenarios · 326/326 checks |
| Physical Android device | — | **NOT RUN** (no device/emulator in this environment) |
| Real audio listening | — | **NOT RUN** (headless; Web Audio unlock/state only) |

## 2. Content validation output

```
Content counts: {"roomKinds":9,"biomes":1,"decorStorageHalls":18,"atlasSprites":30,"surfaceTextures":9,"locKeys":464,"characters":1,"cards":32,"tailorCards":29,"enemies":3,"encounters":7,"statuses":4,"cardArt":32,"parts":9,"materials":18}
WARN decor storage_halls_decor: 18/25 (target completed in Phase 04)
validate:content OK (0 errors, 1 warnings)
(!) Failed to run dependency scan. Skipping dependency pre-bundling. Error:   Failed to scan for dependencies from entries:
  /home/user/aygforge.github.io/TheForgottenWorkshop/index.html
/home/user/aygforge.github.io/TheForgottenWorkshop/dist/TheForgottenWorkshop_Standalone.html
/home/user/aygforge.github.io/TheForgottenWorkshop/tools/art-preview.html
/home/user/aygforge.github.io/TheForgottenWorkshop/release/phase01/TheForgottenWorkshop_Phase01_Standalone.html
/home/user/aygforge.github.io/TheForgottenWorkshop/release/phase02/TheForgottenWorkshop_Phase02_Standalone.html

  [31m✘ [41;31m[[41;97mERROR[41;31m][0m [1mThe server is being restarted or closed. Request is outdated[0m [1m[35m[plugin vite:dep-scan][0m

    node_modules/esbuild/lib/main.js:1502:27:
[37m      1502 │         let result = await [32m[37mcallback({
           ╵                            [32m^[0m

    at throwClosedServerError (file:///home/user/aygforge.github.io/TheForgottenWorkshop/node_modules/vite/dist/node/chunks/config.js:28810:32)
    at EnvironmentPluginContainer.resolveId (file:///home/user/aygforge.github.io/TheForgottenWorkshop/node_modules/vite/dist/node/chunks/config.js:28942:65)
    at resolveId (file:///home/user/aygforge.github.io/TheForgottenWorkshop/node_modules/vite/dist/node/chunks/config.js:31752:38)
    at resolve$4 (file:///home/user/aygforge.github.io/TheForgottenWorkshop/node_modules/vite/dist/node/chunks/config.js:31757:22)
    at file:///home/user/aygforge.github.io/TheForgottenWorkshop/node_modules/vite/dist/node/chunks/config.js:31910:28
    at requestCallbacks.on-resolve (/home/user/aygforge.github.io/TheForgottenWorkshop/node_modules/esbuild/lib/main.js:1502:28)
    at handleRequest (/home/user/aygforge.github.io/TheForgottenWorkshop/node_modules/esbuild/lib/main.js:911:17)
    at handleIncomingPacket (/home/user/aygforge.github.io/TheForgottenWorkshop/node_modules/esbuild/lib/main.js:936:7)
    at Socket.readFromStdout (/home/user/aygforge.github.io/TheForgottenWorkshop/node_modules/esbuild/lib/main.js:864:7)
    at Socket.emit (node:events:519:28)

  This error came from the "onResolve" callback registered here:

    node_modules/esbuild/lib/main.js:1426:20:
[37m      1426 │       let promise = [32m[37msetup({
           ╵                     [32m^[0m

    at setup (file:///home/user/aygforge.github.io/TheForgottenWorkshop/node_modules/vite/dist/node/chunks/config.js:31909:12)
    at handlePlugins (/home/user/aygforge.github.io/TheForgottenWorkshop/node_modules/esbuild/lib/main.js:1426:21)
    at buildOrContextImpl (/home/user/aygforge.github.io/TheForgottenWorkshop/node_modules/esbuild/lib/main.js:1139:5)
    at Object.buildOrContext (/home/user/aygforge.github.io/TheForgottenWorkshop/node_modules/esbuild/lib/main.js:963:5)
    at /home/user/aygforge.github.io/TheForgottenWorkshop/node_modules/esbuild/lib/main.js:2329:68
    at new Promise (<anonymous>)
    at Object.context (/home/user/aygforge.github.io/TheForgottenWorkshop/node_modules/esbuild/lib/main.js:2329:27)
    at Object.context (/home/user/aygforge.github.io/TheForgottenWorkshop/node_modules/esbuild/lib/main.js:2171:58)
    at prepareEsbuildScanner (file:///home/user/aygforge.github.io/TheForgottenWorkshop/node_modules/vite/dist/node/chunks/config.js:31706:23)

  The plugin "vite:dep-scan" was triggered by this import

    script:/home/user/aygforge.github.io/TheForgottenWorkshop/tools/art-preview.html?id=0:2:31:
[37m      2 │ import { buildPropAtlas } from [32m'../assets/generators/props.js'[37m;
        ╵                                [32m~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~[0m


[31m✘ [41;31m[[41;97mERROR[41;31m][0m [1mThe server is being restarted or closed. Request is outdated[0m [1m[35m[plugin vite:dep-scan][0m

    node_modules/esbuild/lib/main.js:1502:27:
[37m      1502 │         let result = await [32m[37mcallback({
           ╵                            [32m^[0m

    at throwClosedServerError (file:///home/user/aygforge.github.io/TheForgottenWorkshop/node_modules/vite/dist/node/chunks/config.js:28810:32)
    at EnvironmentPluginContainer.resolveId (file:///home/user/aygforge.github.io/TheForgottenWorkshop/node_modules/vite/dist/node/chunks/config.js:28942:65)
    at resolveId (file:///home/user/aygforge.github.io/TheForgottenWorkshop/node_modules/vite/dist/node/chunks/config.js:31752:38)
    at resolve$4 (file:///home/user/aygforge.github.io/TheForgottenWorkshop/node_modules/vite/dist/node/chunks/config.js:31757:22)
    at file:///home/user/aygforge.github.io/TheForgottenWorkshop/node_modules/vite/dist/node/chunks/config.js:31910:28
    at requestCallbacks.on-resolve (/home/user/aygforge.github.io/TheForgottenWorkshop/node_modules/esbuild/lib/main.js:1502:28)
    at handleRequest (/home/user/aygforge.github.io/TheForgottenWorkshop/node_modules/esbuild/lib/main.js:911:17)
    at handleIncomingPacket (/home/user/aygforge.github.io/TheForgottenWorkshop/node_modules/esbuild/lib/main.js:936:7)
    at Socket.readFromStdout (/home/user/aygforge.github.io/TheForgottenWorkshop/node_modules/esbuild/lib/main.js:864:7)
    at Socket.emit (node:events:519:28)

  This error came from the "onResolve" callback registered here:

    node_modules/esbuild/lib/main.js:1426:20:
[37m      1426 │       let promise = [32m[37msetup({
           ╵                     [32m^[0m

    at setup (file:///home/user/aygforge.github.io/TheForgottenWorkshop/node_modules/vite/dist/node/chunks/config.js:31909:12)
    at handlePlugins (/home/user/aygforge.github.io/TheForgottenWorkshop/node_modules/esbuild/lib/main.js:1426:21)
    at buildOrContextImpl (/home/user/aygforge.github.io/TheForgottenWorkshop/node_modules/esbuild/lib/main.js:1139:5)
    at Object.buildOrContext (/home/user/aygforge.github.io/TheForgottenWorkshop/node_modules/esbuild/lib/main.js:963:5)
    at /home/user/aygforge.github.io/TheForgottenWorkshop/node_modules/esbuild/lib/main.js:2329:68
    at new Promise (<anonymous>)
    at Object.context (/home/user/aygforge.github.io/TheForgottenWorkshop/node_modules/esbuild/lib/main.js:2329:27)
    at Object.context (/home/user/aygforge.github.io/TheForgottenWorkshop/node_modules/esbuild/lib/main.js:2171:58)
    at prepareEsbuildScanner (file:///home/user/aygforge.github.io/TheForgottenWorkshop/node_modules/vite/dist/node/chunks/config.js:31706:23)

  The plugin "vite:dep-scan" was triggered by this import

    script:/home/user/aygforge.github.io/TheForgottenWorkshop/tools/art-preview.html?id=0:3:27:
[37m      3 │ import { buildHands } from [32m'../assets/generators/hands.js'[37m;
        ╵                            [32m~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~[0m


[31m✘ [41;31m[[41;97mERROR[41;31m][0m [1mThe server is being restarted or closed. Request is outdated[0m [1m[35m[plugin vite:dep-scan][0m

    node_modules/esbuild/lib/main.js:1502:27:
[37m      1502 │         let result = await [32m[37mcallback({
           ╵                            [32m^[0m

    at throwClosedServerError (file:///home/user/aygforge.github.io/TheForgottenWorkshop/node_modules/vite/dist/node/chunks/config.js:28810:32)
    at EnvironmentPluginContainer.resolveId (file:///home/user/aygforge.github.io/TheForgottenWorkshop/node_modules/vite/dist/node/chunks/config.js:28942:65)
    at resolveId (file:///home/user/aygforge.github.io/TheForgottenWorkshop/node_modules/vite/dist/node/chunks/config.js:31752:38)
    at resolve$4 (file:///home/user/aygforge.github.io/TheForgottenWorkshop/node_modules/vite/dist/node/chunks/config.js:31757:22)
    at file:///home/user/aygforge.github.io/TheForgottenWorkshop/node_modules/vite/dist/node/chunks/config.js:31910:28
    at requestCallbacks.on-resolve (/home/user/aygforge.github.io/TheForgottenWorkshop/node_modules/esbuild/lib/main.js:1502:28)
    at handleRequest (/home/user/aygforge.github.io/TheForgottenWorkshop/node_modules/esbuild/lib/main.js:911:17)
    at handleIncomingPacket (/home/user/aygforge.github.io/TheForgottenWorkshop/node_modules/esbuild/lib/main.js:936:7)
    at Socket.readFromStdout (/home/user/aygforge.github.io/TheForgottenWorkshop/node_modules/esbuild/lib/main.js:864:7)
    at Socket.emit (node:events:519:28)

  This error came from the "onResolve" callback registered here:

    node_modules/esbuild/lib/main.js:1426:20:
[37m      1426 │       let promise = [32m[37msetup({
           ╵                     [32m^[0m

    at setup (file:///home/user/aygforge.github.io/TheForgottenWorkshop/node_modules/vite/dist/node/chunks/config.js:31909:12)
    at handlePlugins (/home/user/aygforge.github.io/TheForgottenWorkshop/node_modules/esbuild/lib/main.js:1426:21)
    at buildOrContextImpl (/home/user/aygforge.github.io/TheForgottenWorkshop/node_modules/esbuild/lib/main.js:1139:5)
    at Object.buildOrContext (/home/user/aygforge.github.io/TheForgottenWorkshop/node_modules/esbuild/lib/main.js:963:5)
    at /home/user/aygforge.github.io/TheForgottenWorkshop/node_modules/esbuild/lib/main.js:2329:68
    at new Promise (<anonymous>)
    at Object.context (/home/user/aygforge.github.io/TheForgottenWorkshop/node_modules/esbuild/lib/main.js:2329:27)
    at Object.context (/home/user/aygforge.github.io/TheForgottenWorkshop/node_modules/esbuild/lib/main.js:2171:58)
    at prepareEsbuildScanner (file:///home/user/aygforge.github.io/TheForgottenWorkshop/node_modules/vite/dist/node/chunks/config.js:31706:23)

  The plugin "vite:dep-scan" was triggered by this import

    script:/home/user/aygforge.github.io/TheForgottenWorkshop/tools/art-preview.html?id=0:4:35:
[37m      4 │ import { SURFACE_GENERATORS } from [32m'../assets/generators/textures.js'[37m;
        ╵                                    [32m~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~[0m


[31m✘ [41;31m[[41;97mERROR[41;31m][0m [1mThe server is being restarted or closed. Request is outdated[0m [1m[35m[plugin vite:dep-scan][0m

    node_modules/esbuild/lib/main.js:1502:27:
[37m      1502 │         let result = await [32m[37mcallback({
           ╵                            [32m^[0m

    at throwClosedServerError (file:///home/user/aygforge.github.io/TheForgottenWorkshop/node_modules/vite/dist/node/chunks/config.js:28810:32)
    at EnvironmentPluginContainer.resolveId (file:///home/user/aygforge.github.io/TheForgottenWorkshop/node_modules/vite/dist/node/chunks/config.js:28942:65)
    at resolveId (file:///home/user/aygforge.github.io/TheForgottenWorkshop/node_modules/vite/dist/node/chunks/config.js:31752:38)
    at resolve$4 (file:///home/user/aygforge.github.io/TheForgottenWorkshop/node_modules/vite/dist/node/chunks/config.js:31757:22)
    at file:///home/user/aygforge.github.io/TheForgottenWorkshop/node_modules/vite/dist/node/chunks/config.js:31910:28
    at requestCallbacks.on-resolve (/home/user/aygforge.github.io/TheForgottenWorkshop/node_modules/esbuild/lib/main.js:1502:28)
    at handleRequest (/home/user/aygforge.github.io/TheForgottenWorkshop/node_modules/esbuild/lib/main.js:911:17)
    at handleIncomingPacket (/home/user/aygforge.github.io/TheForgottenWorkshop/node_modules/esbuild/lib/main.js:936:7)
    at Socket.readFromStdout (/home/user/aygforge.github.io/TheForgottenWorkshop/node_modules/esbuild/lib/main.js:864:7)
    at Socket.emit (node:events:519:28)

  This error came from the "onResolve" callback registered here:

    node_modules/esbuild/lib/main.js:1426:20:
[37m      1426 │       let promise = [32m[37msetup({
           ╵                     [32m^[0m

    at setup (file:///home/user/aygforge.github.io/TheForgottenWorkshop/node_modules/vite/dist/node/chunks/config.js:31909:12)
    at handlePlugins (/home/user/aygforge.github.io/TheForgottenWorkshop/node_modules/esbuild/lib/main.js:1426:21)
    at buildOrContextImpl (/home/user/aygforge.github.io/TheForgottenWorkshop/node_modules/esbuild/lib/main.js:1139:5)
    at Object.buildOrContext (/home/user/aygforge.github.io/TheForgottenWorkshop/node_modules/esbuild/lib/main.js:963:5)
    at /home/user/aygforge.github.io/TheForgottenWorkshop/node_modules/esbuild/lib/main.js:2329:68
    at new Promise (<anonymous>)
    at Object.context (/home/user/aygforge.github.io/TheForgottenWorkshop/node_modules/esbuild/lib/main.js:2329:27)
    at Object.context (/home/user/aygforge.github.io/TheForgottenWorkshop/node_modules/esbuild/lib/main.js:2171:58)
    at prepareEsbuildScanner (file:///home/user/aygforge.github.io/TheForgottenWorkshop/node_modules/vite/dist/node/chunks/config.js:31706:23)

  The plugin "vite:dep-scan" was triggered by this import

    script:/home/user/aygforge.github.io/TheForgottenWorkshop/tools/art-preview.html?id=0:5:51:
[37m      5 │ ...yAtlas, renderEnemySprite } from [32m'../assets/generators/enemies.js'[37m;
        ╵                                     [32m~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~[0m


[31m✘ [41;31m[[41;97mERROR[41;31m][0m [1mThe server is being restarted or closed. Request is outdated[0m [1m[35m[plugin vite:dep-scan][0m

    node_modules/esbuild/lib/main.js:1502:27:
[37m      1502 │         let result = await [32m[37mcallback({
           ╵                            [32m^[0m

    at throwClosedServerError (file:///home/user/aygforge.github.io/TheForgottenWorkshop/node_modules/vite/dist/node/chunks/config.js:28810:32)
    at EnvironmentPluginContainer.resolveId (file:///home/user/aygforge.github.io/TheForgottenWorkshop/node_modules/vite/dist/node/chunks/config.js:28942:65)
    at resolveId (file:///home/user/aygforge.github.io/TheForgottenWorkshop/node_modules/vite/dist/node/chunks/config.js:31752:38)
    at resolve$4 (file:///home/user/aygforge.github.io/TheForgottenWorkshop/node_modules/vite/dist/node/chunks/config.js:31757:22)
    at file:///home/user/aygforge.github.io/TheForgottenWorkshop/node_modules/vite/dist/node/chunks/config.js:31910:28
    at requestCallbacks.on-resolve (/home/user/aygforge.github.io/TheForgottenWorkshop/node_modules/esbuild/lib/main.js:1502:28)
    at handleRequest (/home/user/aygforge.github.io/TheForgottenWorkshop/node_modules/esbuild/lib/main.js:911:17)
    at handleIncomingPacket (/home/user/aygforge.github.io/TheForgottenWorkshop/node_modules/esbuild/lib/main.js:936:7)
    at Socket.readFromStdout (/home/user/aygforge.github.io/TheForgottenWorkshop/node_modules/esbuild/lib/main.js:864:7)
    at Socket.emit (node:events:519:28)

  This error came from the "onResolve" callback registered here:

    node_modules/esbuild/lib/main.js:1426:20:
[37m      1426 │       let promise = [32m[37msetup({
           ╵                     [32m^[0m

    at setup (file:///home/user/aygforge.github.io/TheForgottenWorkshop/node_modules/vite/dist/node/chunks/config.js:31909:12)
    at handlePlugins (/home/user/aygforge.github.io/TheForgottenWorkshop/node_modules/esbuild/lib/main.js:1426:21)
    at buildOrContextImpl (/home/user/aygforge.github.io/TheForgottenWorkshop/node_modules/esbuild/lib/main.js:1139:5)
    at Object.buildOrContext (/home/user/aygforge.github.io/TheForgottenWorkshop/node_modules/esbuild/lib/main.js:963:5)
    at /home/user/aygforge.github.io/TheForgottenWorkshop/node_modules/esbuild/lib/main.js:2329:68
    at new Promise (<anonymous>)
    at Object.context (/home/user/aygforge.github.io/TheForgottenWorkshop/node_modules/esbuild/lib/main.js:2329:27)
    at Object.context (/home/user/aygforge.github.io/TheForgottenWorkshop/node_modules/esbuild/lib/main.js:2171:58)
    at prepareEsbuildScanner (file:///home/user/aygforge.github.io/TheForgottenWorkshop/node_modules/vite/dist/node/chunks/config.js:31706:23)

  The plugin "vite:dep-scan" was triggered by this import

    script:/home/user/aygforge.github.io/TheForgottenWorkshop/tools/art-preview.html?id=0:6:35:
[37m      6 │ ...rt { renderMaterialIcon } from [32m'../assets/generators/materials.js'[37m;
        ╵                                   [32m~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~[0m


[31m✘ [41;31m[[41;97mERROR[41;31m][0m [1mThe server is being restarted or closed. Request is outdated[0m [1m[35m[plugin vite:dep-scan][0m

    node_modules/esbuild/lib/main.js:1502:27:
[37m      1502 │         let result = await [32m[37mcallback({
           ╵                            [32m^[0m

    at throwClosedServerError (file:///home/user/aygforge.github.io/TheForgottenWorkshop/node_modules/vite/dist/node/chunks/config.js:28810:32)
    at EnvironmentPluginContainer.resolveId (file:///home/user/aygforge.github.io/TheForgottenWorkshop/node_modules/vite/dist/node/chunks/config.js:28942:65)
    at resolveId (file:///home/user/aygforge.github.io/TheForgottenWorkshop/node_modules/vite/dist/node/chunks/config.js:31752:38)
    at resolve$4 (file:///home/user/aygforge.github.io/TheForgottenWorkshop/node_modules/vite/dist/node/chunks/config.js:31757:22)
    at file:///home/user/aygforge.github.io/TheForgottenWorkshop/node_modules/vite/dist/node/chunks/config.js:31910:28
    at requestCallbacks.on-resolve (/home/user/aygforge.github.io/TheForgottenWorkshop/node_modules/esbuild/lib/main.js:1502:28)
    at handleRequest (/home/user/aygforge.github.io/TheForgottenWorkshop/node_modules/esbuild/lib/main.js:911:17)
    at handleIncomingPacket (/home/user/aygforge.github.io/TheForgottenWorkshop/node_modules/esbuild/lib/main.js:936:7)
    at Socket.readFromStdout (/home/user/aygforge.github.io/TheForgottenWorkshop/node_modules/esbuild/lib/main.js:864:7)
    at Socket.emit (node:events:519:28)

  This error came from the "onResolve" callback registered here:

    node_modules/esbuild/lib/main.js:1426:20:
[37m      1426 │       let promise = [32m[37msetup({
           ╵                     [32m^[0m

    at setup (file:///home/user/aygforge.github.io/TheForgottenWorkshop/node_modules/vite/dist/node/chunks/config.js:31909:12)
    at handlePlugins (/home/user/aygforge.github.io/TheForgottenWorkshop/node_modules/esbuild/lib/main.js:1426:21)
    at buildOrContextImpl (/home/user/aygforge.github.io/TheForgottenWorkshop/node_modules/esbuild/lib/main.js:1139:5)
    at Object.buildOrContext (/home/user/aygforge.github.io/TheForgottenWorkshop/node_modules/esbuild/lib/main.js:963:5)
    at /home/user/aygforge.github.io/TheForgottenWorkshop/node_modules/esbuild/lib/main.js:2329:68
    at new Promise (<anonymous>)
    at Object.context (/home/user/aygforge.github.io/TheForgottenWorkshop/node_modules/esbuild/lib/main.js:2329:27)
    at Object.context (/home/user/aygforge.github.io/TheForgottenWorkshop/node_modules/esbuild/lib/main.js:2171:58)
    at prepareEsbuildScanner (file:///home/user/aygforge.github.io/TheForgottenWorkshop/node_modules/vite/dist/node/chunks/config.js:31706:23)

  The plugin "vite:dep-scan" was triggered by this import

    script:/home/user/aygforge.github.io/TheForgottenWorkshop/tools/art-preview.html?id=0:7:44:
[37m      7 │ ...nderCardArt, CARD_ART_IDS } from [32m'../assets/generators/cardArt.js'[37m;
        ╵                                     [32m~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~[0m


    at failureErrorWithLog (/home/user/aygforge.github.io/TheForgottenWorkshop/node_modules/esbuild/lib/main.js:1752:15)
    at /home/user/aygforge.github.io/TheForgottenWorkshop/node_modules/esbuild/lib/main.js:1211:25
    at runOnEndCallbacks (/home/user/aygforge.github.io/TheForgottenWorkshop/node_modules/esbuild/lib/main.js:1592:45)
    at buildResponseToResult (/home/user/aygforge.github.io/TheForgottenWorkshop/node_modules/esbuild/lib/main.js:1209:7)
    at /home/user/aygforge.github.io/TheForgottenWorkshop/node_modules/esbuild/lib/main.js:1221:9
    at new Promise (<anonymous>)
    at requestCallbacks.on-end (/home/user/aygforge.github.io/TheForgottenWorkshop/node_modules/esbuild/lib/main.js:1220:54)
    at handleRequest (/home/user/aygforge.github.io/TheForgottenWorkshop/node_modules/esbuild/lib/main.js:911:17)
    at handleIncomingPacket (/home/user/aygforge.github.io/TheForgottenWorkshop/node_modules/esbuild/lib/main.js:936:7)
    at Socket.readFromStdout (/home/user/aygforge.github.io/TheForgottenWorkshop/node_modules/esbuild/lib/main.js:864:7)
```

## 3. Unit & integration tests

### tests/integration/runFlow.test.js — passed
- ✅ resumes the exact pose/facing/fog/ledgers after a simulated kill at any checkpoint (15 ms)
- ✅ restart creates a new seed/topology; abandoned run is not completed (6 ms)

### tests/unit/audio.test.js — passed
- ✅ spatialize: pan follows relative direction, attenuation falls with distance (4 ms)
- ✅ never throws without an AudioContext (gameplay is never blocked by audio) (2 ms)

### tests/unit/balance.test.js — passed
- ✅ runs all strategies on all encounters and keeps Body Rush viable while salvage pays more (3303 ms)

### tests/unit/binding.test.js — passed
- ✅ is identical for any exploration order (100 seeds, 3 random orders each) (385 ms)
- ✅ depends only on (seed, coordinate): a room binds the same regardless of other rooms (3 ms)
- ✅ places decor only on closed walls / fully closed corners and never duplicates a decor on one tile (131 ms)
- ✅ uses real variety: most decor types appear across a dungeon set (22 ms)
- ✅ special rooms get a lantern and a centerpiece (1 ms)

### tests/unit/cardGesture.test.js — passed
- ✅ drag to an enemy body: Pressed -> Dragging -> Valid -> Commit, exactly one commit (3 ms)
- ✅ drag to a part region inside the body targets the part (region wins over body) (0 ms)
- ✅ self card commits only in the play zone; invalid target shows InvalidTarget and cancels on release (1 ms)
- ✅ release over nothing cancels; neutral Targeting state while over empty space (0 ms)
- ✅ pointer cancel / external cancel (resize, pause) never commit (1 ms)
- ✅ multi-touch: a second pointer cannot start or steer a gesture (0 ms)
- ✅ a press without movement is a tap (tap-to-target alternative), not a commit (0 ms)
- ✅ preview of every playable card/target equals the real resolution and leaves the run untouched (40 ms)

### tests/unit/combat.test.js — passed
- ✅ starter deck: 10 instances with unique uids, deterministic shuffle per seed+room (16 ms)
- ✅ turn 1: 3 energy, 5 cards drawn, Thread starts at 1, enemy intents planned (5 ms)
- ✅ hand cap 10: extra draws stay in the draw pile (7 ms)
- ✅ illegal plays never mutate state (wrong turn, no energy, bad target, not in hand, unplayable) (4 ms)
- ✅ energy is consumed exactly; damage and block resolve through Block (5 ms)
- ✅ damage pipeline: Taut adds per hit, Slack x0.75 floor, Frayed x1.5 floor (1 ms)
- ✅ Thread: gained, capped at 5, spent by thread costs, validated before mutation (9 ms)
- ✅ helper: Stitch Doll summon, shares damage, attacks at end of turn, repair & command (4 ms)
- ✅ status lifecycle: Frayed/Slack count down at owner turn end; Taut/Splinters persist (4 ms)
- ✅ intent preview equals the damage the enemy actually deals (94 ms)
- ✅ single, dual and triple encounters build independent actors with unique uids and slots (5 ms)
- ✅ dead actors leave the queue and intents; first kill is not victory; last kill is victory exactly once (10 ms)
- ✅ lethal player damage -> defeat in the same cycle, no reward, run defeated (1 ms)
- ✅ reward: choose adds exactly one card; skip is valid; duplicates are impossible; room resolved (7 ms)
- ✅ reward offer is canonical (same seed/room -> same options, no re-roll) (8 ms)
- ✅ draw/discard/exhaust lifecycle: ethereal Tangle exhausts, powers leave the deck cycle, discard reshuffles (2 ms)
- ✅ curse lifecycle: Moth-Eaten in hand at end of turn costs 1 HP (1 ms)
- ✅ deterministic replay: seed + command script -> identical state hash (5 ms)
- ✅ card text is derived from effect values (TR/EN) (3 ms)

### tests/unit/content.test.js — passed
- ✅ has no schema/reference/localization errors (5 ms)
- ✅ TR/EN catalogs have identical key sets and interpolate params (1 ms)
- ✅ audio bank exposes replaceable IDs used by content (1 ms)

### tests/unit/generator.test.js — passed
- ✅ every seed generates a valid topology (failed seeds are logged) (8 ms)
- ✅ edges are consistent (parity), no duplicate or out-of-bounds coordinates (192 ms)
- ✅ every room and the boss are reachable; only the boss lies behind the sealed gate (20 ms)
- ✅ has loops, branches, dead ends and all required tile shapes (9 ms)
- ✅ meets the Storage Halls room quota (B1) with early/mid/late combat tiers (21 ms)
- ✅ is deterministic: same seed -> identical topology hash; seeds differ (37 ms)
- ✅ pack/unpack round-trips and detects tampering (10 ms)
- ✅ fails loudly (no silent fallback) when constraints are impossible (0 ms)

### tests/unit/inputRouter.test.js — passed
- ✅ routes only to the top-most layer (modal exclusivity) (3 ms)
- ✅ locks are visible to handlers and layers can be removed in any order (0 ms)
- ✅ rejects unknown layers (1 ms)

### tests/unit/phase03.test.js — passed
- ✅ playing cards never refills the hand; hand size is the real state (5 -> 4 -> 3) (15 ms)
- ✅ zone exclusivity + unique runtime UIDs hold across many turns (10 ms)
- ✅ draw pile exhaustion triggers one deterministic discard reshuffle; exhaust pile never reshuffles (6 ms)
- ✅ Draw X, Draw Modifier +X and -X change the real number of cards drawn next turn (3 ms)
- ✅ Retain keeps the card across turns and normal draw still applies (up to hand cap) (4 ms)
- ✅ Ethereal + Retain: Ethereal wins (exhausted at end of turn) (2 ms)
- ✅ Innate cards are in the opening hand deterministically; many innates grow the opening draw (cap 10) (16 ms)
- ✅ discard X (random, deterministic), cost modifier this turn, temporary cards to hand respect the cap (6 ms)
- ✅ hand size can be anything from 0 to 10 (2 ms)
- ✅ target validation: body-only, part-only, either, removed part, wrong actor, dead enemy, no-target (2 ms)
- ✅ body HP and part durability are separate; weakness = floor(base x 1.25) on part damage only (3 ms)
- ✅ Active -> Broken -> Removed transitions are one-way and recorded exactly once (2 ms)
- ✅ Exposed (x1.5, consumed), Loose (adds to every dismantle), Secured (negates one dismantle) (1 ms)
- ✅ part modifiers change real enemy behaviour and intents are recalculated (disabled move replanned) (4 ms)
- ✅ an enemy whose parts are all removed still acts with its fallback move (2 ms)
- ✅ multi-enemy parts are independent (same partId on two mice) (2 ms)
- ✅ victory: body + part loot by FINAL state (no double loot), Pristine only by the explicit rule (10 ms)
- ✅ loot is deterministic and not re-rolled (6 ms)
- ✅ claim is atomic and exact-once; full inventory -> pending, nothing lost; claim after freeing space (3 ms)
- ✅ defeat gives no salvage and no reward (2 ms)
- ✅ 8 slots, stack limit 20, stack merge, quality separation (1 ms)
- ✅ atomic bundles: all or nothing (no partial insertion), removeBundleAtomic likewise (0 ms)
- ✅ deterministic per seed+room (GDD table, Intact); open binds once; claim exhausts only on success (44 ms)
- ✅ a Phase 02 active-combat save migrates: HP/turn/intent/piles kept, parts initialised fresh, no retroactive loot (4 ms)
- ✅ same deterministic state hash after a save/load round trip mid-combat (8 ms)

### tests/unit/rng.test.js — passed
- ✅ is deterministic for the same seed (15 ms)
- ✅ serializes and resumes state exactly (4 ms)
- ✅ int() stays in range and covers it (82 ms)
- ✅ derived streams are separated and stable (1 ms)
- ✅ weighted() respects weights roughly (8 ms)
- ✅ seed strings are 6 readable chars (0 ms)
- ✅ stable hashing ignores key order (0 ms)
- ✅ gameplay source never uses Math.random (3 ms)

### tests/unit/save.test.js — passed
- ✅ alternates slots with monotonic revisions and loads the newest (20 ms)
- ✅ falls back to the previous valid slot when the newest is corrupt (no silent wipe) (8 ms)
- ✅ reports corrupt (not empty) when both slots are invalid, keeping raw data (9 ms)
- ✅ read-back failure leaves the previous save as latest (5 ms)
- ✅ coalesces rapid saves and serializes writes (6 ms)
- ✅ rejects invalid payloads before writing (2 ms)
- ✅ export -> import round-trips; invalid import does not touch storage (8 ms)
- ✅ migrates schema 0 saves (fixture) through 1 and 2 to schema 3 (7 ms)
- ✅ localStorage backend + probe work with a Storage-like object (1 ms)
- ✅ normalizes settings into safe ranges (1 ms)
- ✅ a real Phase 01 export imports into schema 3 (Phase 02 starter deck at migration time, empty 8-slot inventory), keeping pose/fog/objectives (19 ms)
- ✅ an ACTIVE Phase 02 combat resumes in Phase 03: same piles/HP/intents, parts at full durability, nextTurn + card RNG added (6 ms)
- ✅ a pending Phase 02 card reward stays claimable exactly once; materials record is "none" (no retroactive loot) (2 ms)

### tests/unit/traversal.test.js — passed
- ✅ forward moves exactly one tile along facing; back moves one tile opposite without turning (15 ms)
- ✅ turns are exact 90 degree steps and four turns return to the same facing (3 ms)
- ✅ blocked edges (walls) cannot be crossed and cause no domain mutation or commit (71 ms)
- ✅ the sealed boss gate blocks movement but is reachable and completes the objective exactly once (8 ms)
- ✅ a loop can be walked physically and returns to the starting tile (forward + backtrack) (51 ms)
- ✅ fog reveals current tile, open neighbours and line of sight; never shrinks (3 ms)
- ✅ deterministic command replay: seed + commands -> identical state hash (3 ms)

## 4. Generator acceptance (120 seeds: QA-000 … QA-119)

* Failed seeds: **0** (log: `tests/output/seed-audit.json`, included in VisualEvidence ZIP)
* Average tiles 45.5, edges 47.1, independent loops 2.6 (min 2), branch tiles 11.7 (min 7)
* Retries used: 0 seeds needed ≥1 deterministic retry (max attempt 0)
* Checked per seed: edge parity, unique in-bounds coordinates, full reachability, only boss behind sealed gate, ≥2 loops, ≥3 dead ends, straight/L/T shapes, B1 quota (combat 6–8, elite 1, workshop 2, safe 2, cache 3, event 2, boss 1), early/mid/late tiers, determinism (same seed → same hash), pack/unpack hash tamper detection.
* Binding: 100 seeds × 3 shuffled exploration orders → byte-identical room/decor binding.

## 5. Browser runtime scenarios

| Result | Scenario | Checks | ms |
|---|---|---|---|
| PASS | boot: title screen over HTTP, no console errors, no external requests | 3/3 | 5038 |
| PASS | new expedition: seeded world, camera at real tile coordinates | 4/4 | 15679 |
| PASS | forward: real camera translation with easing (sequential frames), arrival commit + save | 5/5 | 15793 |
| PASS | turn: animated 90° yaw (mid-turn frame), exact final yaw | 4/4 | 11658 |
| PASS | blocked edge: wall bump does not move pose or camera | 5/5 | 12130 |
| PASS | multi-tap: rapid taps during a move commit only one step (movement lock) | 2/2 | 14175 |
| PASS | hold-to-walk: touch hold chains steps, release stops (pointer capture/cancel safe) | 3/3 | 8220 |
| PASS | route to the Keeper's Gate by touch: forks, doors, loop/branch geometry, objective exact-once | 15/15 | 25894 |
| PASS | backtrack: walking back along the route returns through the same persistent corridor | 4/4 | 15707 |
| PASS | modal input lock: pause menu blocks movement taps (no tap-through) | 4/4 | 8012 |
| PASS | minimap & full map (fog of war, no teleport), satchel shows locked future content | 2/2 | 8154 |
| PASS | reload: continue restores seed, pose, facing, fog and objective from A/B save | 6/6 | 8446 |
| PASS | save corruption fallback: corrupt newest slot -> previous valid revision loads (recovered) | 3/3 | 14957 |
| PASS | export/import: download valid JSON; invalid import leaves profile untouched; valid import replaces | 3/3 | 23976 |
| PASS | settings: left-handed mirror + Turkish UI apply live and persist | 3/3 | 21647 |
| PASS | abandon + new expedition: new seed/topology persists across reload (old run never resurrected) | 2/2 | 14165 |
| PASS | WebGL context loss -> restore keeps rendering | 2/2 | 4535 |
| PASS | viewport 640x360: HUD fits, targets >= 48 CSS px, no overlap / horizontal scroll | 7/7 | 18818 |
| PASS | viewport 844x390: HUD fits, targets >= 48 CSS px, no overlap / horizontal scroll | 7/7 | 28535 |
| PASS | viewport 960x432: HUD fits, targets >= 48 CSS px, no overlap / horizontal scroll | 7/7 | 35732 |
| PASS | viewport 880x360_22by9: HUD fits, targets >= 48 CSS px, no overlap / horizontal scroll | 7/7 | 28891 |
| PASS | portrait: orientation prompt shown, game still running underneath | 2/2 | 3552 |
| PASS | P02 corridor-to-combat: enemy visible from the corridor, physical approach, staging, HUD swap, cards dealt | 10/10 | 36645 |
| PASS | P02 touch targeting: preview + legal targets highlighted, tap enemy to play, Block card by double tap | 7/7 | 21607 |
| PASS | P02 invalid card: not enough Energy -> explanatory feedback, no mutation | 2/2 | 40404 |
| PASS | P02 rapid double tap on End Turn resolves exactly one enemy turn | 1/1 | 3948 |
| PASS | P02 traversal locked during combat (keyboard + hidden D-pad) | 2/2 | 1303 |
| PASS | P02 reload mid-combat restores piles, actors, intents, energy, Thread and turn exactly | 2/2 | 9682 |
| PASS | P02 reload mid-action (during enemy turn animation): no repeated damage or enemy action | 3/3 | 13195 |
| PASS | P02 victory -> reward pending survives reload (same canonical offer) -> pick -> same corridor | 11/11 | 146771 |
| PASS | P02 dual encounter: 2 independent actors, first kill is not victory, victory exactly once | 9/9 | 156687 |
| PASS | P02 triple encounter: 3 independent actors, first kill is not victory, victory exactly once | 9/9 | 271366 |
| PASS | P02 defeat: lethal damage ends the run in the same cycle, no reward, no Continue | 3/3 | 52882 |
| PASS | P02 reduced motion + 2x speed vs normal 1x: identical combat domain state for the same touches | 2/2 | 77160 |
| PASS | P02 Turkish + left-handed combat HUD | 4/4 | 50597 |
| PASS | P02 combat viewport 640x360: cards/targets/buttons >= 48px, inside viewport, 10-card hand fits | 7/7 | 23114 |
| PASS | P02 combat viewport 844x390: cards/targets/buttons >= 48px, inside viewport, 10-card hand fits | 7/7 | 31573 |
| PASS | P02 combat viewport 960x432: cards/targets/buttons >= 48px, inside viewport, 10-card hand fits | 7/7 | 38281 |
| PASS | P02 combat viewport 880x360_22by9: cards/targets/buttons >= 48px, inside viewport, 10-card hand fits | 7/7 | 31440 |
| PASS | P03 drag targeting: curved arrow to a PART, damage preview == resolution, exactly one commit | 10/10 | 55662 |
| PASS | P03 drag to BODY, self card to play zone, invalid target cancel, empty release cancel | 10/10 | 22887 |
| PASS | P03 gesture safety: pointercancel, second finger, resize, pause, reload during drag never commit | 8/8 | 25931 |
| PASS | P03 combat Satchel is read-only (no discard/claim, no tap-through) | 3/3 | 16280 |
| PASS | P03 part break + removal: layered visuals, notices, intent HUD update; victory -> salvage overlay -> card -> same corridor | 19/19 | 161007 |
| PASS | P03 full Satchel: salvage left pending (no partial insert), survives reload, claimed after confirmed discard | 9/9 | 225728 |
| PASS | P03 Material Cache room: deterministic Intact bundle, no reroll, pending when full, exhausted only after claim | 8/8 | 74565 |
| PASS | P03 save migration in the browser: real Phase 02 runtime export (active combat) imports, resumes, parts targetable | 7/7 | 10273 |
| PASS | P03 hand layouts 640x360: 1/4/5/7/10 cards fit, fan readable, real drag works on each of 3 enemies with 10 cards | 9/9 | 47666 |
| PASS | P03 hand layouts 844x390: 1/4/5/7/10 cards fit, fan readable, real drag works on each of 3 enemies with 10 cards | 9/9 | 65332 |
| PASS | P03 hand layouts 960x432: 1/4/5/7/10 cards fit, fan readable, real drag works on each of 3 enemies with 10 cards | 9/9 | 75599 |
| PASS | P03 hand layouts 880x360_22by9: 1/4/5/7/10 cards fit, fan readable, real drag works on each of 3 enemies with 10 cards | 9/9 | 64094 |
| PASS | standalone file:// with network disabled: boots, explores, fights (combat), saves, zero external requests | 8/8 | 58043 |
| PASS | standalone over HTTP: boots and moves, only same-origin document request | 3/3 | 10574 |
| PASS | P03 standalone file:// offline: explore -> combat -> arrow drag -> part break/removal -> victory -> salvage -> Satchel -> save -> reload | 6/6 | 145244 |
| PASS | gameplay video: corridor -> combat approach -> card play -> enemy turn -> victory -> reward -> same corridor (+ frame-time sample) | 2/2 | 126973 |
| PASS | main session console & network audit | 4/4 |  |



### Motion evidence (camera probe during one forward move, sequential frames)

| frame | animating | camera x | camera z | yaw |
|---|---|---|---|---|
| 0 | true | 20 | 28.8099 | 0 |
| 1 | false | 20 | 28 | 0 |
| 2 | false | 20 | 28 | 0 |
| 3 | false | 20 | 28 | 0 |
| 4 | false | 20 | 28 | 0 |

Screenshots at 2× DPR take longer than one 0.44 s move under software GL, so only the first captured frame is mid-move; the camera probe confirms interpolation (value strictly between tiles). For continuous motion see the recorded video and `motion_strip_from_video_4fps.png` (12 consecutive frames at 4 fps from the same session).

Route walked by touch to the Keeper's Gate (seed P02-75): 8 tile moves, camera verified at `tile×4 m` after each arrival.

### Corridor-to-combat approach (camera probe, consecutive samples)

| # | state | camera x | camera z | eye height |
|---|---|---|---|---|
| 0 | exploration | 20.3918 | 28 | 1.452 |
| 1 | exploration | 20.6966 | 28 | 1.376 |
| 2 | exploration | 21.0884 | 28 | 1.278 |
| 3 | combat | 22.4 | 28 | 0.950 |
| 4 | combat | 22.4 | 28 | 0.950 |
| 5 | combat | 22.4 | 28 | 0.950 |
| 6 | combat | 22.4 | 28 | 0.950 |

### Combat balance (automated greedy bots through GameController)

Greedy bots through GameController, 40 seeds per encounter, full HP, deck = Tailor starter (+ salvage kit variant). Time = turns/actions; wall-clock not simulated.

#### Deck: starter

| Strategy | Encounter | Tier | Enemies | Win | Avg turns | Avg HP lost | Avg energy | Broken | Removed | Materials/win | D / I / P per win |
|---|---|---|---|---|---|---|---|---|---|---|---|
| body_rush | sh_e01 | early | patched_rabbit | 100% | 4.53 | 1.25 | 13.28 | 0 | 0 | 2 | 2 / 0 / 0 |
| body_rush | sh_e02 | early | wooden_sentry | 100% | 5.33 | 6.35 | 15.47 | 0 | 0 | 2 | 2 / 0 / 0 |
| body_rush | sh_e03 | early | tin_mouse+tin_mouse | 100% | 6.58 | 4.05 | 18.98 | 0 | 0 | 2 | 2 / 0 / 0 |
| body_rush | sh_m01 | mid | patched_rabbit+tin_mouse | 100% | 8.32 | 11.78 | 24.32 | 0 | 0 | 3 | 3 / 0 / 0 |
| body_rush | sh_m02 | mid | tin_mouse+wooden_sentry | 100% | 9.4 | 10.88 | 27.4 | 0 | 0 | 3 | 3 / 0 / 0 |
| body_rush | sh_l01 | late | tin_mouse+patched_rabbit+tin_mouse | 100% | 12.68 | 32.75 | 37.25 | 0 | 0 | 4 | 4 / 0 / 0 |
| body_rush | sh_l02 | late | patched_rabbit+wooden_sentry+tin_mouse | 98% | 15.26 | 50.95 | 45 | 0 | 0 | 5 | 5 / 0 / 0 |
| part_break | sh_e01 | early | patched_rabbit | 100% | 7.1 | 1.15 | 20.8 | 3 | 0 | 6 | 6 / 0 / 0 |
| part_break | sh_e02 | early | wooden_sentry | 100% | 8.82 | 4.33 | 26.02 | 3 | 0 | 6 | 6 / 0 / 0 |
| part_break | sh_e03 | early | tin_mouse+tin_mouse | 100% | 11.63 | 3 | 34.33 | 5.63 | 0.03 | 7.67 | 7.63 / 0.05 / 0 |
| part_break | sh_m01 | mid | patched_rabbit+tin_mouse | 100% | 13.35 | 10.1 | 39.45 | 5.8 | 0.05 | 9.75 | 9.65 / 0.1 / 0 |
| part_break | sh_m02 | mid | tin_mouse+wooden_sentry | 100% | 15.28 | 10.6 | 45.33 | 5.83 | 0 | 9.82 | 9.82 / 0 / 0 |
| part_break | sh_l01 | late | tin_mouse+patched_rabbit+tin_mouse | 100% | 22.05 | 41.8 | 65.47 | 8.3 | 0.05 | 13.4 | 13.3 / 0.1 / 0 |
| part_break | sh_l02 | late | patched_rabbit+wooden_sentry+tin_mouse | 55% | 26.23 | 60 | 78 | 8.64 | 0 | 15.27 | 15.27 / 0 / 0 |
| dismantle | sh_e01 | early | patched_rabbit | 100% | 5.4 | 1.13 | 15.75 | 0 | 0.88 | 2.88 | 2 / 0.88 / 0 |
| dismantle | sh_e02 | early | wooden_sentry | 100% | 6.72 | 6.72 | 19.32 | 0 | 1.13 | 3.35 | 2 / 1.35 / 0 |
| dismantle | sh_e03 | early | tin_mouse+tin_mouse | 100% | 7.8 | 4.92 | 22.82 | 0 | 1.18 | 3.17 | 2 / 1.18 / 0 |
| dismantle | sh_m01 | mid | patched_rabbit+tin_mouse | 100% | 10.38 | 13.53 | 30.73 | 0 | 1.77 | 4.9 | 3 / 1.9 / 0 |
| dismantle | sh_m02 | mid | tin_mouse+wooden_sentry | 100% | 10.95 | 13.3 | 32.48 | 0 | 2.02 | 5.3 | 3 / 2.3 / 0 |
| dismantle | sh_l01 | late | tin_mouse+patched_rabbit+tin_mouse | 98% | 16.82 | 43.36 | 50.05 | 0 | 2.95 | 7.33 | 4 / 3.33 / 0 |
| dismantle | sh_l02 | late | patched_rabbit+wooden_sentry+tin_mouse | 53% | 20.19 | 63.62 | 59.81 | 0 | 3.33 | 9 | 5 / 4 / 0 |

#### Deck: starter+salvage_kit

| Strategy | Encounter | Tier | Enemies | Win | Avg turns | Avg HP lost | Avg energy | Broken | Removed | Materials/win | D / I / P per win |
|---|---|---|---|---|---|---|---|---|---|---|---|
| body_rush | sh_e01 | early | patched_rabbit | 100% | 4.17 | 3.52 | 11.55 | 0 | 0 | 2 | 2 / 0 / 0 |
| body_rush | sh_e02 | early | wooden_sentry | 100% | 5.35 | 8.28 | 14.93 | 0 | 0 | 2 | 2 / 0 / 0 |
| body_rush | sh_e03 | early | tin_mouse+tin_mouse | 100% | 6.72 | 7.65 | 18.3 | 0 | 0 | 2 | 2 / 0 / 0 |
| body_rush | sh_m01 | mid | patched_rabbit+tin_mouse | 100% | 8.35 | 16.2 | 22.8 | 0 | 0 | 3 | 3 / 0 / 0 |
| body_rush | sh_m02 | mid | tin_mouse+wooden_sentry | 100% | 9.18 | 17.48 | 25.32 | 0 | 0 | 3 | 3 / 0 / 0 |
| body_rush | sh_l01 | late | tin_mouse+patched_rabbit+tin_mouse | 100% | 12.2 | 40.67 | 33.33 | 0 | 0 | 4 | 4 / 0 / 0 |
| body_rush | sh_l02 | late | patched_rabbit+wooden_sentry+tin_mouse | 75% | 14.37 | 55.1 | 40.43 | 0 | 0 | 5 | 5 / 0 / 0 |
| part_break | sh_e01 | early | patched_rabbit | 100% | 6.3 | 2.9 | 18 | 2.98 | 0.03 | 6.03 | 5.95 / 0.07 / 0 |
| part_break | sh_e02 | early | wooden_sentry | 100% | 7.72 | 6.42 | 22.05 | 2.92 | 0.07 | 5.97 | 5.85 / 0.1 / 0.03 |
| part_break | sh_e03 | early | tin_mouse+tin_mouse | 100% | 10.78 | 6.53 | 30.95 | 5.63 | 0.3 | 8.05 | 7.63 / 0.25 / 0.17 |
| part_break | sh_m01 | mid | patched_rabbit+tin_mouse | 100% | 12.18 | 14.3 | 34.92 | 5.83 | 0.17 | 10.15 | 9.7 / 0.42 / 0.03 |
| part_break | sh_m02 | mid | tin_mouse+wooden_sentry | 100% | 13.1 | 18.35 | 37.75 | 5.88 | 0.1 | 10.03 | 9.88 / 0.1 / 0.05 |
| part_break | sh_l01 | late | tin_mouse+patched_rabbit+tin_mouse | 100% | 19.07 | 45.48 | 55.45 | 8.32 | 0.38 | 13.82 | 13.2 / 0.42 / 0.2 |
| part_break | sh_l02 | late | patched_rabbit+wooden_sentry+tin_mouse | 43% | 21.35 | 62.06 | 62.18 | 8.88 | 0.06 | 15.82 | 15.76 / 0 / 0.06 |
| dismantle | sh_e01 | early | patched_rabbit | 100% | 5.3 | 2.25 | 15.6 | 0 | 1.73 | 4.35 | 2 / 1.52 / 0.82 |
| dismantle | sh_e02 | early | wooden_sentry | 100% | 9.28 | 11.32 | 27.57 | 0 | 2.2 | 4.8 | 2 / 1.82 / 0.97 |
| dismantle | sh_e03 | early | tin_mouse+tin_mouse | 100% | 8.68 | 7.13 | 25.5 | 0 | 3.3 | 5.78 | 2 / 1.38 / 2.4 |
| dismantle | sh_m01 | mid | patched_rabbit+tin_mouse | 100% | 11.07 | 15.03 | 32.77 | 0 | 3.65 | 7.8 | 3 / 2.7 / 2.1 |
| dismantle | sh_m02 | mid | tin_mouse+wooden_sentry | 100% | 14.22 | 21.27 | 42.05 | 0 | 3.92 | 7.78 | 3 / 2.5 / 2.27 |
| dismantle | sh_l01 | late | tin_mouse+patched_rabbit+tin_mouse | 95% | 17.5 | 51.08 | 51.16 | 0 | 5.82 | 11.76 | 4 / 4.37 / 3.39 |
| dismantle | sh_l02 | late | patched_rabbit+wooden_sentry+tin_mouse | 43% | 21.47 | 65.53 | 64 | 0 | 5.94 | 12.06 | 5 / 3.41 / 3.65 |


Browser test seeds (chosen deterministically by `scripts/find-test-seeds.mjs` from real generator output): `{"DUAL":{"seed":"P02-0","room":"r_4_7","steps":2,"encounter":"sh_m01"},"CACHE":{"seed":"P02-2","room":"r_0_8","steps":4},"TRIPLE":{"seed":"P02-3","room":"r_4_7","steps":1,"encounter":"sh_l01"},"MAIN":{"seed":"P02-75","room":"r_6_7","steps":2,"encounter":"sh_e02","gateSteps":10}}`


## 6. Viewports & input

Landscape CSS viewports tested: 640×360, 844×390, 960×432, 880×360 (22:9) with `hasTouch`/`isMobile`; portrait 390×844 (orientation prompt).
Checks: every control ≥ 48 CSS px, inside viewport, no overlaps, no page scroll, pause modal unclipped; left-handed mirror; modal backdrop covers the D-pad (no tap-through); keyboard/back routed to the top layer only; 5 rapid taps → one committed step per animation; touch hold walks and release stops.

## 7. Save / recovery

Covered in browser: reload → Continue restores pose/facing/fog/objective; newest slot corrupted → previous revision loads with `recovered` status; export downloads a valid envelope; invalid import changes nothing; valid import replaces only after explicit confirmation; settings persist. Unit: A/B alternation, monotonic revision, checksum, read-back failure, both-corrupt (data kept), coalescing, migration 0→1 fixture, newer-schema rejection, localStorage fallback probe.
Standalone `file://` save backend observed: **indexedDB**. Browsers may scope file:// storage per file path — moving progress between different HTML files is not guaranteed; Export/Import is provided and the pause menu warns when running from a file.

## 8. Offline / network

* Standalone over `file://` with the browser context **offline**: boot, new expedition, movement, save, reload — zero network requests, zero console errors.
* Standalone over HTTP: exactly one request (the HTML document).
* Web build over HTTP: only same-origin requests.

## 9. Performance (conditions stated — NOT a device benchmark)

Environment: chromium 158.0.8127.36 headless (SwiftShader software WebGL); viewport 844x390 @1x; quality auto(medium).
Software-rasterised WebGL (SwiftShader, CPU) — frame rate here says nothing about phone GPUs.

| metric | value |
|---|---|
| avg frame time | 85.69 ms (11.7 fps) |
| p95 frame time | 100 ms |
| draw calls (visible) | 42 |
| triangles (visible) | 7620 |
| textures / geometries | 12 / 198 |
| world build | 50 ms |
| procedural asset build | 486 ms |
| render pixel ratio | 0.7 |
| combat (3D staging, enemies on screen): draw calls / triangles / avg frame | 78 / 6972 / 100 ms |

Physical Android FPS/thermal/memory: **NOT RUN**.

## 10. Screenshots (real runtime captures)

- `screens_jpg/00_title_844x390.jpg`
- `screens_jpg/01_new_expedition.jpg`
- `screens_jpg/02_start_corridor.jpg`
- `screens_jpg/03_move_frame_0.jpg`
- `screens_jpg/03_move_frame_1.jpg`
- `screens_jpg/03_move_frame_2.jpg`
- `screens_jpg/03_move_frame_3.jpg`
- `screens_jpg/03_move_frame_4.jpg`
- `screens_jpg/04_turn_mid.jpg`
- `screens_jpg/05_turn_end.jpg`
- `screens_jpg/06_fork_choice.jpg`
- `screens_jpg/07_approach_room_door.jpg`
- `screens_jpg/08_keeper_gate_sealed.jpg`
- `screens_jpg/09_gate_objective_modal.jpg`
- `screens_jpg/10_backtrack_return.jpg`
- `screens_jpg/11_pause_menu.jpg`
- `screens_jpg/12_settings.jpg`
- `screens_jpg/13_full_map_fog.jpg`
- `screens_jpg/14_satchel_locked.jpg`
- `screens_jpg/15_recovered_after_corruption.jpg`
- `screens_jpg/16_import_invalid.jpg`
- `screens_jpg/17_left_handed_turkish.jpg`
- `screens_jpg/18_after_context_restore.jpg`
- `screens_jpg/19_title_640x360.jpg`
- `screens_jpg/19_title_844x390.jpg`
- `screens_jpg/19_title_880x360_22by9.jpg`
- `screens_jpg/19_title_960x432.jpg`
- `screens_jpg/20_viewport_640x360.jpg`
- `screens_jpg/20_viewport_844x390.jpg`
- `screens_jpg/20_viewport_880x360_22by9.jpg`
- `screens_jpg/20_viewport_960x432.jpg`
- `screens_jpg/21_viewport_640x360_pause.jpg`
- `screens_jpg/21_viewport_844x390_pause.jpg`
- `screens_jpg/21_viewport_880x360_22by9_pause.jpg`
- `screens_jpg/21_viewport_960x432_pause.jpg`
- `screens_jpg/22_portrait_prompt.jpg`
- `screens_jpg/30_standalone_file_offline_combat.jpg`
- `screens_jpg/p2_01_enemy_visible_from_corridor.jpg`
- `screens_jpg/p2_02_approach_2.jpg`
- `screens_jpg/p2_02_approach_5.jpg`
- `screens_jpg/p2_03_combat_staged_hand_dealt.jpg`
- `screens_jpg/p2_04_card_selected_targets.jpg`
- `screens_jpg/p2_05_card_played_damage.jpg`
- `screens_jpg/p2_06_invalid_card_feedback.jpg`
- `screens_jpg/p2_07_enemy_turn.jpg`
- `screens_jpg/p2_08_resumed_mid_combat.jpg`
- `screens_jpg/p2_09_reward_offer.jpg`
- `screens_jpg/p2_10_back_in_corridor.jpg`
- `screens_jpg/p2_11_dual_encounter.jpg`
- `screens_jpg/p2_11_triple_encounter.jpg`
- `screens_jpg/p2_12_defeat.jpg`
- `screens_jpg/p2_13_combat_tr_lefty.jpg`
- `screens_jpg/p2_14_combat_640x360.jpg`
- `screens_jpg/p2_14_combat_844x390.jpg`
- `screens_jpg/p2_14_combat_880x360_22by9.jpg`
- `screens_jpg/p2_14_combat_960x432.jpg`
- `screens_jpg/p3_01_drag_start.jpg`
- `screens_jpg/p3_02_arrow_part_valid_preview.jpg`
- `screens_jpg/p3_03_arrow_body_valid_preview.jpg`
- `screens_jpg/p3_04_invalid_target.jpg`
- `screens_jpg/p3_05_self_card_play_zone.jpg`
- `screens_jpg/p3_06_satchel_readonly_in_combat.jpg`
- `screens_jpg/p3_07_part_broken.jpg`
- `screens_jpg/p3_08_part_removed.jpg`
- `screens_jpg/p3_09_material_reward.jpg`
- `screens_jpg/p3_10_card_reward_after_loot.jpg`
- `screens_jpg/p3_11_same_corridor_after_loot.jpg`
- `screens_jpg/p3_12_inventory.jpg`
- `screens_jpg/p3_12b_inventory_deck_tab.jpg`
- `screens_jpg/p3_13_full_inventory_loot.jpg`
- `screens_jpg/p3_14_pending_claim.jpg`
- `screens_jpg/p3_15_discard_confirm.jpg`
- `screens_jpg/p3_16_pending_claimed.jpg`
- `screens_jpg/p3_17_cache_room.jpg`
- `screens_jpg/p3_18_cache_empty.jpg`
- `screens_jpg/p3_19_cache_full.jpg`
- `screens_jpg/p3_20_hand_640x360_1.jpg`
- `screens_jpg/p3_20_hand_640x360_10.jpg`
- `screens_jpg/p3_20_hand_640x360_4.jpg`
- `screens_jpg/p3_20_hand_640x360_5.jpg`
- `screens_jpg/p3_20_hand_640x360_7.jpg`
- `screens_jpg/p3_20_hand_844x390_1.jpg`
- `screens_jpg/p3_20_hand_844x390_10.jpg`
- `screens_jpg/p3_20_hand_844x390_4.jpg`
- `screens_jpg/p3_20_hand_844x390_5.jpg`
- `screens_jpg/p3_20_hand_844x390_7.jpg`
- `screens_jpg/p3_20_hand_880x360_22by9_1.jpg`
- `screens_jpg/p3_20_hand_880x360_22by9_10.jpg`
- `screens_jpg/p3_20_hand_880x360_22by9_4.jpg`
- `screens_jpg/p3_20_hand_880x360_22by9_5.jpg`
- `screens_jpg/p3_20_hand_880x360_22by9_7.jpg`
- `screens_jpg/p3_20_hand_960x432_1.jpg`
- `screens_jpg/p3_20_hand_960x432_10.jpg`
- `screens_jpg/p3_20_hand_960x432_4.jpg`
- `screens_jpg/p3_20_hand_960x432_5.jpg`
- `screens_jpg/p3_20_hand_960x432_7.jpg`
- `screens_jpg/p3_21_phase02_save_resumed.jpg`
- `screens_jpg/p3_30_file_inventory.jpg`

Screenshots were captured as 2x-DPR PNG by Playwright and stored in the ZIP as high-quality JPEG (ffmpeg q=2) — same frames.
- `phase03_drag_salvage_loot.webm` — recorded browser session (real runtime).
- `phase02_corridor_combat_reward.webm` — regression video from the same run.
- `motion_strip_from_video.png` — 12 evenly spaced frames from that recording.

## 11. Known issues

- Physical Android device testing and GPU performance measurement NOT RUN (no device in this environment).
- Audio playback was exercised only as API/unlock state in headless Chromium; real listening NOT RUN.
- Storage Halls decor at 18/25 (25 required by Phase 04 scope).
- Elite/event/safe/workshop rooms are explorable but sealed (Phases 04–05); Material Cache rooms are live.
- Crafting, research, inventory upgrades, conversion and the Clockmaker/Carver are out of Phase 03 scope; materials only accumulate.
- Hand-size layout tests (1/4/5/7/10 cards) use a QA-only fixture (qaSetHand) that deals cards between piles and, when the deck is smaller, adds QA copies of Snip; it is unreachable without ?qa=1.
- Storage Halls encounters: 7 of the 16 templates (remaining templates, 5 more normals, Toy Captain and the Keeper are Phase 04).
- Balance numbers come from an automated greedy bot (tests/output/balance.json), not from human playtests.
- Saves made from a file:// copy are tied to that file origin; use Export/Import to move between builds.

