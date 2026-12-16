export type AndroidTemplateId = 'compose-app' | 'vulkan-game' | 'network-client';
export type BuildVariant = 'debug' | 'release';
export type DeviceProfileId = 'pixel-9-arm64' | 'tablet-11-arm64' | 'compact-fold';

export interface AndroidTemplateMeta {
  id: AndroidTemplateId;
  name: string;
  subtitle: string;
  defaultPackage: string;
  minSdk: number;
  targetSdk: number;
}

export interface CompileDiagnostic {
  file: string;
  line: number;
  severity: 'error' | 'warning' | 'info';
  message: string;
}

export interface AndroidBuildResult {
  success: boolean;
  variant: BuildVariant;
  durationMs: number;
  tasks: Array<{ name: string; status: 'EXECUTED' | 'UP-TO-DATE' | 'FAILED'; ms: number }>;
  diagnostics: CompileDiagnostic[];
  outputApkPath?: string;
  apkSizeKb?: number;
  applicationId: string;
  versionName: string;
  abi: 'arm64-v8a';
}

export interface AndroidTestCaseResult {
  suite: string;
  name: string;
  passed: boolean;
  durationMs: number;
  message?: string;
}

export interface ParsedAppPreview {
  appName: string;
  applicationId: string;
  greetingText: string;
  subtitleText: string;
  buttonText: string;
  composables: string[];
  accentHex: string;
  darkSurface: boolean;
}

export interface VirtualDeviceProfile {
  id: DeviceProfileId;
  name: string;
  abi: string;
  apiLevel: number;
  resolution: string;
  widthPx: number;
  heightPx: number;
}

export const ANDROID_PROJECTS_ROOT = '/home/alarm/AndroidStudioProjects';

export const VIRTUAL_DEVICE_PROFILES: VirtualDeviceProfile[] = [
  {
    id: 'pixel-9-arm64',
    name: 'Pixel 9 Pro (ARM64)',
    abi: 'arm64-v8a',
    apiLevel: 35,
    resolution: '1280 x 2856 · 480dpi',
    widthPx: 256,
    heightPx: 500,
  },
  {
    id: 'tablet-11-arm64',
    name: 'Pixel Tablet 11" (ARM64)',
    abi: 'arm64-v8a',
    apiLevel: 35,
    resolution: '2560 x 1600 · 280dpi',
    widthPx: 336,
    heightPx: 244,
  },
  {
    id: 'compact-fold',
    name: 'Compact Pocket Dev (ARM64)',
    abi: 'arm64-v8a',
    apiLevel: 34,
    resolution: '1080 x 2340 · 420dpi',
    widthPx: 236,
    heightPx: 452,
  },
];

export const ANDROID_TEMPLATES: AndroidTemplateMeta[] = [
  {
    id: 'compose-app',
    name: 'Jetpack Compose Activity',
    subtitle: 'Material 3 UI, reactive state, and ARM64 APK packaging',
    defaultPackage: 'org.archarm.portableapp',
    minSdk: 26,
    targetSdk: 35,
  },
  {
    id: 'vulkan-game',
    name: 'Vulkan ARM64 Game Loop',
    subtitle: 'High-FPS hardware surface view with frame timing telemetry',
    defaultPackage: 'org.archarm.vulkangame',
    minSdk: 28,
    targetSdk: 35,
  },
  {
    id: 'network-client',
    name: 'Host Uplink API Monitor',
    subtitle: 'HTTP client repository, JSON model parser, and status cards',
    defaultPackage: 'org.archarm.netclient',
    minSdk: 26,
    targetSdk: 35,
  },
];

export function sanitizeProjectSlug(name: string): string {
  const cleaned = name
    .trim()
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '');
  return cleaned || 'PortableAndroidApp';
}

