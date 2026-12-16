import test from 'node:test';
import assert from 'node:assert/strict';
import { VirtualFileSystem } from './filesystem';
import { PackageManager } from './packages';
import { SystemdManager } from './systemd';
import { ProcessManager } from './process';
import { ShellSession } from './shell';
import {
  calculateWorkloadMetrics,
  generateSubdividedMesh,
  projectPoint3D,
} from '../utils/gpuRenderer';
import {
  canMoveTo,
  castRay,
  createInitialDoomState,
  firePlayerWeapon,
  stepDoomWorld,
} from '../utils/doomEngine';
import { GamePlatformAuthManager, GAMING_PLATFORMS } from './gameAuth';
import {
  BO2_OPERATORS,
  getBo2Operator,
  getOperatorRatings,
} from '../utils/bo2Operators';
import {
  BLACK_OPS_CATALOG,
  createInitialCodMatch,
  fireCodWeapon,
  reloadCodWeapon,
  stepCodMatch,
  triggerSecondWindRevive,
} from '../utils/codEngine';
import {
  clampDraggedWindowPosition,
  clampWindowToViewport,
  computeInitialWindowGeometry,
  DESKTOP_PANEL_HEIGHT,
} from '../utils/windowLayout';
import {
  isPrivateOrReservedIp,
  parseHtmlToSafeDocument,
  sanitizeLinkHref,
  validateHostnameOrIpTarget,
  validatePublicUrl,
} from '../utils/networkSecurity';
import {
  buildThroughputSeries,
  calculateDelayForChunkMs,
  DEFAULT_NETWORK_POLICY,
  evaluateOutboundPolicy,
  isDomainBlocked,
  normalizeBlockedDomain,
} from '../utils/networkControl';
import {
  ANDROID_PROJECTS_ROOT,
  compileAndroidProject,
  createProjectFilesMap,
  parseProjectPreview,
  runAndroidUnitTests,
  sanitizeProjectSlug,
  tokenizeCodeLine,
} from '../utils/androidIde';
import {
  buildGradleProjectZip,
  generateHostDeployGuide,
  sanitizeArchiveEntryPath,
  validateAppNamespaceForInstall,
} from '../utils/hostDeploy';

test('VirtualFileSystem path normalization and resolution', () => {
  const fs = new VirtualFileSystem();

  assert.equal(fs.normalizePath('/home/alarm/../alarm/Desktop'), '/home/alarm/Desktop');
  assert.equal(fs.normalizePath('///etc///pacman.conf'), '/etc/pacman.conf');
  assert.equal(fs.resolvePath('/home/alarm', 'Desktop'), '/home/alarm/Desktop');
  assert.equal(fs.resolvePath('/home/alarm', '~/Documents'), '/home/alarm/Documents');
  assert.equal(fs.resolvePath('/etc', '/boot/Image'), '/boot/Image');
});

test('VirtualFileSystem read, write, and delete operations', () => {
  const fs = new VirtualFileSystem();
  const testPath = '/home/alarm/test_unit.txt';

  assert.equal(fs.writeFile(testPath, 'Arch Linux ARM AArch64 test', 'alarm'), true);
  assert.equal(fs.exists(testPath), true);
  assert.equal(fs.isFile(testPath), true);
  assert.equal(fs.readFile(testPath), 'Arch Linux ARM AArch64 test');

  // Directory listing
  const dirItems = fs.listDir('/home/alarm');
  assert.ok(dirItems.some(i => i.name === 'test_unit.txt'));

  // Deletion
  assert.equal(fs.deleteNode(testPath), true);
  assert.equal(fs.exists(testPath), false);
});

test('PackageManager install, remove, and search', () => {
  const pm = new PackageManager();

  const cmatrix = pm.findPackage('cmatrix');
  assert.ok(cmatrix, 'cmatrix package should exist in repos');
  assert.equal(cmatrix.architecture, 'aarch64');

  // Search
  const searchResults = pm.searchPackages('terminal');
  assert.ok(searchResults.length > 0);

  // Install
  const installRes = pm.installPackage('cmatrix');
  assert.equal(installRes.success, true);
  assert.equal(pm.findPackage('cmatrix')?.installed, true);

  // Re-install idempotence
  const reinstallRes = pm.installPackage('cmatrix');
  assert.equal(reinstallRes.success, true);

  // Remove
  const removeRes = pm.removePackage('cmatrix');
  assert.equal(removeRes.success, true);
  assert.equal(pm.findPackage('cmatrix')?.installed, false);
});

test('Systemd service lifecycle management', () => {
  const sm = new SystemdManager();

  const netManager = sm.findService('NetworkManager');
  assert.ok(netManager);
  assert.equal(netManager.activeState, 'active');

  // Stop Bluetooth / start it
  const startBt = sm.startService('bluetooth');
  assert.equal(startBt.success, true);
  assert.equal(sm.findService('bluetooth')?.activeState, 'active');

  const stopBt = sm.stopService('bluetooth');
  assert.equal(stopBt.success, true);
  assert.equal(sm.findService('bluetooth')?.activeState, 'inactive');
});

