/* Search metadata is fetched on first use. Opening a question fetches one detail shard. */
globalThis.CAPDataset = (() => {
  'use strict';
  const base = new URL('catalog/', document.currentScript.src);
  const details = new Map();
  let catalog;

  async function read(path) {
    const response = await fetch(new URL(path, base));
    if (!response.ok) throw new Error('題庫檔案載入失敗');
    return response.json();
  }

  function validFile(path, kind) {
    return typeof path === 'string' && new RegExp('^' + kind + '-[0-9a-f]{64}\\.json$').test(path);
  }

  function loadShard(path) {
    if (details.has(path)) return details.get(path);
    const pending = read(path).then(items => new Map(items.map(item => [item.id, item])));
    details.set(path, pending);
    if (details.size > 8) details.delete(details.keys().next().value);
    pending.catch(() => { if (details.get(path) === pending) details.delete(path); });
    return pending;
  }

  async function loadRows() {
    const manifest = await read('manifest.json');
    if (manifest.version !== 1 || !Array.isArray(manifest.indexes)) throw new Error('題庫版本不相容');
    const rows = [];
    const ids = new Set();
    for (const index of manifest.indexes) {
      if (!validFile(index, 'index')) throw new Error('題庫索引格式有誤');
      for (const {shard, ...meta} of await read(index)) {
        if (!validFile(shard, 'items') || ids.has(meta.id)) throw new Error('題庫索引格式有誤');
        ids.add(meta.id);
        rows.push({...meta, async getQuestion() {
          const item = (await loadShard(shard)).get(meta.id);
          if (!item) throw new Error('找不到這道試題');
          return {...item, assets:(item.assets || []).map(({file, alt}) => ({
            url:new URL(file, base).href, alt
          }))};
        }});
      }
    }
    if (rows.length !== manifest.count) throw new Error('題庫筆數有誤');
    return rows;
  }

  return {rows() {
    if (!catalog) catalog = loadRows().catch(error => { catalog = null; throw error; });
    return catalog;
  }};
})();
