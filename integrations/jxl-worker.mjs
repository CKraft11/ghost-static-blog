// Worker thread: resize one original and encode it as JPEG XL (WASM, no native deps).
import { parentPort } from 'node:worker_threads';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import sharp from 'sharp';
import encode, { init } from '@jsquash/jxl/encode.js';

const require = createRequire(import.meta.url);
const wasmPath = require.resolve('@jsquash/jxl/codec/enc/jxl_enc.wasm');
const ready = WebAssembly.compile(fs.readFileSync(wasmPath)).then((m) => init(m));

parentPort.on('message', async ({ id, input, width, quality, effort }) => {
  try {
    await ready;
    const { data, info } = await sharp(input)
      .rotate()
      .resize({ width, withoutEnlargement: true })
      .ensureAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });
    const out = await encode(
      { data: new Uint8ClampedArray(data.buffer, data.byteOffset, data.byteLength), width: info.width, height: info.height },
      { quality, effort },
    );
    parentPort.postMessage({ id, ok: true, buffer: Buffer.from(out) });
  } catch (err) {
    parentPort.postMessage({ id, ok: false, error: String(err?.message ?? err) });
  }
});