export function createProjectFilesMap(
  projectName: string,
  templateId: AndroidTemplateId,
  packageName?: string
): Record<string, string> {
  const slug = sanitizeProjectSlug(projectName);
  const meta = ANDROID_TEMPLATES.find(t => t.id === templateId) || ANDROID_TEMPLATES[0];
  const pkg = (packageName || meta.defaultPackage).trim().toLowerCase();
  const pkgPath = pkg.replace(/\./g, '/');

  const baseGradleRoot = `// Top-level build file for ${slug} (Arch Linux ARM aarch64)
plugins {
    id("com.android.application") version "8.7.3" apply false
    id("org.jetbrains.kotlin.android") version "2.0.21" apply false
    id("org.jetbrains.kotlin.plugin.compose") version "2.0.21" apply false
}
`;

  const settingsGradle = `pluginManagement {
    repositories {
        google()
        mavenCentral()
        gradlePluginPortal()
    }
}
dependencyResolutionManagement {
    repositories {
        google()
        mavenCentral()
    }
}
rootProject.name = "${slug}"
include(":app")
`;

  const appGradle = `plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
    id("org.jetbrains.kotlin.plugin.compose")
}

android {
    namespace = "${pkg}"
    compileSdk = ${meta.targetSdk}

    defaultConfig {
        applicationId = "${pkg}"
        minSdk = ${meta.minSdk}
        targetSdk = ${meta.targetSdk}
        versionCode = 1
        versionName = "1.0.0"

        ndk {
            abiFilters += listOf("arm64-v8a")
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = true
        }
    }

    buildFeatures {
        compose = true
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
}

dependencies {
    implementation("androidx.core:core-ktx:1.15.0")
    implementation("androidx.activity:activity-compose:1.9.3")
    implementation("androidx.compose.material3:material3:1.3.1")
    testImplementation("junit:junit:4.13.2")
}
`;

  const manifestXml = `<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android">
    <uses-permission android:name="android.permission.INTERNET" />

    <application
        android:allowBackup="true"
        android:label="@string/app_name"
        android:supportsRtl="true"
        android:theme="@android:style/Theme.Material.NoActionBar">
        <activity
            android:name=".MainActivity"
            android:exported="true">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
        </activity>
    </application>
</manifest>
`;

  const stringsXml = `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <string name="app_name">${projectName.trim() || slug}</string>
</resources>
`;

  const themeKt = `package ${pkg}.ui.theme

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color

val ArchBlue = Color(0xFF649BD4)
val CarbonSurface = Color(0xFF16181D)

private val DarkPalette = darkColorScheme(
    primary = ArchBlue,
    background = CarbonSurface,
    surface = Color(0xFF1F2229)
)

@Composable
fun PortableTheme(content: @Composable () -> Unit) {
    MaterialTheme(
        colorScheme = DarkPalette,
        content = content
    )
}
`;

  const unitTestKt = `package ${pkg}

import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class ExampleUnitTest {
    @Test
    fun arch64TargetAbiConfigured() {
        val abi = "arm64-v8a"
        assertEquals("arm64-v8a", abi)
    }

    @Test
    fun counterIncrementWorks() {
        var count = 0
        count += 1
        assertTrue(count == 1)
    }
}
`;

  let mainActivityKt = '';
  let extraFilePath: string | null = null;
  let extraFileContent = '';

  if (templateId === 'vulkan-game') {
    mainActivityKt = `package ${pkg}

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.runtime.*
import ${pkg}.engine.VulkanFrameMetrics

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent {
            VulkanArenaScreen()
        }
    }
}

@Composable
fun VulkanArenaScreen() {
    var fpsTarget by remember { mutableStateOf(120) }
    val title = "Vulkan ARM64 Surface"
    val subtitle = "RADV / Adreno Render Queue · 120Hz"
    val actionLabel = "Step Frame"
}
`;
    extraFilePath = `app/src/main/java/${pkgPath}/engine/VulkanFrameMetrics.kt`;
    extraFileContent = `package ${pkg}.engine

data class VulkanFrameMetrics(
    val targetFps: Int = 120,
    val shaderUnits: Int = 3840,
    val frameTimeMs: Float = 8.33f
)
`;
  } else if (templateId === 'network-client') {
    mainActivityKt = `package ${pkg}

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.runtime.*
import ${pkg}.data.UplinkRepository

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent {
            UplinkDashboardScreen()
        }
    }
}

@Composable
fun UplinkDashboardScreen() {
    val repo = UplinkRepository()
    val title = "Host Uplink Client"
    val subtitle = "Connected via Arch ARM64 TLS Bridge"
    val actionLabel = "Probe Endpoint"
}
`;
    extraFilePath = `app/src/main/java/${pkgPath}/data/UplinkRepository.kt`;
    extraFileContent = `package ${pkg}.data

class UplinkRepository {
    fun endpointHost(): String = "archlinux.org"
    fun usesTlsOnly(): Boolean = true
}
`;
  } else {
    mainActivityKt = `package ${pkg}

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.material3.*
import androidx.compose.runtime.*
import ${pkg}.ui.theme.PortableTheme

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent {
            PortableTheme {
                ArchStudioGreetingScreen()
            }
        }
    }
}

@Composable
fun ArchStudioGreetingScreen() {
    var buildsCount by remember { mutableStateOf(1) }
    val title = "Arch ARM64 Studio App"
    val subtitle = "Compiled natively on aarch64 · Material 3"
    val actionLabel = "Increment Counter"
}
`;
  }

  const files: Record<string, string> = {
    'build.gradle.kts': baseGradleRoot,
    'settings.gradle.kts': settingsGradle,
    'app/build.gradle.kts': appGradle,
    'app/src/main/AndroidManifest.xml': manifestXml,
    'app/src/main/res/values/strings.xml': stringsXml,
    [`app/src/main/java/${pkgPath}/MainActivity.kt`]: mainActivityKt,
    [`app/src/main/java/${pkgPath}/ui/theme/Theme.kt`]: themeKt,
    [`app/src/test/java/${pkgPath}/ExampleUnitTest.kt`]: unitTestKt,
  };

  if (extraFilePath) {
    files[extraFilePath] = extraFileContent;
  }

  return files;
}

