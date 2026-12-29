'use strict';

// Concept sections for comparison. Geometry is illustrative, with no scale or setpoints.
// Preserve the inline diagrams when the atlas is exported. No external assets or SVG IDs.
const WaterFigures = (() => {
  const ink='#153d37', line='#2a605d', paper='#eef5ef', white='#fffef4';
  const water='#60c2bf', sea='#217f87', gold='#f1b95c', steel='#b7cdca';
  const repeat=(n,draw)=>Array.from({length:n},(_,i)=>draw(i)).join('');
  const path=(d,fill='none',stroke='none',width=1.4)=>
    `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${width}"/>`;
  const mark=(d,col=line,w=1.3)=>path(d,'none',col,w);
  const rect=(x,y,w,h,fill,stroke='none',r=0,sw=1.4)=>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`;
  const dot=(x,y,r,col=white,stroke='none')=>
    `<circle cx="${x}" cy="${y}" r="${r}" fill="${col}" stroke="${stroke}" stroke-width="1"/>`;
  const at=(x,y,content)=>`<g transform="translate(${x} ${y})">${content}</g>`;
  const fade=(opacity,content)=>`<g opacity="${opacity}">${content}</g>`;
  const label=(x,y,text,anchor='start')=>
    `<text x="${x}" y="${y}" text-anchor="${anchor}" font-family="Arial, sans-serif" font-weight="600" font-size="13" fill="${ink}">${text}</text>`;
  const callout=(d,x,y)=>mark(d,white,3)+mark(d,line,1.1)+dot(x,y,2.4,white,line);
  const pipe=d=>mark(d,ink,8)+mark(d,gold,5)+mark(d,'#ffdf98',1.4);
  const arrow=(x,y,angle=0,color=ink)=>{
    const rad=angle*Math.PI/180, dx=Math.cos(rad), dy=Math.sin(rad);
    const point=(u,v)=>[(x+u*dx-v*dy).toFixed(1),(y+u*dy+v*dx).toFixed(1)].join(' ');
    return mark('M'+point(-4,-4)+'L'+point(2,0)+'L'+point(-4,4),color,2);
  };
  const bed=(x,y,w,h)=>rect(x,y,w,h,'#e2dbc3',line)+
    repeat(Math.floor((w-h)/9),i=>mark(`M${x+4+i*9} ${y+h-2}l${h-4} -${h-4}`,'#bfaf8f',1));
  const ripple=(x,y,w)=>at(x,y,mark(`M0 0q${w/4} -2 ${w/2} 0t${w/2} 0`,white,1.6));
  const pool=(x,y,w,h)=>at(x,y,
    fade(.77,rect(0,0,w,h,water))+fade(.18,rect(0,h*.42,w,h*.58,sea))+
    fade(.12,rect(0,h*.74,w,h*.26,sea))+mark(`M0 0h${w}`,sea,1.6)+
    repeat(Math.floor(w/48),i=>ripple(4+i*48,3+(i%3)*2,23+i%2*9)));
  const scene=(desc,art)=>`<svg xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${desc}" viewBox="0 0 400 172" style="display:block;width:100%;height:auto" stroke-linejoin="round" stroke-linecap="round">
    <title>${desc}</title>${rect(0,0,400,172,paper,'none',9)}${art}</svg>`;
  const plume=(x,y)=>at(x,y,repeat(30,i=>{
    const rise=4+((i*17)%58),dx=Math.sin(i*1.7)*(14+rise*.18);
    return dot(dx.toFixed(1),-rise,1.1+(i%5)*.3,white,'#468f95');
  }));
  const diffuser=rect(-4,-8,8,9,steel,line)+rect(-24,-12,48,7,line,ink,3)+
    repeat(8,i=>dot(-18+i*5,-9,1,'#c1faf5'))+plume(0,-12);
  const air=scene('A blower feeds three submerged diffusers in a contained basin. Fine bubbles rise through the water.',
    bed(11,145,378,13)+rect(12,85,61,60,'#dddbc8',line)+
    pool(84,61,290,84)+mark('M79 49v91q0 5 5 5h290q5 0 5-5V49',ink,10)+
    mark('M79 49v90h300V49',steel,6)+
    pipe('M55 57H91Q99 57 99 65V128Q99 136 107 136H327')+
    rect(18,72,49,12,line,ink,2)+rect(22,48,36,27,steel,ink,3)+
    dot(43,58,18,'#e1ebe2',ink)+dot(43,58,12,sea,line)+
    at(43,58,repeat(5,i=>`<g transform="rotate(${i*72})">${mark('M0 0q8 -1 5 -8',white,1.8)}</g>`))+
    dot(43,58,3,gold,line)+arrow(75,57)+arrow(99,99,90)+
    [155,238,321].map(x=>at(x,136,diffuser)).join('')+
    label(13,22,'Air blower')+callout('M42 28V40',42,40)+
    label(173,22,'Fine bubbles')+callout('M215 28v10l22 29',237,67)+
    label(385,22,'Test basin','end')+callout('M355 28v12l22 12',377,52));

  const oxygen=scene('A closed oxygen contact vessel and a separate sidestream loop. Arrows show withdrawal and return.',
    bed(11,145,378,13)+pool(263,62,110,83)+
    mark('M258 47v93H378V47',ink,10)+mark('M258 47v93H378V47',steel,6)+
    pipe('M295 83H206V65H160M160 120H296')+
    arrow(231,83,180)+arrow(206,71,-90)+arrow(225,120)+arrow(283,120)+
    mark('M299 120q48 5 46-15t-38-22',sea,2)+arrow(308,83,180,sea)+
    rect(115,128,11,17,line,ink,2)+rect(157,128,11,17,line,ink,2)+
    rect(107,37,69,98,steel,ink,18)+rect(114,44,55,84,white,line,13)+
    path('M115 63h53v50q0 14-14 14h-25q-14 0-14-14Z',water)+
    mark('M115 63h53',sea)+ripple(120,67,35)+
    rect(103,50,77,6,'#809f9b',line,2)+rect(103,114,77,6,'#809f9b',line,2)+
    pipe('M36 54H72V85H109')+arrow(72,73,90)+
    dot(34,54,18,white,ink)+label(34,59,'O₂','middle')+
    repeat(12,i=>dot(128+(i*7)%26,72+(i*11)%36,1.2+(i%3)*.5,white,'#479293'))+
    mark('M134 90q10-10 19-4t-1 12',sea,1.8)+arrow(153,98,130,sea)+
    rect(208,103,20,7,line,ink,2)+dot(218,120,12,white,line)+
    path('M212 113l13 7-13 7Z',sea,line)+
    label(12,22,'Oxygen')+label(141,22,'Closed vessel','middle')+callout('M141 27v10',141,37)+
    label(384,22,'Sidestream','end')+callout('M323 28V57',323,57));

  const fountain=scene('A decorative spray in an isolated clean pond. Surface disturbance leaves the deeper water unassessed.',
    dot(325,47,21,'#f8dfa0')+
    path('M0 73Q47 31 99 65T225 67Q307 31 359 58L400 74V100H0Z','#d2e5d6')+
    path('M0 78Q41 61 96 75T252 77Q354 50 400 74V95H0Z','#a5c9b0')+
    path('M0 82H400v76H0Z','#d0bc92')+
    path('M26 82L79 136Q89 145 119 145H279Q302 145 314 136L372 82Z','#8dd9d3',line,2)+
    path('M50 106H346L314 136Q302 145 279 145H119Q89 145 79 136Z','#61bbb9')+
    path('M71 128H323L314 136Q302 145 279 145H119Q89 145 79 136Z','#48999f')+
    mark('M26 82H372',sea,1.6)+
    [0,1].map(flip=>`<g transform="translate(200 0) scale(${flip?-1:1} 1)">`+
      [113,90,64,37].map((w,i)=>{
        const jet=`M0 80Q${w*.46} ${-1-i*9} ${w} 82`;
        return mark(jet,sea,3.1)+mark(jet,white,1.25)+dot(w-6,67-i*2,2,sea)+ripple(w-10,86+i%2*4,28);
      }).join('')+'</g>').join('')+
    path('M192 80l4-12h8l4 12Z',gold,ink)+rect(174,79,52,8,line,ink,4)+rect(193,87,14,17,steel,line,3)+
    mark('M153 92h24m42 0h32M64 88h25m225 3h26',white,2)+
    label(14,21,'Surface spray')+callout('M68 27v10l35 16',103,53)+label(384,21,'Clean pond','end')+
    label(200,121,'Deep water','middle'));

  const cascade=scene('Stepped engineered flume uses an existing drop to aerate water. The structure is independent of the creek.',
    bed(12,146,376,12)+
    path('M12 66H106V91H164V116H222V141H387V146H12Z','#bfcbc0',line,1.5)+
    mark('M12 66H106V91H164V116H222V141H387',line,4)+
    path('M12 46H82q20 0 31 13l10 11h22q18 0 27 11l11 14h23q15 0 25 11l10 10H387v23H224v-25h-58V89h-58V64H12Z','#7acdc8')+
    mark('M12 46H82q20 0 31 13l10 11h22q18 0 27 11l11 14h23q15 0 25 11l10 10H387',sea,1.7)+
    [0,1,2].map(i=>at(85+i*58,50+i*25,
      mark('M0 1q17 2 25 14t25 9',white,2.1)+
      repeat(8,j=>dot(29+(j*13)%24,23+(j*7)%12,1+(j%3)*.45,white,'#419da1'))+
      mark('M31 15q9-12 15-1m-8 3 8-3',sea,1.3))).join('')+
    ripple(270,120,25)+ripple(313,121,41)+mark('M25 54H72M276 129H340',line,1.5)+arrow(72,54)+arrow(340,129)+
    mark('M30 77V137M25 77h10m-10 60h10')+arrow(30,81,-90)+arrow(30,133,90)+
    label(42,107,'Existing')+label(42,122,'drop')+label(12,23,'Built channel')+
    label(204,23,'Air entrainment')+callout('M246 30v14l-54 34',192,78));

  // Stylized foliose patches are illustrative. No observation or growth rate is implied.
  const rosette=(x,y,size,color)=>`<g transform="translate(${x} ${y}) scale(${size})">`+
    repeat(8,i=>`<g transform="rotate(${45*i})">`+
      path('M0 1Q-6-2-5-9Q-6-14-1-13Q2-17 5-10Q6-4 0 1Z',color,'#4a682c',.9)+
      mark('M0 0Q-2-4 0-9','#edf5b1',1)+'</g>')+dot(0,0,3,'#657a32')+'</g>';
  const panel=covered=>rect(0,0,91,73,'#95afaa',line,5)+rect(5,5,81,63,'#e0d4b7',line,2)+
    repeat(15,i=>dot(10+(i*27)%70,11+(i*19)%52,1+(i%2)*.5,'#ad9f80'))+
    (covered?rosette(32,28,1.2,'#a5be68')+rosette(60,46,1.1,'#d0c85e')+
      rosette(60,22,.68,'#a5be68')+rosette(25,52,.5,'#e2cc70'):'');
  const lichen=scene('Land-based observation case with a lichen panel and a separate plain comparison panel.',
    bed(12,146,376,12)+rect(44,127,12,19,steel,line)+rect(340,127,12,19,steel,line)+
    rect(28,36,344,93,'#e0f2ec',line,5)+rect(196,36,7,93,steel,line)+
    at(66,46,panel(true))+at(241,46,panel(false))+
    fade(.76,mark('M38 83l23-37M38 99l15-24M344 91l18-26M344 108l18-26',white,3))+
    rect(21,127,358,9,line,ink,2)+rect(165,119,70,7,gold,line,2)+
    label(112,23,'Lichen panel','middle')+label(286,23,'Bare control','middle'));

  const turf=repeat(28,i=>at(47+5*i,108,
    path(`M0 0q${-8+i%6} -${13+i%5} ${i%9-3} -${19+(i*13)%18}q6 12 3 28Z`,
      ['#428252','#98ba53','#699744'][i%3],'#396e46',.8)));
  const algae=scene('Contained algal turf on a removable screen. Harvest is held separately pending testing and approved disposition.',
    bed(12,146,376,12)+pool(32,62,208,66)+
    mark('M28 46v86H244V46',ink,10)+mark('M28 46v86H244V46',steel,6)+
    rect(45,114,10,13,line)+rect(177,114,10,13,line)+turf+rect(43,107,145,8,'#f5e7bd',line,2)+
    repeat(17,i=>mark(`M${49+8*i} 109v4`,line,1.2))+
    path('M196 109q16-1 18-22v-9h8v16q-3 21-26 21Z',gold,line)+
    mark('M199 65q40-59 87 1',line,2)+arrow(285,65,55)+
    path('M279 91H368L362 138H285Z','#cbd1ae',line,1.7)+
    path('M286 108q5-13 19-5q11-14 21-3q21-5 32 10l-4 19H289Z','#749a4e','#476336')+
    mark('M294 116q9-10 18-4t20 0t17 6m-40 3q10-6 21 3','#cad778',2)+
    rect(273,83,101,10,gold,ink,3)+rect(308,77,32,6,steel,line,2)+
    label(14,22,'Contained turf')+callout('M65 29v12l21 41',86,82)+
    label(385,22,'Hold harvest','end')+callout('M328 29V76',328,76));
  return Object.freeze({air,oxygen,fountain,cascade,lichen,algae});
})();