test('ProcessManager hardware info, GPU telemetry, and GameMode scaling', () => {
  const procMgr = new ProcessManager();
  const hw = procMgr.getHardwareInfo();

  assert.ok(hw.architecture.includes('aarch64'));
  assert.equal(hw.cpuCores, 8);
  assert.equal(hw.totalRamMB, 16384);
  assert.ok(hw.gpuModel.includes('7800 XT'));
  assert.equal(hw.vramTotalMB, 16384);
  assert.equal(hw.kernelVersion, '6.12.4-arch1-arm64');
  assert.equal(hw.hostname, 'archlinux-arm');

  const cores = procMgr.getCpuCoreStats();
  assert.equal(cores.length, 8);
  cores.forEach(c => {
    assert.ok(c.usage >= 0 && c.usage <= 100);
    assert.ok(c.freqMHz >= 1000);
  });

  // GPU Power Profile & Workload Scaling
  procMgr.setGpuPowerProfile('balanced');
  const idleBalanced = procMgr.getGpuStats();
  assert.equal(idleBalanced.powerProfile, 'balanced');
  assert.equal(idleBalanced.maxPowerWatts, 200);

  procMgr.setGpuPowerProfile('overdrive');
  procMgr.setActiveGpuWorkload('gpu-studio', 80, 4200);
  const stressedOverdrive = procMgr.getGpuStats();
  assert.equal(stressedOverdrive.powerProfile, 'overdrive');
  assert.equal(stressedOverdrive.maxPowerWatts, 315);
  assert.ok(stressedOverdrive.usage >= 80);
  assert.ok(stressedOverdrive.vramUsedMB >= 4200);
  assert.ok(stressedOverdrive.tflops >= 42);
  assert.ok(stressedOverdrive.powerWatts > idleBalanced.powerWatts);

  procMgr.setGameMode(false);
  assert.equal(procMgr.isGameModeActive(), false);
  procMgr.setGameMode(true);
  assert.equal(procMgr.isGameModeActive(), true);
});

test('ShellSession executes core Arch Linux ARM and GPU commands', () => {
  const shell = new ShellSession();

  // uname -a
  const unameRes = shell.execute('uname -a');
  assert.ok(unameRes.output.includes('aarch64'));
  assert.ok(unameRes.output.includes('6.12.4-arch1-arm64'));

  // lscpu
  const lscpuRes = shell.execute('lscpu');
  assert.ok(lscpuRes.output.includes('Architecture:                    aarch64'));
  assert.ok(lscpuRes.output.includes('CPU(s):                          8'));

  // fastfetch
  const ffRes = shell.execute('fastfetch');
  assert.ok(ffRes.output.includes('Arch Linux ARM aarch64'));
  assert.ok(ffRes.output.includes('RX 7800 XT'));

  // vulkaninfo, lspci, radeontop, gamemoded
  const vkRes = shell.execute('vulkaninfo');
  assert.ok(vkRes.output.includes('Vulkan Instance Version: 1.3'));
  assert.ok(vkRes.output.includes('RADV (Mesa 24.3.2)'));

  const lspciRes = shell.execute('lspci');
  assert.ok(lspciRes.output.includes('Navi 32'));

  const gmRes = shell.execute('gamemoded overdrive');
  assert.ok(gmRes.output.includes('OVERDRIVE'));

  const vkmarkRes = shell.execute('vkmark');
  assert.equal(vkmarkRes.action, 'open_app');
  assert.equal(vkmarkRes.actionArg, 'gpu-studio');

  const doomRes = shell.execute('doom');
  assert.equal(doomRes.action, 'open_app');
  assert.equal(doomRes.actionArg, 'doom');

  // file operations through shell
  shell.execute('echo "Arch ARM rocks" > test_echo.txt');
  const catRes = shell.execute('cat test_echo.txt');
  assert.ok(catRes.output.includes('Arch ARM rocks'));
  shell.execute('rm test_echo.txt');

  // Tab completion
  const completions = shell.complete('pac');
  assert.ok(completions.includes('pacman'));
});

test('GPU 3D projection, mesh generation, and workload metrics', () => {
  const proj = projectPoint3D({ x: 0, y: 0, z: 0 }, 640, 420);
  assert.ok(proj);
  assert.equal(proj.x, 320);
  assert.equal(proj.y, 210);

  const mesh = generateSubdividedMesh(2);
  assert.equal(mesh.faces.length, 320);

  const low = calculateWorkloadMetrics({
    scene: 'pbr-crystal',
    resolution: '1080p',
    msaa: 1,
    powerProfile: 'balanced',
    isBenchmarking: false,
    isPaused: false,
  });
  const high = calculateWorkloadMetrics({
    scene: 'compute-vortex',
    resolution: '4k',
    msaa: 8,
    powerProfile: 'overdrive',
    isBenchmarking: true,
    isPaused: false,
  });
  assert.ok(high.gpuLoadPct > low.gpuLoadPct);
  assert.ok(high.vramMB > low.vramMB);
  assert.ok(high.activeGflops > low.activeGflops);
});

