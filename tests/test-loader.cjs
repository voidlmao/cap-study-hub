// Exercise the deployed files through the loader's browser entry point.
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const vm = require('node:vm');
const {test} = require('node:test');
const site = path.join(__dirname, '..');

async function setup(shouldFail = () => false) {
  const calls = [];
  const context = {URL, document:{currentScript:{src:'https://example.org/path/dataset-loader.js'}},
    async fetch(url) {
      assert.equal(url.origin, 'https://example.org');
      assert.match(url.pathname, /^\/path\/catalog\//);
      const file = path.basename(url.pathname);
      calls.push(file);
      if (shouldFail(file)) return {ok:false};
      const data = await fs.readFile(path.join(site,'catalog',file), 'utf8');
      return {ok:true,json:() => JSON.parse(data)};
    }};
  vm.runInNewContext(await fs.readFile(path.join(site,'dataset-loader.js'),'utf8'),context);
  return {api:context.CAPDataset, calls};
}
test('real catalog lazy loading, stable IDs, answer keys and PDF locators',async () => {
  const {api,calls} = await setup();
  assert.equal(calls.length,0);
  const [rows,again]=await Promise.all([api.rows(),api.rows()]);
  assert.equal(rows,again);
  const readJson = async (...parts) => JSON.parse(await fs.readFile(path.join(site,...parts),'utf8'));
  const manifest = await readJson('catalog','manifest.json');
  assert.equal(rows.length,manifest.count);
  assert.deepEqual(calls,['manifest.json', ...manifest.indexes]);
  assert.equal(rows.some(r=>'answer' in r || 'choices' in r),false);
  const packages = new Map();
  for (const file of await fs.readdir(path.join(site,'catalog-sources'))) {
    const paper = await readJson('catalog-sources',file);
    packages.set(paper.id,paper);
  }
  const shards = new Set();
  for (const index of manifest.indexes) {
    for (const row of await readJson('catalog',index)) shards.add(row.shard);
  }
  for (const row of rows) {
    const paper = packages.get(row.id.split(':')[1]);
    const entry = paper.questions.find(q=>q.number===row.number);
    assert.equal(row.pdf,paper.pdf.split('#')[0]+'#page='+entry.page);
    const item = await row.getQuestion();
    assert.equal(item.id,row.id);
    assert.equal(item.answer,'ABCD'.indexOf(entry.checkedAnswer));
  }
  assert.equal(calls.filter(f=>f.startsWith('items-')).length,shards.size);
});
test('failed index and detail fetches can be retried',async () => {
  let indexFailure=true, itemFailure=true;
  const {api}=await setup(file=>{
    if (file.startsWith('index-') && indexFailure) {indexFailure=false; return true;}
    if (file.startsWith('items-') && itemFailure) {itemFailure=false; return true;}
    return false;
  });
  await assert.rejects(api.rows());
  const [row]=await api.rows();
  await assert.rejects(row.getQuestion());
  assert.equal((await row.getQuestion()).id,row.id);
});
