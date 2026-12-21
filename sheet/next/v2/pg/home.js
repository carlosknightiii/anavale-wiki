(function(){
  var C=window.R6C,H=window.R6H,esc=H.esc,svg=H.svg,U=H.U,MUT='#9aa5c2';
  window.R6page=window.R6page||{};
  function cap(s){return String(s||'').replace(/-/g,' ').replace(/\b\w/g,function(c){return c.toUpperCase()})}
  function row(l,v){return '<div style="display: flex; gap: 8px; font-size: 13px; line-height: 1.4"><span style="flex: none; width: 92px; color: '+MUT+'">'+l+'</span><span style="color: #e8e8f0">'+v+'</span></div>'}
  function avatar(url,name,sz){return url?'<img src="'+esc(url)+'" alt="'+esc(name)+'" style="width: 100%; height: 100%; object-fit: cover; display: block">':'<span style="display:flex;width:100%;height:100%;align-items:center;justify-content:center;background:#1e2a4a;color:#fff;font-weight:700;font-size:'+Math.round(sz*.4)+'px">'+esc(String(name).charAt(0).toUpperCase())+'</span>'}
  function die(n){return '<svg width="32" height="32" viewBox="0 0 44 44" aria-hidden="true"><path d="M22 3l17 15-17 23L5 18z" fill="#e8a33a" stroke="#7c3f0a" stroke-width="2"/><path d="M5 18l17 6 17-6M22 24v17" stroke="#7c3f0a" stroke-width="1.6" fill="none"/><text x="22" y="20" text-anchor="middle" font-family="Roboto" font-weight="700" font-size="10" fill="#3b1d04">'+n+'</text></svg>'}
  function featMax(f,lv){var m=f.max_at_level||{},best=0;Object.keys(m).map(Number).sort(function(a,b){return a-b}).forEach(function(k){if(k<=lv)best=m[k]});return best}
  // ---- Your Quests: built live from quests.status, quests.personal_pc and quest_progress ----
  // Shown: active or completed quests, plus any quest the party has already played a beat of
  // (a beat in progress or done), so a quest the DM forgot to flip to active still appears.
  // Hidden: untouched available/blocked quests, and another player's personal quest.
  // State colours follow the quest colour rule: in progress gold, on hold red, done green.
  var QST={active:{t:'In progress',c:'#f0b429'},hold:{t:'On hold',c:'#f87171'},done:{t:'Done',c:'#4ade80'}};
  function questList(D){
    var me=D.ch&&D.ch.id,prog={};
    (D.questProg||[]).forEach(function(p){(prog[p.quest_id]=prog[p.quest_id]||{})[p.beat_order]=p});
    return (D.questRows||[]).map(function(q){
      if(q.personal_pc&&q.personal_pc!==me)return null;
      var beats=(Array.isArray(q.beats)?q.beats:[]).slice().sort(function(a,b){return (a.order||0)-(b.order||0)}),pr=prog[q.id]||{};
      var done=beats.filter(function(b){var p=pr[b.order];return p&&p.status==='completed'}),touched=Object.keys(pr).some(function(k){return pr[k].status==='completed'||pr[k].status==='in_progress'});
      var st=q.status==='completed'?'done':q.status==='active'?'active':touched?(q.status==='blocked'?'hold':'active'):null;
      if(!st)return null;
      var last=done.length?done.reduce(function(a,b){var sa=(pr[a.order].completed_in_session||0),sb=(pr[b.order].completed_in_session||0);return sb>sa||(sb===sa&&b.order>a.order)?b:a}):null;
      return {q:q,st:st,total:beats.length,done:st==='done'?beats.length:done.length,last:last&&last.title,mine:!!q.personal_pc};
    }).filter(Boolean).sort(function(a,b){var r={active:0,hold:1,done:2};return r[a.st]-r[b.st]||(b.mine-a.mine)||(b.done/(b.total||1))-(a.done/(a.total||1))||String(a.q.name).localeCompare(b.q.name)});
  }
  function questCard(x){
    var q=x.q,S=QST[x.st],pips='';
    for(var i=0;i<x.total;i++)pips+='<span style="flex: 1; max-width: 34px; height: 6px; border-radius: 999px; background: '+(i<x.done?S.c:'#2c3757')+'"></span>';
    var where=x.st==='done'?'All '+x.total+' steps done':x.total?'Step '+x.done+' of '+x.total+' done'+(x.last?': <span style="color: #e8e8f0">'+esc(x.last)+'</span>':''):'';
    return '<div class="h6-q'+(x.st==='done'?' is-done':'')+'">'+(q.thumbnail?'<img src="'+esc(H.img(q.thumbnail))+'" alt="">':'<span class="h6-qph" aria-hidden="true">'+svg(C.I.scroll,34,2)+'</span>')
      +'<div style="display: flex; flex-direction: column; gap: 4px; min-width: 0; flex: 1"><div style="display: flex; flex-wrap: wrap; gap: 6px 10px; align-items: center"><b style="font-size: 17px">'+esc(q.name)+'</b>'
      +'<span style="padding: 1px 9px; border-radius: 999px; border: 1px solid '+S.c+'; color: '+S.c+'; font-size: 11px; font-weight: 700; letter-spacing: .04em">'+S.t.toUpperCase()+'</span>'
      +(x.mine?'<span style="padding: 1px 9px; border-radius: 999px; background: #28304a; color: #e8e8f0; font-size: 11px; font-weight: 700; letter-spacing: .04em">YOUR STORY</span>':'')+'</div>'
      +'<span style="font-size: 14px; line-height: 1.4; color: #c3cadb">'+esc(q.short_description||'')+'</span>'
      +(x.total?'<div style="display: flex; gap: 4px; margin-top: 4px">'+pips+'</div><span style="font-size: 12.5px; color: '+MUT+'">'+where+'</span>':'')+'</div></div>';
  }
  // ---- rename a companion (players pick their own names) ----
  var PEN='<svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/></svg>';
  var lastD=null,RN_MAX=40;
  function rnClose(){var o=document.getElementById('r6-rn');if(o)o.remove();document.removeEventListener('keydown',rnKey,true)}
  function rnKey(e){if(e.key==='Escape'){e.preventDefault();rnClose()}else if(e.key==='Enter'&&e.target&&e.target.id==='r6-rn-in'){e.preventDefault();rnSave()}}
  function rnOpen(id){
    var a=lastD&&(lastD.atts||[]).filter(function(x){return x.id===id})[0];if(!a)return;
    rnClose();var nm=a.nickname||a.name||'';
    var o=document.createElement('div');o.id='r6-rn';o.className='r6-rn-ov';o.setAttribute('data-id',id);
    o.innerHTML='<div class="r6-rn-box" role="dialog" aria-modal="true" aria-labelledby="r6-rn-h"><b id="r6-rn-h" class="r6-rn-h">Rename '+esc(nm)+'</b>'
      +'<label class="r6-rn-l" for="r6-rn-in">New name</label><input id="r6-rn-in" class="r6-rn-in" type="text" maxlength="'+RN_MAX+'" autocomplete="off" value="'+esc(nm)+'">'
      +(a.name&&a.name!==nm?'<div class="r6-rn-note">They are still your '+esc(a.name)+'. Only the name changes.</div>':'')
      +'<div class="r6-rn-err" id="r6-rn-err" role="alert"></div>'
      +'<div class="r6-rn-row"><button type="button" class="r4-btn gold" id="r6-rn-go">Save name</button><button type="button" class="r4-btn dark" id="r6-rn-x">Cancel</button></div></div>';
    document.body.appendChild(o);
    o.addEventListener('mousedown',function(e){if(e.target===o)rnClose()});
    o.querySelector('#r6-rn-go').addEventListener('click',rnSave);
    o.querySelector('#r6-rn-x').addEventListener('click',rnClose);
    document.addEventListener('keydown',rnKey,true);
    var inp=o.querySelector('#r6-rn-in');inp.focus();inp.select();
  }
  function rnSave(){
    var o=document.getElementById('r6-rn');if(!o||o.getAttribute('data-busy'))return;
    var id=o.getAttribute('data-id'),a=(lastD.atts||[]).filter(function(x){return x.id===id})[0];if(!a)return rnClose();
    var nn=String(o.querySelector('#r6-rn-in').value||'').replace(/\s+/g,' ').trim(),err=o.querySelector('#r6-rn-err'),go=o.querySelector('#r6-rn-go');
    if(!nn){err.textContent='Please type a name.';return}
    var old=a.nickname||a.name||'';if(nn===old)return rnClose();
    o.setAttribute('data-busy','1');go.textContent='Saving...';go.disabled=true;err.textContent='';
    var sb=window.R6M.client(),now=new Date().toISOString(),who=(lastD.ch&&lastD.ch.name)||'The player';
    sb.from('character_attachments').update({nickname:nn,updated_at:now}).eq('id',id).then(function(r){
      if(r.error)throw r.error;a.nickname=nn;
      // companions are world entries: keep their world_characters row named the same (DM Tools, wiki)
      if(a.attachment_type!=='character'||!a.entity_id)return;
      return sb.from('world_characters').select('dm_notes').eq('id',a.entity_id).maybeSingle().then(function(w){
        if(w.error)throw w.error;if(!w.data)return;
        var line='Renamed by '+who+' on their sheet ('+now.slice(0,10)+'): '+old+' -> '+nn+'.';
        return sb.from('world_characters').update({name:nn,dm_notes:(w.data.dm_notes?w.data.dm_notes+'\n\n':'')+line}).eq('id',a.entity_id).then(function(x){if(x.error)throw x.error});
      });
    }).then(function(){rnClose();return window.R6refresh&&window.R6refresh()}).catch(function(e){console.error(e);
      if(!document.getElementById('r6-rn'))return;o.removeAttribute('data-busy');go.textContent='Save name';go.disabled=false;err.textContent='Could not save the name. Check your connection and try again.'});
  }
  if(!window.R6rnWired){window.R6rnWired=1;
    var st=document.createElement('style');st.id='r6-rn-css';
    st.textContent='.h6-comps .h-comp .r6-rn-btn,.h-comp .r6-rn-btn{position:absolute;left:50px;top:50px;z-index:2;width:28px;height:28px;padding:0;border-radius:50%;border:2px solid #121829;background:#f0b429;color:#0a0a0f;display:flex;align-items:center;justify-content:center;cursor:pointer;box-shadow:0 2px 8px rgba(0,0,0,.5)}'
      +'.h-comp .r6-rn-nm{border:0;font-family:inherit;line-height:inherit;cursor:pointer;display:inline-flex;align-items:center;gap:6px}.h-comp .r6-rn-nm svg{width:13px;height:13px;flex:none}.h-comp .r6-rn-nm:hover{background:#4ade80}.h-comp .r6-rn-nm:focus-visible{outline:2px solid #e8e8f0;outline-offset:2px}'
      +'.r6-rn-hint{display:flex;align-items:center;gap:6px;margin-top:-4px;font-size:13px;color:#9aa5c2}.r6-rn-hint svg{flex:none;color:#f0b429}'
      +'.h-comp .r6-rn-btn:hover{background:#ffc93d}.h-comp .r6-rn-btn:focus-visible{outline:2px solid #e8e8f0;outline-offset:2px}'
      +'.r6-rn-ov{position:fixed;inset:0;z-index:99000;background:rgba(5,7,14,.72);display:flex;align-items:center;justify-content:center;padding:16px;font-family:Roboto,system-ui,sans-serif}'
      +'.r6-rn-box{width:min(380px,100%);box-sizing:border-box;background:#121829;border:2px solid #2c3757;border-radius:18px;padding:20px;display:flex;flex-direction:column;gap:10px;color:#e8e8f0;box-shadow:0 20px 50px rgba(0,0,0,.6)}'
      +'.r6-rn-h{font-size:19px}.r6-rn-l{font-size:13px;color:#9aa5c2}'
      +'.r6-rn-in{height:44px;box-sizing:border-box;border-radius:12px;border:2px solid #2c3757;background:#0a0a0f;color:#e8e8f0;font-size:17px;padding:0 12px;font-family:inherit}.r6-rn-in:focus{outline:none;border-color:#f0b429}'
      +'.r6-rn-note{font-size:13px;color:#9aa5c2;line-height:1.4}.r6-rn-err{font-size:13px;color:#f87171;min-height:0}.r6-rn-err:empty{display:none}'
      +'.r6-rn-row{display:flex;gap:8px;margin-top:4px}.r6-rn-row .r4-btn{height:44px;padding:0 18px;border-radius:12px;border:0;font-weight:700;font-size:15px;cursor:pointer;font-family:inherit}.r6-rn-row .gold{flex:1;background:#f0b429;color:#0a0a0f}.r6-rn-row .gold:hover{background:#ffc93d}.r6-rn-row .gold:disabled{opacity:.7;cursor:default}.r6-rn-row .dark{background:#2c3757;color:#e8e8f0}.r6-rn-row .dark:hover{background:#3a4870}';
    document.head.appendChild(st);
    document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('[data-r6-rename]');if(!b)return;e.preventDefault();e.stopPropagation();rnOpen(b.getAttribute('data-r6-rename'))});
  }
  window.R6page.home=function(raw,M,D){
    lastD=D;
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
      return '<div class="h-comp r4-tipwrap"><div class="ph">'+avatar(a.image_url,nm,96)+'</div><button type="button" class="r6-rn-btn" data-r6-rename="'+esc(a.id)+'" aria-label="Rename '+esc(nm)+'">'+PEN+'</button><button type="button" class="nm r6-rn-nm" data-r6-rename="'+esc(a.id)+'" aria-label="Rename '+esc(nm)+'">'+esc(nm)+PEN+'</button>'+(a.nickname?'<span class="sub">'+esc(a.name)+'</span>':'')
       +'<span class="r4-tip r4-left"><span style="display: flex; gap: 12px; align-items: center; margin-bottom: 10px"><span style="width:56px;height:56px;border-radius:14px;overflow:hidden;flex:none;display:block">'+avatar(a.image_url,nm,56)+'</span><span><b style="font-size: 17px">'+esc(nm)+'</b>'+(a.nickname?'<br><span style="color: '+MUT+'">'+esc(a.name)+'</span>':'')+'</span><span style="margin-left: auto; padding: 2px 9px; border-radius: 999px; background: #14532d; color: #86efac; font-size: 11px; font-weight: 700">'+(a.mode==='permanent'||!a.mode?'PERMANENT':esc(String(a.mode).toUpperCase()))+'</span></span>'
       +H.compRows(D,a).map(function(x){return row(x[0],esc(x[1]))}).join('')+'</span></div>'}).join('');
    var photo=esc(M.photo);
    var hero='<div class="h6-hero"><div class="pic"><img src="'+photo+'" alt="'+esc(M.name)+'"></div></div>';
    var compcard='<div class="h-card h6-compcard"><span class="r4-eyebrow" style="color: #e8e8f0">YOUR COMPANIONS</span>'+(comps?'<div class="r6-rn-hint">'+PEN+'Tap a companion\'s name to give them a new name.</div><div class="h6-comps">'+comps+'</div>':'<div style="font-size:14px;color:'+MUT+'">No companions travelling with you yet.</div>')+'</div>';
    // quests
    var QL=questList(D),qOpen=QL.filter(function(q){return q.st!=='done'}),qDone=QL.filter(function(q){return q.st==='done'});
    var qs=qOpen.map(questCard).join('')
      +(qDone.length?'<div class="h6-qdone"><span class="r4-eyebrow" style="color: '+MUT+'">COMPLETED</span>'+qDone.map(questCard).join('')+'</div>':'');
    var quests='<div class="h-card" style="display: flex; flex-direction: column; gap: 10px"><div style="display: flex; align-items: baseline; gap: 10px"><span class="r4-eyebrow" style="color: #e8e8f0">YOUR QUESTS</span>'+(qOpen.length?'<span style="font-size: 12px; color: '+MUT+'">'+qOpen.length+' in progress</span>':'')+'</div>'+(qs||'<div style="font-size:14px;color:'+MUT+'">Your DM will share your quests here as you uncover them.</div>')+'</div>';
    var nItems=(D.inv||[]).reduce(function(a,r){return a+(r.quantity||1)},0);
    var pack='<a href="#inv" class="h6-pack" aria-label="Open your inventory"><img src="'+U('backpack')+'" alt=""><div class="lab"><b>Inventory</b><div style="margin-top: 2px; font-size: 14px; font-weight: 700; color: #fff; text-shadow: 0 2px 8px #000">'+nItems+' item'+(nItems===1?'':'s')+'</div></div></a>';
    h+='<div class="h6-main" style="display: flex; gap: 28px; align-items: flex-start; margin-top: 10px"><div class="h6-left" style="flex: none; display: flex; flex-direction: column; align-items: center; gap: 10px">'+hero+'<div class="h6-pack2">'+pack+'</div></div>'
     +'<div class="h6-mid" style="flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 14px">'+compcard+quests+'</div><div class="h6-side" style="flex: none; width: 290px; display: flex; flex-direction: column; gap: 14px">'+pack+'</div></div>';
    // gigglegloom
    var g=M.gg;
    if(g){var cl=null,GT=window.R6GG&&window.R6GG[g.key];
      h+='<div class="h6-ff" style="background: '+g.color+'33; border-color: '+g.color+'">'+H.ggVideo(g)+'<div class="sh"></div><div class="ic" style="background: '+g.color+'">'+H.ggIcon(g,36,C.ffIcon36)+'</div>'
       +'<div style="display: flex; flex-direction: column; gap: 2px; color: #ffffff"><div class="r4-eyebrow" style="color: #ffffff">YOUR GIGGLEGLOOM</div><span class="r4-h" style="font-size: 22px; color: #ffffff">'+esc(g.name)+'</span><span style="font-size: 13px; font-weight: 700; color: #ffffff">'+esc(g.element)+'</span>'
       +'<div style="font-size: 14px; line-height: 1.5; color: #ffffff; margin-top: 4px; max-width: 820px">'+esc(g.desc)+'</div>'
       +(ch.gigglegloom_relationship?'<div style="font-size: 14px; line-height: 1.5; color: #dbe9fb; margin-top: 6px; max-width: 820px">'+esc(ch.gigglegloom_relationship)+'</div>':'')+'</div></div>';
    }
    return H.body(raw,h,3);
  };
})();
