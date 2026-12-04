#!/usr/bin/env node
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync
} from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');

function walkFiles(dir, exts = null, out = []) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === '.git' || entry.name === 'node_modules' || entry.name === '.DS_Store') continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkFiles(full, exts, out);
    } else if (entry.isFile()) {
      if (!exts || exts.has(path.extname(entry.name).toLowerCase())) {
        out.push(full);
      }
    }
  }
  return out;
}

function sha256File(filePath) {
  return createHash('sha256').update(readFileSync(filePath)).digest('hex');
}

async function runSuite(name, fn) {
  process.stdout.write(`  [RUN ] ${name} ... `);
  const started = Date.now();
  await fn();
  console.log(`PASS (${Date.now() - started}ms)`);
}

async function main() {
  const tmpBase = mkdtempSync(path.join(os.tmpdir(), 'pixel-parking-test-'));
  process.env.PIXEL_PARKING_STATE_FILE = path.join(tmpBase, 'state.json');
  process.env.PIXEL_PARKING_VAULT_DIR = path.join(tmpBase, 'vault');

  try {
    console.log('\n=== Pixel Parking Comprehensive Verification Suite ===\n');

    // 1. Syntax check all .js and .mjs files
    await runSuite('1. Syntax check all .js/.mjs files (node --check)', async () => {
      const jsFiles = walkFiles(REPO_ROOT, new Set(['.js', '.mjs']));
      assert.ok(jsFiles.length >= 15, `Expected >= 15 JS/MJS files, found ${jsFiles.length}`);
      for (const file of jsFiles) {
        const res = spawnSync(process.execPath, ['--check', file], { encoding: 'utf8' });
        assert.equal(res.status, 0, `Syntax check failed for ${file}:\n${res.stderr}`);
      }
    });

    // 2. Secret Vault unit tests (all 8 patterns, dynamically constructed)
    await runSuite('2. Local Secret Vault (8 classes + idempotency + binary skip)', async () => {
      const { quarantineText, quarantineFile, getVaultLogFile } = await import('../src/vault.mjs');
      const fakeSecrets = [
        '-----BEGIN ' + 'RSA PRIVATE KEY-----\nMIIEowIBAAKCAQEA1234567890abcdef\n-----END RSA PRIVATE KEY-----',
        'sk-' + 'proj-TestDummyKey1234567890ABCDEFGH',
        'AIza' + 'SyDummyTestKey1234567890abcdefghijk',
        'ghp' + '_DummyTestToken1234567890abcdefghij',
        'AKIA' + 'IOSFODNN7EXAMPLE',
        'xox' + 'b-123456789012-1234567890123-dummyTokenXYZ',
        'Bearer ' + 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9_dummyToken',
        'recovery_codes: "abcde-12345-fghij"'
      ];
      const text = fakeSecrets.join('\n');
      const res1 = quarantineText(text, { cwd: '/tmp/fake-proj', source: 'notes.txt', dryRun: false });
      assert.equal(res1.vaultCount, 8, `Expected 8 secret matches, got ${res1.vaultCount}`);
      assert.ok(res1.redactedText.includes('[已转存安全保险箱 · VAULT-'));

      // Idempotency: scanning redacted output yields 0 new hits
      const res2 = quarantineText(res1.redactedText, { cwd: '/tmp/fake-proj', source: 'notes.txt', dryRun: false });
      assert.equal(res2.vaultCount, 0, 'Redacted text must yield 0 hits on re-scan');

      // Vault JSONL file exists and has 0600 permissions on POSIX
      const logFile = getVaultLogFile();
      const st = statSync(logFile);
      assert.ok(st.isFile());
      if (process.platform !== 'win32') {
        assert.equal(st.mode & 0o777, 0o600, 'Vault JSONL must enforce 0600 permissions');
      }

      // Binary buffer check (null bytes skipped)
      const binFile = path.join(tmpBase, 'sample.dat');
      writeFileSync(binFile, Buffer.from([0x00, 0x01, 0x02, 0x73, 0x6b, 0x2d]));
      const binRes = quarantineFile(binFile, { dryRun: false });
      assert.equal(binRes.scanned, false);
      assert.equal(binRes.vaultCount, 0);
    });

    // 3. Scaffold & Universal Adapter tests
    await runSuite('3. Scaffold, INBOX_SYSTEM_FILES, movePathSafe, archive quarantine', async () => {
      const { ParkingEngine } = await import('../src/parking-engine.mjs');
      const projDir = path.join(tmpBase, 'universal-proj');
      mkdirSync(projDir, { recursive: true });

      const engine = new ParkingEngine({ mode: 'universal', cwd: projDir });
      const initRes = engine.initScaffold(projDir);
      assert.equal(initRes.ok, true);
      assert.ok(statSync(path.join(projDir, '_inbox')).isDirectory());
      assert.ok(statSync(path.join(projDir, 'docs', 'contracts')).isDirectory());
      assert.ok(statSync(path.join(projDir, 'assets')).isDirectory());
      assert.ok(statSync(path.join(projDir, 'archive')).isDirectory());
      assert.ok(statSync(path.join(projDir, '_INDEX.md')).isFile());
      assert.ok(statSync(path.join(projDir, 'AGENTS.md')).isFile());

      // Add system files (must be ignored) + 1 real file with secret + 1 archived chat md
      writeFileSync(path.join(projDir, '_inbox', 'tidy-log.md'), '- old log\n');
      writeFileSync(path.join(projDir, '_inbox', 'curation-draft.json'), '{"c1":{"summary":"ok"}}\n');
      const dummyKey = 'ghp' + '_TestTokenAbcdef1234567890123456';
      writeFileSync(path.join(projDir, '_inbox', 'scratch.txt'), `token=${dummyKey}\n`);
      mkdirSync(path.join(projDir, '对话记录'), { recursive: true });
      writeFileSync(path.join(projDir, '对话记录', 'c1.md'), '# First Universal Chat\n\n## User\nhi\n\n## AI\nhello\n');

      const state1 = engine.getState(projDir);
      assert.equal(state1.inboxCount, 1, 'System files in _inbox must be excluded');
      assert.equal(state1.pendingArchivedCount, 1);
      assert.equal(state1.archivedChats[0].curatedNote, 'ok');

      // Move scratch.txt into archive/ -> auto-quarantine secret & update _INDEX.md
      const mvRes = engine.moveInboxFile(projDir, 'scratch.txt', 'archive');
      assert.equal(mvRes.ok, true);
      assert.equal(mvRes.vaultCount, 1);
      const archivedText = readFileSync(path.join(projDir, 'archive', 'scratch.txt'), 'utf8');
      assert.ok(!archivedText.includes(dummyKey), 'Secret must be redacted when moved to archive');
      assert.ok(readFileSync(path.join(projDir, '_INDEX.md'), 'utf8').includes('archive/scratch.txt'));

      // Dismiss chat c1 -> prunes curation-draft.json
      const disRes = engine.dismissChats(projDir, { chatIds: ['c1'] });
      assert.equal(disRes.count, 1);
      assert.equal(statSync(path.join(projDir, '_inbox', 'curation-draft.json'), { throwIfNoEntry: false }), undefined);
      const state2 = engine.getState(projDir);
      assert.equal(state2.total, 0);
      assert.equal(state2.heat, 'calm');
    });

    // 4. Antigravity Desktop Read-Only SQLite Mock DB Test (byte-for-byte immutability!)
    await runSuite('4. Antigravity Desktop Read-Only Adapter (0-byte mutation + BigInt safe)', async () => {
      const agyProj = path.join(tmpBase, 'agy-proj');
      mkdirSync(agyProj, { recursive: true });
      const dbPath = path.join(tmpBase, 'conversation_summaries.db');
      const db = new DatabaseSync(dbPath);
      db.exec(`
        CREATE TABLE conversation_summaries (
          conversation_id TEXT PRIMARY KEY,
          title TEXT NOT NULL DEFAULT "",
          preview TEXT NOT NULL DEFAULT "",
          step_count INTEGER NOT NULL DEFAULT 0,
          last_modified_time DATETIME NOT NULL,
          workspace_uris TEXT NOT NULL,
          status TEXT NOT NULL DEFAULT "",
          nesting_depth INTEGER NOT NULL DEFAULT 0,
          parent_conversation_id TEXT NOT NULL DEFAULT ""
        );
        CREATE TABLE conversations_fts (
          conversation_id TEXT,
          last_modified_time INTEGER,
          step_count INTEGER,
          archived INTEGER
        );
      `);
      const wsUri = JSON.stringify([pathToFileURL(agyProj).href]);
      db.prepare('INSERT INTO conversation_summaries VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)').run(
        'agy-chat-1', 'Refactor Cache Engine', 'preview', 90, '2026-12-01 10:00:00.123456+00:00', wsUri, 'CASCADE_RUN_STATUS_IDLE', 0, ''
      );
      // Subagent row (nesting_depth=1) must be excluded!
      db.prepare('INSERT INTO conversation_summaries VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)').run(
        'agy-sub-1', 'Subagent Worker', 'preview', 20, '2026-12-01 10:05:00+00:00', wsUri, 'CASCADE_RUN_STATUS_IDLE', 1, 'agy-chat-1'
      );
      // Insert huge nanosecond timestamp in FTS to ensure zero ERR_OUT_OF_RANGE
      db.prepare('INSERT INTO conversations_fts VALUES (?, ?, ?, ?)').run('agy-chat-1', 1796106997612768000n, 90, 1);
      db.prepare('INSERT INTO conversations_fts VALUES (?, ?, ?, ?)').run('agy-sub-1', 1796106997612768000n, 20, 1);
      db.close();

      const hashBefore = sha256File(dbPath);
      const { ParkingEngine } = await import('../src/parking-engine.mjs');
      const engine = new ParkingEngine({ mode: 'antigravity-desktop', dbPath, cwd: agyProj });

      const wsList = engine.listWorkspaces();
      assert.equal(wsList.length, 1);
      const st = engine.getState(agyProj);
      assert.equal(st.pendingArchivedCount, 1);
      assert.equal(st.archivedChats[0].id, 'agy-chat-1');
      assert.equal(st.archivedChats[0].vehicle, 'mining');

      // Dismiss via independent state.json cursor
      engine.dismissChats(agyProj, { chatIds: ['agy-chat-1'] });
      const stAfter = engine.getState(agyProj);
      assert.equal(stAfter.pendingArchivedCount, 0);

      const hashAfter = sha256File(dbPath);
      assert.equal(hashBefore, hashAfter, 'Official Antigravity DB MUST remain byte-for-byte untouched!');
    });

    // 5. Demo Mode HTTP Server E2E Test
    await runSuite('5. Demo Mode HTTP Server E2E (/api/parking/* + HTML)', async () => {
      const { ParkingEngine } = await import('../src/parking-engine.mjs');
      const { createParkingServer } = await import('../src/server.mjs');
      const engine = new ParkingEngine({ demo: true });
      const srv = createParkingServer(engine, { host: '127.0.0.1', port: 0 });
      const info = await srv.start();
      try {
        const htmlRes = await fetch(`${info.url}/`);
        assert.equal(htmlRes.status, 200);
        assert.ok((await htmlRes.text()).includes('Pixel Parking'));
        const appJsRes = await fetch(`${info.url}/app.js`);
        assert.equal(appJsRes.status, 200);
        assert.ok((await appJsRes.text()).includes('PIXEL PARKING'));

        const meta = await (await fetch(`${info.url}/api/meta`)).json();
        assert.equal(meta.demo, true);

        const ws = await (await fetch(`${info.url}/api/workspaces`)).json();
        assert.ok(ws.workspaces.length >= 2);
        const cwd = ws.workspaces[0].path;

        const st = await (await fetch(`${info.url}/api/parking/state?cwd=${encodeURIComponent(cwd)}`)).json();
        assert.equal(st.managed, true);
        assert.equal(st.heat, 'overheat');

        const mv = await (await fetch(`${info.url}/api/parking/file-bucket`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ cwd, name: st.inboxItems[0].name, bucket: 'docs' })
        })).json();
        assert.equal(mv.ok, true);

        const exp = await (await fetch(`${info.url}/api/parking/export?cwd=${encodeURIComponent(cwd)}`)).json();
        assert.ok(exp.markdown.includes('停车场状态报告'));

        const scan = await (await fetch(`${info.url}/api/parking/vault-scan`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ cwd, dryRun: true })
        })).json();
        assert.ok(scan.totalHits >= 1);

        const dis = await (await fetch(`${info.url}/api/parking/dismiss-chats`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ cwd, all: true })
        })).json();
        assert.ok(dis.count >= 1);

        const rst = await (await fetch(`${info.url}/api/demo/reset`, { method: 'POST', body: '{}' })).json();
        assert.equal(rst.ok, true);
      } finally {
        await srv.close();
      }
    });

    // 6. MCP Stdio Handshake & 5 Tool Calls Test
    await runSuite('6. MCP Stdio Server Handshake & 5 Tools End-to-End', async () => {
      const mcpProj = path.join(tmpBase, 'mcp-proj');
      mkdirSync(mcpProj, { recursive: true });
      const child = spawn(process.execPath, [path.join(REPO_ROOT, 'mcp', 'parking-mcp.mjs')], {
        env: {
          ...process.env,
          PIXEL_PARKING_MODE: 'universal',
          PIXEL_PARKING_CWD: mcpProj,
          PIXEL_PARKING_STATE_FILE: process.env.PIXEL_PARKING_STATE_FILE,
          PIXEL_PARKING_VAULT_DIR: process.env.PIXEL_PARKING_VAULT_DIR
        },
        stdio: ['pipe', 'pipe', 'pipe']
      });

      const responses = new Map();
      let buf = '';
      child.stdout.on('data', (chunk) => {
        buf += chunk.toString('utf8');
        const lines = buf.split('\n');
        buf = lines.pop() || '';
        for (const line of lines) {
          if (!line.trim()) continue;
          const msg = JSON.parse(line);
          if (msg.id !== undefined) responses.set(msg.id, msg);
        }
      });

      const rpc = (id, method, params = {}) => new Promise((resolve, reject) => {
        const timer = setTimeout(() => reject(new Error(`MCP timeout for ${method}`)), 5000);
        const poll = setInterval(() => {
          if (responses.has(id)) {
            clearInterval(poll);
            clearTimeout(timer);
            resolve(responses.get(id));
          }
        }, 15);
        child.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n');
      });

      try {
        const initRes = await rpc(1, 'initialize', { protocolVersion: '2024-11-05' });
        assert.equal(initRes.result.serverInfo.name, 'pixel-parking');
        child.stdin.write(JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' }) + '\n');

        const toolsRes = await rpc(2, 'tools/list');
        const names = toolsRes.result.tools.map(t => t.name);
        for (const reqName of ['parking_status', 'parking_list_pending', 'parking_write_draft', 'parking_move_inbox_file', 'parking_mark_curated']) {
          assert.ok(names.includes(reqName), `Missing MCP tool ${reqName}`);
        }

        const s1 = await rpc(3, 'tools/call', { name: 'parking_status', arguments: { cwd: mcpProj, initScaffold: true } });
        assert.ok(JSON.parse(s1.result.content[0].text).managed);

        writeFileSync(path.join(mcpProj, '_inbox', 'guide.md'), '# Guide\n');
        mkdirSync(path.join(mcpProj, 'chats'), { recursive: true });
        writeFileSync(path.join(mcpProj, 'chats', 'c-mcp.md'), '# MCP Chat\n\n## User\ntest\n');

        const l1 = await rpc(4, 'tools/call', { name: 'parking_list_pending', arguments: { cwd: mcpProj } });
        assert.equal(JSON.parse(l1.result.content[0].text).total, 2);

        const d1 = await rpc(5, 'tools/call', {
          name: 'parking_write_draft',
          arguments: { cwd: mcpProj, entries: { 'c-mcp': { summary: 'MCP tested', target: 'AGENTS.md', status: '新增' } } }
        });
        assert.equal(JSON.parse(d1.result.content[0].text).count, 1);

        const m1 = await rpc(6, 'tools/call', {
          name: 'parking_move_inbox_file',
          arguments: { cwd: mcpProj, name: 'guide.md', bucket: 'docs' }
        });
        assert.equal(JSON.parse(m1.result.content[0].text).to, 'docs/guide.md');

        const c1 = await rpc(7, 'tools/call', {
          name: 'parking_mark_curated',
          arguments: { cwd: mcpProj, chatIds: ['c-mcp'] }
        });
        assert.equal(JSON.parse(c1.result.content[0].text).count, 1);
      } finally {
        child.kill();
      }
    });

    // 7. Plugin Installer test (isolated temp target!)
    await runSuite('7. Official Antigravity Plugin Installer (--target <tmpdir>)', async () => {
      const targetDir = path.join(tmpBase, 'installed-plugin');
      const res = spawnSync(
        process.execPath,
        [path.join(REPO_ROOT, 'scripts', 'install-plugin.mjs'), '--target', targetDir],
        { encoding: 'utf8' }
      );
      assert.equal(res.status, 0, res.stderr);
      assert.ok(statSync(path.join(targetDir, 'plugin.json')).isFile());
      assert.ok(statSync(path.join(targetDir, 'rules', 'AGENTS.md')).isFile());
      assert.ok(statSync(path.join(targetDir, 'skills', 'parking-lot', 'SKILL.md')).isFile());
      const mcpCfg = JSON.parse(readFileSync(path.join(targetDir, 'mcp_config.json'), 'utf8'));
      assert.ok(statSync(mcpCfg.mcpServers['pixel-parking'].args[0]).isFile());
    });

    // 8. Full-Repo Security, Zero-HTML-Sink & Privacy Scan
    await runSuite('8. Full-Repo Privacy, Zero-HTML-Sink & Visual Assets Audit', async () => {
      const forbiddenStrings = [
        'a1-' + '6',
        '00系统' + '核心',
        '我的' + '人生',
        'Cmd' + '+R',
        '大白' + '话',
        '抄' + '袭',
        '照' + '搬'
      ];
      const forbiddenSinks = [
        'inner' + 'HTML',
        'outer' + 'HTML',
        'insertAdjacent' + 'HTML',
        'document.' + 'write'
      ];

      const textExts = new Set(['.js', '.mjs', '.html', '.css', '.md', '.json', '.sh', '.txt']);
      const allTextFiles = walkFiles(REPO_ROOT, textExts);
      for (const file of allTextFiles) {
        const rel = path.relative(REPO_ROOT, file);
        const content = readFileSync(file, 'utf8');
        for (const term of forbiddenStrings) {
          assert.equal(content.includes(term), false, `Forbidden term found in ${rel}`);
        }
        const ext = path.extname(file).toLowerCase();
        if (ext === '.js' || ext === '.mjs') {
          for (const sink of forbiddenSinks) {
            assert.equal(content.includes(sink), false, `Forbidden DOM sink ${sink} found in ${rel}`);
          }
        }
      }

      const requiredImages = [
        'hero-banner.png',
        'diorama-panoramic.png',
        'fleet-5-tiers.png',
        'action-release-vs-recycle.png',
        'security-vault-pixel.png',
        'cross-platform-pixel.png'
      ];
      for (const img of requiredImages) {
        const st = statSync(path.join(REPO_ROOT, 'docs', 'assets', img), { throwIfNoEntry: false });
        assert.ok(st && st.isFile() && st.size > 10_000, `Missing or too small asset: docs/assets/${img}`);
      }
    });

    console.log('\nALL 8 SUITES PASSED!\n');
  } finally {
    rmSync(tmpBase, { recursive: true, force: true });
  }
}

main().catch((err) => {
  console.error('\nTEST FAILED:', err);
  process.exit(1);
});