function checkDelimiters(code: string): { line: number; message: string } | null {
  const stack: Array<{ ch: string; line: number }> = [];
  const pairs: Record<string, string> = { '}': '{', ')': '(', ']': '[' };
  const opens = new Set(['{', '(', '[']);
  const lines = code.split('\n');

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    let inString: string | null = null;

    for (let j = 0; j < line.length; j++) {
      const ch = line[j];
      const next = line[j + 1];

      if (!inString && ch === '/' && next === '/') {
        break;
      }

      if (ch === '"' || ch === "'") {
        if (j > 0 && line[j - 1] === '\\') continue;
        if (!inString) {
          inString = ch;
        } else if (inString === ch) {
          inString = null;
        }
        continue;
      }

      if (inString) continue;

      if (opens.has(ch)) {
        stack.push({ ch, line: i + 1 });
      } else if (pairs[ch]) {
        const top = stack.pop();
        if (!top || top.ch !== pairs[ch]) {
          return {
            line: i + 1,
            message: `Unexpected closing '${ch}' with no matching '${pairs[ch]}'`,
          };
        }
      }
    }

    if (inString) {
      return {
        line: i + 1,
        message: 'Unterminated string literal',
      };
    }
  }

  if (stack.length > 0) {
    const unclosed = stack[stack.length - 1];
    return {
      line: unclosed.line,
      message: `Unclosed '${unclosed.ch}' delimiter`,
    };
  }

  return null;
}

export function extractGradleMetadata(appGradleContent: string): {
  applicationId: string;
  versionName: string;
  minSdk: number;
  targetSdk: number;
} {
  const idMatch = appGradleContent.match(/applicationId\s*=\s*"([^"]+)"/);
  const verMatch = appGradleContent.match(/versionName\s*=\s*"([^"]+)"/);
  const minMatch = appGradleContent.match(/minSdk\s*=\s*(\d+)/);
  const tgtMatch = appGradleContent.match(/targetSdk\s*=\s*(\d+)/);

  return {
    applicationId: idMatch?.[1] || 'org.archarm.app',
    versionName: verMatch?.[1] || '1.0.0',
    minSdk: minMatch ? Number(minMatch[1]) : 26,
    targetSdk: tgtMatch ? Number(tgtMatch[1]) : 35,
  };
}

