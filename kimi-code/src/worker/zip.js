// 압축 파일 풀기와 base64 (서버용, 내장 압축 해제기를 써서 계산 시간을 아낍니다)

export function bytesToB64(bytes) {
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return btoa(s);
}

const BINARY_EXT = /\.(jar|zip|class|png|jpe?g|gif|webp|bmp|ico|avif|pdf|wasm|mp3|wav|ogg|mp4|woff2?|ttf|otf|gz|tgz|7z|exe|dll|so|dylib|bin|dat|nbt|mca)$/i;

/** 바이트를 작업 공간 파일 항목으로 */
export function entryFromBytes(name, bytes) {
  if (!BINARY_EXT.test(name) && !bytes.subarray(0, 8000).includes(0)) {
    try {
      return { content: new TextDecoder('utf-8', { fatal: true }).decode(bytes), updated: Date.now() };
    } catch {}
  }
  return { content: bytesToB64(bytes), binary: true, updated: Date.now() };
}

async function inflate(data) {
  const stream = new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

/** zip 을 풀어 [{ name, bytes }] 로 (zip64 는 지원하지 않음) */
export async function unzip(bytes) {
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let eocd = -1;
  for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 22 - 65535); i--) {
    if (dv.getUint32(i, true) === 0x06054b50) {
      eocd = i;
      break;
    }
  }
  if (eocd < 0) throw new Error('압축 파일이 아니에요.');
  const count = dv.getUint16(eocd + 10, true);
  let off = dv.getUint32(eocd + 16, true);
  const dec = new TextDecoder();
  const out = [];
  for (let n = 0; n < count && off + 46 <= bytes.length; n++) {
    if (dv.getUint32(off, true) !== 0x02014b50) break;
    const method = dv.getUint16(off + 10, true);
    const csize = dv.getUint32(off + 20, true);
    const nlen = dv.getUint16(off + 28, true);
    const elen = dv.getUint16(off + 30, true);
    const clen = dv.getUint16(off + 32, true);
    const lho = dv.getUint32(off + 42, true);
    const name = dec.decode(bytes.subarray(off + 46, off + 46 + nlen));
    off += 46 + nlen + elen + clen;
    if (name.endsWith('/')) continue;
    const start = lho + 30 + dv.getUint16(lho + 26, true) + dv.getUint16(lho + 28, true);
    const data = bytes.subarray(start, start + csize);
    if (method === 0) out.push({ name, bytes: data.slice() });
    else if (method === 8) out.push({ name, bytes: await inflate(data) });
  }
  return out;
}