test('Doom ARM64 raycaster, collision, movement, and hitscan combat', () => {
  const state = createInitialDoomState('playing');
  assert.equal(state.phase, 'playing');
  assert.equal(state.enemies.length, 7);

  // Wall collision check
  assert.equal(canMoveTo(0.2, 0.2), false);
  assert.equal(canMoveTo(state.player.x, state.player.y), true);

  // Raycast should hit map boundary or interior wall
  const ray = castRay(state.player.x, state.player.y, 0);
  assert.ok(ray.distance > 0.5 && ray.distance < 16);

  // Player movement forward
  const startX = state.player.x;
  stepDoomWorld(
    state,
    {
      forward: true,
      backward: false,
      strafeLeft: false,
      strafeRight: false,
      turnLeft: false,
      turnRight: false,
      sprint: false,
      fire: false,
    },
    0.04
  );
  assert.ok(state.player.x > startX);

  // Aim straight at first enemy and fire until eliminated
  const target = state.enemies[0];
  state.player.x = target.x - 1.5;
  state.player.y = target.y;
  state.player.angle = 0;

  const shot1 = firePlayerWeapon(state);
  assert.equal(shot1.fired, true);
  assert.ok(shot1.hitEnemy);
  assert.ok(target.hp < target.maxHp);

  state.player.fireCooldown = 0;
  const shot2 = firePlayerWeapon(state);
  assert.equal(shot2.killed, true);
  assert.equal(target.alive, false);
  assert.equal(state.player.kills, 1);
  assert.ok(state.player.score > 0);
});

test('Games folder, Black Ops 1-7 base installations, and Pacman entries', () => {
  const fs = new VirtualFileSystem();
  assert.equal(fs.isDir('/home/alarm/Games'), true);
  assert.equal(fs.isFile('/home/alarm/Games/README_GAMES.txt'), true);

  const expectedDirs = [
    'Black_Ops_1',
    'Black_Ops_2',
    'Black_Ops_3',
    'Black_Ops_4',
    'Black_Ops_6',
    'Black_Ops_7',
  ];
  for (const dir of expectedDirs) {
    const base = `/home/alarm/Games/${dir}`;
    assert.equal(fs.isDir(base), true, `${base} should exist`);
    assert.equal(fs.isFile(`${base}/launch_local.sh`), true, `${base}/launch_local.sh should exist`);
    assert.equal(fs.isFile(`${base}/base_manifest.json`), true, `${base}/base_manifest.json should exist`);
  }

  const pm = new PackageManager();
  for (const num of [1, 2, 3, 4, 6, 7]) {
    const pkg = pm.findPackage(`cod-black-ops-${num}`);
    assert.ok(pkg, `cod-black-ops-${num} should be registered`);
    assert.equal(pkg.installed, true);
  }
});

test('GamePlatformAuthManager multi-platform login, switch, and logout', () => {
  const auth = new GamePlatformAuthManager();
  auth.reset();
  assert.equal(GAMING_PLATFORMS.length, 5);
  assert.equal(auth.getActiveSession(), null);

  // Reject short handle
  const badLogin = auth.loginPlatform({ platform: 'steam', gamertag: 'ab' });
  assert.equal(badLogin.success, false);

  // Sign in Steam
  const steamLogin = auth.loginPlatform({ platform: 'steam', gamertag: 'ArchOperator_64', region: 'NA-West' });
  assert.equal(steamLogin.success, true);
  assert.equal(auth.getActiveSession()?.platform, 'steam');
  assert.equal(auth.getActiveSession()?.gamertag, 'ArchOperator_64');

  // Sign in Battle.net and verify switching works
  const bnetLogin = auth.loginPlatform({ platform: 'battlenet', gamertag: 'Operator#1337', region: 'EU-Central' });
  assert.equal(bnetLogin.success, true);
  assert.equal(auth.getActiveSession()?.platform, 'battlenet');
  assert.equal(auth.getLinkedAccounts().length, 2);

  assert.equal(auth.switchActivePlatform('steam'), true);
  assert.equal(auth.getActiveSession()?.platform, 'steam');

  auth.logoutPlatform('steam');
  assert.equal(auth.getActiveSession()?.platform, 'battlenet');
  auth.logoutPlatform();
  assert.equal(auth.getActiveSession(), null);
});

