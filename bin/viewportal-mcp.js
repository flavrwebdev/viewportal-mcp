#!/usr/bin/env node
'use strict';

// viewportal-mcp: starts the MCP server that ships inside ViewPortal for Mac.
// It adds no behaviour of its own: it finds the installed app and runs its bundled
// `viewportal-qc mcp` command over stdio. Anything written to stdout belongs to the
// MCP protocol, so every message from this launcher goes to stderr.

const { spawn, spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const BUNDLE_ID = 'com.flavrwebdev.viewportal.mac';
const RELATIVE_QC = path.join('Contents', 'Resources', 'qc', 'viewportal-qc');
const DOWNLOAD_URL = 'https://viewport.al/download/mac?utm_source=npm';
const DOCS_URL = 'https://viewport.al/mcp';
// Spotlight also indexes build products, the Bin and mounted disk images: never run those.
const SKIP_PARTS = ['/DerivedData/', '/.Trash/', '/Volumes/', '.xcarchive/', '/Library/Developer/'];

function isExecutableFile(file) {
  try {
    if (!fs.statSync(file).isFile()) return false;
    fs.accessSync(file, fs.constants.X_OK);
    return true;
  } catch {
    return false;
  }
}

function spotlightApps() {
  const found = spawnSync('/usr/bin/mdfind', [`kMDItemCFBundleIdentifier == "${BUNDLE_ID}"`], {
    encoding: 'utf8',
    timeout: 5000,
  });
  if (found.status !== 0 || !found.stdout) return [];
  return found.stdout.split('\n').filter((line) => line.endsWith('.app'));
}

function standardApps(home) {
  return ['/Applications/ViewPortal.app', path.join(home, 'Applications', 'ViewPortal.app')];
}

/** Path of the app's bundled server command, or null when ViewPortal is not installed. */
function findServer(env = process.env, home = os.homedir(), search = spotlightApps, standard = standardApps) {
  if (env.VIEWPORTAL_QC) return isExecutableFile(env.VIEWPORTAL_QC) ? env.VIEWPORTAL_QC : null;
  for (const app of standard(home)) {
    const candidate = path.join(app, RELATIVE_QC);
    if (isExecutableFile(candidate)) return candidate;
  }
  for (const app of search()) {
    if (SKIP_PARTS.some((part) => (app + '/').includes(part))) continue;
    const candidate = path.join(app, RELATIVE_QC);
    if (isExecutableFile(candidate)) return candidate;
  }
  return null;
}

function notFoundMessage(env = process.env) {
  if (env.VIEWPORTAL_QC) {
    return (
      `VIEWPORTAL_QC is set to ${env.VIEWPORTAL_QC}, which is not an executable file.\n` +
      'Point it at Contents/Resources/qc/viewportal-qc inside ViewPortal.app, or unset it to search the usual places.\n' +
      `Setup guide: ${DOCS_URL}\n`
    );
  }
  return (
    'ViewPortal for Mac was not found in /Applications, ~/Applications or Spotlight.\n' +
    `Download it (7-day free trial): ${DOWNLOAD_URL}\n` +
    `Then open it once and turn on Settings > Agent access. Setup guide: ${DOCS_URL}\n` +
    'Installed somewhere else? Set VIEWPORTAL_QC to the full path of Contents/Resources/qc/viewportal-qc.\n'
  );
}

function main() {
  if (process.platform !== 'darwin') {
    process.stderr.write(
      `viewportal-mcp starts the MCP server inside ViewPortal for Mac (macOS 15 or later).\nSetup guide: ${DOCS_URL}\n`
    );
    process.exit(1);
  }
  const server = findServer();
  if (!server) {
    process.stderr.write(notFoundMessage());
    process.exit(1);
  }
  const child = spawn(server, ['mcp', ...process.argv.slice(2)], { stdio: 'inherit' });
  for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP']) {
    process.on(signal, () => {
      if (!child.killed) child.kill(signal);
    });
  }
  child.on('error', (error) => {
    process.stderr.write(`viewportal-mcp could not start ${server}: ${error.message}\n`);
    process.exit(1);
  });
  child.on('exit', (code, signal) => {
    if (signal) {
      // End the same way the server did. Drop our own handler first, or it would swallow the signal.
      process.removeAllListeners(signal);
      process.kill(process.pid, signal);
      return;
    }
    process.exit(code === null ? 1 : code);
  });
}

if (require.main === module) main();

module.exports = { findServer, isExecutableFile, notFoundMessage, RELATIVE_QC, BUNDLE_ID };