export function parseProjectPreview(files: Record<string, string>): ParsedAppPreview {
  const appGradle = files['app/build.gradle.kts'] || '';
  const stringsXml = files['app/src/main/res/values/strings.xml'] || '';
  const meta = extractGradleMetadata(appGradle);

  const appNameMatch = stringsXml.match(/<string\s+name=["']app_name["'][^>]*>([^<]+)<\/string>/);
  const appName = appNameMatch?.[1]?.trim() || 'Android ARM64 App';

  let greetingText = appName;
  let subtitleText = 'Jetpack Compose · ARM64';
  let buttonText = 'Run Action';
  const composables: string[] = [];
  let accentHex = '#649bd4';
  let darkSurface = true;

  for (const [path, content] of Object.entries(files)) {
    if (!path.endsWith('.kt')) continue;

    const compRegex = /@Composable\s+fun\s+([A-Za-z0-9_]+)/g;
    let cMatch: RegExpExecArray | null;
    while ((cMatch = compRegex.exec(content)) !== null) {
      if (!composables.includes(cMatch[1])) {
        composables.push(cMatch[1]);
      }
    }

    const titleMatch = content.match(/\bval\s+title\s*=\s*"([^"]+)"/);
    if (titleMatch) greetingText = titleMatch[1];

    const subMatch = content.match(/\bval\s+subtitle\s*=\s*"([^"]+)"/);
    if (subMatch) subtitleText = subMatch[1];

    const btnMatch = content.match(/\bval\s+actionLabel\s*=\s*"([^"]+)"/);
    if (btnMatch) buttonText = btnMatch[1];

    const colorMatch = content.match(/Color\(0xFF([0-9A-Fa-f]{6})\)/);
    if (colorMatch && path.includes('Theme')) {
      accentHex = `#${colorMatch[1].toLowerCase()}`;
    }

    if (content.includes('lightColorScheme(')) {
      darkSurface = false;
    }
  }

  return {
    appName,
    applicationId: meta.applicationId,
    greetingText,
    subtitleText,
    buttonText,
    composables,
    accentHex,
    darkSurface,
  };
}