test('Black Ops catalog and tactical match engine (Local & Online)', () => {
  const ids = BLACK_OPS_CATALOG.map(c => c.id);
  assert.deepEqual(ids, ['bo1', 'bo2', 'bo3', 'bo4', 'bo6', 'bo7']);

  const localMatch = createInitialCodMatch({ titleId: 'bo1', mode: 'local' });
  assert.equal(localMatch.mode, 'local');
  assert.equal(localMatch.bots.length, 6);

  const onlineMatch = createInitialCodMatch({
    titleId: 'bo7',
    mode: 'online',
    platformLabel: 'Steam · ArchOperator_64',
  });
  assert.equal(onlineMatch.mode, 'online');
  assert.equal(onlineMatch.platformLabel, 'Steam · ArchOperator_64');

  const startMag = onlineMatch.magAmmo;
  const targetBot = onlineMatch.bots[0];
  onlineMatch.playerX = targetBot.x - 1.5;
  onlineMatch.playerY = targetBot.y;
  onlineMatch.playerAngle = 0;

  const shot = fireCodWeapon(onlineMatch);
  assert.equal(shot.fired, true);
  assert.equal(shot.hit, true);
  assert.equal(onlineMatch.magAmmo, startMag - 1);

  assert.equal(reloadCodWeapon(onlineMatch), true);
  assert.ok(onlineMatch.reloadingTimer > 0);

  stepCodMatch(
    onlineMatch,
    {
      forward: true,
      backward: false,
      strafeLeft: false,
      strafeRight: false,
      turnLeft: false,
      turnRight: false,
      sprint: false,
      fire: false,
    },
    0.04
  );
  assert.ok(onlineMatch.reloadingTimer < 0.9);
});

test('ShellSession games commands and launch_local.sh shortcut', () => {
  const shell = new ShellSession();
  const gamesRes = shell.execute('games');
  assert.equal(gamesRes.action, 'open_app');
  assert.equal(gamesRes.actionArg, 'games-folder');

  const codRes = shell.execute('cod');
  assert.equal(codRes.action, 'open_app');
  assert.equal(codRes.actionArg, 'games-folder');

  shell.execute('cd /home/alarm/Games/Black_Ops_6');
  const scriptRes = shell.execute('./launch_local.sh');
  assert.equal(scriptRes.action, 'open_app');
  assert.equal(scriptRes.actionArg, 'games-folder');
});

test('Black Ops 2 roster defines 12 unique playable operators with specialized trade-offs', () => {
  assert.equal(BO2_OPERATORS.length, 12);

  const ids = new Set(BO2_OPERATORS.map(o => o.id));
  const names = new Set(BO2_OPERATORS.map(o => o.name));
  const callsigns = new Set(BO2_OPERATORS.map(o => o.callsign));
  assert.equal(ids.size, 12);
  assert.equal(names.size, 12);
  assert.equal(callsigns.size, 12);

  const mason = getBo2Operator('alex-mason');
  const karma = getBo2Operator('chloe-karma');
  const harper = getBo2Operator('mike-harper');
  const salazar = getBo2Operator('javier-salazar');
  const menendez = getBo2Operator('raul-menendez');
  const stuhlinger = getBo2Operator('samuel-stuhlinger');

  // Speed & agility vs heavy armor trade-offs
  assert.ok(karma.stats.speedMult > harper.stats.speedMult);
  assert.ok(mason.stats.speedMult > harper.stats.speedMult);
  assert.ok(harper.stats.maxArmor > karma.stats.maxArmor);
  assert.ok(harper.stats.armorAbsorption > karma.stats.armorAbsorption);

  // Health regen & reduced revive time
  assert.ok(salazar.stats.regenDelaySec < harper.stats.regenDelaySec);
  assert.ok(salazar.stats.regenRatePerSec > harper.stats.regenRatePerSec);
  assert.ok(salazar.stats.reviveTimeSec < harper.stats.reviveTimeSec);

  // Reload & deep reserve specialties
  assert.ok(menendez.stats.reloadMult < 0.8);
  assert.equal(stuhlinger.stats.reserveMult, 1.5);

  for (const op of BO2_OPERATORS) {
    const r = getOperatorRatings(op);
    assert.ok(r.speedAgility >= 25 && r.speedAgility <= 99);
    assert.ok(r.armorVitality >= 25 && r.armorVitality <= 99);
    assert.ok(r.regenRevive >= 25 && r.regenRevive <= 99);
    assert.ok(r.firepower >= 25 && r.firepower <= 99);
  }
});

