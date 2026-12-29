'use strict';
// NAD83 / UTM zone 10N, coordinates in meters. North is up on each source grid.
const PortGrid = (() => {
  const origin = [497500,5334800,20], width = 1600, height = 2200;
  const farmOrigin = [515980,5315975,1.25];
  const pixel = ([e,n]) => [(e-origin[0])/origin[2],(origin[1]-n)/origin[2]];
  const meter = ([x,y]) => [origin[0]+x*20,origin[1]-y*20];
  function matrix([x,y,d],[u,v,s]=origin) {
    return [d/s,0,0,d/s,(x-u)/s,(v-y)/s];
  }
  function unpack(raw) {
    if (raw.byteLength!==width*height*2) throw Error('Incorrect regional DEM size');
    const data=new Int16Array(raw);
    for (let i=0;i<data.length;i+=width) {
      for (let j=i+1;j<i+width;j++) data[j]+=data[j-1];
    }
    return data;
  }
  // Match the two triangles in each 4 × 4 cell of the Three.js plane.
  // The orthogonal grid is split along the NE–SW diagonal. The inspector
  // still reports the original 20 m sample, independent of mesh resolution.
  function meshHeight(x,y,elevation) {
    const i=4*Math.floor(x/4),j=4*Math.floor(y/4);
    const u=(x-i)/4,v=(y-j)/4;
    const ne=elevation(i+4,j),sw=elevation(i,j+4);
    if (u+v<=1) return (1-u-v)*elevation(i,j)+u*ne+v*sw;
    return (u+v-1)*elevation(i+4,j+4)+(1-v)*ne+(1-u)*sw;
  }
  function classify(f) {
    if (f.kind==='pma') return 'state';
    if (f.site==='gardiner') return 'other';
    return f.tideland ? 'tide' : 'land';
  }
  function records(sites,markers,interests) {
    if (interests.crs!=='EPSG:26910') throw Error('Unrecognized parcel coordinates');
    return sites.map((a,i)=>({
      ...a,index:i+1,marker:markers[a.id],pt:pixel(markers[a.id].xy),
      records:interests.features.filter(f=>f.site===a.id).map(f=>{
        const polys=f.geometry.type==='Polygon'?[f.geometry.coordinates]:f.geometry.coordinates;
        const rings=polys.flat().map(ring=>ring.map(pixel));
        const points=rings.flat(), x=points.map(p=>p[0]), y=points.map(p=>p[1]);
        return {...f,rings,layer:classify(f),box:[Math.min(...x),Math.min(...y),Math.max(...x),Math.max(...y)]};
      })
    }));
  }
  return {width,height,origin,farmOrigin,pixel,meter,matrix,unpack,meshHeight,classify,records};
})();
if (typeof module!=='undefined') module.exports=PortGrid;
