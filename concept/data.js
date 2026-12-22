// Published dates and proposals are intentionally separate. End dates are exclusive.
const FarmData = (() => {
  const sources = [
    ['Port of Port Townsend','Solicitation and updates','https://portofpt.com/bids-rfps-rfqs/'],
    ['Port of Port Townsend','RFP · schedule, §6 and §9','https://portofpt.com/wp-content/uploads/Shorts-RFP_FINAL.pdf'],
    ['Exhibit 4','Field map · July 2024','https://portofpt.com/wp-content/uploads/4.-Shorts-Farm-Fields.pdf'],
    ['Exhibit 6','Waterways and farm features','https://portofpt.com/wp-content/uploads/6.-Shorts-Farm-Property-Features.pdf'],
    ['Exhibit 7','Current tenants and rates','https://portofpt.com/wp-content/uploads/7.-Current-Tenants-and-Rates1.pdf'],
    ['Jefferson Land Trust','Stewardship plan · flood season, p. 5 of PDF','https://portofpt.com/wp-content/uploads/2.-ShortsFamilyFarmCE_StewardshipPlan_20161215_signed.pdf#page=5'],
    ['Farm steering committee','Farm plan · topography and habitat','https://portofpt.com/wp-content/uploads/Shorts-Family-Farm-Plan-Combined.070924.pdf#page=9'],
    ['UW · 2024','Initial conditions · soil and subsidence, pp. 47–49','https://portofpt.com/wp-content/uploads/06.06.24-ICR-Final-Updates.pdf#page=48'],
    ['Jefferson County Public Health','Historic bridge station · CHI5.3','https://www.waterqualitydata.us/provider/STORET/JCPH_WQX/JCPH_WQX-CHI5.3/'],
    ['OSU Extension · EC 1478','Soil test interpretation guide','https://s3.wp.wsu.edu/uploads/sites/2093/2024/03/SoilTestInterpretationGuideEC1478.pdf#page=2'],
    ['University of Arkansas','Nitrogen cycling under low oxygen','https://www.uaex.uada.edu/publications/pdf/FSA-2148.pdf#page=3'],
    ['Loeb et al. · Geoderma','Phosphorus release in flooded soils','https://doi.org/10.1016/j.geoderma.2008.02.009']
  ];
  const events=[
    ['issue','2026-10-23','RFP issued','Port','The Port invites proposals for farming, monitoring, research and partnerships at Short’s Family Farm.'],
    ['tour1','2026-11-13','First tour','Port','The Port scheduled its first farm tour at 11 am Pacific.'],
    ['info','2026-11-18','Information session','Port','Virtual information session at 2 pm Pacific. A recording is linked from the Port’s RFP page.'],
    ['tour2','2026-11-23','Second tour','Port','The Port scheduled its second farm tour at 1 pm Pacific.'],
    ['tour3','2026-12-11','Farm visit','Port','The third farm tour began at 1 pm Pacific. The visit identified flooded pasture as a priority for the concept.'],
    ['concept','2026-12-21','Design concept','Project','Trace the field map and connect three proposed sampling sites to a seasonal 3D model in Circaevum.'],
    ['scope','2027-01-08','Confirm scope','Target','Identify requested fields, discuss access with the Port and tenants, and check easement and permit requirements.'],
    ['draft','2027-01-19','Draft review','Target','Review the model, sampling plan, costs, agreement terms, qualifications and proposed value to the Port.'],
    ['send','2027-01-27','Send target','Target','Check addenda and email one PDF to Heron Scott. Retain the Port’s receipt confirmation. This is an internal target.'],
    ['due','2027-01-31','Proposals due','Port','Email one PDF to hscott@portofpt.com. Use the subject “Short’s Family Farm RFP – [RESPONDENT NAME]”. The RFP gives no cutoff hour.'],
    ['review','2027-02-01','Selection & negotiations','Anticipated','The Port anticipates selection and negotiations through March 31. Fieldwork requires a signed agreement and applicable approvals.','2027-04-01']
  ].map(([id,date,title,kind,detail,end])=>({id,date,title,kind,detail,end}));
  const pilot=[
    ['01','Months 1–2','Survey the farm','Confirm access and vertical control. Register field boundaries, creek cross sections and repeat survey points to one elevation datum.','Deliver a 3D terrain baseline.'],
    ['02','Months 3–5','Establish a baseline','Pair higher and lower pasture samples. Record soil nutrients, pH, redox potential and plant cover alongside creek conditions.','Map initial soil and water results.'],
    ['03','Months 6–10','Track flood pulses','Log water depth and duration. Repeat samples before, during and after inundation when access is safe. Align observations in Circaevum.','Replay flood events by field.'],
    ['04','Months 11–12','Compare field uses','Compare cover recovery, forage yield and nutrient changes by field. Review results with tenants before proposing seasonal use windows.','Deliver a field atlas and review.']
  ];
  // Units and measurement matrices are part of the record.
  const soil=[
    ['nitrate','Nitrate-N','mg/kg'],['ammonium','Ammonium-N','mg/kg'],['phosphorus','Extractable P','mg/kg'],
    ['eh','Redox potential','mV'],['ph','Soil pH',''],['depth','Standing water','cm'],['temp','Soil temperature','°C'],['duration','Inundation','hours']
  ];
  const water=[
    ['nitrate','Nitrate-N','mg/L'],['phosphate','Orthophosphate-P','mg/L'],['oxygen','Dissolved oxygen','mg/L'],
    ['temp','Water temperature','°C'],['ph','Water pH',''],['flow','Discharge','m³/s']
  ];
  const sites=[
    {id:'A',name:'Upper pasture',short:'Upper pasture',x:201,y:429,field:11,type:'Soil',metrics:soil,goal:'Use the higher western field as a reference for nutrient availability and pasture recovery.',notes:['Compare plant-available nitrogen with the lower pasture at the same sampling depth.','Record soil moisture and pH alongside nitrate and ammonium.','Pair soil tests with plant cover and forage yield to check how roots respond.']},
    {id:'B',name:'Low pasture',short:'Low pasture',x:332,y:420,field:13,type:'Soil',metrics:soil,goal:'Compare root-zone nitrogen and phosphorus before flooding, under water and after drainage.',notes:['Establish a dry baseline at the same soil depth and record plant cover.','Low oxygen can promote nitrate loss and release some iron-bound phosphorus. Test both responses.','Repeat soil tests after drawdown and compare plant recovery with the upper pasture.']},
    {id:'C',name:'Chimacum Creek',short:'Creek',x:403,y:570,type:'Water',metrics:water,goal:'Compare upstream and downstream water chemistry with nearby soil observations.',notes:['Check temperature, dissolved oxygen and dissolved nutrients during baseline flow.','A concentration change alone cannot establish nutrient export. Pair water samples with discharge.','Recheck oxygen and nutrients as ponded water drains. Compare sites at similar flow.']}
  ];
  const stages=['Dry','Flooded','Drawdown'];
  const location='Short’s Family Farm, 1720 Center Road, Chimacum, WA 98325';
  function nextDay(date){
    return new Date(Date.parse(date+'T00:00:00Z')+86400000).toISOString().slice(0,10);
  }
  function note(record) {
    const site=sites.find(s=>s.id===record.site);
    return [site.name,record.station,record.stage, ...site.metrics.filter(([key])=>record.values[key]!=null)
      .map(([key,label,unit])=>[label,record.values[key],unit].join(' ').trim()),record.method,record.notes].filter(Boolean).join(' · ');
  }
  function vevents(samples=[]){
    const rows=events.map(e=>({
      uid:'shorts-farm-'+e.id+'@floodplain.local',
      summary:'Short’s Farm · '+e.title+(e.kind==='Anticipated'?' (anticipated)':e.kind==='Target'?' (internal)':''),
      description:e.detail,dtstart:{date:e.date},dtend:{date:e.end||nextDay(e.date)},location,
      category:e.kind==='Port'||e.kind==='Anticipated'?'Farm · Port RFP':'Farm · Design',
      status:['Target','Anticipated'].includes(e.kind)?'TENTATIVE':'CONFIRMED',
      color:e.id==='due'?'#f19b64':e.kind==='Port'||e.kind==='Anticipated'?'#52bcb8':'#dcb748'
    }));
    return rows.concat(samples.map(r=>({
      uid:'shorts-sample-'+r.id+'@floodplain.local',summary:'Short’s Farm · '+r.site+' · '+r.stage+' sample',
      description:note(r),location,dtstart:{date:r.date},dtend:{date:nextDay(r.date)},status:'CONFIRMED',
      category:'Farm · Samples',color:'#89cd74'
    }))).sort((a,b)=>a.dtstart.date.localeCompare(b.dtstart.date));
  }
  function calendar(records) {
    const esc=s=>String(s).replace(/\\/g,'\\\\').replace(/\r\n|\n|\r/g,'\\n').replace(/[;,]/g,c=>'\\'+c);
    const compact=s=>s.replace(/-/g,'');
    const stamp=new Date().toISOString().replace(/[-:]/g,'').replace(/\.\d{3}/,'');
    const enc=new TextEncoder();
    const fold=line=>{
      let result='',bytes=0;
      for(const c of line){
        const n=enc.encode(c).length;
        if(bytes+n>75){result+='\r\n '; bytes=1}
        result+=c; bytes+=n;
      }
      return result;
    };
    return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Shorts Farm//Productive Floodplain//EN','CALSCALE:GREGORIAN',
      'X-WR-CALNAME:Short’s Farm · Floodplain',...records.flatMap(e=>['BEGIN:VEVENT','UID:'+esc(e.uid),'DTSTAMP:'+stamp,
      'DTSTART;VALUE=DATE:'+compact(e.dtstart.date),'DTEND;VALUE=DATE:'+compact(e.dtend.date),'SUMMARY:'+esc(e.summary),
      'DESCRIPTION:'+esc(e.description),'LOCATION:'+esc(e.location),'CATEGORIES:'+esc(e.category),'STATUS:'+e.status,'END:VEVENT']),
      'END:VCALENDAR',''].map(fold).join('\r\n');
  }
  return {sources,events,pilot,sites,stages,location,note,vevents,calendar};
})();
if(typeof module!=='undefined') module.exports=FarmData;
