(function(){
  var H=window.R6H,esc=H.esc;window.R6page=window.R6page||{};
  function re(str){return new RegExp(str.replace(/[.*+?^${}()|[\]\\]/g,'\\$&').replace(/\s+/g,'\\s+'))}
  function sub(s,from,to){var r=typeof from==='string'?re(from):from;if(!r.test(s))console.warn('camp patch missed',String(from).slice(0,60));return s.replace(r,function(){return to})}
  function die(n,fill,stroke,txt){return '<svg width="52" height="58" viewBox="0 0 48 54" aria-hidden="true"><polygon points="24,2 45,22 24,52 3,22" fill="'+fill+'" stroke="'+stroke+'" stroke-width="1.5"/><path d="M24 2L16 26 24 32 32 26zM3 22l13 4M45 22l-13 4M24 32v20" stroke="'+stroke+'" stroke-width="1" fill="none" opacity=".7"/><text x="24" y="28" text-anchor="middle" font-family="Roboto, sans-serif" font-size="10" font-weight="700" fill="'+txt+'">'+n+'</text></svg>'}
  function mod(n){return Math.floor((n-10)/2)}
  // ---- Illustrated party scene -------------------------------------------------------------
  // Positions are percentages of the painting (assets/party-camp.webp, 1536x864). Name tags sit on each
  // painted figure. A new party member or companion that is not in the painting falls back gracefully:
  // a new PC turns the whole scene back into portrait cards; a new companion gets a small round badge.
  var PARTY_SCENE={
    img:function(){return R6BASE+'assets/party-camp.webp'},
    pcs:{'hana-sable-9fb5b3':[27,60],'visenya-oryn-d961fb':[44,59],'kael-evander-a2382a':[72,60]},
    pets:{'meeko-raccoon':[22,41.5,'hana-sable-9fb5b3'],'drogon-tinywing':[13,58,'hana-sable-9fb5b3'],'giggie-draft-horse':[16,22,'hana-sable-9fb5b3'],
      'pseudodragon-visenya':[37,47.5,'visenya-oryn-d961fb'],'evie-hawk':[90,41.5,'kael-evander-a2382a'],'fibi-cat':[91,57,'kael-evander-a2382a']},
    fire:[51,64],
    // faces at night: [x%, y%, width%, height%] of the soft firelit spots that keep faces readable
    faces:[[27,30,13,24],[43,22,13,24],[71,25,13,24],[21,36,9,12],[13,50,10,14],[36,40,9,12],[89,33,8,14],[91,50,10,10]],
    litMask:function(){var g=this.faces.map(function(f){return 'radial-gradient(ellipse '+f[2]/2+'% '+f[3]/2+'% at '+f[0]+'% '+f[1]+'%, #000 30%, transparent 100%)'}).join(', ');return '-webkit-mask-image: '+g+'; mask-image: '+g}
  };
  function partyScene(D,ch){
    var S=PARTY_SCENE,all=[ch].concat(D.party||[]);
    if(!all.length||all.some(function(p){return !S.pcs[p.id]}))return '';
    var o='<div class="c5-pl">';
    // fire glow and sparks, placed on the painted fire
    o+='<div class="c5-pfire" style="left: '+S.fire[0]+'%; top: '+S.fire[1]+'%"></div><div class="c5-pfire c5-pfire-n" style="left: '+S.fire[0]+'%; top: '+S.fire[1]+'%; opacity: {{opN}}"></div>';
    [[-12,0],[-2,.8],[10,1.5],[-6,2],[4,.4]].forEach(function(k){o+='<div class="r4-spark" style="left: calc('+S.fire[0]+'% + '+k[0]+'px); top: calc('+(S.fire[1]-3)+'% ); animation-delay: '+k[1]+'s"></div>'});
    var extra={};
    all.forEach(function(p){
      var me=p.id===ch.id,at=S.pcs[p.id],nm=String(p.name).split(' ')[0];
      o+='<div class="c5-ptag'+(me?' me':'')+'" style="left: '+at[0]+'%; top: '+at[1]+'%">'+esc(nm)+(me?' (you)':'')+'</div>';
      var list=me?(D.atts||[]):((D.partyAtts&&D.partyAtts[p.id])||[]);
      list.filter(function(a){return a.active!==false&&a.attachment_type==='character'}).forEach(function(a){
        var nm2=a.nickname||a.name,tip='<span class="r4-tip">'+esc(nm2)+(a.nickname&&a.name?', '+esc(a.name):'')+(a.description?': '+esc(a.description):'')+'</span>',pp=a.entity_id&&S.pets[a.entity_id];
        if(pp)o+='<div class="c5-ppet r4-tipwrap" style="left: '+pp[0]+'%; top: '+pp[1]+'%"><span class="t">'+esc(nm2)+'</span>'+tip+'</div>';
        else{var n=extra[p.id]=(extra[p.id]||0)+1;o+='<div class="c5-ppet c5-pnew r4-tipwrap" style="left: calc('+at[0]+'% + '+(n*44-4)+'px); top: calc('+at[1]+'% - 64px); background-image: url('+(a.image_url?H.img(H.sm(a.image_url)):'')+')"><span class="t">'+esc(nm2)+'</span>'+tip+'</div>'}
      });
    });
    return o+'</div>';
  }
  function partyCss(){
    if(document.getElementById('c5-party-css'))return;
    var st=document.createElement('style');st.id='c5-party-css';
    st.textContent=[
      '.c5-scene.c5-party{background:#0a0a0f;height:780px}',
      '.c5-party>.bg,.c5-party>.c5-pl{inset:auto;left:0;top:12px;width:100%;height:auto;aspect-ratio:16/9;background-size:100% 100%;background-position:0 0}',
      '.c5-party>.bg{-webkit-mask-image:linear-gradient(180deg,#000 88%,transparent);mask-image:linear-gradient(180deg,#000 88%,transparent)}',
      '.c5-party>.r4-fglow,.c5-party>.r4-spark,.c5-party .r4-star{display:none}',
      // Keep the painted party clear: soften the time-of-day tints and fade them out over the middle band
      '.c5-party>.bg[style*="hue-rotate(-12deg)"]{filter:saturate(1.08) brightness(.94) sepia(.1) !important}',
      '.c5-party>.bg[style*="sepia(.14)"]{filter:none !important}',
      '.c5-party>.bg[style*="mix-blend-mode"]{-webkit-mask-image:radial-gradient(ellipse 62% 38% at 50% 46%,rgba(0,0,0,.18),rgba(0,0,0,.18) 45%,#000 100%);mask-image:radial-gradient(ellipse 62% 38% at 50% 46%,rgba(0,0,0,.18),rgba(0,0,0,.18) 45%,#000 100%)}',
      '.c5-party>.c5-nightlit{filter:brightness(.92) sepia(.22) saturate(1.05)}',
      '.c5-party>.c5-night{filter:brightness(.78) saturate(.85) contrast(1.04)}',
      '.c5-party>.c5-nightwash{-webkit-mask-image:radial-gradient(ellipse 60% 36% at 50% 46%,rgba(0,0,0,.45),rgba(0,0,0,.5) 50%,#000 100%);mask-image:radial-gradient(ellipse 60% 36% at 50% 46%,rgba(0,0,0,.45),rgba(0,0,0,.5) 50%,#000 100%)}',
      '.c5-party>.c5-nightwash{background:radial-gradient(ellipse 30% 30% at 51% 62%,transparent,rgba(12,18,52,.35) 60%),linear-gradient(180deg,rgba(20,28,84,.62),rgba(28,36,92,.42) 55%,rgba(14,16,40,.5));mix-blend-mode:multiply}',
      '.c5-pl{position:absolute;z-index:2;pointer-events:none}',
      '.c5-pl>*{pointer-events:auto}',
      '.c5-pfire{position:absolute;width:30%;aspect-ratio:16/9;transform:translate(-50%,-55%);border-radius:50%;pointer-events:none !important;background:radial-gradient(ellipse at 50% 60%,rgba(255,150,50,.32),rgba(255,90,20,.1) 45%,transparent 70%);mix-blend-mode:screen;animation:c5flick 2.6s ease-in-out infinite alternate}',
      '.c5-pfire-n{width:46%;background:radial-gradient(ellipse at 50% 58%,rgba(255,150,60,.55),rgba(255,100,30,.22) 40%,transparent 70%)}',
      '@keyframes c5flick{from{filter:brightness(.9)}to{filter:brightness(1.15)}}',
      '.c5-ptag{position:absolute;transform:translate(-50%,-50%);font-size:13px;font-weight:700;padding:3px 10px;border-radius:999px;background:rgba(10,10,15,.82);color:#e8e8f0;white-space:nowrap;box-shadow:0 4px 10px rgba(0,0,0,.5)}',
      '.c5-ptag.me{box-shadow:0 0 0 2px #f0b429,0 4px 10px rgba(0,0,0,.5)}',
      '.c5-ppet{position:absolute;width:0;height:0;cursor:default}',
      '.c5-ppet .t{position:absolute;left:0;top:0;transform:translate(-50%,-50%);font-size:11px;font-weight:700;padding:1px 7px;border-radius:999px;background:#22c55e;color:#0a0a0f;white-space:nowrap;box-shadow:0 3px 8px rgba(0,0,0,.45)}',
      '.c5-ppet .r4-tip{top:14px}',
      '.c5-pnew{width:40px;height:40px;transform:translate(-50%,-50%);border-radius:50%;border:2px solid #121829;box-shadow:0 0 0 2px #4ade80,0 6px 12px rgba(0,0,0,.6);background-size:cover;background-position:center}',
      '.c5-pnew .t{left:50%;top:100%;transform:translateX(-50%);margin-top:3px}',
      '@media (max-width: 1000px){.c5-scene.c5-party{height:auto}.c5-party>.bg,.c5-party>.c5-pl{top:var(--c5top)}.c5-scene.c5-party{--c5top:64px}.c5-scene.c5-party .c5-panel{margin-top:calc(56.25% + var(--c5top) - 40px)}}',
      '@media (max-width: 700px){.c5-scene.c5-party{--c5top:92px}}',
      '@media (max-width: 700px){.c5-ptag{font-size:10px;padding:2px 7px}.c5-ppet .t{font-size:9px;padding:0 5px}}'
    ].join('\n');
    document.head.appendChild(st);
  }
  window.R6page.camp=function(raw,M,D){
    var ch=D.ch,sh=D.sh,cls=D.cls||{},lv=ch.level||1,out=raw,C=window.R6C,U=H.U;
    var hd=parseInt(String(cls.hit_die||'').replace(/\D/g,''))||8,used=parseInt(sh.hit_dice_used)||0,hdL=Math.max(0,lv-used);
    var con=mod(parseInt((ch.ability_scores||{}).con)||10);
    // remove mockup control
    out=out.replace(/<div style="max-width: 1368px; margin: 22px auto 0;[^>]*>[\s\S]*?Night, 10:05 PM<\/button><\/div>/,'');
    // figures
    var cx=function(p){var sx=p.gender==='female'?'f':p.gender==='non-binary'?'nb':'m';return (D.partyPhotos&&H.sm(D.partyPhotos[p.id]))||(R6ROOT+'assets/images/species/sp-'+p.species+'-'+sx+'.webp')};
    function pets(list,offs){return list.slice(0,offs.length).map(function(a,i){var o=offs[i],nm=a.nickname||a.name;return '<div class="r4-pet r4-tipwrap" style="left: '+o[0]+'px; top: '+o[1]+'px; width: '+o[2]+'px; height: '+o[2]+'px; background-image: url('+(a.image_url?H.img(H.sm(a.image_url)):'')+')"><span class="t">'+esc(nm)+'</span><span class="r4-tip">'+esc(nm)+(a.description?': '+esc(a.description):'')+'</span></div>'}).join('')}
    var figs='',others=(D.party||[]).slice(0,2),pos=[[34.4,220,92,115],[21.9,330,108,135]],po=[[-36,64,50],[-66,0,54],[80,-20,46]];
    others.forEach(function(p,i){var ps=(D.partyAtts&&D.partyAtts[p.id])||[];figs+='<div class="c5-fig" style="left: '+pos[i][0]+'%; top: '+pos[i][1]+'px"><div class="pic" style="width: '+pos[i][2]+'px; height: '+pos[i][3]+'px; background-image: url('+cx(p)+')">'+pets(ps,po)+'</div><span class="nm">'+esc(String(p.name).split(' ')[0])+'</span></div>'});
    figs+='<div class="c5-fig" style="left: 71.6%; top: 300px"><div class="pic" style="width: 118px; height: 147px; background-image: url('+H.sm(M.photo)+')">'+pets(D.atts||[],[[90,90,50],[92,-16,46]])+'</div><span class="nm">'+esc(String(ch.name).split(' ')[0])+' (you)</span></div>';
    // Illustrated party scene (DM ask 2026-12-21, requests 32ba8954): when everyone in this party is painted
    // into PARTY_SCENE, swap the portrait cards for the painting and put name tags on the painted figures.
    var ps0=partyScene(D,ch);
    if(ps0){figs=ps0;out=out.replace('<div class="c5-scene">','<div class="c5-scene c5-party">');
      out=out.split('/_blob/ed9ca43dd5c05744f7dcedbcd2dcad2b').join(PARTY_SCENE.img());
      out=out.replace(/<div class="bg" style="background-image: url\(\/_blob\/ace63c8d321fd35328b567a16e396ecf\); opacity: \{\{opN\}\}">/,'<div class="bg c5-night" style="background-image: url('+PARTY_SCENE.img()+'); opacity: {{opN}}"></div><div class="bg c5-nightwash" style="opacity: {{opN}}"></div><div class="bg c5-nightlit" style="background-image: url('+PARTY_SCENE.img()+'); opacity: {{opN}}; '+PARTY_SCENE.litMask()+'">');
      partyCss()}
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
