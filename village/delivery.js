import { unzlibSync } from './vendor/three/fflate.module.js';

// The single-file edition already contains all resources. A hosted copy
// requests only its own fingerprinted assets, with a bounded download queue.
export function edition(href, touch, dataSaver) {
  const size = new URL(href).searchParams.get('assets');
  if (size === 'full') return false;
  return size === 'pocket' || touch || !!dataSaver;
}

export async function provision(pkg, audioOnly, report) {
  const catalog = pkg.resources.slice();
  const pocket = !audioOnly && pkg.smallScreen && pkg.pocket;
  if (pocket) for (const [i, name, n] of pocket.files) catalog[i] = [catalog[i][0], name, n];
  const queue = catalog.filter(([key]) => !audioOnly || key === 'voices');
  const bytes = queue.reduce((sum, row) => sum + row[2], 0);
  const links = [];
  const cancel = new AbortController();
  const progress = new Map();
  let total = 0;
  function account(name, size) {
    total += size - (progress.get(name) || 0);
    progress.set(name, size);
    report(total / bytes);
  }
  async function read(name, length) {
    const response = await fetch(name, { mode: 'same-origin', credentials: 'omit', signal: cancel.signal });
    if (!response.ok) throw new Error(name + ' ' + response.status);
    let array;
    if (response.body?.getReader) {
      array = new Uint8Array(length);
      let offset = 0;
      const reader = response.body.getReader();
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        array.set(value, offset);
        offset += value.length;
        account(name, offset);
      }
      if (offset !== length) throw new Error('Size mismatch ' + name);
    } else {
      array = new Uint8Array(await response.arrayBuffer());
      if (array.byteLength !== length) throw new Error('Size mismatch ' + name);
      account(name, length);
    }
    return array;
  }
  const results = new Map();
  async function worker() {
    while (queue.length && !cancel.signal.aborted) {
      const [key, name, length] = queue.shift();
      let raw;
      for (let turn = 0; turn < 3; turn++) {
        try {
          raw = await read(name, length);
          break;
        } catch (e) {
          if (turn === 2 || cancel.signal.aborted) throw e;
          account(name, 0);
          await new Promise((resolve) => setTimeout(resolve, 300 * (turn + 1)));
        }
      }
      if (typeof key === 'string') {
        Object.assign(pkg, JSON.parse(new TextDecoder().decode(unzlibSync(raw))));
        continue;
      }
      if (/\.(webp|png)$/.test(name)) {
        const url = URL.createObjectURL(
          new Blob([raw], { type: name.endsWith('png') ? 'image/png' : 'image/webp' }),
        );
        links.push(url);
        results.set(key, url);
      } else {
        results.set(key, raw);
      }
    }
  }
  const release = () => links.splice(0).forEach((url) => URL.revokeObjectURL(url));
  try {
    await Promise.all(Array.from({ length: Math.min(queue.length, 5) }, worker));
    for (const [keys, value] of results) {
      let root = pkg;
      for (let i = 0; i < keys.length - 1; i++) root = root[keys[i]];
      root[keys.at(-1)] = value;
    }
  } catch (error) {
    cancel.abort();
    release();
    throw error;
  }
  if (pocket) {
    Object.assign(pkg.hearth, pocket.hearth);
    delete pkg.sizes;
  }
  // A Blob keeps the timeline seekable even on static hosts without byte ranges.
  if (pkg.score instanceof Uint8Array) {
    pkg.score = URL.createObjectURL(new Blob([pkg.score], { type: 'audio/mpeg' }));
  }
  delete pkg.pocket;
  delete pkg.resources;
  return release;
}

// The film is only needed behind the workshop mirror. Share one download
// across visits. Reopening the mirror can retry a failed transfer.
export function mirrorFilm(source) {
  let link = source?.startsWith('data:') ? source : null;
  let task;
  const load = () => {
    if (link) return Promise.resolve(link);
    if (!task) {
      task = fetch(source, { mode: 'same-origin', credentials: 'omit' })
        .then(async (response) => {
          if (!response.ok) throw new Error('Film ' + response.status);
          const body = await response.arrayBuffer();
          if (!body.byteLength) throw new Error('Empty movie');
          link = URL.createObjectURL(new Blob([body], { type: 'video/mp4' }));
          return link;
        })
        .finally(() => {
          task = null;
        });
    }
    return task;
  };
  return {
    load,
    get ready() {
      return link;
    },
  };
}
