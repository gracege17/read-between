// The compressed archive stays in this dedicated worker. Discard addresses and all non-matches.
async function scanZip(buffer, targets, progress) {
  const view = new DataView(buffer),
    decode = new TextDecoder();
  const result = [],
    seen = new Set();
  const key = (s) => s.toLowerCase().replace(/[^\p{L}\d]/gu, '');
  const names = new Set(targets.map(key).filter((x) => x.length >= 4));
  if (!names.size) throw Error('Short name');
  let p = 0;
  while (p + 30 < buffer.byteLength && view.getUint32(p, true) === 0x04034b50) {
    const size = view.getUint32(p + 18, true),
      len = view.getUint16(p + 26, true),
      start = p + 30 + len + view.getUint16(p + 28, true);
    const name = decode.decode(new Uint8Array(buffer, p + 30, len));
    if (view.getUint16(p + 6, true) & 8 || start + size > buffer.byteLength) throw Error('Format');
    p = start + size;
    if (!/^nodes-(entities|officers|intermediaries|others)\.csv$/.test(name)) continue;
    const type = name.slice(6, -4);
    progress(type);
    seen.add(type);
    const reader = new Blob([new Uint8Array(buffer, start, size)])
      .stream()
      .pipeThrough(new DecompressionStream('deflate-raw'))
      .pipeThrough(new TextDecoderStream())
      .getReader();
    let pending = '',
      header = true;
    for (;;) {
      const { value, done } = await reader.read();
      const rows = (pending + (value || '')).split('\n');
      pending = done ? '' : rows.pop();
      if (header) {
        if (!rows.shift()?.startsWith('node_id,name,')) throw Error('Schema');
        header = false;
      }
      for (const line of rows) {
        const m = line.match(/^(\d+),(?:"((?:[^"]|"")*)"|([^,"]*)),/);
        if (!m) continue;
        const label = (m[2] || m[3] || '').replaceAll('""', '"');
        if (names.has(key(label)) && result.length < 15)
          result.push({
            title: label + ' · ' + type,
            url: 'https://offshoreleaks.icij.org/nodes/' + m[1],
          });
      }
      if (done) break;
    }
  }
  if (seen.size !== 4) throw Error('Incomplete archive');
  return result;
}
if (typeof self !== 'undefined')
  self.onmessage = async ({ data }) => {
    try {
      const r = await fetch('/api/offshore', {
        method: 'POST',
        headers: { 'X-Reader': 'archive' },
        signal: AbortSignal.timeout(120000),
      });
      if (!r.ok) throw Error();
      const items = await scanZip(await r.arrayBuffer(), data, (progress) =>
        self.postMessage({ progress }),
      );
      self.postMessage({ items });
    } catch {
      self.postMessage({ error: true });
    }
  };
if (typeof module !== 'undefined') module.exports = scanZip;
