'use strict';
// Relative paths work at the root and under a GitHub Pages project prefix.
// The single-file edition supplies the same bytes from a generated dictionary.
async function asset(name) {
  if (window.embedded) {
    const text = window.embedded[name];
    if (text === undefined) throw new Error('Missing inline asset ' + name);
    return new Response(Uint8Array.from(atob(text), c => c.charCodeAt(0)));
  }
  const response = await fetch('./data/' + name);
  if (!response.ok) throw new Error(name + ' returned ' + response.status);
  return response;
}
async function terrainFile(name, size) {
  const response = await asset(name);
  const result = await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  if (result.byteLength !== size) throw new Error('Unexpected grid size for ' + name);
  return result;
}
function loadData() {
  const json = name => asset(name).then(response => response.json());
  return Promise.all([
    json('assembled.json'), json('index.geojson'), asset('observations.csv').then(r => r.text()),
    json('overlays.json'), json('farm.json'), json('tributaries.json'), json('watersheds.json'),
    terrainFile('terrain.bin', 24777500), json('cycling.json')
  ]);
}