test('Black Ops 2 operator stats drive regen, revive, reload speed, and bot KO collapse', () => {
  const idleInput = {
    forward: false,
    backward: false,
    strafeLeft: false,
    strafeRight: false,
    turnLeft: false,
    turnRight: false,
    sprint: false,
    fire: false,
  };

  const salazarMatch = createInitialCodMatch({
    titleId: 'bo2',
    mode: 'local',
    operatorId: 'javier-salazar',
  });
  const harperMatch = createInitialCodMatch({
    titleId: 'bo2',
    mode: 'local',
    operatorId: 'mike-harper',
  });

  assert.equal(harperMatch.maxHp, 115);
  assert.equal(harperMatch.maxArmor, 135);
  assert.equal(salazarMatch.operatorCallsign, 'Salazar');

  // Move bots out of sightline so we can test out-of-combat regen cleanly
  for (const b of salazarMatch.bots) b.alive = false;
  salazarMatch.hp = 60;
  salazarMatch.timeSinceDamage = 0;

  // Step 2.5 seconds (salazar regenDelaySec is 2.2s)
  for (let i = 0; i < 60; i++) {
    stepCodMatch(salazarMatch, idleInput, 0.045);
  }
  assert.equal(salazarMatch.isRegenerating, true);
  assert.ok(salazarMatch.hp > 62, 'Salazar should regenerate HP quickly after 2.2s delay');

  // Test downed -> Second Wind revive transition
  salazarMatch.phase = 'downed';
  salazarMatch.revivingTimer = 1.6;
  salazarMatch.hp = 0;
  assert.equal(triggerSecondWindRevive(salazarMatch), true);
  assert.equal(salazarMatch.phase, 'playing');
  assert.equal(salazarMatch.reviveCharges, 0);
  assert.ok(salazarMatch.hp > 0);

  // Test faster reload on Menendez vs Harper
  const menendezMatch = createInitialCodMatch({
    titleId: 'bo2',
    mode: 'local',
    operatorId: 'raul-menendez',
  });
  menendezMatch.magAmmo = 10;
  harperMatch.magAmmo = 10;
  assert.equal(reloadCodWeapon(menendezMatch), true);
  assert.equal(reloadCodWeapon(harperMatch), true);
  assert.ok(menendezMatch.reloadingTimer < harperMatch.reloadingTimer);

  // Test bot KO collapse timer decrement after lethal shot
  menendezMatch.reloadingTimer = 0;
  const target = menendezMatch.bots[0];
  menendezMatch.playerX = target.x - 1.2;
  menendezMatch.playerY = target.y;
  menendezMatch.playerAngle = 0;
  for (let i = 0; i < 4 && target.alive; i++) {
    menendezMatch.fireCooldown = 0;
    fireCodWeapon(menendezMatch);
  }
  assert.equal(target.alive, false);
  assert.ok(target.koTimer > 0);
  stepCodMatch(menendezMatch, idleInput, 0.05);
  assert.ok(target.koTimer < 0.42);
});

test('Window geometry opens centered/fitted inside tight and wide viewports without clipping', () => {
  const viewports = [
    { w: 1920, h: 1080 },
    { w: 1280, h: 720 },
    { w: 800, h: 560 },
    { w: 430, h: 680 },
  ];

  for (const vp of viewports) {
    const gamesGeom = computeInitialWindowGeometry('games-folder', vp.w, vp.h, []);
    assert.ok(gamesGeom.x >= 12, `x=${gamesGeom.x} should be >= 12 for ${vp.w}x${vp.h}`);
    assert.ok(gamesGeom.y >= 12, `y=${gamesGeom.y} should be >= 12 for ${vp.w}x${vp.h}`);
    assert.ok(
      gamesGeom.x + gamesGeom.width <= vp.w - 12,
      `right edge overflows viewport ${vp.w}`
    );
    assert.ok(
      gamesGeom.y + gamesGeom.height <= vp.h - DESKTOP_PANEL_HEIGHT - 12,
      `bottom edge overflows taskbar for ${vp.h}`
    );
  }

  // Re-clamping an oversized window when browser shrinks
  const shrunk = clampWindowToViewport({ x: 500, y: 300, width: 940, height: 600 }, 780, 520);
  assert.ok(shrunk.x >= 12 && shrunk.y >= 12);
  assert.ok(shrunk.x + shrunk.width <= 780 - 12);
  assert.ok(shrunk.y + shrunk.height <= 520 - DESKTOP_PANEL_HEIGHT - 12);

  // Dragging near edges keeps titlebar reachable
  const draggedTopOff = clampDraggedWindowPosition(-2000, -150, 740, 480, 1280, 800);
  assert.equal(draggedTopOff.y, 4);
  assert.ok(draggedTopOff.x + 740 >= 160);
});

