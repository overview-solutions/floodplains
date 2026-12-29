const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const nav=require('../docs/navigation.js');

const root='https://example.org/floodplains/';
const read=part=>nav.read(new URL(part,root));
const html=fs.readFileSync(path.join(__dirname,'../docs/index.html'),'utf8');

test('A single index names each published destination exactly once and leaves the local model to the launcher',()=>{
  const list=[...html.matchAll(/data-page="([^"]+)"/g)].map(m=>m[1]);
  assert.deepEqual(list,[
    'farm','projects','pathways','fieldPlan','proposal',
    'valley','watersheds','estuary','peninsula','coast','port',
    'kelp','seaweed','mill','water','clocks','groundwater','lidar','sources'
  ]);
  assert.ok(!html.includes('Shorts-Farm.html'));
  assert.ok(html.includes('<!-- local index entry -->'));
  for(const name of ['Shorts-Farm-Field-Plan.html','Shorts-Farm-Proposal.html']){
    const companion=fs.readFileSync(path.join(__dirname,'../docs/',name),'utf8');
    assert.ok(companion.includes('href="./?index#farm"'));
    assert.ok(html.includes('href="./'+name+'"'));
  }
});
test('Legacy map links, project query and sub-sites remain distinct from new tool links',()=>{
  for (const map of ['farm','valley','estuary','peninsula','coast','watersheds','port','lidar','groundwater'])
    assert.equal(read('#'+map).map,map);
  assert.equal(read('?index#farm').index,true);
  assert.equal(read('?projects#farm').projects,true);
  assert.equal(read('?projects#coast').projects,false);
  assert.equal(read('#watersheds/chimacum').site,'chimacum');
  assert.equal(read('#port/north_beach').site,'north_beach');
  assert.equal(read('#port/herb_beck').site,'herb_beck');
  assert.equal(read('#unknown').map,'farm');
});
test('Direct study links restore only one dialog and put field-dependent data on the farm',()=>{
  assert.equal(read('?clocks&pathways#farm').modal,'clocks');
  assert.equal(read('?pathways#port/mill').map,'farm');
  assert.equal(read('?index&clocks#farm').index,false);
  const target=read('?water=cascade&setting=mill#port/mill');
  assert.deepEqual([target.modal,target.map,target.site,target.system,target.setting],['water','port','mill','cascade','mill']);
});
test('Map history preserves the deployment path and unrelated parameters while clearing previous tools',()=>{
  const url=root+'?custom=a&index&projects&pathways&water=air&setting=mill&clocks#farm';
  assert.equal(nav.address(url,'watersheds/chimacum',false),'/floodplains/?custom=a#watersheds/chimacum');
  assert.equal(nav.address(url,'farm',true),'/floodplains/?custom=a&projects#farm');
  assert.equal(nav.address(url,'port/kelp',true),'/floodplains/?custom=a#port/kelp');
  assert.equal(nav.address(root,'lidar',false),'/floodplains/#lidar');
  assert.equal(nav.address(root,'farm',true,'pathways'),'/floodplains/?projects&pathways#farm');
  assert.equal(nav.address(root,'port/north_beach',false,'clocks'),'/floodplains/?clocks#port/north_beach');
});
test('Index searches ignore word order and punctuation and resolve specific subviews',()=>{
  assert.ok(nav.matches('Short’s Farm Fields & pricing','PRICING shorts'));
  assert.ok(nav.matches('Creek buffer acres','buffer Creek'));
  assert.equal(nav.matches('Paper mill discharge','mill shoreline'),false);
  for (const [group,query,target] of [['projects','lagoon',2],['projects','core',0],['water','lichen','lichen'],
    ['water','waterfall','cascade'],['water','bubbles','air'],['kelp','north beach','north_beach'],
    ['pathways','mustard','mustard'],['clocks','crop rotation','crop'],['clocks','tides','tide']]){
    assert.equal(nav.target(group,query)[0],target);
  }
  assert.equal(nav.target('water',''),undefined);
});
