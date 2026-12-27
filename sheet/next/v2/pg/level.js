(function(){
  var H=window.R6H,esc=H.esc;window.R6page=window.R6page||{};window.R6persist=window.R6persist||{};
  function cap(s){return String(s||'').replace(/-/g,' ').replace(/\b\w/g,function(c){return c.toUpperCase()})}
  var XP=[0,300,900,2700,6500,14000,23000,34000,48000,64000,85000,100000,120000,140000,165000,195000,225000,265000,305000,355000];
  var EM={'Ability':'&#128170;','Epic':'&#127942;','Subclass':'&#127775;','Spellcasting':'&#10024;','Extra':'&#9876;','Rage':'&#128293;','Wild':'&#127807;','Weapon':'&#127993;','Expertise':'&#127925;','Action':'&#9889;','Second':'&#10084;'};
  function em(n){var k=Object.keys(EM);for(var i=0;i<k.length;i++)if(n.indexOf(k[i])===0)return EM[k[i]];return '&#127919;'}
  var SI=['<path d="M20 14A8 8 0 1110 4a7 7 0 0010 10z"/>','<path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.5 6.7 19.4l1.2-6L3.4 9.3l6-.7z"/>','<path d="M12 3c2 4 5 5 5 9a5 5 0 01-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3 0-5 1-8z"/>','<path d="M5 19c8 0 14-6 14-14C11 5 5 11 5 19zM5 19l8-8"/>'],SC=['#c084fc','#60a5fa','#fb923c','#4ade80'];
  function maxSlot(prog){var m=0;(prog||[]).forEach(function(n,i){if(n>0)m=i+1});return m}
  function pmax(cls,lv,sc){var f=cls.prepared_count_formula;if(!f)return 0;var min=parseInt(f.min)||1;
    if(f.type==='fixed_table')return Math.max(min,parseInt((f.values||{})[String(lv)])||0);
    if(f.type==='ability_mod_plus_level'){var ab=cls.spellcasting_ability,m=ab?Math.floor(((parseInt(sc[ab])||10)-10)/2):0;return Math.max(min,m+Math.floor(lv/(parseInt(f.level_divisor)||1)))}
    return 0}
  function parts(s){var a=String(s).split('|');return {n:a[0],d:a[1]||''}}
  window.R6page.level=function(raw,M,D){
    var ch=D.ch,sh=D.sh,cls=D.cls||{},lv=ch.level||1,nl=Math.min(20,lv+1),cid=ch.class_id,cn=cap(cid),first=esc(String(ch.name||'').split(' ')[0]),
        LV=(window.R6LV||{})[cid]||{f:{},sub:[]},cc=sh.class_choices||{},sc=ch.ability_scores||{},
        die=parseInt(String(cls.hit_die||'d8').replace('d',''))||8,con=Math.floor(((parseInt(sc.con)||10)-10)/2),avg=Math.floor(die/2)+1,
        prog=cls.spell_slot_progression||{},ms0=maxSlot(prog[String(lv)]),ms1=maxSlot(prog[String(nl)]),pm0=pmax(cls,lv,sc),pm1=pmax(cls,nl,sc);
    var haveSub=cc.subclass||'',needSub=nl===3&&!haveSub&&lv<20&&(LV.sub||[]).length>0;
    var learned=sh.learned_spells||[],nSp=Math.max(0,pm1-pm0),
        spl=(D.classSpells||[]).filter(function(s){return s.level>=1&&s.level<=ms1&&learned.indexOf(s.id)<0}).slice(0,60),
        needSp=lv<20&&nSp>0&&spl.length>0;
    var maxed=lv>=20,ready=M.levelReady&&!maxed,hpOld=M.hpMax,hpNew=hpOld+Math.max(1,avg+con)+((Array.isArray(ch.feats)&&ch.feats.indexOf('Tough')>=0)?2:0);
    var h='<div style="display: flex; align-items: baseline; gap: 14px; flex-wrap: wrap; padding: 0 6px"><span class="r4-h" style="font-size: 30px">Level up</span><span style="font-size: 15px; color: #9aa5c2">'+(maxed?first+' is level 20, the top of the path':ready?'A few quick picks and '+first+' is level '+nl:'Your DM decides when '+first+' reaches level '+nl)+'</span></div>';
    // xp card
    var art=R6ROOT+'assets/images/classes/class-'+esc(cid)+'.webp';
    var xpTxt='';
    if(sh.xp!=null&&!maxed){var cur=parseInt(sh.xp)||0,lo=XP[lv-1]||0,hi=XP[lv]||cur,pct=Math.max(0,Math.min(100,Math.round((cur-lo)/Math.max(1,hi-lo)*100)));
      xpTxt='<div style="display: flex; align-items: center; gap: 12px; flex-wrap: wrap"><div class="l6-bar"><i style="width: '+pct+'%"></i></div><b>'+cur.toLocaleString()+' / '+hi.toLocaleString()+' XP</b></div>'
        +'<div style="font-size: 13px; color: #9aa5c2">'+'Level '+nl+' usually comes around '+hi.toLocaleString()+' XP, but your DM decides when you level up.</div>'}
    else if(!maxed)xpTxt='<div style="font-size: 13px; color: #9aa5c2">Your DM decides when you level up. Your picks open here when it is time.</div>';
    h+='<div class="l6-xp"><img loading="lazy" decoding="async" src="'+art+'" alt="'+esc(cn)+'"><div style="flex: 1; display: flex; flex-direction: column; gap: 8px; min-width: 200px"><div style="display: flex; align-items: baseline; gap: 12px; flex-wrap: wrap"><span class="r4-h" style="font-size: 24px">'+esc(cn)+(ready?', level '+lv+' to '+nl:', level '+lv)+'</span></div>'+xpTxt+'</div></div>';
    var LD={sub:[],spells:[],nSp:nSp,needSub:needSub,needSp:needSp,die:die,avg:avg,con:con,gain:Math.max(1,avg+con),nl:nl,maxed:maxed,subs:{},ms1:ms1,hpOld:hpOld};
    var nxt=(LV.f[nl]||[]).map(parts).filter(function(f){return f.n!=='SUB'});
    // The picks only open once the DM says so, so nobody can level up from XP or by opening #level.
    if(ready){
      h+='<div class="l6-steps">';
      // step 1 hp
      h+='<div class="l6-step"><div class="l6-sh"><span class="l6-n {{n1}}">{{t1}}</span><span class="l6-t">More hit points</span></div>'
        +'<button class="l6-opt {{c_avg}}" onClick="{{p_avg}}"><b>Take '+(avg+con>0?avg+con:1)+'</b><small>The safe pick. Max HP '+hpOld+' to '+hpNew+'.</small></button>'
        +'<button class="l6-opt {{c_roll}}" onClick="{{p_roll}}"><b>Roll your d'+die+(con?(con>0?' + ':' - ')+Math.abs(con):'')+' at the table</b><small>'+Math.max(1,1+con)+' to '+(die+con)+' more.'+(con?' The '+(con>0?'+':'-')+Math.abs(con)+' is your CON.':'')+'</small></button>'
        +'<sc-if value="{{rollOpen}}" hint-placeholder-val="{{ false }}"><label style="font-size: 13px; color: #9aa5c2; display: flex; align-items: center; gap: 8px">What did you roll on the d'+die+'? <input class="l6-in" type="number" min="1" max="'+die+'" value="{{rollVal}}" onInput="{{onRoll}}"></label></sc-if></div>';
      // step 2
      if(needSub){
        h+='<div class="l6-step"><div class="l6-sh"><span class="l6-n {{n2}}">{{t2}}</span><span class="l6-t">Pick your path</span></div><div class="l6-subs">';
        LV.sub.forEach(function(s,i){LD.sub.push({id:s[0]});var ic=cid==='ranger'&&i===0?'<img src="/_blob/18c5a8023e851830e570fb294e7715ea" alt="">':cid==='ranger'&&i===1?'<img src="/_blob/79f5734960ba4c454491dc6fab3a736c" alt="">':'<svg viewBox="0 0 24 24" fill="none" stroke="'+SC[i%4]+'" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'+SI[i%4]+'</svg>';
          h+='<button class="l6-opt {{c_sub'+i+'}}" onClick="{{p_sub'+i+'}}">'+ic+'<b>'+esc(s[0])+'</b><small>'+esc(s[1])+'</small></button>'});
        h+='</div></div>';
      }else{
        h+='<div class="l6-step"><div class="l6-sh"><span class="l6-n ok">&#10003;</span><span class="l6-t">New at level '+nl+'</span></div>';
        if(!nxt.length)h+='<div style="font-size: 14px; color: #9aa5c2">Nothing new to pick. Your hit points and slots grow.</div>';
        nxt.forEach(function(f){h+='<div class="l6-opt" style="cursor: default"><b>'+em(f.n)+' '+esc(f.n)+'</b>'+(f.d?'<small>'+esc(f.d)+'</small>':'')+'</div>'});
        h+='</div>';
      }
      // step 3
      h+='<div class="l6-step"><div class="l6-sh"><span class="l6-n {{n3}}">{{t3}}</span><span class="l6-t">Spells</span></div>';
      if(needSp){
        var ns=(ms1>ms0?'<b style="color: #e8e8f0">New level '+ms1+' slots</b> and ':'')+'you can prepare <b style="color: #e8e8f0">'+pm1+'</b> spells (was '+pm0+'). Pick '+nSp+' new:';
        h+='<div style="font-size: 14px; color: #9aa5c2">'+ns+'</div><div class="l6-chips" style="max-height: 260px; overflow-y: auto">';
        spl.forEach(function(s,i){LD.spells.push({id:s.id});h+='<button class="l6-chip {{c_sp'+i+'}}" onClick="{{p_sp'+i+'}}">'+esc(s.name)+' <small style="opacity: .7">L'+s.level+'</small></button>'});
        h+='</div>';
      }else{
        h+='<div style="font-size: 14px; color: #9aa5c2">'+(prog[String(nl)]&&ms1?'You can prepare '+pm1+' spells'+(pm1!==pm0?' (was '+pm0+')':'')+'. Your slots grow with this level.':'No new spells at this level.')+'</div>';
      }
      h+='</div></div>';
      h+='<div class="l6-foot"><span style="font-size: 14px; color: #9aa5c2">{{left}}</span><button class="l6-go" disabled="{{notReady}}" onClick="{{lock}}">{{goLbl2}}</button></div>';
    }
    // path
    h+='<div style="display: flex; align-items: baseline; justify-content: space-between; flex-wrap: wrap; gap: 8px; margin-top: 12px"><span class="c7-h2">Your path, level 1 to 20</span><div class="c7-legend"><span><i style="background: #4ade80"></i>Reached</span><span><i style="background: transparent; border: 2px solid #f0b429"></i>Current level</span><span><i style="background: #60a5fa"></i>Ready now</span><span><i style="background: #222c4a; border: 1px solid #5a6890"></i>Coming later</span></div></div><div class="c7-path">';
    for(var L=1;L<=20;L++){
      var st=L<lv?'have':L===lv?'have cur':L===nl&&ready?'next':'later',lab=L<lv?'REACHED':L===lv?'CURRENT LEVEL':L===nl&&ready?'READY NOW'+(needSub?' · CHOOSE YOUR SUBCLASS':''):'LEVEL '+L;
      var items=(LV.f[L]||[]).map(function(x){
        if(x==='SUB'){var nm=haveSub||'';var sm=L<=lv?(nm?'You chose '+esc(nm):'Your path from here'):'Your path from here. Pick one with your DM when you level up.';return '<li><span class="fi">&#127775;</span><span>'+esc(cn)+' subclass<small>'+sm+'</small></span></li>'}
        var p=parts(x);return '<li><span class="fi">'+em(p.n)+'</span><span>'+esc(p.n)+(p.d?'<small>'+esc(p.d)+'</small>':'')+'</span></li>'});
      var a=maxSlot(prog[String(L)]),b=maxSlot(prog[String(L-1)]||[]);
      if(a>b&&L>1)items.push('<li><span class="fi">&#10024;</span><span>Level '+a+' spells</span></li>');
      h+='<div class="c7-lvl '+st+'"><span class="n"><i>'+L+'</i>'+lab+'</span><ul>'+items.join('')+'</ul>';
      if(L===nl&&needSub&&!maxed){h+='<div class="c7-sub">';(LV.sub||[]).slice().sort().forEach(function(s){h+='<span><b>'+esc(s[0])+'</b>'+esc(s[1])+'</span>'});h+='</div>'}
      h+='</div>';
    }
    h+='</div>';
    window.R6LVDATA=LD;
    raw=raw.replace('.l6-go{','.l6-in{width:64px;height:34px;border-radius:10px;border:2px solid #2c3757;background:#0f1528;color:#fff;font-size:15px;padding:0 8px;font-family:inherit}\n.l6-go{');
    return H.body(raw,h+'</div>',0);
  };
  window.R6levelPatch=function(sc){
    var LD=window.R6LVDATA||{sub:[],spells:[],nSp:0};
    var a=sc.indexOf('["beast"'),b=sc.indexOf('v.miniCls');
    if(a<0||b<0)return sc;
    // The pick lives in lvHp: `hp` is the header's HP popup flag, and closing that popup on any click reset it.
    var js='const LD='+JSON.stringify(LD)+';\n'
     +"['avg','roll'].forEach(k => { v['c_' + k] = S.lvHp === k ? 'on' : ''; v['p_' + k] = () => this.setState({ lvHp: k }); });\n"
     +"LD.sub.forEach((o,i) => { v['c_sub'+i] = S.sub === o.id ? 'on' : ''; v['p_sub'+i] = () => this.setState({ sub: o.id }); });\n"
     +"LD.spells.forEach((o,i) => { const on=(S.spl||[]).indexOf(o.id)>=0; v['c_sp'+i] = on ? 'on' : ''; v['p_sp'+i] = () => { const a=(this.state.spl||[]).slice(); const j=a.indexOf(o.id); if(j>=0)a.splice(j,1); else { a.push(o.id); if(a.length>LD.nSp)a.shift(); } this.setState({ spl: a }); }; });\n"
     +"v.rollOpen = S.lvHp === 'roll'; v.rollVal = S.roll === '' ? '' : String(S.roll); v.onRoll = e => { const n=parseInt(e.target.value); this.setState({ roll: isNaN(n)?'':Math.max(1,Math.min(LD.die,n)) }); };\n"
     +"const hpOk = S.lvHp === 'avg' || (S.lvHp === 'roll' && S.roll !== '');\n"
     +"const done = [hpOk, !LD.needSub || !!S.sub, !LD.needSp || (S.spl||[]).length >= LD.nSp];\n"
     +"done.forEach((d, i) => { v['n' + (i + 1)] = d ? 'ok' : ''; v['t' + (i + 1)] = d ? '\\u2713' : String(i + 1); });\n"
     +"const n = done.filter(x => !x).length;\n"
     +"v.notReady = n > 0 || !!S.locked;\n"
     +"v.left = S.locked ? 'Done. You are level ' + LD.nl + '.' : n ? (n + (n === 1 ? ' pick' : ' picks') + ' left') : 'All set. Tell your DM, then lock it in.';\n"
     +"v.goLbl2 = S.locked ? 'Level ' + LD.nl + ' locked in' : 'Become level ' + LD.nl; v.lock = () => { if(!n && !S.locked) this.setState({ locked: true }); };\n";
    sc=sc.slice(0,a)+js+sc.slice(b);
    sc=sc.replace("hp: '', sub: '', sp: ''","hp: '', sub: '', sp: '', spl: [], lvHp: '', roll: '', locked: false");
    return sc;
  };
  window.R6persist.level=function(D,prev,next){
    if(prev.locked||!next.locked)return;
    var LD=window.R6LVDATA,ch=D.ch,sh=D.sh,cc=Object.assign({},sh.class_choices||{}),o={};
    var gain=LD.gain,tough=(Array.isArray(ch.feats)&&ch.feats.indexOf('Tough')>=0)?2:0,diff=next.lvHp==='roll'&&next.roll!==''?(next.roll-LD.avg):0;
    o.hp_max=(parseInt(sh.hp_max)||0)+gain+tough;o.hp_current=(parseInt(sh.hp_current)||0)+gain+tough+diff;
    if(diff)o.hp_max_modifier=(parseInt(sh.hp_max_modifier)||0)+diff;
    if(next.sub)cc.subclass=next.sub;
    var lu=(cc.levelups||[]).slice();lu.push({level:LD.nl,hp:next.lvHp,roll:next.roll===''?null:next.roll,spells:next.spl||[]});cc.levelups=lu;o.class_choices=cc;
    if((next.spl||[]).length)o.learned_spells=(sh.learned_spells||[]).concat(next.spl);
    var c=R6M.client();
    c.from('player_characters').update({level:LD.nl}).eq('id',ch.id).then(function(r){if(r.error){console.error(r.error);return}ch.level=LD.nl;return R6M.patchSheet(D,o)}).then(function(){if(window.R6refresh)R6refresh()});
  };
})();
