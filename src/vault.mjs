import { mkdirSync, readdirSync, readFileSync, renameSync, statSync, writeFileSync } from 'node:fs';
import { randomBytes, randomUUID } from 'node:crypto';
import os from 'node:os';
import path from 'node:path';

export const VAULT_PATTERN_DEFS = [
  { kind: 'PrivateKey', label: '私钥区块 (PEM / SSH / PGP)', re: /-----BEGIN [A-Z0-9 ]*PRIVATE KEY-----[\s\S]{16,4000}?-----END [A-Z0-9 ]*PRIVATE KEY-----/g },
  { kind: 'OpenAI/AnthropicKey', label: 'OpenAI / Anthropic API Key', re: /\bsk-(?:proj-|ant-api\d+-)?[A-Za-z0-9_-]{20,}\b/g },
  { kind: 'GoogleAPIKey', label: 'Google API Key', re: /\bAIza[0-9A-Za-z_-]{30,}\b/g },
  { kind: 'GitHubToken', label: 'GitHub Token / PAT', re: /\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{24,}\b|\bgithub_pat_[A-Za-z0-9_]{30,}\b/g },
  { kind: 'AWSKey', label: 'AWS Access Key', re: /\bAKIA[0-9A-Z]{16}\b/g },
  { kind: 'SlackToken', label: 'Slack Token', re: /\bxox[baprs]-[0-9A-Za-z-]{16,}\b/g },
  { kind: 'BearerToken', label: 'Bearer 授权令牌', re: /\bBearer\s+[A-Za-z0-9._-]{28,}\b/g },
  { kind: 'Password/Recovery', label: '密码与恢复码字段', re: /(?:恢复码|recovery[\s_-]*codes?|password|passwd|api[\s_-]*secret|client[\s_-]*secret)\s*[:：=]\s*['"`]?([A-Za-z0-9!@#$%^&*_+\-=]{10,})['"`]?/gi }
];

const BINARY_EXTS = new Set([
  '.png', '.jpg', '.jpeg', '.gif', '.webp', '.ico', '.bmp', '.svgz',
  '.pdf', '.zip', '.tar', '.gz', '.7z', '.rar', '.dmg', '.pkg',
  '.mp4', '.mov', '.mp3', '.wav', '.woff', '.woff2', '.ttf', '.sqlite', '.db', '.bin'
]);

const MAX_TEXT_SCAN_BYTES = 5 * 1024 * 1024;

export function getVaultDir() {
  const custom = process.env.PIXEL_PARKING_VAULT_DIR;
  if (custom && custom.trim()) return path.resolve(custom.trim());
  return path.join(os.homedir(), '.pixel-parking', 'vault');
}

export function getVaultLogFile() {
  return path.join(getVaultDir(), 'sensitive-archive.jsonl');
}

export function quarantineText(text, { cwd = '', source = '', sourceId = '', dryRun = false } = {}) {
  if (typeof text !== 'string' || text.length < 12) {
    return { redactedText: text || '', vaultCount: 0, refs: [] };
  }
  const extracted = [];
  const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  let out = text;

  for (const rule of VAULT_PATTERN_DEFS) {
    rule.re.lastIndex = 0;
    out = out.replace(rule.re, (match) => {
      if (match.includes('[已转存安全保险箱')) return match;
      const refId = `VAULT-${stamp}-${randomBytes(3).toString('hex').toUpperCase()}`;
      extracted.push({
        refId,
        kind: rule.kind,
        secret: match,
        source: String(source || ''),
        sourceId: String(sourceId || ''),
        cwd: String(cwd || ''),
        extractedAt: new Date().toISOString()
      });
      return `[已转存安全保险箱 · ${refId} · ${rule.kind}]`;
    });
  }

  if (extracted.length > 0 && !dryRun) {
    const vaultDir = getVaultDir();
    const vaultLog = getVaultLogFile();
    mkdirSync(vaultDir, { recursive: true, mode: 0o700 });
    const lines = extracted.map(item => JSON.stringify(item)).join('\n') + '\n';
    writeFileSync(vaultLog, lines, { flag: 'a', mode: 0o600 });
  }

  return {
    redactedText: out,
    vaultCount: extracted.length,
    refs: extracted.map(e => ({ refId: e.refId, kind: e.kind }))
  };
}

function isLikelyTextFile(filePath, st) {
  if (!st || !st.isFile() || st.size === 0 || st.size > MAX_TEXT_SCAN_BYTES) return false;
  const ext = path.extname(filePath).toLowerCase();
  if (BINARY_EXTS.has(ext)) return false;
  return true;
}

export function quarantineFile(filePath, { dryRun = false, cwd = '' } = {}) {
  const st = statSync(filePath, { throwIfNoEntry: false });
  if (!isLikelyTextFile(filePath, st)) {
    return { scanned: false, vaultCount: 0, refs: [] };
  }
  const buf = readFileSync(filePath);
  // Skip binary buffers containing null bytes
  const sampleLen = Math.min(buf.length, 4096);
  for (let i = 0; i < sampleLen; i++) {
    if (buf[i] === 0) return { scanned: false, vaultCount: 0, refs: [] };
  }
  const raw = buf.toString('utf8');
  const res = quarantineText(raw, {
    cwd,
    source: path.basename(filePath),
    sourceId: filePath,
    dryRun
  });
  if (res.vaultCount > 0 && !dryRun) {
    const tmp = `${filePath}.${randomUUID()}`;
    writeFileSync(tmp, res.redactedText, { mode: 0o600, flag: 'wx' });
    renameSync(tmp, filePath);
  }
  return {
    scanned: true,
    vaultCount: res.vaultCount,
    refs: res.refs
  };
}

export function scanDirectoryForSecrets(dirPath, { dryRun = true, cwd = '', maxFiles = 200 } = {}) {
  const findings = [];
  let scannedFiles = 0;
  let totalHits = 0;

  const walk = (dir, depth = 0) => {
    if (depth > 3 || scannedFiles >= maxFiles) return;
    let entries = [];
    try {
      entries = readdirSync(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      if (scannedFiles >= maxFiles) break;
      if (entry.name.startsWith('.') || entry.name === 'node_modules') continue;
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(full, depth + 1);
      } else if (entry.isFile()) {
        const res = quarantineFile(full, { dryRun, cwd: cwd || dirPath });
        if (res.scanned) scannedFiles++;
        if (res.vaultCount > 0) {
          totalHits += res.vaultCount;
          findings.push({
            file: path.relative(dirPath, full) || entry.name,
            count: res.vaultCount,
            refs: res.refs
          });
        }
      }
    }
  };

  if (statSync(dirPath, { throwIfNoEntry: false })?.isDirectory()) {
    walk(dirPath, 0);
  }
  return {
    dryRun,
    scannedFiles,
    totalHits,
    findings,
    vaultLogPath: getVaultLogFile()
  };
}
