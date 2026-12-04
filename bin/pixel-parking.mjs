#!/usr/bin/env node
import { spawn, spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { VERSION } from '../src/constants.mjs';
import { ParkingEngine } from '../src/parking-engine.mjs';
import { createParkingServer } from '../src/server.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');

function printHelp() {
  console.log(`
  ____  _____  _______ _       ____   _    ____  _  _____ _   _  ____
 |  _ \\|_ _\\ \\/ / ____| |     |  _ \\ / \\  |  _ \\| |/ /_ _| \\ | |/ ___|
 | |_) || | \\  /|  _| | |     | |_) / _ \\ | |_) | ' / | ||  \\| | |  _
 |  __/ | | /  \\| |___| |___  |  __/ ___ \\|  _ <| . \\ | || |\\  | |_| |
 |_|   |___/_/\\_\\_____|_____| |_| /_/   \\_\\_| \\_\\_|\\_\\___|_| \\_|\\____|  v${VERSION}

Zero-dependency 16-bit Pixel-Art AI Conversation & Inbox Triage Parking Lot

Usage:
  pixel-parking [options]

Options:
  --demo                 Launch interactive sandbox with built-in sample lot (no disk edits)
  --mode <mode>          Adapter mode: auto | antigravity-desktop | dsh | universal (default: auto)
  --cwd <path>           Default project workspace directory
  --port <number>        HTTP server port (default: 4390; use 0 for random free port)
  --host <ip>            Bind host (default: 127.0.0.1)
  --no-open              Do not auto-open browser window
  --init <path>          Initialize project scaffold (_inbox, docs/contracts, assets, archive, _INDEX.md) and exit
  --vault-scan <path>    Scan project _inbox/ for 8 secret classes (dry-run by default; add --apply to quarantine)
  --apply                Apply redaction & vault storage when running --vault-scan
  --install-plugin       Install official Antigravity plugin bundle (pass extra args like --workspace <dir>)
  -v, --version          Print version
  -h, --help             Show this help message
`);
}

function parseArgs(argv) {
  const args = {
    demo: false,
    mode: 'auto',
    cwd: process.cwd(),
    port: 4390,
    host: '127.0.0.1',
    open: true,
    init: '',
    vaultScan: '',
    apply: false,
    installPlugin: false,
    help: false,
    version: false,
    passthrough: []
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--demo') args.demo = true;
    else if (a === '--mode' && argv[i + 1]) args.mode = argv[++i];
    else if (a === '--cwd' && argv[i + 1]) args.cwd = argv[++i];
    else if (a === '--port' && argv[i + 1]) args.port = Number(argv[++i]);
    else if (a === '--host' && argv[i + 1]) args.host = argv[++i];
    else if (a === '--no-open') args.open = false;
    else if (a === '--init' && argv[i + 1]) args.init = argv[++i];
    else if (a === '--vault-scan' && argv[i + 1]) args.vaultScan = argv[++i];
    else if (a === '--apply') args.apply = true;
    else if (a === '--install-plugin') args.installPlugin = true;
    else if (a === '-h' || a === '--help') args.help = true;
    else if (a === '-v' || a === '--version') args.version = true;
    else args.passthrough.push(a);
  }
  return args;
}

function openBrowser(url) {
  try {
    if (process.platform === 'darwin') {
      spawn('open', [url], { detached: true, stdio: 'ignore' }).unref();
    } else if (process.platform === 'win32') {
      spawn('cmd', ['/c', 'start', '', url], { detached: true, stdio: 'ignore' }).unref();
    } else {
      spawn('xdg-open', [url], { detached: true, stdio: 'ignore' }).unref();
    }
  } catch {}
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) {
    printHelp();
    return;
  }
  if (args.version) {
    console.log(VERSION);
    return;
  }

  if (args.installPlugin) {
    const script = path.join(REPO_ROOT, 'scripts', 'install-plugin.mjs');
    const res = spawnSync(process.execPath, [script, ...args.passthrough], { stdio: 'inherit' });
    process.exit(res.status ?? 0);
  }

  if (args.init) {
    const engine = new ParkingEngine({ mode: 'universal', cwd: args.init });
    const res = engine.initScaffold(path.resolve(args.init));
    console.log(JSON.stringify(res, null, 2));
    process.exit(res.ok ? 0 : 1);
  }

  if (args.vaultScan) {
    const engine = new ParkingEngine({ mode: 'universal', cwd: args.vaultScan });
    const res = engine.vaultScan(path.resolve(args.vaultScan), { dryRun: !args.apply });
    console.log(JSON.stringify(res, null, 2));
    return;
  }

  const engine = new ParkingEngine({
    demo: args.demo,
    mode: args.mode,
    cwd: args.cwd
  });

  const srv = createParkingServer(engine, {
    host: args.host,
    port: Number.isFinite(args.port) ? args.port : 4390
  });
  const info = await srv.start();
  const meta = engine.getMeta();

  console.log(`\n[Pixel Parking v${VERSION}]`);
  console.log(`Mode   : ${meta.modeLabel} (${meta.mode})`);
  console.log(`URL    : ${info.url}`);
  console.log(`State  : ${meta.stateFile}`);
  console.log(`Vault  : ${meta.vaultLogFile}`);
  console.log('Press Ctrl+C to stop.\n');

  if (args.open) {
    openBrowser(info.url);
  }

  const shutdown = async () => {
    await srv.close();
    process.exit(0);
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

main().catch((err) => {
  console.error(err?.message || err);
  process.exit(1);
});
