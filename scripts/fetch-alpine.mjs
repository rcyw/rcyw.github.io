import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createWriteStream } from 'node:fs';
import {
  mkdir,
  readFile,
  rename,
  stat,
  unlink,
  writeFile,
} from 'node:fs/promises';
import path from 'node:path';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

const UNKERNEL_TAG = 'v0.3.0-261207-8a09fc1';
const BASE_URL = `https://github.com/pithings/unkernel/releases/download/${UNKERNEL_TAG}`;
const ALPINE_FILE = 'alpine.erofs';
const ALPINE_SIZE = 4_046_848;
const ALPINE_SHA256 =
  '8ed3ab20d0e2124f5e77d530c72688c4d2bdd0e092e1febac06e3379dff5cc23';

const OUT_DIR = path.resolve(process.cwd(), 'public', 'distros');
const ALPINE_PATH = path.join(OUT_DIR, ALPINE_FILE);
const DISTROS_JSON_PATH = path.join(OUT_DIR, 'distros.json');

const DISTROS_METADATA = {
  abi: 4,
  base: 'base-0962eb4119561806',
  distros: [
    {
      name: 'alpine',
      file: ALPINE_FILE,
      size: ALPINE_SIZE,
      sha256: ALPINE_SHA256,
      image: 'alpine-3.24.4-809528c194338fc3',
    },
  ],
};

async function sha256File(filePath) {
  const bytes = await readFile(filePath);
  return createHash('sha256').update(bytes).digest('hex');
}

async function isValidAlpine(filePath) {
  try {
    const info = await stat(filePath);
    if (info.size !== ALPINE_SIZE) return false;
    return (await sha256File(filePath)) === ALPINE_SHA256;
  } catch {
    return false;
  }
}

async function fetchToFile(url, tmpPath) {
  const hasProxy = Boolean(
    process.env.HTTPS_PROXY ||
    process.env.https_proxy ||
    process.env.HTTP_PROXY ||
    process.env.http_proxy,
  );
  if (!hasProxy) {
    try {
      const response = await fetch(url, { redirect: 'follow' });
      if (!response.ok || !response.body) {
        throw new Error(`HTTP ${response.status}`);
      }
      await pipeline(
        Readable.fromWeb(response.body),
        createWriteStream(tmpPath),
      );
      return;
    } catch {
      // Fall back to curl if Node fetch fails in restricted or proxied networks.
    }
  }
  await execFileAsync('curl', ['-fsSL', '-o', tmpPath, url]);
}

async function downloadFile(url, targetPath) {
  const tmpPath = `${targetPath}.tmp`;
  await fetchToFile(url, tmpPath);
  const digest = await sha256File(tmpPath);
  if (digest !== ALPINE_SHA256) {
    await unlink(tmpPath).catch(() => {});
    throw new Error(
      `SHA-256 mismatch for ${ALPINE_FILE}: expected ${ALPINE_SHA256}, got ${digest}`,
    );
  }
  await rename(tmpPath, targetPath);
}

async function main() {
  await mkdir(OUT_DIR, { recursive: true });
  await writeFile(
    DISTROS_JSON_PATH,
    `${JSON.stringify(DISTROS_METADATA, null, 2)}\n`,
    'utf8',
  );

  if (await isValidAlpine(ALPINE_PATH)) {
    console.log(
      `[alpine] verified cached ${path.relative(process.cwd(), ALPINE_PATH)}`,
    );
    return;
  }

  const url = `${BASE_URL}/${ALPINE_FILE}`;
  console.log(`[alpine] downloading ${url} ...`);
  await downloadFile(url, ALPINE_PATH);
  console.log(
    `[alpine] ready (${(ALPINE_SIZE / (1024 * 1024)).toFixed(2)} MiB, sha256 verified)`,
  );
}

main().catch((error) => {
  console.error(
    '[alpine] error:',
    error instanceof Error ? error.message : error,
  );
  process.exitCode = 1;
});