export function compileAndroidProject(
  projectSlug: string,
  files: Record<string, string>,
  variant: BuildVariant = 'debug'
): AndroidBuildResult {
  const diagnostics: CompileDiagnostic[] = [];
  const entries = Object.entries(files);
  const appGradle = files['app/build.gradle.kts'] || '';
  const manifest = files['app/src/main/AndroidManifest.xml'] || '';
  const gradleMeta = extractGradleMetadata(appGradle);

  if (!appGradle) {
    diagnostics.push({
      file: 'app/build.gradle.kts',
      line: 1,
      severity: 'error',
      message: 'Missing module app/build.gradle.kts configuration.',
    });
  } else {
    if (!/compileSdk\s*=/.test(appGradle)) {
      diagnostics.push({
        file: 'app/build.gradle.kts',
        line: 1,
        severity: 'error',
        message: 'compileSdk must be configured inside android { ... }.',
      });
    }
    const gradleDelim = checkDelimiters(appGradle);
    if (gradleDelim) {
      diagnostics.push({
        file: 'app/build.gradle.kts',
        line: gradleDelim.line,
        severity: 'error',
        message: gradleDelim.message,
      });
    }
  }

  if (!manifest || !manifest.includes('<manifest') || !manifest.includes('</manifest>')) {
    diagnostics.push({
      file: 'app/src/main/AndroidManifest.xml',
      line: 1,
      severity: 'error',
      message: 'AndroidManifest.xml is missing a valid <manifest> root element.',
    });
  } else if (!manifest.includes('<application')) {
    diagnostics.push({
      file: 'app/src/main/AndroidManifest.xml',
      line: 4,
      severity: 'error',
      message: 'AndroidManifest.xml must declare an <application> tag.',
    });
  }

  let kotlinFileCount = 0;
  let totalSourceBytes = 0;

  for (const [relPath, content] of entries) {
    totalSourceBytes += content.length;

    if (relPath.endsWith('.kt')) {
      kotlinFileCount++;
      const trimmed = content.trim();
      if (!trimmed.startsWith('package ') && !trimmed.includes('\npackage ')) {
        diagnostics.push({
          file: relPath,
          line: 1,
          severity: 'warning',
          message: 'Kotlin file missing package header declaration.',
        });
      }

      const delimErr = checkDelimiters(content);
      if (delimErr) {
        diagnostics.push({
          file: relPath,
          line: delimErr.line,
          severity: 'error',
          message: delimErr.message,
        });
      }

      if (/\bTODO\b/.test(content)) {
        const todoLine =
          content.split('\n').findIndex(l => /\bTODO\b/.test(l)) + 1 || 1;
        diagnostics.push({
          file: relPath,
          line: todoLine,
          severity: 'warning',
          message: 'TODO marker found in Kotlin source.',
        });
      }
    } else if (relPath.endsWith('.xml')) {
      const openTags = (content.match(/<([a-zA-Z0-9:_-]+)(?=[\s>])/g) || []).length;
      const closeTags = (content.match(/<\/[a-zA-Z0-9:_-]+>/g) || []).length;
      const selfClosing = (content.match(/\/>/g) || []).length;
      if (openTags > closeTags + selfClosing) {
        diagnostics.push({
          file: relPath,
          line: 1,
          severity: 'error',
          message: 'Unclosed XML tag detected in resource/manifest file.',
        });
      }
    }
  }

  if (kotlinFileCount === 0) {
    diagnostics.push({
      file: 'app/src/main/java',
      line: 1,
      severity: 'error',
      message: 'No Kotlin (.kt) source files found in module :app.',
    });
  }

  const hasErrors = diagnostics.some(d => d.severity === 'error');
  const capVariant = variant === 'debug' ? 'Debug' : 'Release';

  const tasks: AndroidBuildResult['tasks'] = [
    { name: ':app:preBuild', status: 'UP-TO-DATE', ms: 18 },
    { name: `:app:pre${capVariant}Build`, status: 'EXECUTED', ms: 42 },
    { name: `:app:process${capVariant}Resources`, status: hasErrors && !manifest.includes('<manifest') ? 'FAILED' : 'EXECUTED', ms: 114 },
    {
      name: `:app:compile${capVariant}Kotlin`,
      status: hasErrors ? 'FAILED' : 'EXECUTED',
      ms: 285 + kotlinFileCount * 45,
    },
  ];

  if (!hasErrors) {
    tasks.push({ name: `:app:dexBuilder${capVariant}`, status: 'EXECUTED', ms: 164 });
    tasks.push({ name: `:app:package${capVariant}`, status: 'EXECUTED', ms: 128 });
    tasks.push({ name: `:app:assemble${capVariant}`, status: 'EXECUTED', ms: 24 });
  }

  const durationMs = tasks.reduce((sum, t) => sum + t.ms, 0);
  const apkSizeKb = hasErrors
    ? undefined
    : Math.max(1840, Math.round(2400 + totalSourceBytes / 18 + (variant === 'debug' ? 680 : 0)));
  const outputApkPath = hasErrors
    ? undefined
    : `${ANDROID_PROJECTS_ROOT}/${projectSlug}/app/build/outputs/apk/${variant}/app-arm64-v8a-${variant}.apk`;

  if (!hasErrors) {
    diagnostics.push({
      file: outputApkPath!,
      line: 1,
      severity: 'info',
      message: `Built ${variant} ARM64 APK (${apkSizeKb} KB) via Gradle 8.11 + Kotlinc 2.0.21.`,
    });
  }

  return {
    success: !hasErrors,
    variant,
    durationMs,
    tasks,
    diagnostics,
    outputApkPath,
    apkSizeKb,
    applicationId: gradleMeta.applicationId,
    versionName: gradleMeta.versionName,
    abi: 'arm64-v8a',
  };
}

