(function(){
  var H=window.R6H,esc=H.esc;window.R6page=window.R6page||{};window.R6persist=window.R6persist||{};
  var WM={barbarian:1,fighter:1,paladin:1,ranger:1,rogue:1};
  function cap(s){return String(s||'').replace(/-/g,' ').replace(/\b\w/g,function(c){return c.toUpperCase()})}
  function parseFeat(t){
    var m=String(t).match(/^(.*?)\s+—\s+(.*)$/),nm=m?m[1]:String(t),ds=m?m[2]:'',lv=1,lm=nm.match(/\s+at level (\d+)$/i);
    if(lm){lv=+lm[1];nm=nm.replace(/\s+at level \d+$/i,'')}else{var l2=String(t).match(/at level (\d+)/i);if(l2)lv=+l2[1]}
    return {nm:nm,ds:ds,lv:lv};
  }
  // Level path text: full description, capitalized. Very long ones end at a whole sentence, never mid-phrase.
  function shortDs(d){d=String(d||'').trim();if(d.length>200){var c=d.slice(0,200),i=c.lastIndexOf('. ');if(i>40)d=d.slice(0,i+1)}return d.charAt(0).toUpperCase()+d.slice(1)}
  function featMax(f,lv){var m=f.max_at_level||{},best=0;Object.keys(m).map(Number).sort(function(a,b){return a-b}).forEach(function(k){if(k<=lv)best=m[k]});return best}
  window.R6page.class=function(raw,M,D){
    var ch=D.ch,sh=D.sh,cls=D.cls||{},lv=ch.level||1,cn=cap(ch.class_id),art=R6ROOT+'assets/images/classes/class-'+esc(ch.class_id)+'.webp';
    var fs=(Array.isArray(cls.features)?cls.features:[]).map(parseFeat);
    var ready=M.levelReady&&lv<20;
    var pb=M.pb,saves=String(cls.saving_throws||'');
    var skills=(Array.isArray(ch.skills)?ch.skills:[]).join(', ')||'None picked';
    var ab=cls.spellcasting_ability,sc=ch.ability_scores||{},amod=ab?Math.floor(((parseInt(sc[ab])||10)-10)/2):0;
    var ABN={str:'Strength',dex:'Dexterity',con:'Constitution',int:'Intelligence',wis:'Wisdom',cha:'Charisma'};
    var hd=cls.hit_die||'d8',hdn=parseInt(String(hd).replace(/\D/g,''))||8;
    var det='<dt>Main abilities</dt><dd>'+esc(cls.primary_ability||'')+'</dd>'
     +'<dt>Saving throws <span class="c7-q r4-tipwrap" aria-label="More info">?<span class="r4-tip r4-left" style="text-transform: none; letter-spacing: 0; font-weight: 400">'+esc(cls.saves_tip||('You add your proficiency bonus (+'+pb+') to these saving throws.'))+'</span></span></dt><dd>'+esc(saves)+'</dd>'
     +'<dt>Hit points <span class="c7-q r4-tipwrap" aria-label="More info">?<span class="r4-tip r4-left" style="text-transform: none; letter-spacing: 0; font-weight: 400">'+esc(cls.hit_die_tip||'')+'</span></span></dt><dd>'+esc(hd)+' per level. Each level up, roll 1'+esc(hd)+' (or take '+(Math.floor(hdn/2)+1)+') and add your CON modifier.</dd>'
     +'<dt>Armor</dt><dd>'+esc(cls.armor||'None')+'</dd>'
     +'<dt>Weapons <span class="c7-q r4-tipwrap" aria-label="More info">?<span class="r4-tip r4-left" style="text-transform: none; letter-spacing: 0; font-weight: 400">'+esc(cls.weapons_tip||'')+'</span></span></dt><dd>'+esc(cls.weapons||'')+'</dd>'
     +'<dt>Tools</dt><dd>'+esc(cls.tools||'None')+'</dd><dt>Class skills</dt><dd>'+esc(skills)+'</dd>'
     +(ab?'<dt>Spellcasting</dt><dd>'+ABN[ab]+'. Save DC '+(8+pb+amod)+', spell attack '+(pb+amod-M.pen>=0?'+':'')+(pb+amod-M.pen)+'. <a href="#spells" style="color: #f0b429; font-weight: 700">Open Spells</a></dd>':'');
    var LU=Array.isArray(cls.limited_use_features)?cls.limited_use_features:[],lus=sh.limited_use_spent||{};
    // Fighting Style: show the style the character actually picked (saved as a feat in player_characters.feats)
    var fsPick=(Array.isArray(ch.feats)?ch.feats:[]).filter(function(x){return H.FS[x]})[0];
    var cards=fs.filter(function(f){return f.lv<=lv}).map(function(f){
      if(/^Fighting Style$/i.test(f.nm))f={nm:fsPick?'Fighting Style: '+fsPick:f.nm,ds:fsPick?H.FS[fsPick][1]:'Not picked yet. Choose one with your DM.',lv:f.lv};
      var lu=LU.filter(function(x){return f.nm.toLowerCase().indexOf(String(x.name).toLowerCase().split(' (')[0])>=0||String(x.name).toLowerCase().indexOf(f.nm.toLowerCase())>=0})[0],pips='';
      if(lu){var mx=featMax(lu,lv),u=Math.min(mx,parseInt(lus[lu.name])||0);if(mx){pips='<div class="f6-pips">'+Array.from({length:mx}).map(function(_,i){return '<i class="'+(i>=mx-u?'':'')+'" style="'+(i<mx-u?'background: #4ade80':'')+'"></i>'}).join('')+'<span>'+(mx-u)+' of '+mx+' left, back after a rest</span></div>'}}
      return '<div class="f6-card" style="--c: #4ade80"><div class="f6-top"><img loading="lazy" decoding="async" src="'+art+'" alt=""><div><b>'+esc(f.nm)+'</b></div></div><p class="f6-txt">'+esc(f.ds)+'</p>'+pips+'</div>'}).join('');
    var wmOn=WM[ch.class_id]||(sh.class_choices&&sh.class_choices.weapon_masteries);
    var opts=function(sel){return '<option value="longbow">Longbow (Slow)</option>'};
    var choices='';
    if(wmOn){
      var optsAll=/<option[^>]*>[^<]*<\/option>/g,listM=raw.match(/<select class="c7-sel"[^>]*>(.*?)<\/select>/);var allOpts=listM?listM[1]:'';
      var pv=function(n){return (((sh.class_choices||{}).weapon_masteries)||[])[n-1]||(n==1?'longbow':'shortsword')};var pick=function(n){return '<div class="c7-pick"><div class="row"><span class="ico"><sc-if value="{{img'+n+'}}" hint-placeholder-val="{{ true }}"><img src="{{img'+n+'}}" alt=""></sc-if><sc-if value="{{noImg'+n+'}}" hint-placeholder-val="{{ false }}"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M14.5 17.5L3 6V3h3l11.5 11.5"/></svg></sc-if></span><select class="c7-sel" onChange="{{on'+n+'}}" aria-label="Weapon mastery pick '+n+'" value="{{w'+n+'}}">'+allOpts.replace('value="'+pv(n)+'"','value="'+pv(n)+'" selected')+'</select></div><div class="c7-eff"><b>{{m'+n+'}}</b>: {{e'+n+'}}</div></div>'};
      choices='<div class="f6-col c7-c3"><span class="c7-h2">Your class choices</span><div class="f6-card" style="--c: #4ade80"><div class="f6-top"><img loading="lazy" decoding="async" src="'+art+'" alt=""><div><b>Weapon Mastery</b><br><span class="f6-tag">YOUR 2 PICKS</span></div></div><p class="f6-txt">Pick 2 kinds of weapon. When you attack with one, you also get its mastery effect. After a Long Rest you can swap either pick.</p><div class="c7-picks">'+pick(1)+pick(2)+'</div><dl class="f6-facts"><dt>Other weapons</dt><dd>You still fight with any weapon you are proficient with and add your proficiency. You just get no mastery effect with it.</dd></dl><div class="f6-note">After a Long Rest, change either pick above. It saves right away, and your attacks use the new mastery from then on.</div></div></div>';
    }
    // Druid Wild Shape forms and Warlock Book of Shadows picks (class_choices, set with the DM)
    var cc0=sh.class_choices||{},extra='',spByName={};
    (D.spells||[]).forEach(function(s){spByName[String(s.name).toLowerCase()]=s});
    var chip=function(n,img){return '<span class="c7-chip">'+(img?'<img loading="lazy" decoding="async" src="'+esc(H.sm(img))+'" alt="">':'')+esc(n)+'</span>'};
    var spChips=function(a){return a.map(function(n){var s=spByName[String(n).toLowerCase()];return chip(n,s&&s.image)}).join('')};
    if(ch.class_id==='druid'){
      var wf=Array.isArray(cc0.wild_shape_forms)?cc0.wild_shape_forms:[],wcr=lv>=8?'1':(lv>=4?'1/2':'1/4'),wkn=lv>=8?8:(lv>=4?6:4);
      if(lv>=2||wf.length)extra+='<div class="f6-card" style="--c: #4ade80"><div class="f6-top"><img loading="lazy" decoding="async" src="'+art+'" alt=""><div><b>Wild Shape forms</b><br><span class="f6-tag">'+wf.length+' OF '+wkn+' KNOWN</span></div></div><p class="f6-txt">The beasts you can turn into. You can swap one form after each Long Rest.</p><div class="c7-chips">'+(wf.length?wf.map(function(n){return chip(n)}).join(''):'<span class="f6-txt">Not chosen yet. Pick your forms with your DM.</span>')+'</div><dl class="f6-facts"><dt>Max CR</dt><dd>'+wcr+(lv<8?', no fly speed':'')+'</dd><dt>Lasts</dt><dd>'+Math.floor(lv/2)+' hour'+(Math.floor(lv/2)===1?'':'s')+' or until you end it</dd></dl></div>';
    }
    if(ch.class_id==='warlock'&&(Array.isArray(cc0.invocations)&&cc0.invocations.indexOf('Pact of the Tome')>=0||cc0.tome_cantrips||cc0.tome_rituals)){
      var tc=Array.isArray(cc0.tome_cantrips)?cc0.tome_cantrips:[],tr=Array.isArray(cc0.tome_rituals)?cc0.tome_rituals:[];
      extra+='<div class="f6-card" style="--c: #4ade80"><div class="f6-top"><img loading="lazy" decoding="async" src="'+art+'" alt=""><div><b>Book of Shadows</b><br><span class="f6-tag">PACT OF THE TOME</span></div></div><p class="f6-txt">These spells live in your book. They are always prepared and count as warlock spells for you.</p>'
       +'<span class="c7-sub">Cantrips</span><div class="c7-chips">'+(tc.length?spChips(tc):'<span class="f6-txt">Not chosen yet (pick 3 with your DM)</span>')+'</div>'
       +'<span class="c7-sub">Rituals</span><div class="c7-chips">'+(tr.length?spChips(tr):'<span class="f6-txt">Not chosen yet (pick 2 level 1 rituals with your DM)</span>')+'</div>'
       +'<dl class="f6-facts"><dt>Casting</dt><dd>Rituals only (10 extra minutes, no slot)</dd>'+(cc0.familiar_form?'<dt>Familiar</dt><dd>'+(cc0.familiar_name?esc(cc0.familiar_name)+', a ':'')+esc(cc0.familiar_form)+' (Pact of the Chain)</dd>':'')+'</dl></div>';
    }
    if(extra){
      if(choices)choices=choices.replace(/<\/div>$/,extra+'</div>');
      else choices='<div class="f6-col c7-c3"><span class="c7-h2">Your class choices</span>'+extra+'</div>';
    }
    // path
    var byLv={};fs.forEach(function(f){(byLv[f.lv]=byLv[f.lv]||[]).push(f)});
    var path='';
    for(var l=1;l<=20;l++){
      var st=l<lv?'have':(l===lv?'have cur':'later'),lab=l<lv?'REACHED':(l===lv?'CURRENT LEVEL':(l===lv+1&&ready?'READY NOW':'LEVEL '+l));
      if(l===lv+1&&ready)st='next';
      var li=(byLv[l]||[]).map(function(f){return '<li><span class="fi">&#10024;</span><span>'+esc(f.nm)+(f.ds?'<small>'+esc(shortDs(f.ds))+'</small>':'')+'</span></li>'}).join('')||'<li><span class="fi">&middot;</span><span><small>Nothing listed for this level yet</small></span></li>';
      path+='<div class="c7-lvl '+st+'"><span class="n"><i>'+l+'</i>'+lab+'</span><ul>'+li+'</ul></div>';
    }
    var body='<div class="f6-title" style="display: flex; align-items: baseline; gap: 14px; padding: 0 6px"><span class="r4-h" style="font-size: 30px">Class</span><span style="font-size: 15px; color: #9aa5c2">Everything about being a '+esc(cn)+', now and as you level up</span></div>'
     +'<div class="c7-hero"><img loading="lazy" decoding="async" src="'+art+'" alt="'+esc(cn)+' class art"><div style="min-width: 0"><div class="k">YOUR CLASS</div><div class="nm">'+esc(cn)+'</div><p>'+esc((window.R6CLASS||{})[ch.class_id]||'')+'</p></div>'
     +'<div class="c7-lv"><div class="c7-lvb"><span>LEVEL</span><b>'+lv+'</b></div>'+(ready?'<a href="#level" class="r6-lvl">'+H.svg(window.R6C.I.up,12,3)+'Level '+(lv+1)+' is ready</a>':'')+'</div></div>'
     +'<div class="c7-cols"><div class="f6-col"><div class="f6-card"><b style="font-size: 16px">Details</b><dl class="c7-det">'+det+'</dl></div></div>'
     +'<div class="f6-col"><span class="c7-h2">What you can do now</span>'+(cards||'<div class="f6-card"><p class="f6-txt">Nothing listed for your level yet.</p></div>')+'</div>'+choices+'</div>'
     +'<div style="display: flex; align-items: baseline; justify-content: space-between; flex-wrap: wrap; gap: 8px"><span class="c7-h2">Your path, level 1 to 20</span><div class="c7-legend"><span><i style="background: #4ade80"></i>Reached</span><span><i style="background: transparent; border: 2px solid #f0b429"></i>Current level</span><span><i style="background: #60a5fa"></i>Ready now</span><span><i style="background: #222c4a; border: 1px solid #5a6890"></i>Coming later</span></div></div><div class="c7-path">'+path+'</div>';
    var out=H.body(raw,body,0);
    var wmv=(sh.class_choices&&sh.class_choices.weapon_masteries)||[];
    out=out.replace(/w1: 'longbow', w2: 'shortsword'/,"w1: '"+(wmv[0]||'longbow')+"', w2: '"+(wmv[1]||'shortsword')+"'");
    return out;
  };
  window.R6persist.class=function(D,prev,next){
    if(prev.w1!==next.w1||prev.w2!==next.w2){var cc=Object.assign({},D.sh.class_choices||{});cc.weapon_masteries=[next.w1,next.w2];R6M.patchSheet(D,{class_choices:cc})}
  };
})();