test('Host network security blocks private/loopback/metadata IPs and unsafe schemes', () => {
  assert.equal(isPrivateOrReservedIp('127.0.0.1'), true);
  assert.equal(isPrivateOrReservedIp('10.0.0.5'), true);
  assert.equal(isPrivateOrReservedIp('172.16.0.1'), true);
  assert.equal(isPrivateOrReservedIp('192.168.1.1'), true);
  assert.equal(isPrivateOrReservedIp('169.254.169.254'), true);
  assert.equal(isPrivateOrReservedIp('::1'), true);
  assert.equal(isPrivateOrReservedIp('::ffff:127.0.0.1'), true);
  assert.equal(isPrivateOrReservedIp('fe80::1'), true);
  assert.equal(isPrivateOrReservedIp('93.184.216.34'), false);
  assert.equal(isPrivateOrReservedIp('1.1.1.1'), false);

  assert.equal(validatePublicUrl('https://archlinux.org/packages/').valid, true);
  assert.equal(validatePublicUrl('http://example.com').valid, true);
  assert.equal(validatePublicUrl('http://localhost:3000').valid, false);
  assert.equal(validatePublicUrl('http://127.0.0.1/admin').valid, false);
  assert.equal(validatePublicUrl('http://169.254.169.254/latest/meta-data/').valid, false);
  assert.equal(validatePublicUrl('file:///etc/passwd').valid, false);
  assert.equal(validatePublicUrl('javascript:alert(1)').valid, false);

  assert.equal(validateHostnameOrIpTarget('example.com').valid, true);
  assert.equal(validateHostnameOrIpTarget('localhost').valid, false);
  assert.equal(validateHostnameOrIpTarget('192.168.1.1').valid, false);
});

test('HTML-to-safe-document parser strips scripts/unsafe links and extracts clean blocks', () => {
  const sampleHtml = `
    <html>
      <head>
        <title>Arch Linux ARM &amp; Docs</title>
        <meta name="description" content="Official ARM64 packages" />
        <script>alert('xss')</script>
      </head>
      <body>
        <main>
          <h1>Welcome to Arch</h1>
          <p>Lightweight &amp; fast OS.</p>
          <ul><li>Pacman 7.0</li></ul>
          <a href="/packages">Packages</a>
          <a href="javascript:alert(1)">Bad Link</a>
          <a href="http://127.0.0.1:8080/secret">Internal</a>
        </main>
      </body>
    </html>
  `;

  const doc = parseHtmlToSafeDocument(sampleHtml, 'https://archlinux.org/');
  assert.equal(doc.title, 'Arch Linux ARM & Docs');
  assert.equal(doc.description, 'Official ARM64 packages');
  assert.ok(doc.blocks.some(b => b.type === 'heading' && b.text === 'Welcome to Arch'));
  assert.ok(doc.blocks.some(b => b.type === 'paragraph' && b.text === 'Lightweight & fast OS.'));
  assert.ok(!JSON.stringify(doc).includes('alert('));

  assert.equal(doc.links.length, 1);
  assert.equal(doc.links[0].href, 'https://archlinux.org/packages');
  assert.equal(sanitizeLinkHref('javascript:void(0)', 'https://archlinux.org/'), null);
});

test('ShellSession supports host-bridged curl, ping, dig, and ip commands', () => {
  const shell = new ShellSession();
  const curlRes = shell.execute('curl -I https://example.com');
  assert.equal(curlRes.action, 'net_curl');
  assert.ok(curlRes.actionArg?.includes('https://example.com'));

  const pingRes = shell.execute('ping archlinux.org');
  assert.equal(pingRes.action, 'net_ping');
  assert.equal(pingRes.actionArg, 'archlinux.org');

  const digRes = shell.execute('dig example.com');
  assert.equal(digRes.action, 'net_dns');
  assert.equal(digRes.actionArg, 'example.com');

  const ipRes = shell.execute('ip a');
  assert.equal(ipRes.action, 'net_ip');
});

