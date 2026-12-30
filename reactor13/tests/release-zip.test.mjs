import test from 'node:test';
import assert from 'node:assert/strict';
import { inflateRawSync, crc32 } from 'node:zlib';
import { zip } from '../scripts/make-release.mjs';

test('Z01 source archive writer: central directory, offsets, sizes, checksums and contents', () => {
  const files = [['a/one.txt', Buffer.from('hello')], ['a/iki-ğüş.txt', Buffer.from('x'.repeat(5000))], ['boş', Buffer.alloc(0)]]; const z = zip(files);
  const end = z.length - 22; assert.equal(z.readUInt32LE(end), 0x06054b50); assert.equal(z.readUInt16LE(end + 10), 3); let p = z.readUInt32LE(end + 16); assert.equal(p + z.readUInt32LE(end + 12), end);
  for (const [name, data] of files) {
    assert.equal(z.readUInt32LE(p), 0x02014b50); const packed = z.readUInt32LE(p + 20); const n = z.readUInt16LE(p + 28); const local = z.readUInt32LE(p + 42); assert.equal(z.subarray(p + 46, p + 46 + n).toString(), name);
    assert.equal(z.readUInt32LE(local), 0x04034b50); const from = local + 30 + z.readUInt16LE(local + 26); const out = inflateRawSync(z.subarray(from, from + packed)); assert.deepEqual(out, data); assert.equal(z.readUInt32LE(p + 16), crc32(data)); assert.equal(z.readUInt32LE(p + 24), data.length); p += 46 + n;
  }
  assert.equal(p, end); assert.ok(zip(files).equals(z));
});
