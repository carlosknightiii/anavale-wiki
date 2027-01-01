/* Top bar (shared by every page) built from the real character model M. Mirrors the approved Round 6 markup. */
(function(){
  var C=window.R6C;
  function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
  function svg(p,s,sw){return '<svg width="'+s+'" height="'+s+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="'+(sw||2)+'" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex: none">'+p+'</svg>'}
  var BL={kael:'8797f9639222960d82df291920cb2757'};
  function blobOf(k){return C.U&&C.U[k]}
  function tabs(active){
    return C.NAV.map(function(n){return '<a href="#'+n[0]+'" class="r4-tab'+(n[0]===active?' on':'')+'"><span class="r6-ti" style="color: '+n[4]+'">'+svg(C.I[n[3]]||C.I.home,17,2.2)+'</span>'+n[1]+'</a>'}).join('');
  }
  function badges(){
    var o='';C.COND.forEach(function(c){
      o+='<sc-if value="{{cb_'+c[0]+'}}" hint-placeholder-val="{{ false }}"><span class="r5-badge r4-tipwrap" style="color: '+c[3]+'">'+C.condSvg[c[0]]+'<span class="r4-tip r4-left"><b style="color: '+c[3]+'">'+c[1]+'</b><br>'+c[5]+'</span></span></sc-if>';
    });
    return '<div class="r5-badges">'+o+'</div>';
  }
  function stip(ic,col,name,val,p,what,extra,basis){
    var neg=String(val).charAt(0)==='-';
    var o='<span style="display: flex; align-items: center; gap: 10px"><span style="color: '+col+'; display: inline-flex">'+svg(C.SKI[ic]||C.SKI.save,28)+'</span><b style="flex: 1; font-size: 15px">'+esc(name)+'</b><span style="font-size: 28px; font-weight: 700; line-height: 1; color: '+(neg?'#f87171':'#fff')+'">'+val+'</span></span>';
    o+='<span style="display: block; margin-top: 8px; font-size: 14px; color: #e8e8f0">'+esc(what)+'</span>';
    o+='<span style="display: block; margin-top: 6px; font-size: 13px; color: #ffc93d">Add '+val+' to your d20.</span>';
    o+='<span style="display: block; margin-top: 6px; font-size: 12px; color: #6b79a1">'+esc(basis)+'</span>';
    if(extra)o+='<span style="display: block; margin-top: 8px; padding: 6px 8px; border-radius: 8px; background: #1b2440; font-size: 13px; color: #bcd9f5">'+esc(extra)+'</span>';
    return o;
  }
  function strip(M){
    var cells='';
    M.abilities.forEach(function(a,i){
      var side=i===0?'r4-left':(i>=4?'r4-right':'');
      var rows='';
      a.skills.forEach(function(s){
        var mark=s.p===2?'<span class="star">&#9733;</span>':'<span class="dot"></span>';
        var nm=s.icon==='save'?'Saving throw':s.name;
        rows+='<div class="r6-sk r4-tipwrap'+(s.p?' p':'')+'" aria-label="'+esc(s.name)+' '+s.val+'">'+mark+'<span class="nm">'+esc(nm)+'</span><b>'+s.val+'</b><span class="r4-tip '+side+'">'+stip(s.icon,a.col,s.name,s.val,s.p,s.what,s.extra,s.basis)+'</span></div>';
      });
      cells+='<div class="r6-ab" style="--c: '+a.col+'; box-shadow: inset 0 3px 0 '+a.col+'"><div class="r6-embw"><img src="/_blob/'+a.emb+'" alt=""></div>'
       +'<div class="r6-abhd r4-tipwrap"><span class="r6-abbr" style="color: '+a.col+'">'+a.ab+'</span><span class="r6-score">'+a.score+'</span><span class="r6-mod">'+a.mod+'</span><span class="r4-tip '+side+'"><b>'+a.name+' '+a.score+'</b><br>Add <b>'+a.mod+'</b> to anything that uses '+a.name+'.<br>'+C.ABTIP[a.key]+(M.pen?'<br><b style="color: #f59e0b">Exhausted: -'+M.pen+' on d20 rolls, already counted in the lines below.</b>':'')+'</span></div>'
       +'<div class="r6-sks">'+rows+'</div></div>';
    });
    var leg='<div class="r6-legend"><span><i style="background: #e8e8f0"></i>Proficient: your +'+M.pb+' is already added</span><span><b style="color: #e8e8f0">&#9733;</b> Expertise: +'+(M.pb*2)+' added</span><span><i style="border: 1.5px solid #5a6890"></i>Not proficient: just the ability bonus</span><span>Hover any line for what it is for</span></div>';
    var tog='<button class="r6-abtog {{abTogCls}}" onClick="{{toggleAb}}" aria-expanded="{{abExp}}" aria-label="{{abLbl}} for each ability">'+svg(C.I.chev,14,2.8)+'{{abLbl}}</button>';
    return '<div class="r6-abwrap {{abCls}}"><div class="r6-strip">'+cells+'</div>'+leg+tog+'</div>';
  }
  function tile(img,num,label,tip,cls){return '<div class="r4-stat r4-tipwrap" aria-label="'+label+' '+num+'"><img src="/_blob/'+img+'" alt=""><span class="n">'+num+'</span><span class="l">'+label+'</span><span class="r4-tip '+(cls||'')+'">'+tip+'</span></div>'}
  var MUT='#9aa5c2';
  // Death saves: shown under the HP box only while current HP is 0. Values and clicks come from app.js (renderVals hook).
  function deathSaves(M){
    var pip=function(k,i){return '<button type="button" class="r6-dsp r6-dsp-'+k+' {{ds'+k+i+'}}" onClick="{{dsT'+k+i+'}}" aria-label="Death save '+(k==='s'?'success':'failure')+' '+i+'"></button>'};
    return '<sc-if value="{{dsDown}}" hint-placeholder-val="{{ false }}"><div class="r6-ds" role="group" aria-label="Death saves">'
     +'<div class="r6-dsh"><span>DEATH SAVES</span><span class="r6-dsst">{{dsStatus}}</span></div>'
     +'<div class="r6-dsr"><span class="r6-dsl">Success</span>'+pip('s',1)+pip('s',2)+pip('s',3)+'</div>'
     +'<div class="r6-dsr"><span class="r6-dsl">Failure</span>'+pip('f',1)+pip('f',2)+pip('f',3)+'</div>'
     +'<div class="r6-dsx">Each turn roll a d20: 10 or higher is a success. A 1 counts as two failures, a 20 brings you back with 1 HP.'+(M.pen?' <b style="color: #f59e0b">Exhaustion: subtract '+M.pen+' from the roll.</b>':'')+'</div></div></sc-if>'}
  function hpPop(){
    return '<sc-if value="{{hpOpen}}" hint-placeholder-val="{{ false }}"><div class="r5-pop" role="dialog" aria-label="Adjust hit points">'
    +'<div class="r5-step"><b>1</b>WHAT HAPPENED?</div><div style="display: flex; gap: 8px">'
    +'<button class="r5-mode" onClick="{{mDmg}}" style="background: {{mDmgBg}}; border-color: {{mDmgBd}}; color: {{mDmgTx}}">'+svg(C.I.swords,18)+'Took damage</button>'
    +'<button class="r5-mode" onClick="{{mHeal}}" style="background: {{mHealBg}}; border-color: {{mHealBd}}; color: {{mHealTx}}">'+svg(C.I.heart,18)+'Got healed</button>'
    +'<button class="r5-mode" onClick="{{mTemp}}" style="background: {{mTempBg}}; border-color: {{mTempBd}}; color: {{mTempTx}}">'+svg(C.I.shieldp||C.SKI.save,18)+'Temp HP</button></div>'
    +'<div class="r5-step"><b>2</b>HOW MUCH?</div><div style="display: flex; align-items: center; gap: 10px"><button class="r5-amt" onClick="{{amtDn}}" aria-label="One less">&#8722;</button><span style="flex: 1; text-align: center; font-size: 40px; font-weight: 700; line-height: 1">{{amt}}</span><button class="r5-amt" onClick="{{amtUp}}" aria-label="One more">+</button></div>'
    +'<div style="display: flex; gap: 6px; justify-content: center"><button class="r5-q" onClick="{{q1}}">1</button><button class="r5-q" onClick="{{q5}}">5</button><button class="r5-q" onClick="{{q10}}">10</button><button class="r5-q" onClick="{{q15}}">15</button></div>'
    +'<div class="r5-step"><b>3</b>RESULT</div><div style="padding: 10px 12px; border-radius: 12px; background: #16203a; display: flex; flex-direction: column; gap: 8px">'
    +'<div style="display: flex; align-items: baseline; gap: 10px; font-size: 15px"><span style="color: '+MUT+'">{{resFrom}}</span><span style="color: '+MUT+'">&#8594;</span><b style="font-size: 24px; color: {{resCol}}">{{resTo}}</b></div>'
    +'<div style="height: 10px; border-radius: 999px; background: #371212; overflow: hidden; display: flex"><div style="width: {{resPct}}; background: #d62b2b"></div><div style="width: {{resTempPct}}; background: #60a5fa"></div></div>'
    +'<div style="font-size: 13px; color: #c3cadb">{{resNote}}</div></div>'
    +'<div style="display: flex; gap: 8px"><button class="r4-btn {{goCls}}" style="flex: 1" onClick="{{applyHp}}">{{goLbl}}</button><button class="r4-btn dark" onClick="{{toggleHp}}">Cancel</button></div></div></sc-if>';
  }
  function medal(M){
    var g=M.gg;if(!g)return '';
    var ic=window.R6H.ggIcon(g,26,C.ffIcon);
    return '<span class="r5-medal r4-tipwrap" style="background: '+g.color+'">'+ic+'<span class="r4-tip r4-left"><b style="color: '+g.color2+'">'+esc(g.name)+'</b>, your Gigglegloom.<br>'+esc(g.element)+'<br>'+esc(g.desc)+'</span></span>';
  }
  function xpBlock(M){
    var x=M.xp,up=M.levelReady?'<a href="#level" class="r6-lvl">'+svg(C.I.up,12,3)+'Level up ready</a>':'';
    if(!x)return up?'<div class="r6-xp">'+up+'</div>':'';
    return '<div class="r6-xp r4-tipwrap"><span class="r6-xpl">XP</span><div class="r6-xpbar"><div class="r4-xpfill" style="width: '+x.pct+'%; height: 100%"></div></div><span class="r6-xpn">'+x.text+'</span>'
     +up+'<span class="r4-tip r4-left">'+esc(x.tip)+'</span></div>';
  }
  function coin(M){
    var c=M.coins;
    return '<a href="#inv" class="r5-coin r4-tipwrap" aria-label="Coins: '+c.gp+' gold, '+c.sp+' silver, '+c.cp+' copper">'+svg(C.I.coins,16,2)+'<span class="lbl">COINS</span><span><i style="background: #f0b429"></i>'+c.gp+'<small>gp</small></span><span><i style="background: #cbd5e1"></i>'+c.sp+'<small>sp</small></span><span><i style="background: #c2703d"></i>'+c.cp+'<small>cp</small></span><span class="r4-tip r4-left"><b>Your coins</b><br>'+c.gp+' gold pieces, '+c.sp+' silver, '+c.cp+' copper.<br>Worth '+c.total+' gp in all. 10 copper = 1 silver, 10 silver = 1 gold.<br><span style="color: '+MUT+'">Tap to open your Inventory.</span></span></a>';
  }
  window.R6shell=function(M,active){
    var d20='<div class="r6-insp"><button onClick="{{toggleInsp}}" class="r4-d20btn {{inspClass}} r4-tipwrap" aria-label="Inspiration. Tap to spend it or get it back"><div class="r4-d20stage"><div class="r4-d20">'+C.D20F6+'</div></div><span>{{inspLabel}}</span><span class="r4-tip">{{inspTip}}</span></button></div>';
    return '<div class="r6-top {{miniCls}}"><nav aria-label="Character sheet" style="display: flex; gap: 10px; padding-left: 22px; align-items: flex-end"><div class="r6-tabs">'+tabs(active)+'</div></nav>'
    +'<div class="r6-panel"><div class="r6-row">'
    +'<div class="r6-por{{porCls}}"><a href="#story" class="r6-porlink" aria-label="Open your story"><img src="'+esc(window.R6H.sm(M.photo))+'" alt="'+esc(M.name)+'"><div class="r4-povl" style="background: {{porOvl}}"></div><span class="r6-pl">'+C.book+'Your story</span></a>'+badges()+medal(M)+'</div>'
    +'<div class="r6-id"><div class="r6-cls">'+esc(M.classLine)+'</div><div class="r4-h r6-name">'+esc(M.name)+'</div>'+xpBlock(M)+coin(M)+'<button type="button" class="r6-cd-btn" data-r6-conds>+ Conditions</button></div>'
    +d20
    +'<div class="r5-hpwrap r6-hp"><button onClick="{{toggleHp}}" class="r4-hp" aria-label="Hit points {{hpCur}} of {{hpMax}}. Tap to adjust" style="box-shadow: {{hpRing}}">'
    +'<div class="r6-hplbl"><span class="r4-eyebrow" style="font-size: 11px; color: '+MUT+'">HIT POINTS</span><span style="font-size: 12px; color: #f0b429; display: inline-flex; align-items: center; gap: 4px">'+svg(C.I.pencil,12)+'Adjust</span></div>'
    +'<div class="r6-hpn"><span class="big">{{hpCur}}</span><span style="color: '+MUT+'">/ {{hpMax}}</span><sc-if value="{{hasTemp}}" hint-placeholder-val="{{ false }}"><span style="margin-left: auto; padding: 1px 8px; border-radius: 999px; background: #1e3a5f; color: #93c5fd; font-size: 12px; font-weight: 700">+{{temp}} temp</span></sc-if></div>'
    +'<div style="height: 10px; width: 100%; border-radius: 999px; background: #371212; overflow: hidden; display: flex"><div style="width: {{hpPct}}; height: 100%; background: #d62b2b; transition: width .4s"></div><div style="width: {{tempPct}}; background: #60a5fa"></div></div></button>'+deathSaves(M)+hpPop()+'</div>'
    +'<div class="r6-stats" style="display: flex; gap: 8px">'+tile(M.img.shield,M.ac.n,'AC',M.ac.tip)+tile(M.img.legs,M.speed.n,'SPEED',M.speed.tip)+tile(M.img.init,M.init.n,'INIT',M.init.tip,'r4-right')+'</div></div>'
    +strip(M)+'</div></div>';
  };
})();