test('Network policy engine normalizes blocked domains and enforces Kill Switch, HTTPS, blocklist, and data quota', () => {
  assert.equal(normalizeBlockedDomain('https://Tracker.Example.com/ads'), 'tracker.example.com');
  assert.equal(normalizeBlockedDomain('*.ads.example.org:8080/path'), 'ads.example.org');
  assert.equal(normalizeBlockedDomain('localhost'), null);
  assert.equal(normalizeBlockedDomain(''), null);

  assert.equal(isDomainBlocked('sub.doubleclick.net', ['doubleclick.net']), 'doubleclick.net');
  assert.equal(isDomainBlocked('archlinux.org', ['doubleclick.net']), null);

  const publicHttps = new URL('https://archlinux.org/packages/');
  const publicHttp = new URL('http://example.com/');

  // Balanced default allows https://archlinux.org
  const allowed = evaluateOutboundPolicy(publicHttps, DEFAULT_NETWORK_POLICY, 0);
  assert.equal(allowed.allowed, true);

  // Kill Switch blocks everything
  const killed = evaluateOutboundPolicy(
    publicHttps,
    { ...DEFAULT_NETWORK_POLICY, uplinkEnabled: false },
    0
  );
  assert.equal(killed.allowed, false);
  assert.equal(killed.statusCode, 503);
  assert.equal(killed.matchedRule, 'kill-switch');

  // Strict / HTTPS-Only blocks plain HTTP
  const strictHttp = evaluateOutboundPolicy(
    publicHttp,
    { ...DEFAULT_NETWORK_POLICY, firewallMode: 'strict' },
    0
  );
  assert.equal(strictHttp.allowed, false);
  assert.equal(strictHttp.statusCode, 403);
  assert.equal(strictHttp.matchedRule, 'https-only');

  // Blocklist enforced in Balanced, bypassed in Audit (while Kill Switch/HTTPS-Only remain independent)
  const blockedUrl = new URL('https://ad.doubleclick.net/pixel');
  const blocked = evaluateOutboundPolicy(blockedUrl, DEFAULT_NETWORK_POLICY, 0);
  assert.equal(blocked.allowed, false);
  assert.equal(blocked.matchedRule, 'doubleclick.net');

  const audited = evaluateOutboundPolicy(
    blockedUrl,
    { ...DEFAULT_NETWORK_POLICY, firewallMode: 'audit' },
    0
  );
  assert.equal(audited.allowed, true);

  // Data quota enforcement
  const quotaExceeded = evaluateOutboundPolicy(
    publicHttps,
    { ...DEFAULT_NETWORK_POLICY, dailyDataQuotaMb: 10 },
    10 * 1024 * 1024
  );
  assert.equal(quotaExceeded.allowed, false);
  assert.equal(quotaExceeded.statusCode, 429);
  assert.equal(quotaExceeded.matchedRule, 'data-quota');
});

test('Bandwidth chunk pacing and throughput time-series bucketing', () => {
  assert.equal(calculateDelayForChunkMs(16384, 0), 0);
  // 16 KiB at 16 KiB/s -> 1000 ms
  assert.equal(calculateDelayForChunkMs(16384, 16), 1000);
  // Clamped at 1800 ms max per chunk burst
  assert.equal(calculateDelayForChunkMs(1024 * 1024, 1), 1800);

  const now = 1_700_000_048_000;
  const series = buildThroughputSeries(
    [
      { timestamp: now - 500, rxBytes: 20480, txBytes: 2048, latencyMs: 24, blocked: 0 },
      { timestamp: now - 2500, rxBytes: 0, txBytes: 512, latencyMs: 40, blocked: 1 },
    ],
    now,
    24,
    2
  );
  assert.equal(series.length, 24);
  const latest = series[series.length - 1];
  assert.equal(latest.label, 'now');
  assert.equal(latest.rxKbps, 10);
  assert.equal(latest.txKbps, 1);
  assert.equal(latest.latencyMs, 24);

  const prev = series[series.length - 2];
  assert.equal(prev.blocked, 1);
  assert.equal(prev.latencyMs, 40);
});

test('ShellSession opens Network Suite via netsuite, nmtui, firewall, speedtest, and iftop aliases', () => {
  const shell = new ShellSession();
  for (const cmd of ['netsuite', 'nmtui', 'firewall', 'speedtest', 'iftop']) {
    const res = shell.execute(cmd);
    assert.equal(res.action, 'open_app', `${cmd} should open app`);
    assert.equal(res.actionArg, 'net-suite', `${cmd} should target net-suite`);
  }
  const completions = shell.complete('net');
  assert.ok(completions.includes('netsuite'));
});

test('VirtualFileSystem seeds AndroidStudioProjects starters and PackageManager registers ARM64 Android SDK', () => {
  const fs = new VirtualFileSystem();
  assert.equal(fs.isDir(`${ANDROID_PROJECTS_ROOT}/ArchComposeStarter`), true);
  assert.equal(fs.isDir(`${ANDROID_PROJECTS_ROOT}/VulkanArenaDemo`), true);
  assert.equal(
    fs.isFile(`${ANDROID_PROJECTS_ROOT}/ArchComposeStarter/app/src/main/java/org/archarm/portableapp/MainActivity.kt`),
    true
  );

  const pm = new PackageManager();
  assert.equal(pm.findPackage('android-studio')?.installed, true);
  assert.equal(pm.findPackage('android-sdk-platform-tools')?.installed, true);
  assert.equal(pm.findPackage('gradle')?.installed, true);
  assert.equal(pm.findPackage('jdk21-openjdk')?.installed, true);
});

