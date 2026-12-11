(function(){
  var H=window.R6H,esc=H.esc;window.R6page=window.R6page||{};
  function re(str){return new RegExp(str.replace(/[.*+?^${}()|[\]\\]/g,'\\$&').replace(/\s+/g,'\\s+'))}
  function sub(s,from,to){var r=typeof from==='string'?re(from):from;if(!r.test(s))console.warn('camp patch missed',String(from).slice(0,60));return s.replace(r,function(){return to})}
  function die(n,fill,stroke,txt){return '<svg width="52" height="58" viewBox="0 0 48 54" aria-hidden="true"><polygon points="24,2 45,22 24,52 3,22" fill="'+fill+'" stroke="'+stroke+'" stroke-width="1.5"/><path d="M24 2L16 26 24 32 32 26zM3 22l13 4M45 22l-13 4M24 32v20" stroke="'+stroke+'" stroke-width="1" fill="none" opacity=".7"/><text x="24" y="28" text-anchor="middle" font-family="Roboto, sans-serif" font-size="10" font-weight="700" fill="'+txt+'">'+n+'</text></svg>'}
  function mod(n){return Math.floor((n-10)/2)}
  window.R6page.camp=function(raw,M,D){
    var ch=D.ch,sh=D.sh,cls=D.cls||{},lv=ch.level||1,out=raw,C=window.R6C,U=H.U;
    var hd=parseInt(String(cls.hit_die||'').replace(/\D/g,''))||8,used=parseInt(sh.hit_dice_used)||0,hdL=Math.max(0,lv-used);
    var con=mod(parseInt((ch.ability_scores||{}).con)||10);
    // remove mockup control
    out=out.replace(/<div style="max-width: 1368px; margin: 22px auto 0;[^>]*>[\s\S]*?Night, 10:05 PM<\/button><\/div>/,'');
    // figures
    var cx=function(p){var sx=p.gender==='female'?'f':p.gender==='non-binary'?'nb':'m';return (D.partyPhotos&&D.partyPhotos[p.id])||(R6ROOT+'assets/images/species/sp-'+p.species+'-'+sx+'.png')};
    function pets(list,offs){return list.slice(0,offs.length).map(function(a,i){var o=offs[i],nm=a.nickname||a.name;return '<div class="r4-pet r4-tipwrap" style="left: '+o[0]+'px; top: '+o[1]+'px; width: '+o[2]+'px; height: '+o[2]+'px; background-image: url('+(a.image_url?H.img(a.image_url):'')+')"><span class="t">'+esc(nm)+'</span><span class="r4-tip">'+esc(nm)+(a.description?': '+esc(a.description):'')+'</span></div>'}).join('')}
    var figs='',others=(D.party||[]).slice(0,2),pos=[[34.4,220,92,115],[21.9,330,108,135]],po=[[-36,64,50],[-66,0,54],[80,-20,46]];
    others.forEach(function(p,i){var ps=(D.partyAtts&&D.partyAtts[p.id])||[];figs+='<div class="c5-fig" style="left: '+pos[i][0]+'%; top: '+pos[i][1]+'px"><div class="pic" style="width: '+pos[i][2]+'px; height: '+pos[i][3]+'px; background-image: url('+cx(p)+')">'+pets(ps,po)+'</div><span class="nm">'+esc(String(p.name).split(' ')[0])+'</span></div>'});
    figs+='<div class="c5-fig" style="left: 71.6%; top: 300px"><div class="pic" style="width: 118px; height: 147px; background-image: url('+M.photo+')">'+pets(D.atts||[],[[90,90,50],[92,-16,46]])+'</div><span class="nm">'+esc(String(ch.name).split(' ')[0])+' (you)</span></div>';
    out=out.replace(/<div class="c5-fig"[\s\S]*?(?=<div class="c5-panel">)/,figs+' ');
    // short rest: dice
    var dice='';
    for(var i=0;i<hdL;i++)dice+='<button class="r4-die" onClick="{{spend'+i+'}}" style="cursor: pointer"><sc-if value="{{d'+i+'on}}" hint-placeholder-val="{{ true }}">'+die(hd,'#f59e0b','#7c2d12','#3b1d0a')+'</sc-if><sc-if value="{{d'+i+'off}}" hint-placeholder-val="{{ false }}">'+die(hd,'#2c3757','#47547f','#6b79a1')+'</sc-if><span>{{d'+i+'lbl}}</span></button>';
    for(var k=0;k<Math.min(used,lv);k++)dice+='<div class="r4-die" style="opacity: .45">'+die(hd,'#2c3757','#47547f','#6b79a1')+'<span>spent</span></div>';
    if(!dice)dice='<div style="font-size: 14px; color: #c3cadb">No Hit Dice left.</div>';
    out=out.replace(/<button class="r4-die" onClick="\{\{spend1\}\}"[\s\S]*?<span>spent<\/span><\/div>/,dice);
    out=sub(out,'You have 1 of 2 Hit Dice.','You have '+hdL+' of '+lv+' Hit Dice.');
    out=sub(out,'<div style="position: absolute; inset: 0 auto 0 0; width: 65%; background: #d62b2b"></div><sc-if value="{{spent}}" hint-placeholder-val="{{ false }}"><div class="c5-grow" style="position: absolute; top: 0; bottom: 0; left: 65%; width: 15%; background: #22c55e"></div><div class="c5-grow c5-stripe" style="position: absolute; top: 0; bottom: 0; left: 80%; width: 20%"></div></sc-if>','<div style="position: absolute; inset: 0 auto 0 0; width: {{hpPct}}; background: #d62b2b"></div><sc-if value="{{spent}}" hint-placeholder-val="{{ false }}"><div class="c5-grow" style="position: absolute; top: 0; bottom: 0; left: {{hpPct}}; width: {{g1w}}; background: #22c55e"></div><div class="c5-grow c5-stripe" style="position: absolute; top: 0; bottom: 0; left: {{g2l}}; width: {{g2w}}"></div></sc-if>');
    // long rest: hp card
    out=sub(out,'</span><span style="color: #9aa5c2">13</span>','</span><span style="color: #9aa5c2">{{hpCur}}</span>');
    out=sub(out,'color: #4ade80">20</span>','color: #4ade80">{{hpMax}}</span>');
    out=sub(out,'<div style="position: absolute; inset: 0 auto 0 0; width: 65%; background: #d62b2b"></div><div class="{{fillCls}}" style="position: absolute; top: 0; bottom: 0; left: 65%; width: 35%;','<div style="position: absolute; inset: 0 auto 0 0; width: {{hpPct}}; background: #d62b2b"></div><div class="{{fillCls}}" style="position: absolute; top: 0; bottom: 0; left: {{hpPct}}; width: {{hpRest}};');
    // long rest: other cards
    var prog=(cls.spell_slot_progression||{})[String(lv)]||[],spent=sh.spell_slots||{},tot=0,left=0;
    prog.forEach(function(m,i){if(!m)return;tot+=m;left+=m-Math.min(m,parseInt(spent[String(i+1)])||0)});
    var cards='';
    if(tot){var sl='';for(var q=0;q<tot;q++)sl+='<span class="r4-slot {{slotCls}}" style="background: #00bfff; box-shadow: 0 0 14px #00bfff; animation-delay: '+(q*0.25).toFixed(2)+'s"></span>';
      cards+='<div class="c5-card" style="border-color: #00bfff66"><div style="height: 52px; display: flex; align-items: center; gap: 8px">'+sl+'</div><b style="font-size: 15px">'+tot+' spell slot'+(tot>1?'s':'')+'</b><span style="font-size: 12.5px; color: #c3cadb">'+left+' now, '+(tot-left?(tot-left===tot&&tot>1?'all':'')+' come back':'all still here')+'</span></div>'}
    var LU=Array.isArray(cls.limited_use_features)?cls.limited_use_features:[],lus=sh.limited_use_spent||{};
    LU.forEach(function(f){var m=f.max_at_level||{},mx=0;Object.keys(m).map(Number).sort(function(a,b){return a-b}).forEach(function(k){if(k<=lv)mx=m[k]});if(!mx)return;var u=Math.min(mx,parseInt(lus[f.name])||0);
      cards+='<div class="c5-card" style="border-color: #60a5fa66"><div style="height: 52px; display: flex; align-items: center; gap: 8px"><span style="color: #60a5fa; display: inline-flex">'+H.svg(C.I.star,40,2)+'</span><span style="font-size: 24px; font-weight: 700; color: #60a5fa">x'+mx+'</span></div><b style="font-size: 15px">'+esc(f.name)+'</b><span style="font-size: 12.5px; color: #c3cadb">'+(u?u+' used, ':'')+'all '+mx+' again</span></div>'});
    var hds='';for(var z=0;z<lv;z++)hds+=die(hd,'#f59e0b','#7c2d12','#3b1d0a');
    cards+='<div class="c5-card" style="border-color: #f59e0b66"><div style="height: 52px; display: flex; align-items: center; gap: 8px">'+hds+'</div><b style="font-size: 15px">Hit Dice</b><span style="font-size: 12.5px; color: #c3cadb">All come back, so '+lv+' of '+lv+'</span></div>';
    out=out.replace(/<div class="c5-card" style="border-color: #00bfff66">[\s\S]*?<\/sc-if>\s*(?=<div class="c6-btns")/,cards+'</sc-if> ');
    // script
    out=sub(out,"start: 1085","start: "+(D.clockMin!=null?(Math.round(D.clockMin)%1440):1085));
    out=sub(out,"spent: false, go: false, start","spent: false, sp: [], go: false, start");
    var base=D.clockMin!=null?Math.floor(D.clockMin/1440)*1440:0;
    out=sub(out,"tbDate: nextDay ? 'Starday, Julisun 10' : 'Frogday, Julisun 9'","tbDate: (window.AnavaleCal ? window.AnavaleCal.dateStr(window.AnavaleCal.parts("+base+" + at)) : '')");
    var sp='';for(var j=0;j<hdL;j++)sp+="spend"+j+": () => { const a = (S.sp||[]).slice(); a["+j+"] = !a["+j+"]; this.setState({ sp: a }); }, d"+j+"on: !(S.sp||[])["+j+"], d"+j+"off: !!(S.sp||[])["+j+"], d"+j+"lbl: (S.sp||[])["+j+"] ? 'tap to undo' : 'tap me', ";
    var pre="const nSp = (S.sp||[]).filter(Boolean).length, MXH = this.HPMAX, cu0 = S.cur, rem0 = Math.max(0, MXH - cu0), mnH = nSp * "+Math.max(1,1+con)+", mxH = nSp * "+Math.max(1,hd+con)+", g1 = Math.min(rem0, mnH), g2 = Math.min(rem0 - g1, Math.max(0, mxH - mnH)); v.g1w = (g1 / MXH * 100) + '%'; v.g2l = ((cu0 + g1) / MXH * 100) + '%'; v.g2w = (g2 / MXH * 100) + '%'; v.hpRest = (rem0 / MXH * 100) + '%'; ";
    out=sub(out,"const r = {",pre+"const r = {");
    out=sub(out,"spend1: () => this.setState({ spent: !S.spent }), spent: S.spent, d1on: !S.spent, d1off: S.spent, d1lbl: S.spent ? 'tap to undo' : 'tap me', healLine: S.spent ? '1d10 + 2 = 3 to 12 HP' : 'Tap a die to see what it heals', healCol: S.spent ? '#4ade80' : '#e8e8f0', shortNote: S.spent ? \"You'd end between 16 and 20 HP. Roll your d10 at the table and add 2.\" : 'Each die heals 1d10 + 2 (the +2 is your CON). Roll it at the table.',",
      sp+"spent: nSp > 0, healLine: nSp ? (nSp + 'd"+hd+" + ' + nSp * "+con+" + ' = ' + mnH + ' to ' + mxH + ' HP') : 'Tap a die to see what it heals', healCol: nSp ? '#4ade80' : '#e8e8f0', shortNote: nSp ? (\"You'd end between \" + Math.min(MXH, cu0 + mnH) + ' and ' + Math.min(MXH, cu0 + mxH) + ' HP. Roll your d"+hd+" at the table and add "+con+".') : 'Each die heals 1d"+hd+" + "+con+" (the "+(con>=0?'+':'')+con+" is your CON). Roll it at the table.',");
    out=sub(out,"reset: () => this.setState({ spent: false, go: false })","reset: () => this.setState({ spent: false, sp: [], go: false })");
    return out;
  };
})();
