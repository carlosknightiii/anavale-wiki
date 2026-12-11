(function(){
  var C=window.R6C,H=window.R6H,esc=H.esc,svg=H.svg,U=H.U,MUT='#9aa5c2';
  window.R6page=window.R6page||{};
  function cap(s){return String(s||'').replace(/-/g,' ').replace(/\b\w/g,function(c){return c.toUpperCase()})}
  function row(l,v){return '<div style="display: flex; gap: 8px; font-size: 13px; line-height: 1.4"><span style="flex: none; width: 92px; color: '+MUT+'">'+l+'</span><span style="color: #e8e8f0">'+v+'</span></div>'}
  function avatar(url,name,sz){return url?'<img src="'+esc(url)+'" alt="'+esc(name)+'">':'<span style="display:flex;width:100%;height:100%;align-items:center;justify-content:center;background:#1e2a4a;color:#fff;font-weight:700;font-size:'+Math.round(sz*.4)+'px">'+esc(String(name).charAt(0).toUpperCase())+'</span>'}
  function die(n){return '<svg width="32" height="32" viewBox="0 0 44 44" aria-hidden="true"><path d="M22 3l17 15-17 23L5 18z" fill="#e8a33a" stroke="#7c3f0a" stroke-width="2"/><path d="M5 18l17 6 17-6M22 24v17" stroke="#7c3f0a" stroke-width="1.6" fill="none"/><text x="22" y="20" text-anchor="middle" font-family="Roboto" font-weight="700" font-size="10" fill="#3b1d04">'+n+'</text></svg>'}
  function featMax(f,lv){var m=f.max_at_level||{},best=0;Object.keys(m).map(Number).sort(function(a,b){return a-b}).forEach(function(k){if(k<=lv)best=m[k]});return best}
  window.R6page.home=function(raw,M,D){
    var ch=D.ch,sh=D.sh,cls=D.cls||{},lv=ch.level||1,L=D.loc,h='';
    var pin='<svg width="34" height="34" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 22s7-6.2 7-12a7 7 0 10-14 0c0 5.8 7 12 7 12z" fill="#fff7e0" stroke="#0b3b36" stroke-width="1.4"/><circle cx="12" cy="10" r="3.1" fill="#f87171" stroke="#7f1d1d" stroke-width="1"/><circle cx="11" cy="9" r="1" fill="#fecaca"/></svg>';
    if(L){
      var para=String(L.summary||'').split(/\n\s*\n/)[0],img=H.img(L.image);
      var nNotes=(D.notes||[]).filter(function(n){return (String(n.title||'')+' '+String(n.content||'')).toLowerCase().indexOf(String(L.name).toLowerCase())>=0}).length;
      h+='<div style="position: relative"><button onClick="{{toggleLoc}}" class="h6-loc" aria-label="You are in '+esc(L.name)+'. Tap for a quick look">'+(img?'<img src="'+esc(img)+'" alt="">':'')+'<div class="sh"></div>'
       +'<div style="position: relative; height: 100%; display: flex; align-items: center; gap: 18px; padding: 0 26px 30px"><span class="h6-pin">'+pin+'</span><div><div class="r4-eyebrow" style="color: #dde1ec">YOU ARE IN</div><div class="r4-h h6-locname" style="font-size: 34px; line-height: 1.1; text-shadow: 0 3px 12px #000">'+esc(L.name)+'</div><div style="font-size: 14px; color: #dde1ec; text-shadow: 0 2px 8px #000">'+esc(cap(L.region))+'</div></div></div>'
       +'<span class="hint">'+C.book+'Tap for a quick look</span></button>'
       +'<sc-if value="{{locOpen}}" hint-placeholder-val="{{ false }}"><div class="h6-ql" role="dialog" aria-label="Quick look: '+esc(L.name)+'" style="transform: translate({{qdx}}px, {{qdy}}px)"><div class="im" onPointerDown="{{qlDown}}">'+(img?'<img src="'+esc(img)+'" alt="" draggable="false">':'')+'<span class="grip">&#10303; Drag to move</span><button onClick="{{toggleLoc}}" class="x" aria-label="Close">&#215;</button></div>'
       +'<div class="bd"><div class="r4-eyebrow" style="color: #9aa5c2">QUICK LOOK · WHERE YOU ARE</div><div class="r4-h" style="font-size: 26px">'+esc(L.name)+'</div><div style="font-size: 14px; color: #c3cadb">'+esc(cap(L.region))+'</div>'
       +'<p style="margin: 0; font-size: 15px; line-height: 1.55; color: #e8e8f0">'+esc(para)+'</p>'
       +'<div style="font-size: 13px; color: #9aa5c2">You have <a href="#notes" class="h6-link">'+nNotes+' journal note'+(nNotes===1?'':'s')+'</a> about this place.</div>'
       +'<div class="acts"><a href="#notes">Your notes here</a></div></div></div></sc-if></div>';
    }
    // conditions card
    var cr='';
    M.conds.forEach(function(k){var c=C.COND.filter(function(x){return x[0]===k})[0];if(!c)return;
      cr+='<div style="display: flex; gap: 12px; align-items: center; margin-bottom: 8px"><span style="width: 46px; height: 46px; border-radius: 50%; background: #0a0a0f; border: 2px solid '+c[3]+'; color: '+c[3]+'; display: flex; align-items: center; justify-content: center; flex: none">'+C.condSvg[k].replace('width="17" height="17"','width="26" height="26"')+'</span><div><b style="font-size: 17px; color: '+c[3]+'">'+c[1]+'</b><div style="font-size: 13.5px; color: #dde1ec; line-height: 1.4">'+c[5]+'</div></div></div>'});
    var cond='<div class="h-card r4-frame" style="border: 3px solid '+(cr?'#22c55e':'#2c3757')+'"><div class="r4-eyebrow" style="color: '+MUT+'; margin-bottom: 8px">ON YOU RIGHT NOW</div>'+(cr||'<div style="font-size: 14px; color: #c3cadb">Nothing. You feel fine.</div>')+'<a href="#conditions" style="display: inline-block; margin-top: 8px; font-size: 13px" class="h6-link">How conditions work</a></div>';
    // rest card
    var res='',prog=(cls.spell_slot_progression||{})[String(lv)]||[],spent=sh.spell_slots||{},tot=0,left=0;
    prog.forEach(function(m,i){if(!m)return;var sp=Math.min(m,parseInt(spent[String(i+1)])||0);tot+=m;left+=m-sp});
    if(tot)res+='<div class="h6-res"><img src="'+U('spellcasting')+'" alt=""><div style="flex: 1"><b>Spell slots</b> <span style="font-size: 13px; color: '+MUT+'">'+left+' of '+tot+'</span></div>'+H.pips(tot,left,'#60a5fa')+'</div>';
    var LU=Array.isArray(cls.limited_use_features)?cls.limited_use_features:[],lus=sh.limited_use_spent||{};
    LU.forEach(function(f){var mx=featMax(f,lv);if(!mx)return;var l=mx-Math.min(mx,parseInt(lus[f.name])||0);
      res+='<div class="h6-res"><span style="flex: none; width: 34px; display: flex; justify-content: center; color: #4ade80">'+svg(C.I.star,26,2)+'</span><div style="flex: 1"><b>'+esc(f.name)+'</b> <span style="font-size: 13px; color: '+MUT+'">'+l+' of '+mx+'</span></div>'+H.pips(mx,l,'#4ade80')+'</div>'});
    var hd=parseInt(String(cls.hit_die||'').replace(/\D/g,''))||8,hdL=Math.max(0,lv-(parseInt(sh.hit_dice_used)||0));
    res+='<div class="h6-res"><span style="flex: none; width: 34px; display: flex; justify-content: center">'+die(hd)+'</span><div style="flex: 1"><b>Hit Dice</b> <span style="font-size: 13px; color: '+MUT+'">'+hdL+' of '+lv+'</span></div>'+H.pips(lv,hdL,'#fb923c')+'</div>';
    var rest='<div class="h-card r4-frame" style="border: 3px solid #2c3757"><div class="r4-eyebrow" style="color: '+MUT+'; margin-bottom: 2px">LEFT UNTIL YOUR LONG REST</div>'+res+'</div>';
    // party
    var pcs=(D.party||[]).map(function(p){var s=D.partySheets&&D.partySheets[p.id]||{},mx=Math.max(1,(parseInt(s.hp_max)||0)+(parseInt(s.hp_max_modifier)||0)),cu=Math.max(0,parseInt(s.hp_current)||0),sx=p.gender==='female'?'f':p.gender==='non-binary'?'nb':'m';
      var ph=(D.partyPhotos&&D.partyPhotos[p.id])||(R6ROOT+'assets/images/species/sp-'+p.species+'-'+sx+'.png');
      return '<div class="h-pc"><img src="'+esc(ph)+'" alt=""><div style="flex: 1"><div style="display: flex; justify-content: space-between"><b>'+esc(p.name)+'</b><span style="font-size: 13px; color: '+MUT+'">'+cu+' / '+mx+'</span></div><div style="font-size: 12px; color: '+MUT+'">'+esc(cap(p.class_id))+'</div><div style="height: 8px; margin-top: 5px; border-radius: 999px; background: #371212; overflow: hidden"><div style="width: '+Math.round(cu/mx*100)+'%; height: 100%; background: #d62b2b"></div></div></div></div>'}).join('');
    var atts=(D.atts||[]).filter(function(a){return a.attachment_type!=='item'&&a.mode!=='situational'});
    var trav=atts.length?'<div class="h6-trav"><span class="av">'+atts.map(function(a,i){return a.image_url?'<img src="'+esc(a.image_url)+'" alt="'+esc(a.nickname||a.name)+'"'+(i?' style="margin-left: -12px"':'')+'>':''}).join('')+'</span><span>Traveling with you: '+atts.map(function(a){return '<b style="color: #e8e8f0">'+esc(a.nickname||a.name)+'</b>'}).join(', ')+'</span></div>':'';
    var party='<div class="h-card r4-frame" style="border: 3px solid #2c3757"><div class="r4-eyebrow" style="color: '+MUT+'; margin-bottom: 2px">THE PARTY</div><div class="h6-pcrow">'+(pcs||'<span style="font-size:13px;color:'+MUT+'">No other adventurers yet.</span>')+'</div>'+trav+'</div>';
    h+='<div class="h6-status">'+cond+rest+party+'</div>';
    // hero + companions
    var comps=atts.map(function(a){var nm=a.nickname||a.name;
      return '<div class="h-comp r4-tipwrap"><div class="ph">'+avatar(a.image_url,nm,96)+'</div><span class="nm">'+esc(nm)+'</span>'+(a.nickname?'<span class="sub">'+esc(a.name)+'</span>':'')
       +'<span class="r4-tip r4-left"><span style="display: flex; gap: 12px; align-items: center; margin-bottom: 10px"><span style="width:56px;height:56px;border-radius:14px;overflow:hidden;flex:none;display:block">'+avatar(a.image_url,nm,56)+'</span><span><b style="font-size: 17px">'+esc(nm)+'</b>'+(a.nickname?'<br><span style="color: '+MUT+'">'+esc(a.name)+'</span>':'')+'</span><span style="margin-left: auto; padding: 2px 9px; border-radius: 999px; background: #14532d; color: #86efac; font-size: 11px; font-weight: 700">'+(a.mode==='permanent'||!a.mode?'PERMANENT':esc(String(a.mode).toUpperCase()))+'</span></span>'
       +(a.description?'<span style="display: block; margin-bottom: 10px; color: #e8e8f0">'+esc(a.description)+'</span>':'')+(a.effect_text?row('Effect',esc(a.effect_text)):'')+'</span></div>'}).join('');
    var photo=esc(M.photo);
    var hero='<div class="h6-hero"><div class="pic"><img src="'+photo+'" alt="'+esc(M.name)+'"></div></div>';
    var compcard='<div class="h-card h6-compcard"><span class="r4-eyebrow" style="color: #e8e8f0">YOUR COMPANIONS</span>'+(comps?'<div class="h6-comps">'+comps+'</div>':'<div style="font-size:14px;color:'+MUT+'">No companions travelling with you yet.</div>')+'</div>';
    // quests
    var qs=(D.quests||[]).map(function(q){return '<div class="h6-q">'+(q.thumbnail?'<img src="'+esc(H.img(q.thumbnail))+'" alt="">':'')+'<div style="display: flex; flex-direction: column; gap: 4px"><b style="font-size: 17px">'+esc(q.name)+'</b><span style="font-size: 14px; line-height: 1.4; color: #c3cadb">'+esc(q.short_description||'')+'</span></div></div>'}).join('');
    var quests='<div class="h-card" style="display: flex; flex-direction: column; gap: 10px"><div style="display: flex; align-items: baseline; gap: 10px"><span class="r4-eyebrow" style="color: #e8e8f0">YOUR QUESTS</span></div>'+(qs||'<div style="font-size:14px;color:'+MUT+'">Your DM will share your quests here as you uncover them.</div>')+'</div>';
    var nItems=(D.inv||[]).reduce(function(a,r){return a+(r.quantity||1)},0);
    var pack='<a href="#inv" class="h6-pack" aria-label="Open your inventory"><img src="'+U('backpack')+'" alt=""><div class="lab"><b>Inventory</b><div style="margin-top: 2px; font-size: 14px; font-weight: 700; color: #fff; text-shadow: 0 2px 8px #000">'+nItems+' item'+(nItems===1?'':'s')+'</div></div></a>';
    h+='<div class="h6-main" style="display: flex; gap: 28px; align-items: flex-start; margin-top: 10px"><div class="h6-left" style="flex: none; display: flex; flex-direction: column; align-items: center; gap: 10px">'+hero+'<div class="h6-pack2">'+pack+'</div></div>'
     +'<div class="h6-mid" style="flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 14px">'+compcard+quests+'</div><div class="h6-side" style="flex: none; width: 290px; display: flex; flex-direction: column; gap: 14px">'+pack+'</div></div>';
    // gigglegloom
    var g=M.gg;
    if(g){var cl=null,GT=window.R6GG&&window.R6GG[g.key];
      h+='<div class="h6-ff" style="background: '+g.color+'33; border-color: '+g.color+'">'+(g.key==='featherflow'?'<video src="'+U('featherflow')+'" autoplay muted loop playsinline aria-hidden="true"></video>':'')+'<div class="sh"></div><div class="ic" style="background: '+g.color+'">'+(g.key==='featherflow'?C.ffIcon36:'<span style="font-size:28px;font-weight:700;color:#fff">'+esc(g.name.charAt(0))+'</span>')+'</div>'
       +'<div style="display: flex; flex-direction: column; gap: 2px; color: #ffffff"><div class="r4-eyebrow" style="color: #ffffff">YOUR GIGGLEGLOOM</div><span class="r4-h" style="font-size: 22px; color: #ffffff">'+esc(g.name)+'</span><span style="font-size: 13px; font-weight: 700; color: #ffffff">'+esc(g.element)+'</span>'
       +'<div style="font-size: 14px; line-height: 1.5; color: #ffffff; margin-top: 4px; max-width: 820px">'+esc(g.desc)+'</div>'
       +(ch.gigglegloom_relationship?'<div style="font-size: 14px; line-height: 1.5; color: #dbe9fb; margin-top: 6px; max-width: 820px">'+esc(ch.gigglegloom_relationship)+'</div>':'')+'</div></div>';
    }
    return H.body(raw,h,3);
  };
})();
