#!/usr/bin/env node
import { copyFileSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');
const PLUGIN_SRC = path.join(REPO_ROOT, 'plugins', 'pixel-parking');
const MCP_ENTRY = path.join(REPO_ROOT, 'mcp', 'parking-mcp.mjs');

function printUsage() {
  console.log(`Install Pixel Parking plugin into Antigravity Desktop / CLI.

Usage:
  node scripts/install-plugin.mjs [options]

Options:
  --workspace <dir>   Install to project-local <dir>/.agents/plugins/pixel-parking
  --target <dir>      Install directly to explicit target directory
  --uninstall         Remove installed plugin directory
  --dry-run           Print planned actions without writing files
  -h, --help          Show help
`);
}

function parseArgs(argv) {
  const out = { workspace: '', target: '', uninstall: false, dryRun: false, help: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--workspace' && argv[i + 1]) out.workspace = argv[++i];
    else if (a === '--target' && argv[i + 1]) out.target = argv[++i];
    else if (a === '--uninstall') out.uninstall = true;
    else if (a === '--dry-run') out.dryRun = true;
    else if (a === '-h' || a === '--help') out.help = true;
  }
  return out;
}

function resolveTargetDir(opts) {
  if (opts.target) return path.resolve(opts.target);
  if (opts.workspace) {
    return path.join(path.resolve(opts.workspace), '.agents', 'plugins', 'pixel-parking');
  }
  return path.join(os.homedir(), '.gemini', 'config', 'plugins', 'pixel-parking');
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help) {
    printUsage();
    return;
  }
  const destRoot = resolveTargetDir(opts);

  if (opts.uninstall) {
    if (opts.dryRun) {
      console.log(`[dry-run] Would remove ${destRoot}`);
      return;
    }
    if (statSync(destRoot, { throwIfNoEntry: false })) {
      rmSync(destRoot, { recursive: true, force: true });
      console.log(`Uninstalled plugin from: ${destRoot}`);
    } else {
      console.log(`Nothing to remove at: ${destRoot}`);
    }
    return;
  }

  const mcpConfig = {
    mcpServers: {
      'pixel-parking': {
        command: process.execPath || 'node',
        args: [MCP_ENTRY]
      }
    }
  };

  if (opts.dryRun) {
    console.log(`[dry-run] Target: ${destRoot}`);
    console.log(`[dry-run] MCP entry: ${MCP_ENTRY}`);
    console.log(JSON.stringify(mcpConfig, null, 2));
    return;
  }

  mkdirSync(path.join(destRoot, 'rules'), { recursive: true });
  mkdirSync(path.join(destRoot, 'skills', 'parking-lot'), { recursive: true });

  copyFileSync(path.join(PLUGIN_SRC, 'plugin.json'), path.join(destRoot, 'plugin.json'));
  copyFileSync(path.join(PLUGIN_SRC, 'rules', 'AGENTS.md'), path.join(destRoot, 'rules', 'AGENTS.md'));
  copyFileSync(
    path.join(PLUGIN_SRC, 'skills', 'parking-lot', 'SKILL.md'),
    path.join(destRoot, 'skills', 'parking-lot', 'SKILL.md')
  );
  writeFileSync(path.join(destRoot, 'mcp_config.json'), JSON.stringify(mcpConfig, null, 2) + '\n', { mode: 0o600 });

  const installedManifest = JSON.parse(readFileSync(path.join(destRoot, 'plugin.json'), 'utf8'));
  console.log(`Installed plugin "${installedManifest.name}" to: ${destRoot}`);
  console.log(`MCP server bound to: ${MCP_ENTRY}`);
}

main();