test('Android Studio compiler validates Kotlin/Gradle/XML, produces arm64 APK, and flags syntax errors', () => {
  const files = createProjectFilesMap('PocketNotes', 'compose-app', 'org.archarm.pocketnotes');

  const valid = compileAndroidProject('PocketNotes', files, 'debug');
  assert.equal(valid.success, true);
  assert.equal(valid.abi, 'arm64-v8a');
  assert.equal(valid.applicationId, 'org.archarm.pocketnotes');
  assert.ok(valid.outputApkPath?.endsWith('app-arm64-v8a-debug.apk'));
  assert.ok(valid.tasks.some(t => t.name === ':app:packageDebug' && t.status === 'EXECUTED'));

  // Break brace balance in MainActivity.kt and ensure exact diagnostic line reporting
  const brokenFiles = { ...files };
  const ktKey = Object.keys(brokenFiles).find(k => k.endsWith('MainActivity.kt'))!;
  brokenFiles[ktKey] = brokenFiles[ktKey] + '\nfun brokenFn() {';
  const failed = compileAndroidProject('PocketNotes', brokenFiles, 'release');
  assert.equal(failed.success, false);
  assert.equal(failed.outputApkPath, undefined);
  assert.ok(failed.diagnostics.some(d => d.severity === 'error' && d.file === ktKey));
});

test('Android Studio preview parser, JUnit runner, syntax tokenizer, and ShellSession IDE commands work', () => {
  assert.equal(sanitizeProjectSlug('My Cool App! 2026'), 'My_Cool_App_2026');

  const files = createProjectFilesMap('FieldTelemetry', 'network-client', 'org.archarm.telemetry');
  const preview = parseProjectPreview(files);
  assert.equal(preview.applicationId, 'org.archarm.telemetry');
  assert.ok(preview.greetingText.length > 0);
  assert.ok(preview.buttonText.length > 0);

  const testCases = runAndroidUnitTests(files);
  assert.ok(testCases.length >= 2);
  assert.ok(testCases.every(tc => tc.passed));

  const tokens = tokenizeCodeLine('@Composable fun Demo() = "hi" // note', 'MainActivity.kt');
  assert.ok(tokens.some(t => t.kind === 'annotation' && t.text === '@Composable'));
  assert.ok(tokens.some(t => t.kind === 'keyword' && t.text === 'fun'));
  assert.ok(tokens.some(t => t.kind === 'string' && t.text === '"hi"'));
  assert.ok(tokens.some(t => t.kind === 'comment'));

  const shell = new ShellSession();
  const studioCmd = shell.execute('android-studio');
  assert.equal(studioCmd.action, 'open_app');
  assert.equal(studioCmd.actionArg, 'android-studio');

  const adbCmd = shell.execute('adb devices');
  assert.ok(adbCmd.output.includes('emulator-5554'));

  const gradleCmd = shell.execute('./gradlew assembleDebug');
  assert.ok(gradleCmd.output.includes('BUILD SUCCESSFUL'));
});

test('Host Deploy security checks enforce isolated app namespaces, block zip traversal, and bundle valid PKZIP', () => {
  assert.equal(validateAppNamespaceForInstall('org.archarm.portableapp').valid, true);
  assert.equal(validateAppNamespaceForInstall('com.android.settings').valid, false);
  assert.equal(validateAppNamespaceForInstall('com.google.android.gms').valid, false);
  assert.equal(validateAppNamespaceForInstall('invalid').valid, false);

  assert.equal(sanitizeArchiveEntryPath('../../etc/passwd'), null);
  assert.equal(sanitizeArchiveEntryPath('/app/MainActivity.kt'), 'app/MainActivity.kt');
  assert.equal(sanitizeArchiveEntryPath('app/src/main/MainActivity.kt'), 'app/src/main/MainActivity.kt');

  const files = createProjectFilesMap('SafePocketApp', 'compose-app', 'org.archarm.safepocket');
  files['../evil.txt'] = 'blocked';
  const zipBytes = buildGradleProjectZip('SafePocketApp', files);
  // PKZIP local file header PK\x03\x04 at offset 0
  assert.equal(zipBytes[0], 0x50);
  assert.equal(zipBytes[1], 0x4b);
  assert.equal(zipBytes[2], 0x03);
  assert.equal(zipBytes[3], 0x04);
  // End of Central Directory PK\x05\x06 at tail
  const eocdOffset = zipBytes.length - 22;
  assert.equal(zipBytes[eocdOffset], 0x50);
  assert.equal(zipBytes[eocdOffset + 1], 0x4b);
  assert.equal(zipBytes[eocdOffset + 2], 0x05);
  assert.equal(zipBytes[eocdOffset + 3], 0x06);

  const ascii = new TextDecoder().decode(zipBytes);
  assert.ok(ascii.includes('SafePocketApp/app/build.gradle.kts'));
  assert.equal(ascii.includes('evil.txt'), false);

  const guide = generateHostDeployGuide('SafePocketApp', 'org.archarm.safepocket', 'debug');
  assert.ok(guide.termuxScript.includes('adb pair'));
  assert.ok(guide.termuxScript.includes('gradle installDebug'));
  assert.equal(guide.termuxScript.includes('sudo'), false);
  assert.equal(guide.termuxScript.includes('su '), false);
});

