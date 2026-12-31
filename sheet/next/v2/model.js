/* Loads the real character and turns it into the model M that the approved pages are built from. */
(function(){
  var SB_URL='https://ebppsgaftzyvftemfeom.supabase.co';
  var SB_KEY='eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVicHBzZ2FmdHp5dmZ0ZW1mZW9tIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODI2MTA3ODIsImV4cCI6MjA5ODE4Njc4Mn0.C0q7wPpNjXrFPWzCzXcPuR_4n8txumOxxSvzWZkVAFg';
  var EMB={str:'7b46b790c3f4bbdde756019f8d1c28f5',dex:'ebfe8e4ea4d64c86e64b7c55a551158b',con:'91236940a65bd4a8ec5e156052fd1495',int:'f6f4c309f6bf0eeef50f6865e6419e2b',wis:'891a9f6a12362d1ea775b2819836842c',cha:'b48438da72039f89e7e01912d44e8b31'};
  var IMG={shield:'e4450142f28215607ecf9fbf8ae94661',legs:'6b528925c3de6a58b405130faaeb6c82',init:'6ce53b4b84b63360a6da880b040c7d71'};
  /* colors mirror the --<type> and --<type>-bright tokens in css/tokens.css */
  var GG={featherflow:{name:'Featherflow',element:'Wind · Water · Freedom',desc:'Never goes straight, quietly resists anything that feels like a cage, and can push back early Dimming.',color:'#2266b8',color2:'#4a90d9'},
    bubbleseed:{name:'Bubbleseed',element:'Earth · Growth · Joy',desc:'Warm, generous, and emotionally invested in everything it touches. Tends to overshoot.',color:'#2a7a3a',color2:'#4caf64'},
    steelfist:{name:'Steelfist',element:'Metal · Resolve · Order',desc:'Does exactly what it is told. Rewards discipline and punishes sloppiness.',color:'#6a3aaa',color2:'#9b6fd9'},
    flamerage:{name:'Flamerage',element:'Fire · Destruction · Fury',desc:'Responds to emotion before intent. Spectacular in every sense.',color:'#aa3a1a',color2:'#e85a38'}};
  var ABK={str:'Strength',dex:'Dexterity',con:'Constitution',int:'Intelligence',wis:'Wisdom',cha:'Charisma'};
  function mod(v){return Math.floor(((parseInt(v)||10)-10)/2)}
  function sgn(n){return (n>=0?'+':'-')+Math.abs(n)}
  function cap(s){return String(s||'').replace(/-/g,' ').replace(/\b\w/g,function(c){return c.toUpperCase()})}
  var sb=null;
  function client(){if(!sb)sb=window.supabase.createClient(SB_URL,SB_KEY);return sb}
  function skillInfo(name,m,pb,ch){
    var sk=Array.isArray(ch.skills)?ch.skills:[],ex=Array.isArray(ch.expertise_skills)?ch.expertise_skills:[],bn=Array.isArray(ch.skill_bonuses)?ch.skill_bonuses:[];
    var p=sk.indexOf(name)!==-1,e=p&&ex.indexOf(name)!==-1;
    var fb=!p?bn.filter(function(b){return b&&b.skill===name})[0]:null,flat=fb?(parseInt(fb.amount)||1):0;
    return {t:m+(p?(e?pb*2:pb):flat),p:p,e:e,flat:flat};
  }
  function computeAC(D){
    var ch=D.ch,items=D.items||{},eq=D.eq||{},dm=mod((ch.ability_scores||{}).dex),ac=10,parts=[],armor=eq.armor?items[eq.armor]:null,shield=eq.shield?items[eq.shield]:null,dexUsed=dm;
    if(armor){ac=parseInt(armor.base_ac)||10;parts.push(armor.name+' '+ac);var w=String(armor.armor_weight_class||'').toLowerCase();
      if(w==='heavy'){dexUsed=null}else if(w==='medium'){var mx=(armor.max_dex_bonus!=null&&armor.max_dex_bonus!=='')?parseInt(armor.max_dex_bonus):2;dexUsed=Math.min(dm,mx);ac+=dexUsed}else ac+=dm;
      if(parseInt(armor.magic_bonus)>0){ac+=parseInt(armor.magic_bonus);parts.push('Magic +'+armor.magic_bonus)}
    } else {ac+=dm;parts.push('No armor 10')}
    if(shield){var sb2=(shield.ac_bonus!=null&&shield.ac_bonus!=='')?parseInt(shield.ac_bonus):2;ac+=sb2+(parseInt(shield.magic_bonus)>0?parseInt(shield.magic_bonus):0);parts.push(shield.name+' +'+sb2)}
    Object.keys(eq).forEach(function(slot){var it=slot!=='armor'&&slot!=='shield'&&eq[slot]?items[eq[slot]]:null,b=it&&it.category!=='shield'?parseInt(it.ac_bonus):0;if(b>0){ac+=b;parts.push(it.name+' +'+b)}});
    return {n:ac,parts:parts,dex:dexUsed};
  }
  // 2024 Exhaustion: -2 per level on every D20 Test (checks, saves, attacks, Initiative, Death Saves),
  // -5 ft Speed per level, level 6 is death. Spell save DC, damage and HP are unchanged.
  var exText=null;
  function exhaustionText(n){
    var c=((window.R6C||{}).COND||[]).filter(function(x){return x[0]==='exhaustion'})[0];if(!c)return;
    if(!exText)exText=[c[1],c[5]];
    c[1]=n?'Exhaustion (level '+n+')':exText[0];
    c[5]=!n?exText[1]:n>=6?'Level 6 of Exhaustion is death. Talk to your DM.':'-'+(2*n)+' to every d20 roll and -'+(5*n)+' ft speed, already counted on this sheet. A Long Rest removes 1 level. Level 6 is death.';
  }
  function buildModel(D){
    var ch=D.ch,sh=D.sh||{},cls=D.cls||{},sp=D.species||{},sc=ch.ability_scores||{},pb=parseInt(sh.proficiency_bonus)||2;
    var saves=String(cls.saving_throws||'').split(',').map(function(s){return s.trim()});
    var exh=Math.max(0,Math.min(6,parseInt(sh.exhaustion)||0)),pen=2*exh,exNote=exh?', exhaustion -'+pen:'';
    exhaustionText(exh);
    var C=window.R6C,abilities=[];
    C.ABS.forEach(function(a){
      var key=a[0],score=parseInt(sc[key])||10,m=mod(score),skills=[];
      C.SKILLS[key].forEach(function(s){
        var isSave=s[0]==='save',val,p=0,basis,extra=s[3]||'';
        extra='';
        if(isSave){var sp2=saves.indexOf(ABK[key])!==-1;val=m+(sp2?pb:0);p=sp2?1:0;basis=key.toUpperCase()+' '+sgn(m)+(sp2?' + proficiency +'+pb:', not proficient')}
        else{var r=skillInfo(s[1],m,pb,ch);val=r.t;p=r.e?2:(r.p?1:0);
          basis=key.toUpperCase()+' '+sgn(m)+(r.e?' + expertise +'+(pb*2):r.p?' + proficiency +'+pb:r.flat?' + bonus +'+r.flat:', not proficient');
          if(r.e)extra='Expertise: your proficiency counts twice.';
          else if(r.flat)extra='A bonus from your past adds +'+r.flat+'.';}
        skills.push({icon:s[0],name:s[1],what:s[2],val:sgn(val-pen),p:p,extra:extra,basis:basis+exNote});
      });
      abilities.push({key:key,ab:a[1],name:a[2],col:a[3],score:score,mod:sgn(m),skills:skills,emb:EMB[key]});
    });
    var gold=parseInt(sh.gold_cp)||0,gp=Math.floor(gold/100),sv=Math.floor((gold%100)/10),cp=gold%10;
    var hpMax=Math.max(1,(parseInt(sh.hp_max)||0)+(parseInt(sh.hp_max_modifier)||0));
    var ac=computeAC(D),dm=mod(sc.dex),alert=(Array.isArray(ch.feats)&&ch.feats.indexOf('Alert')>=0)?5:0;
    var acTip='<b>Armor Class '+ac.n+'</b><br>'+ac.parts.join('<br>')+(ac.dex!=null&&ac.dex!==0?'<br>+ DEX <b style="color: #f9ff4d">'+sgn(ac.dex)+'</b>':'')+'<br><span style="color: #9aa5c2">Enemies must roll '+ac.n+' or more to hit you.</span>';
    var baseSpeed=parseInt(sp.speed_ft)||30,speed=Math.max(0,baseSpeed-5*exh),initN=dm+alert-pen;
    var g=GG[ch.class_gigglegloom]||null; if(g)g=Object.assign({key:ch.class_gigglegloom},g);
    // XP is a record only. The DM opens a level up (level_ready_for); reaching an XP total never does.
    var xp=null,levelReady=(parseInt(sh.level_ready_for)||0)>(ch.level||1);
    if(sh.xp!=null){var LV=[0,300,900,2700,6500,14000,23000,34000,48000,64000,85000,100000,120000,140000,165000,195000,225000,265000,305000,355000],lv=ch.level||1,nx=LV[lv]||null,cur=parseInt(sh.xp)||0;
      xp={pct:nx?Math.max(0,Math.min(100,Math.round((cur-(LV[lv-1]||0))/(nx-(LV[lv-1]||0))*100))):100,text:cur.toLocaleString()+(nx?' / '+nx.toLocaleString():''),tip:nx?'You have '+cur.toLocaleString()+' XP. Level '+(lv+1)+' usually comes around '+nx.toLocaleString()+', but your DM decides when you level up.':'You are at the highest level.'};}
    return {name:ch.name,photo:D.photoUrl||(R6ROOT+'assets/images/species/sp-'+(ch.species||'')+'-'+(ch.gender==='female'?'f':ch.gender==='non-binary'?'nb':'m')+'.webp'),
      classLine:'Level '+(ch.level||1)+' '+cap(ch.class_id)+' · '+(sp.name||cap(ch.species)),
      pb:pb,exh:exh,pen:pen,abilities:abilities,hpMax:hpMax,hp:Math.max(0,parseInt(sh.hp_current)||0),temp:parseInt(sh.hp_temp)||0,insp:!!sh.has_inspiration,
      conds:(Array.isArray(sh.conditions)?sh.conditions:[]).map(function(n){return String(n).toLowerCase().replace(/[^a-z]/g,'').replace(/^(fadingstage.*|faded)$/,'fading').replace(/^(colordrained|dimmed)$/,'drained')}),
      coins:{gp:gp,sp:sv,cp:cp,total:(gold/100).toFixed(2).replace(/\.?0+$/,'')},
      ac:{n:ac.n,tip:acTip},speed:{n:speed,tip:'<b>Speed '+speed+' ft</b><br>'+esc(sp.name||cap(ch.species))+' walking speed.'+(exh?'<br><b style="color: #f59e0b">Exhaustion -'+(5*exh)+' ft</b> (normally '+baseSpeed+' ft)':'')+'<br><span style="color: #9aa5c2">About '+Math.round(speed/5)+' squares on a grid each turn. Dash doubles it.</span>'},
      init:{n:sgn(initN),tip:'<b>Initiative '+sgn(initN)+'</b><br>DEX <b style="color: #f9ff4d">'+sgn(dm)+'</b>'+(alert?'<br>+ Alert feat <b>+5</b>':'')+(exh?'<br><b style="color: #f59e0b">Exhaustion -'+pen+'</b>':'')+'<br><span style="color: #9aa5c2">Add this to a d20 when combat starts. Higher goes first.</span>'},
      gg:g,xp:xp,levelReady:levelReady,img:IMG};
  }
  function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
  function load(token){
    var s=client(),D={};
    return s.from('player_characters').select('*').eq('token',token).maybeSingle().then(function(r){
      if(r.error||!r.data)throw new Error('character');D.ch=r.data;
      return Promise.all([
        s.from('character_sheet').select('*').eq('character_id',D.ch.id).maybeSingle(),
        s.from('classes').select('*').eq('id',D.ch.class_id).maybeSingle(),
        s.from('species').select('*').eq('id',D.ch.species).maybeSingle(),
        s.from('character_photo').select('*').eq('character_id',D.ch.id).maybeSingle(),
        s.from('conditions').select('*'),
        s.from('character_attachments').select('*').eq('character_id',D.ch.id).eq('active',true).order('created_at'),
        s.from('player_characters').select('id,name,class_id,species,gender,level').eq('pc',true).neq('id',D.ch.id),
        s.from('character_notes').select('*').eq('character_id',D.ch.id).order('sort_order'),
        s.from('inventory').select('*').eq('character_id',D.ch.id).order('created_at'),
        s.from('languages').select('*'),
        s.from('session_notes').select('session_number,opening_location_ref').eq('session_status','completed').order('session_number',{ascending:false})
      ]);
    }).then(function(a){
      D.sh=a[0].data||{};D.cls=a[1].data;D.species=a[2].data;
      if(a[3].data&&a[3].data.storage_path)D.photoUrl=SB_URL+'/storage/v1/object/public/character-photos/'+a[3].data.storage_path;
      D.condRows=a[4].data||[];D.atts=a[5].data||[];D.party=a[6].data||[];D.notes=a[7].data||[];D.inv=a[8].data||[];D.langs=a[9].data||[];
      var ref=(a[10].data||[]).map(function(r){return r.opening_location_ref}).filter(function(r){return r&&r.type==='city'})[0];
      var side=[];
      if(D.party.length){var pids=D.party.map(function(p){return p.id});
        side.push(s.from('character_sheet').select('character_id,hp_current,hp_max,hp_max_modifier').in('character_id',pids).then(function(x){D.partySheets={};(x.data||[]).forEach(function(r){D.partySheets[r.character_id]=r})}));
        side.push(s.from('character_photo').select('*').in('character_id',pids).then(function(x){D.partyPhotos={};(x.data||[]).forEach(function(r){if(r.storage_path)D.partyPhotos[r.character_id]=SB_URL+'/storage/v1/object/public/character-photos/'+r.storage_path})}));}
      if(ref)side.push(s.from('cities').select('id,name,summary,image,region,player_facing').eq('id',ref.id).maybeSingle().then(function(x){if(x.data&&x.data.player_facing)D.loc=x.data}));
      if(D.ch.background_id)side.push(s.from('backgrounds').select('*').eq('id',D.ch.background_id).maybeSingle().then(function(x){D.bg=x.data}));
      side.push(s.from('campaign_clock').select('minutes').eq('id',1).maybeSingle().then(function(x){if(x.data&&typeof x.data.minutes==='number')D.clockMin=x.data.minutes}));
      if(D.party.length)side.push(s.from('character_attachments').select('*').in('character_id',D.party.map(function(p){return p.id})).eq('active',true).then(function(x){D.partyAtts={};(x.data||[]).forEach(function(r){(D.partyAtts[r.character_id]=D.partyAtts[r.character_id]||[]).push(r)})}));
      side.push(s.from('world_characters').select('id,name,image,role,summary').eq('player_facing',true).then(function(x){D.entPeople=x.data||[]}));
      D.attEnt={};
      (function(){var wi=D.atts.filter(function(a){return a.attachment_type==='character'&&a.entity_id}).map(function(a){return a.entity_id}),ci=D.atts.filter(function(a){return a.attachment_type==='creature'&&a.entity_id}).map(function(a){return a.entity_id});
        if(wi.length)side.push(s.from('world_characters').select('*').eq('player_facing',true).in('id',wi).then(function(x){(x.data||[]).forEach(function(r){D.attEnt[r.id]=r})}));
        if(ci.length)side.push(s.from('creatures').select('*').in('id',ci).then(function(x){(x.data||[]).forEach(function(r){D.attEnt[r.id]=r})}))})();
      side.push(s.from('cities').select('id,name,image,summary').eq('player_facing',true).then(function(x){D.entCities=x.data||[]}));
      side.push(s.from('pois').select('id,name,image,summary').eq('player_facing',true).then(function(x){D.entPois=x.data||[]}));
      side.push(s.from('organizations').select('id,name,image,summary').eq('player_facing',true).then(function(x){D.entOrgs=x.data||[]}));
      // Your Quests: every quest plus its beat progress; home.js decides what this PC sees (status, personal_pc, beats played)
      side.push(s.from('quests').select('id,name,thumbnail,short_description,status,personal_pc,beats,origin_location').then(function(x){D.questRows=x.data||[]}));
      side.push(s.from('quest_progress').select('quest_id,beat_order,status,completed_in_session').then(function(x){D.questProg=x.data||[]}));
      var iids=D.inv.map(function(r){return r.item_id}).filter(Boolean),eq=D.sh.equipped||{};D.eq=eq;
      D.invItems={};D.inv.forEach(function(r){if(!r.item_id)D.invItems[r.id]={name:r.custom_name||'Item',category:r.item_type,weight_lb:r.weight_lb}});
      var all=iids.concat([eq.armor,eq.shield,eq.hand_right,eq.hand_left].filter(Boolean));
      if(all.length)side.push(s.from('items').select('*').in('id',all).then(function(x){(x.data||[]).forEach(function(i){D.invItems[i.id]=i})}));
      var lids=(D.sh.learned_spells||[]).concat(D.sh.always_prepared_spells||[]);
      if(lids.length)side.push(s.from('spells').select('*').in('id',lids).then(function(x){D.spells=x.data||[]}));
      side.push(s.from('spells').select('id,name,level,school').contains('classes',[D.ch.class_id]).order('level').order('name').then(function(x){D.classSpells=x.data||[]}));
      return Promise.all(side.map(function(p){return p.catch(function(){})}));
    }).then(function(){D.items=D.invItems;return D});
  }
  function patchSheet(D,o){Object.assign(D.sh,o);return client().from('character_sheet').update(o).eq('character_id',D.ch.id).then(function(r){if(r.error)console.error(r.error)})}
  window.R6M={load:load,buildModel:buildModel,patchSheet:patchSheet,client:client,mod:mod,sgn:sgn,cap:cap,esc:esc,SB_URL:SB_URL};
})();
