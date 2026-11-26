'use strict';

const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');

const launcher = path.join(__dirname, '..', 'bin', 'viewportal-mcp.js');
const { findServer, notFoundMessage, RELATIVE_QC } = require(launcher);

function tempDir() {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'viewportal-mcp-test-'));
}

function fakeServer(dir, body) {
  const file = path.join(dir, 'viewportal-qc');
  fs.writeFileSync(file, `#!/bin/sh\n${body}\n`, { mode: 0o755 });
  return file;
}

function fakeApp(root) {
  const app = path.join(root, 'ViewPortal.app');
  const qcDir = path.join(app, path.dirname(RELATIVE_QC));
  fs.mkdirSync(qcDir, { recursive: true });
  fakeServer(qcDir, 'exit 0');
  return app;
}

// Only the test's own home folder counts as a standard location, so a real
// /Applications/ViewPortal.app on the test Mac cannot make a test pass.
const homeOnly = (home) => [path.join(home, 'Applications', 'ViewPortal.app')];
const none = () => [];

test('VIEWPORTAL_QC wins when it points at an executable', () => {
  const dir = tempDir();
  const file = fakeServer(dir, 'exit 0');
  assert.equal(findServer({ VIEWPORTAL_QC: file }, dir, none, homeOnly), file);
});

test('a bad VIEWPORTAL_QC is not silently replaced by another copy', () => {
  const dir = tempDir();
  fs.mkdirSync(path.join(dir, 'Applications'));
  fakeApp(path.join(dir, 'Applications'));
  assert.equal(findServer({ VIEWPORTAL_QC: path.join(dir, 'missing') }, dir, none, homeOnly), null);
});

test('finds the app in ~/Applications', () => {
  const home = tempDir();
  fs.mkdirSync(path.join(home, 'Applications'));
  const app = fakeApp(path.join(home, 'Applications'));
  assert.equal(findServer({}, home, none, homeOnly), path.join(app, RELATIVE_QC));
});

test('falls back to the Spotlight result', () => {
  const home = tempDir();
  const app = fakeApp(tempDir());
  assert.equal(findServer({}, home, () => [app], homeOnly), path.join(app, RELATIVE_QC));
});

test('skips Spotlight results in DerivedData, Xcode archives, the Bin and mounted volumes', () => {
  const home = tempDir();
  const root = tempDir();
  const skipped = [
    'DerivedData',
    '.Trash',
    path.join('Library', 'Developer', 'Xcode', 'Archives', 'x.xcarchive', 'Products', 'Applications'),
  ].map((name) => {
    const dir = path.join(root, name, 'x');
    fs.mkdirSync(dir, { recursive: true });
    return fakeApp(dir);
  });
  const good = fakeApp(path.join(root));
  assert.equal(findServer({}, home, () => [...skipped, '/Volumes/ViewPortal/ViewPortal.app'], homeOnly), null);
  assert.equal(findServer({}, home, () => [...skipped, good], homeOnly), path.join(good, RELATIVE_QC));
});

test('passes "mcp" and extra arguments, keeps stdout for the protocol, forwards the exit code', () => {
  const dir = tempDir();
  const file = fakeServer(dir, 'printf "%s " "$@"; exit 7');
  const run = spawnSync(process.execPath, [launcher, '--flag', 'value'], {
    env: { ...process.env, VIEWPORTAL_QC: file },
    encoding: 'utf8',
  });
  assert.equal(run.status, 7);
  assert.equal(run.stdout, 'mcp --flag value ');
  assert.equal(run.stderr, '');
});

test('stdin reaches the server unchanged', () => {
  const dir = tempDir();
  const file = fakeServer(dir, 'cat');
  const message = '{"jsonrpc":"2.0","id":1,"method":"ping"}\n';
  const run = spawnSync(process.execPath, [launcher], {
    env: { ...process.env, VIEWPORTAL_QC: file },
    input: message,
    encoding: 'utf8',
  });
  assert.equal(run.status, 0);
  assert.equal(run.stdout, message);
});

test('a bad VIEWPORTAL_QC: nothing on stdout, a message naming the variable, exit 1', () => {
  const dir = tempDir();
  const run = spawnSync(process.execPath, [launcher], {
    env: { ...process.env, VIEWPORTAL_QC: path.join(dir, 'missing') },
    encoding: 'utf8',
  });
  assert.equal(run.status, 1);
  assert.equal(run.stdout, '');
  assert.match(run.stderr, /VIEWPORTAL_QC is set to/);
  assert.match(run.stderr, /Setup guide/);
});

test('app not installed: the message offers the download', () => {
  const text = notFoundMessage({});
  assert.match(text, /viewport\.al\/download\/mac/);
  assert.match(text, /Setup guide/);
});
