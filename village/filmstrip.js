// A self-contained, fast-start ISO base media file. AVC is length-prefixed,
// AAC uses raw access units. Each track keeps its own integer media clock.
const encoder = new TextEncoder();
const text = (value) => encoder.encode(value);
const zero = (n) => new Uint8Array(n);
const byte = (...values) => new Uint8Array(values);
const u16 = (n) => byte(n >>> 8, n);
const u24 = (n) => byte(n >>> 16, n >>> 8, n);
const u32 = (n) => byte(n >>> 24, n >>> 16, n >>> 8, n);
function join(...segments) {
  const out = zero(segments.reduce((n, part) => n + part.byteLength, 0));
  let offset = 0;
  for (const segment of segments) {
    out.set(segment, offset);
    offset += segment.byteLength;
  }
  return out;
}
function box(name, ...data) {
  const length = data.reduce((n, a) => n + a.byteLength, 8);
  return join(u32(length), text(name), ...data);
}
const full = (name, flags, ...data) => box(name, u32(flags), ...data);
const identity = join(u32(65536), zero(12), u32(65536), zero(12), u32(0x40000000));
const fileType = box('ftyp', text('isom'), u32(512), text('isomiso2avc1mp41'));
const dataInfo = box('dinf', full('dref', 0, u32(1), full('url ', 1)));
const compressor = text('Vigilia');
const packetHeader = join(zero(6), u16(1));
function videoSample({ width, height, description }) {
  if (description?.[0] !== 1 || !width || !height) throw Error('Missing AVC configuration');
  return box(
    'avc1',
    packetHeader,
    zero(16),
    u16(width),
    u16(height),
    u32(72 << 16),
    u32(72 << 16),
    zero(4),
    u16(1),
    byte(compressor.length),
    compressor,
    zero(31 - compressor.length),
    u16(24),
    u16(65535),
    box('avcC', description),
    box('pasp', u32(1), u32(1)),
    box('colr', text('nclx'), u16(1), u16(1), u16(1), byte(0)),
  );
}
function desc(id, ...parts) {
  const payload = join(...parts);
  let count = payload.length;
  const bytes = [count & 127];
  while ((count >>>= 7) > 0) bytes.unshift(128 | (count & 127));
  return join(byte(id, ...bytes), payload);
}
function audioSample({ rate, description, bitrate }) {
  if (!description?.length || rate !== 48000) throw Error('Missing AAC configuration');
  const config = desc(4, byte(0x40, 0x15), u24(8192), u32(bitrate * 2), u32(bitrate), desc(5, description));
  return box(
    'mp4a',
    packetHeader,
    zero(8),
    u16(2),
    u16(16),
    zero(4),
    u32(rate * 65536),
    full('esds', 0, desc(3, u16(2), byte(0), config, desc(6, byte(2)))),
  );
}

const words = (values) => {
  const out = zero(4 * values.length);
  const view = new DataView(out.buffer);
  for (let i = 0; i < values.length; i++) view.setUint32(4 * i, values[i]);
  return out;
};
const list = (key, values) => full(key, 0, u32(values.length), words(values));
function directory(t) {
  const entries = [];
  let last = 0;
  for (let i = 0; i < t.counts.length; i++) {
    const count = t.counts[i];
    if (count !== last) entries.push(join(u32(i + 1), u32(count), u32(1)));
    last = count;
  }
  const packets = t.samples.map((f) => f.length);
  return box(
    'stbl',
    full('stsd', 0, u32(1), t.video ? videoSample(t) : audioSample(t)),
    full('stts', 0, u32(1), u32(packets.length), u32(t.unit)),
    t.video ? list('stss', t.keys) : zero(0),
    full('stsc', 0, u32(entries.length), ...entries),
    full('stsz', 0, u32(0), u32(packets.length), words(packets)),
    list('stco', t.offsets),
  );
}
const timescale = 48000;
function track(t, duration, lang) {
  const sound = !t.video;
  const header = full(
    'tkhd',
    3,
    zero(8),
    u32(t.id),
    zero(4),
    u32(duration),
    zero(12),
    u16(sound ? 256 : 0),
    zero(2),
    identity,
    u32((t.width || 0) * 65536),
    u32((t.height || 0) * 65536),
  );
  const edit = box('edts', full('elst', 0, u32(1), u32(duration), u32(t.skip), u32(65536)));
  const language = t.video ? 'und' : lang === 'it' ? 'ita' : 'eng';
  const iso = [...language].reduce((a, c) => a * 32 + c.charCodeAt(0) - 96, 0);
  const media = full('mdhd', 0, zero(8), u32(t.rate), u32(t.samples.length * t.unit), u16(iso), zero(2));
  const handler = full(
    'hdlr',
    0,
    zero(4),
    text(sound ? 'soun' : 'vide'),
    zero(12),
    text(sound ? 'Stereo' : 'Picture'),
    byte(0),
  );
  const detail = sound ? full('smhd', 0, zero(4)) : full('vmhd', 1, zero(8));
  return box(
    'trak',
    header,
    edit,
    box('mdia', media, handler, box('minf', detail, dataInfo, directory(t))),
  );
}
function header(tracks, seconds, lang) {
  const duration = Math.round(seconds * timescale);
  const main = full(
    'mvhd',
    0,
    zero(8),
    u32(timescale),
    u32(duration),
    u32(65536),
    u16(256),
    zero(10),
    identity,
    zero(24),
    u32(3),
  );
  return box('moov', main, ...tracks.map((t) => track(t, duration, lang)));
}
export function archive({ video, audio, lang, seconds }) {
  const items = [
    { ...video, id: 1, video: true, rate: 24000, unit: 1000, skip: 0 },
    { ...audio, id: 2, video: false, rate: 48000, unit: 1024 },
  ].map((t) => ({ ...t, counts: [], offsets: [] }));
  if (video.samples.length !== seconds * 24 || video.keys?.[0] !== 1) throw Error('Incomplete picture');
  if (
    !Number.isInteger(audio.skip) ||
    audio.skip < 0 ||
    audio.samples.length * 1024 - audio.skip < seconds * 48000
  )
    throw Error('Incomplete sound');
  const packets = [];
  let size = 0;
  for (let second = 1; second <= Math.ceil(seconds); second++) {
    for (const t of items) {
      const begin = t.cursor || 0;
      const end = second >= seconds ? t.samples.length : Math.ceil((second * t.rate + t.skip) / t.unit);
      if (end <= begin || end > t.samples.length) throw Error('Invalid media span');
      t.offsets.push(size);
      t.counts.push(end - begin);
      for (let j = begin; j < end; j++) {
        const item = t.samples[j];
        if (!(item?.length > 0)) throw Error('Empty frame');
        packets.push(item);
        size += item.length;
      }
      t.cursor = end;
    }
  }
  const first = header(items, seconds, lang).length + fileType.length + 8;
  if (size + first >= 0xffffffff) throw Error('Film too long');
  for (const t of items) t.offsets = t.offsets.map((n) => n + first);
  const index = header(items, seconds, lang);
  return new Blob([fileType, index, u32(size + 8), text('mdat'), ...packets], { type: 'video/mp4' });
}