export function runAndroidUnitTests(files: Record<string, string>): AndroidTestCaseResult[] {
  const results: AndroidTestCaseResult[] = [];

  for (const [relPath, content] of Object.entries(files)) {
    if (!relPath.includes('/test/') || !relPath.endsWith('.kt')) continue;
    const suiteName = relPath.split('/').pop()?.replace('.kt', '') || 'UnitTest';
    const delim = checkDelimiters(content);
    const matches = content.matchAll(/@Test\s+fun\s+([A-Za-z0-9_]+)\s*\(/g);

    for (const match of matches) {
      const testName = match[1];
      if (delim) {
        results.push({
          suite: suiteName,
          name: testName,
          passed: false,
          durationMs: 12,
          message: `Compile error on line ${delim.line}: ${delim.message}`,
        });
      } else if (content.includes('assertFalse(true)') || content.includes('fail(')) {
        results.push({
          suite: suiteName,
          name: testName,
          passed: false,
          durationMs: 19,
          message: 'Assertion failed in test body.',
        });
      } else {
        results.push({
          suite: suiteName,
          name: testName,
          passed: true,
          durationMs: 14 + (testName.length % 18),
        });
      }
    }
  }

  if (results.length === 0) {
    results.push({
      suite: 'NoTestsFound',
      name: 'discoverUnitTests',
      passed: false,
      durationMs: 4,
      message: 'No @Test functions found under app/src/test/java.',
    });
  }

  return results;
}

export type SyntaxTokenKind =
  | 'keyword'
  | 'annotation'
  | 'type'
  | 'string'
  | 'comment'
  | 'number'
  | 'plain';

export interface SyntaxToken {
  text: string;
  kind: SyntaxTokenKind;
}

const KOTLIN_KEYWORDS = new Set([
  'package',
  'import',
  'class',
  'data',
  'fun',
  'val',
  'var',
  'override',
  'private',
  'public',
  'return',
  'if',
  'else',
  'for',
  'when',
  'true',
  'false',
  'null',
  'by',
  'remember',
  'plugins',
  'android',
  'defaultConfig',
  'buildTypes',
  'buildFeatures',
  'dependencies',
  'implementation',
  'testImplementation',
  'id',
  'version',
  'apply',
  'include',
]);

export function tokenizeCodeLine(line: string, filePath: string): SyntaxToken[] {
  if (!line) return [{ text: ' ', kind: 'plain' }];

  const trimmed = line.trimStart();
  if (trimmed.startsWith('//') || trimmed.startsWith('<!--')) {
    return [{ text: line, kind: 'comment' }];
  }

  const tokens: SyntaxToken[] = [];
  const regex = /(@[A-Za-z_][A-Za-z0-9_]*|"[^"]*"|'[^']*'|<\/?[A-Za-z0-9:._-]+|\b\d+(?:\.\d+)?f?\b|\b[A-Za-z_][A-Za-z0-9_]*\b|\/\/.*$)/g;
  let lastIdx = 0;
  let m: RegExpExecArray | null;

  while ((m = regex.exec(line)) !== null) {
    if (m.index > lastIdx) {
      tokens.push({ text: line.slice(lastIdx, m.index), kind: 'plain' });
    }
    const word = m[0];
    let kind: SyntaxTokenKind = 'plain';
    if (word.startsWith('//')) {
      kind = 'comment';
    } else if (word.startsWith('@')) {
      kind = 'annotation';
    } else if (word.startsWith('"') || word.startsWith("'")) {
      kind = 'string';
    } else if (word.startsWith('<') && filePath.endsWith('.xml')) {
      kind = 'keyword';
    } else if (/^\d/.test(word)) {
      kind = 'number';
    } else if (KOTLIN_KEYWORDS.has(word)) {
      kind = 'keyword';
    } else if (/^[A-Z][A-Za-z0-9_]*$/.test(word)) {
      kind = 'type';
    }

    tokens.push({ text: word, kind });
    lastIdx = regex.lastIndex;
  }

  if (lastIdx < line.length) {
    tokens.push({ text: line.slice(lastIdx), kind: 'plain' });
  }

  return tokens;
}
