(function(){
  var H=window.R6H,esc=H.esc;window.R6page=window.R6page||{};window.R6persist=window.R6persist||{};
  function cap(s){return String(s||'').replace(/-/g,' ').replace(/\b\w/g,function(c){return c.toUpperCase()})}
  var AB={str:'Strength',dex:'Dexterity',con:'Constitution',int:'Intelligence',wis:'Wisdom',cha:'Charisma'};
  var A='#f0b429',B='#60a5fa',R='#c084fc';
  var MAST={Slow:['slow','MASTERY · SLOW','-10 ft','their speed','On a hit, until the start of your next turn.','#fcd34d'],Vex:['vex','MASTERY · VEX','Roll twice','next attack','On a hit, your next attack on them keeps the higher d20.','#fcd34d'],
    Cleave:['save','MASTERY · CLEAVE','Hit two','enemies','On a hit, make the same attack on a second enemy next to the first.','#fcd34d'],Graze:['save','MASTERY · GRAZE','Never zero','damage on a miss','On a miss you still deal damage equal to your ability bonus.','#fcd34d'],
    Nick:['save','MASTERY · NICK','Free','extra attack','Your Light weapon extra attack is part of the Attack action.','#fcd34d'],Push:['save','MASTERY · PUSH','10 ft','shove','On a hit, push a Large or smaller creature 10 ft away.','#fcd34d'],
    Sap:['save','MASTERY · SAP','Their next','attack is weak','On a hit, the target rolls its next attack with disadvantage.','#fcd34d'],Topple:['save','MASTERY · TOPPLE','CON save','or fall Prone','On a hit, the target must pass a CON save or fall Prone.','#fcd34d']};
  var CA={barbarian:[['Rage','b',1,'Hit harder and take less damage for a minute.']],bard:[['Bardic Inspiration','b',1,'Give an ally within 60 ft a bonus die to add to one roll.']],cleric:[['Channel Divinity','a',2,'Spend a use to turn undead or use your domain power.']],
    druid:[['Wild Shape','b',2,'Turn into a beast you have seen. Your DM tells you which forms.']],fighter:[['Second Wind','b',1,'Heal 1d10 + your Fighter level.'],['Action Surge','f',2,'Take one extra action this turn. It does not use your action token.']],
    monk:[['Flurry of Blows','b',2,'Spend a focus point for two unarmed strikes.'],['Patient Defense','b',2,'Dodge as a bonus action.'],['Step of the Wind','b',2,'Dash or Disengage as a bonus action.']],paladin:[['Lay On Hands','b',1,'Heal from your pool of healing.'],["Paladin's Smite",'f',2,'Cast Divine Smite once free each long rest.']],
    rogue:[['Cunning Action','b',2,'Dash, Disengage or Hide as a bonus action.']],sorcerer:[['Font of Magic','b',2,'Turn sorcery points and slots into each other.']],warlock:[],wizard:[],ranger:[]};
  function av(l,c){return 'data:image/svg+xml;utf8,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><rect width="96" height="96" rx="48" fill="#121829"/><text x="48" y="62" text-anchor="middle" font-family="Georgia,serif" font-weight="700" font-size="44" fill="'+c+'">'+String(l).replace(/[<&]/g,'')+'</text></svg>')}
  function short(s){s=String(s).split('.')[0].toLowerCase();if(s.length<=26)return s;s=s.slice(0,26);return s.slice(0,s.lastIndexOf(' ')>8?s.lastIndexOf(' '):26)}
  function sg(n){return (n>=0?'+':'-')+Math.abs(n)}
  function dm(n){return n?(n>0?' + ':' - ')+Math.abs(n):''}
  var ART={'cure-wounds':'cure','ensnaring-strike':'ensnare','hail-of-thorns':'hailthorns','hunter-s-mark':'huntersmark','entangle':'entangle','fog-cloud':'fogcloud','goodberry':'goodberry','speak-with-animals':'speakanimals'};
  function dtype(s){var m=String(s).match(/\b(acid|bludgeoning|cold|fire|force|lightning|necrotic|piercing|poison|psychic|radiant|slashing|thunder)\b/i);return m?cap(m[1].toLowerCase()):''}
  window.R6page.combat=function(raw,M,D){
    var ch=D.ch,sh=D.sh,cls=D.cls||{},lv=ch.level||1,sc=ch.ability_scores||{},pb=M.pb,mod=function(k){return Math.floor(((parseInt(sc[k])||10)-10)/2)},
        cc=sh.class_choices||{},mast=cc.weapon_masteries||[],eq=sh.equipped||{},items=D.items||{},cid=ch.class_id,sp=D.species||{};
    var pen=M.pen||0,exHow=pen?' Exhaustion -'+pen+'.':'',speed=M.speed.n,
        stealth=((M.abilities||[]).reduce(function(f,a){return f.concat(a.skills)},[]).filter(function(s){return s.name==='Stealth'})[0]||{val:sg(mod('dex')-pen)}).val*1,prof=String(cls.weapons||'').toLowerCase();
    var entries=[],DATA={left:[],weapons:[],hm:null,fe:null};
    // slots
    var prog=(cls.spell_slot_progression||{})[String(lv)]||[],spent=sh.spell_slots||{};
    for(var i=0;i<9;i++)DATA.left.push(Math.max(0,(prog[i]||0)-(parseInt(spent[String(i+1)])||0)));
    var ab=cls.spellcasting_ability,amod=ab?mod(ab):0,sdc=8+pb+amod;
    // weapons
    var wids=[];[eq.hand_right,eq.hand_left].forEach(function(id){if(id&&items[id]&&items[id].category==='weapon'&&wids.indexOf(id)<0)wids.push(id)});
    (D.inv||[]).forEach(function(r){var it=items[r.item_id];if(it&&it.category==='weapon'&&wids.indexOf(it.id)<0&&wids.length<4)wids.push(it.id)});
    var W=wids.map(function(id){var it=items[id],pr=it.properties||[],ranged=!!it.range_normal&&pr.indexOf('thrown')<0||pr.indexOf('ammunition')>=0,fin=pr.indexOf('finesse')>=0;
      var m=ranged?mod('dex'):fin?Math.max(mod('str'),mod('dex')):mod('str'),mb=parseInt(it.magic_bonus)||0,isp=/all|\bmartial\b/.test(prof)||(it.weapon_type==='simple'&&/simple/.test(prof))||prof==='';
      var atk=m+(isp?pb:0)+mb-pen,dice=it.damage_dice||'1d4';
      return {id:id,it:it,name:it.name,ranged:ranged,atk:atk,dice:dice,dmg:dice+dm(m+mb),mod:m+mb,type:cap(it.damage_type||'Bludgeoning'),mastery:mast.indexOf(id)>=0?it.mastery:'',hand:eq.hand_right===id||eq.hand_left===id,
        how:'Roll a '+dice.replace(/^\d*/,'')+(parseInt(dice)>1?' '+parseInt(dice)+' times':'')+(m+mb?' and add '+(m+mb)+' ('+(ranged||!fin?(ranged?'your DEX':'your STR'):'your best of STR or DEX')+').':'.'),
        rng:ranged?it.range_normal+' ft':(pr.indexOf('reach')>=0?'10 ft':'5 ft'),rlong:it.range_long,img:it.image?H.img(H.sm(it.image)):''}});
    if(!W.length){var um=mod('str');W.push({id:'unarmed',it:{},name:'Unarmed Strike',ranged:false,atk:um+pb-pen,dice:'1',dmg:String(Math.max(1,1+um)),mod:um,type:'Bludgeoning',mastery:'',hand:true,how:'Deal 1 plus your STR.',rng:'5 ft',img:''})}
    var hmSpell=(D.spells||[]).filter(function(s){return s.id==='hunter-s-mark'})[0];
    var feLU=(Array.isArray(cls.limited_use_features)?cls.limited_use_features:[]).filter(function(f){return f.name==='Favored Enemy'})[0];
    if(hmSpell&&feLU){var mx=0,m2=feLU.max_at_level||{};Object.keys(m2).map(Number).sort(function(a,b){return a-b}).forEach(function(k){if(k<=lv)mx=m2[k]});DATA.fe={max:mx,spent:parseInt((sh.limited_use_spent||{})['Favored Enemy'])||0}}
    var markRow=hmSpell?{d6:true,label:"HUNTER'S MARK",big:'+1d6',unit:'on hits',forceT:true,how:'Only against your marked target.',c:B}:null;
    var mainId=eq.hand_right&&W.some(function(w){return w.id===eq.hand_right})?eq.hand_right:W[0].id;
    var order=W.slice().sort(function(a,b){return (a.id===mainId?0:1)-(b.id===mainId?0:1)});
    function hit(w){return {d20:true,label:'TO HIT',big:sg(w.atk),unit:'add to your d20',how:(w.ranged?'DEX '+sg(mod('dex')):(w.mod===mod('dex')&&mod('dex')>mod('str')?'DEX '+sg(mod('dex')):'STR '+sg(mod('str'))))+' and proficiency '+sg(pb)+'.'+exHow,c:'#e8e8f0'}}
    order.forEach(function(w,i){var k='w'+i,rows=[hit(w),{d8:true,label:'DAMAGE',big:w.dmg,unit:'',dt:(w.type==='Piercing'?'':w.type),pierce:w.type==='Piercing',how:w.how,c:'#fca5a5'}],hmr=[],tail=[];
      if(w.ranged)tail.push({range:true,label:'RANGE',big:w.rng,unit:'normal',how:w.rlong?'Up to '+w.rlong+' ft, but roll two d20s and keep the lower.':'',c:'#e8e8f0'});else tail.push({reach:true,label:'REACH',big:w.rng,unit:'next to you',how:'The enemy must be right beside you.',c:'#e8e8f0'});
      if(w.mastery&&MAST[w.mastery]){var ms=MAST[w.mastery],o={label:ms[1],big:ms[2],unit:ms[3],how:ms[4],c:ms[5]};o[ms[0]]=true;tail.push(o)}
      entries.push({k:k,slot:'a',grp:'fight',kind:'ACTION · ATTACK',color:A,name:w.name,w:1,d20:true,rows:rows.concat(tail),rowsHm:markRow?[rows[0],rows[1],markRow].concat(tail):null,facts:[],img:w.img,fb:w.ranged?'longbow':'shortsword',ranged:w.ranged,dmg:w.dmg,atk:sg(w.atk),type:w.type,mastery:w.mastery,hand:w.hand,rng:w.rng});
    });
    var mel=order.filter(function(w){return !w.ranged})[0]||order[0];
    // standard actions
    entries.push({k:'dash',slot:'a',grp:'fight',kind:'ACTION',color:A,name:'Dash',art:'legs',rows:[{move:true,label:'MOVE',big:'+'+speed+' ft',unit:(speed*2)+' ft in total',how:'Extra movement equal to your speed, this turn only.',c:'#4ade80'}],facts:[],sub:'+'+speed+' ft this turn',tip:'Gain extra movement equal to your speed: <b>+'+speed+' ft</b>, so '+(speed*2)+' ft this turn.'});
    entries.push({k:'dodge',slot:'a',grp:'fight',kind:'ACTION',color:A,name:'Dodge',art:'dodge',rows:[{save:true,label:'UNTIL YOUR NEXT TURN',big:'Harder to hit',unit:'',how:'Attacks on you roll two d20s and keep the lower, if you can see the attacker.',c:'#e8e8f0'}],facts:['Your DEX saves roll two d20s and keep the higher','Ends early if you are Incapacitated or your speed is 0'],sub:'harder to hit',tip:'Until the start of your next turn, attacks against you <b>roll twice and keep the lower</b> (if you can see the attacker), and your DEX saves roll twice and keep the higher.<br><span style="color:#9aa5c2">Ends early if you are Incapacitated or your speed drops to 0.</span>'});
    entries.push({k:'hide',slot:'a',grp:'fight',kind:'ACTION',color:A,name:'Hide',art:'hide',d20:true,rows:[{d20:true,label:'STEALTH CHECK',big:sg(stealth),unit:'add to your d20',target:'15',c:'#e8e8f0'}],facts:['You must be heavily obscured or behind 3/4 cover, out of sight','Success: you are Invisible until you attack, make noise, cast a spell with a voice part, or are found'],sub:'Stealth '+sg(stealth)+', beat 15',tip:'Roll Stealth <b>'+sg(stealth)+'</b> against DC 15. You must be heavily obscured or behind three-quarters cover, out of sight.<br>On a success you are <b>Invisible</b> until you attack, make noise, cast a spell with a voice part, or someone finds you.'});
    // species traits
    var key=String(sp.phb_equivalent||'').toLowerCase(),tr=(window.R6SP||{})[key]||[],SLOT={ACTION:'a',BONUS:'b',REACTION:'r'},KC={a:A,b:B,r:R},KN={a:'ACTION',b:'BONUS ACTION',r:'REACTION'};
    tr.forEach(function(t,i){var s=SLOT[t[1]];if(!s)return;var nm=t[0];entries.push({k:'sp'+i,slot:s,grp:'fight',kind:KN[s]+' · '+String(sp.name||cap(ch.species)).toUpperCase(),color:KC[s],name:nm,art:nm==='Shapechanger'?'shapechange':'',rows:[],facts:[t[2]],sub:nm==='Shapechanger'?'look like someone else':short(t[2]),tip:'<b>'+esc(nm)+'</b> · '+KN[s].toLowerCase()+' ('+esc(sp.name||'')+')<br>'+esc(t[2])})});
    // class features
    (CA[cid]||[]).forEach(function(f,i){if(lv<f[2])return;var s=f[1]==='f'?'a':f[1];entries.push({k:'cf'+i,slot:s,grp:'fight',kind:KN[s]+' · '+cap(cid).toUpperCase(),color:KC[s],name:f[0],rows:[],facts:[f[3]],sub:short(f[3]),tip:'<b>'+esc(f[0])+'</b> · '+KN[s].toLowerCase()+'<br>'+esc(f[3])})});
    // reactions
    entries.push({k:'opp',slot:'r',grp:'fight',kind:'REACTION',color:R,name:'Opportunity Attack',art:'oppattack',d20:true,sight:true,rows:[hit(mel),{d6:true,label:'DAMAGE',big:mel.dmg,unit:'',dt:(mel.type==='Piercing'?'':mel.type),pierce:mel.type==='Piercing',how:'With your '+mel.name+'.',c:'#fca5a5'},{reach:true,label:'WHEN',big:'They leave',unit:'your reach',how:'An enemy you can see moves away from you.',c:'#e8e8f0'}],facts:['One melee attack: '+mel.name+' or an unarmed strike','Happens on their turn'],sub:'hit them as they leave',tip:'When an enemy you can see leaves your reach, make <b>one melee attack</b> against it ('+esc(mel.name)+' or an unarmed strike).'});
    var feats=Array.isArray(ch.feats)?ch.feats:[];
    if(feats.indexOf('Interception')>=0)entries.push({k:'inter',slot:'r',grp:'fight',kind:'REACTION · FIGHTING STYLE',color:R,name:'Interception',art:'intercept',sight:true,rows:[{d10:true,label:'CUTS DAMAGE BY',big:'1d10'+dm(pb),unit:'',how:'Subtract this from the hit on your ally.',c:R}],facts:['A creature you can see hits someone within 5 ft of you','You need a weapon or shield in hand','Happens on their turn'],sub:'shield a friend',tip:'When a creature you can see hits someone within 5 ft of you, cut that damage by <b>1d10 + '+pb+'</b>.<br><span style="color:#9aa5c2">You need a weapon or shield in hand.</span>'});
    // spells
    var prep=(sh.prepared_spells||[]).concat(sh.always_prepared_spells||[]),always=sh.always_prepared_spells||[];
    (D.spells||[]).forEach(function(s,i){var lvl=s.level||0;if(lvl>0&&prep.indexOf(s.id)<0)return;var ct=String(s.casting_time||'Action'),low=ct.toLowerCase(),slot=low.indexOf('bonus')===0?'b':low.indexOf('reaction')===0?'r':low.indexOf('action')===0?'a':'';if(!slot)return;
      var d=String(s.spell_desc||''),dice=(d.match(/\b(\d+d\d+)\b/)||[])[1],heal=/regain|hit points equal/i.test(d)&&dice,svm=d.match(/\b(Strength|Dexterity|Constitution|Intelligence|Wisdom|Charisma)\b[^.]{0,20}saving throw/i),atk=/spell attack/i.test(d),dt=dtype(d),rows=[],conc=!!s.concentration;
      if(atk)rows.push({d20:true,label:'TO HIT',big:sg(pb+amod-pen),unit:'add to your d20',how:ab.toUpperCase()+' '+sg(amod)+' and proficiency '+sg(pb)+'.'+exHow,c:'#e8e8f0'});
      if(svm)rows.push({save:true,label:'THEY ROLL',big:'DC '+sdc,unit:svm[1].slice(0,3).toUpperCase()+' save',how:'8 + proficiency '+pb+' + your '+(ab||'').toUpperCase()+' '+sg(amod)+'.',c:'#e8e8f0'});
      if(dice&&heal)rows.push({d8:true,label:'HEALS',big:dice+(/ability modifier/i.test(d)?dm(amod):''),unit:'HP',healT:true,how:'',c:'#4ade80'});
      else if(dice&&!/rounds? |minutes?/i.test(dice))rows.push({d8:true,label:'DAMAGE',big:dice,unit:'',dt:dt&&dt!=='Piercing'&&dt!=='Force'?dt:'',pierce:dt==='Piercing',forceT:dt==='Force',how:'',c:'#fca5a5'});
      if(s.range&&!/^self$/i.test(s.range))rows.push({range:true,label:'RANGE',big:String(s.range).replace(/Feet/,'ft').replace(/Touch/,'Touch'),unit:'',how:'',c:'#e8e8f0'});
      var facts=[];if(conc)facts.push('Concentration, '+String(s.duration||'').toLowerCase());else if(s.duration&&!/instant/i.test(s.duration))facts.push('Lasts '+String(s.duration).toLowerCase());
      facts.push(d.length>260?d.slice(0,257)+'...':d);
      var isHm=s.id==='hunter-s-mark';
      var sub=heal?dice+(amod?dm(amod).replace(/ /g,''):'')+' HP':svm?'DC '+sdc+' '+svm[1].slice(0,3).toUpperCase():dice?dice+(dt?' '+dt.toLowerCase():''):String(s.range||'').toLowerCase().replace(/feet/,'ft');
      if(isHm)sub=DATA.fe?'+1d6, '+(DATA.fe.max-DATA.fe.spent)+' free':'+1d6';
      entries.push({k:'s'+i,slot:slot,grp:'magic',kind:(slot==='a'?'ACTION':slot==='b'?'BONUS ACTION':'REACTION')+' · '+(lvl?'SPELL':'CANTRIP'),color:KC[slot],name:s.name,art:ART[s.id]||'',img:ART[s.id]?'':H.sm(s.image||''),rows:rows,facts:facts,spell:1,lvl:lvl,sight:slot!=='a'||isHm||(slot==='r'),hm:isHm?1:0,sub:sub,
        tip:'<b>'+esc(s.name)+'</b> · '+(slot==='a'?'Action':slot==='b'?'Bonus action':'Reaction')+(lvl?' · Level '+lvl+' spell':' · Cantrip')+'<br>'+esc(d.length>220?d.slice(0,217)+'...':d)+(lvl&&!isHm?'<br><span style="color:#9aa5c2">Needs a spell slot.</span>':'')+(isHm&&DATA.fe?'<br><span style="color:#9aa5c2">'+DATA.fe.max+' free casts per long rest.</span>':''),cta:isHm?'Mark a target':''});
      if(isHm)DATA.hm='s'+i;
    });
    // art + images
    var url={};entries.forEach(function(e){var img=e.img||(e.art&&H.U(e.art))||(e.w?H.U(e.fb):'')||av(e.name.charAt(0),e.color);e.img=img;e.tipHtml=e.tip||''});
    entries.forEach(function(e){delete e.tip});
    DATA.entries=entries;DATA.order=order.map(function(w){return w.id});DATA.hmKey=DATA.hm;
    // ---------- markup ----------
    var spark=(raw.match(/<span class="spell" aria-hidden="true">([\s\S]*?)<\/span><span class="lk">/)||[])[1]||'',lock=(raw.match(/<span class="lk">([\s\S]*?)no slots<\/span>/)||[])[1]||'',nolook=(raw.match(/<span class="nolook">([\s\S]*?)needs sight<\/span>/)||[])[1]||'',ck=(raw.match(/<span class="ck" style="[^"]*">([\s\S]*?)<\/span><span class="ring"/)||[])[1]||'';
    var tplW=(raw.match(/<button class="cb6-wpn\{\{bowCls\}\}[\s\S]*?<\/button>/)||[''])[0],tplS=(raw.match(/<button class="cb6-swapc[\s\S]*?<\/button>/)||[''])[0];
    function wcard(e,i){var s=tplW.replace(/\{\{bowCls\}\}/,'{{'+e.k+'.on}}').replace('onClick="{{pick_bow}}"','onClick="{{pick_'+e.k+'}}"').replace(/aria-label="[^"]*"/,'aria-label="Attack with your '+esc(e.name)+'"').replace(/<img src="[^"]*" alt="">/,'<img loading="lazy" decoding="async" src="'+esc(e.img)+'" alt="">').replace('<b style="font-size: 19px">Longbow</b>','<b style="font-size: 19px">'+esc(e.name)+'</b>').replace('IN HAND',e.hand?'IN HAND':'CARRIED');
      s=s.replace(/<span>(<svg[\s\S]*?<\/svg>)\+4<\/span>/,'<span>$1'+e.atk+'</span>').replace(/1d8 \+ 2/,esc(e.dmg)).replace(/Piercing<\/span>/,esc(e.type)+'</span>').replace(/(<span style="color: #c3cadb; font-size: 13px">)(<svg[\s\S]*?<\/svg>)Slow<\/span>/,e.mastery?'$1$2'+esc(e.mastery)+'</span>':'');
      return s}
    function swap(e,n){return tplS.replace('aria-label="Swap to your Shortsword"','aria-label="Swap to your '+esc(n.name)+'"').replace(/<img src="[^"]*" alt="">/,'<img loading="lazy" decoding="async" src="'+esc(n.img)+'" alt="">').replace('Swap to Shortsword','Swap to '+esc(n.name)).replace('for enemies right next to you',n.ranged?'for enemies far away':'for enemies right next to you')}
    function btn(e){var k=e.k;return '<button class="cb-act r4-tipwrap{{'+k+'.sp}}'+(e.sight?' r5-sight':'')+'" onClick="{{pick_'+k+'}}" aria-label="'+esc(e.name)+'" style="--op: {{'+k+'.op}}; --gs: {{'+k+'.gs}}; display: {{'+k+'.disp}}">'
      +(e.spell?'<span class="spell" aria-hidden="true">'+spark+'</span>'+'<sc-if value="{{'+k+'.lk}}" hint-placeholder-val="{{ false }}"><span class="lk">'+lock+'no slots</span></sc-if>':'')
      +(e.sight?'<span class="nolook">'+nolook+'needs sight</span>':'')
      +'<span class="ck" style="background: {{'+k+'.ckBg}}; display: {{'+k+'.ckD}}">'+ck+'</span><span class="ring" style="border: 3px solid {{'+k+'.ring}}; box-shadow: {{'+k+'.shadow}}"><img loading="lazy" decoding="async" src="'+esc(e.img)+'" alt=""></span><span class="nm">'+esc(e.name)+'</span><span class="sb">{{'+k+'.sub}}</span><span class="r4-tip ">'+e.tipHtml+'</span></button>'}
    function row(slot,t,col,sub){var items='';
      if(slot==='a'){items+='<sc-if value="{{showRack}}" hint-placeholder-val="{{ true }}"><div class="cb6-rack {{rackCls}}">';
        order.forEach(function(w,i){var e=entries[i];var nx=entries[(i+1)%order.length];items+='<sc-if value="{{wm_'+i+'}}" hint-placeholder-val="'+(i===0?'{{ true }}':'{{ false }}')+'">'+wcard(e,i)+(order.length>1?swap(e,nx):'')+'</sc-if>'});
        items+='</div></sc-if>'}
      entries.filter(function(e){return e.slot===slot&&!e.w}).forEach(function(e){items+=btn(e)});
      return '<div class="cb6-row{{rs_'+slot+'}}" style="--nc: {{sel.color}}; display: {{rd_'+slot+'}}"><div class="cb6-rowh"><span class="g" style="background: '+col+'; box-shadow: 0 0 10px '+col+'"></span><span class="t" style="color: '+col+'">'+t+'</span><span class="s">{{r'+slot.toUpperCase()+'Sub}}</span></div><div class="cb6-items">'+items+'</div></div>'}
    var rows=row('a','ACTION',A)+row('b','BONUS ACTION',B)+row('r','REACTION',R);
    var a1=raw.indexOf('<div class="cb6-row{{rs_a}}"'),a2=raw.indexOf('<div class="cb6-detail');
    raw=raw.slice(0,a1)+rows+'</div>'+raw.slice(a2);
    var m1=raw.indexOf('<div style="max-width: 1368px; margin: 22px auto 0;'),m2=raw.lastIndexOf('</div>\n</x-dc>');
    if(m1>0&&m2>m1)raw=raw.slice(0,m1)+raw.slice(m2);
    raw=raw.replace("Grusk Enforcer is next · your DM ends your turn","Your DM runs the order · your DM ends your turn");
    raw=raw.replace('<sc-if value="{{r.healT}}"','<sc-if value="{{r.dt}}" hint-placeholder-val="{{ false }}"><span class="cb6-type">{{r.dt}}</span></sc-if><sc-if value="{{r.healT}}"');
    raw=raw.replace('</style>','.cb6-row>.cb6-items{align-self:stretch;width:100%}\n</style>');
    window.R6CMB=DATA;
    return raw;
  };
  window.R6combatPatch=function(sc){
    var DATA=window.R6CMB;if(!DATA)return sc;
    var a=sc.indexOf('const IMG ='),b=sc.indexOf('const TK =');if(a<0||b<0)return sc;
    var js=''
    +'const DATA='+JSON.stringify(DATA).replace(/<\/script/g,'<\\/script')+';\n'
    +"const E={};DATA.entries.forEach(e=>{E[e.k]=e;});const used = S.used, slotName = { a: 'action', b: 'bonus action', r: 'reaction' };\n"
    +"const D={};DATA.entries.forEach(e=>{const rows=(e.rowsHm&&S.hm)?e.rowsHm:e.rows;D[e.k]=Object.assign({},e,{rows:rows,cta:e.hm?(S.hm?'Remove the mark':'Mark a target'):e.cta});});\n"
    +"const condIn=k=>(S.conds||[]).indexOf(k)>=0;const blind=condIn('blinded');\n"
    +"const slv=S.slv||{};const leftAt=lv=>{let n=0;for(let i=lv;i<=9;i++){let c=DATA.left[i-1]||0;Object.keys(slv).forEach(q=>{if(slv[q]===i)c--;});n+=Math.max(0,c);}return n;};\n"
    +"const feLeft=DATA.fe?Math.max(0,DATA.fe.max-DATA.fe.spent-(S.fu||0)):0;\n"
    +"const lockedOf=k=>{const e=E[k];if(!e.spell||!e.lvl)return false;if(slv[k]||used[e.slot]===k)return false;if(e.hm&&(feLeft>0||S.hm))return false;return leftAt(e.lvl)===0;};\n"
    +"const s0=D[S.sel]||D[DATA.entries[0].k],selK=D[S.sel]?S.sel:DATA.entries[0].k,usedBy=used[s0.slot],isUsed=!!usedBy,mine=usedBy===selK;\n"
    +"const sel=Object.assign({ locked: false, lockText: 'No spell slots left. They come back on a Long Rest.' }, s0, { img: s0.img });\n"
    +"sel.locked=lockedOf(selK);if(blind&&s0.sight){sel.locked=true;sel.lockText='You are Blinded. This needs a target you can see.';}\n"
    +"sel.glow = s0.color + '44'; sel.isUndo = false; sel.foot = 'Roll your real dice at the table. This only keeps track.';\n"
    +"let can = true;\n"
    +"if (sel.locked) { sel.cta = 'Not available right now'; can = false; }\n"
    +"else if (s0.cta) { sel.cta = s0.cta; }\n"
    +"else if (mine) { sel.cta = 'Undo: I did not use it'; sel.isUndo = true; sel.foot = 'Tapped by mistake? This gives your ' + slotName[s0.slot] + ' back.'; }\n"
    +"else if (isUsed) { sel.cta = 'Your ' + slotName[s0.slot] + ' is used'; can = false; sel.foot = 'Used on ' + D[usedBy].name + '. Tap the ' + slotName[s0.slot].toUpperCase().replace('BONUS ACTION','BONUS') + ' token above to get it back.'; }\n"
    +"else sel.cta = 'Use my ' + slotName[s0.slot];\n"
    +"sel.btnBg = sel.isUndo ? '#202739' : (can ? s0.color : '#1c2030'); sel.btnFg = sel.isUndo ? s0.color : (can ? '#0a0a0f' : '#6b79a1');\n"
    +"sel.btnSh = sel.isUndo ? 'inset 0 0 0 2px ' + s0.color : 'none';\n"
    +"v.sel = sel; v.selKey = selK; v.round = String(S.round);\n"
    +"const F = S.f;\n"
    +"DATA.entries.forEach(e=>{const k=e.k,d=D[k],on=selK===k,u=(used[d.slot]&&used[d.slot]!==k)||lockedOf(k);const sp=!!(used[d.slot]&&used[d.slot]!==k)&&!on;\n"
    +" v[k]={sp:sp?' spent':'',gs:sp?'grayscale(1) brightness(.7)':'none',op:u&&!on?(sp?0.32:0.45):1,ring:sp?'#3a3f55':on?d.color:d.color+'88',shadow:on?'0 0 0 4px '+d.color+'55, 0 0 26px '+d.color:'none',ckBg:d.color,ckD:used[d.slot]===k?'flex':'none',disp:(F==='all'||F===d.grp)?'flex':'none',lk:lockedOf(k)&&!(blind&&d.sight),on:on?' on':'',sub:d.sub};\n"
    +" if(sp)v[k].sub=slotName[d.slot].replace(/^./,c=>c.toUpperCase())+' used';\n"
    +" if(d.hm)v[k].sub=S.hm?'target marked':(DATA.fe?'+1d6, '+feLeft+' free':'+1d6');\n"
    +" v['pick_'+k]=()=>this.setState({sel:k});});\n"
    +"const ws=DATA.entries.filter(e=>e.w);ws.forEach((e,i)=>{v['wm_'+i]=S.main===e.k;});v.wpnSp = used.a ? ' spent' : ''; v.showRack = F !== 'magic';\n"
    +"v.swap=()=>{const i=ws.findIndex(e=>e.k===S.main),n=ws[(i+1)%ws.length].k;this.setState({main:n,sel:n,swapped:(S.swapped||0)+1});};v.rackCls=S.swapped?('swapped w'+(S.swapped%2)):'';\n"
    +"v.useSel = () => { if (sel.locked) return; const u = Object.assign({}, used), sl = Object.assign({}, slv);\n"
    +"  if (s0.hm) { if (S.hm) { if (u.b === selK) delete u.b; this.setState({ hm: false, used: u }); return; } u.b = selK; let fu=S.fu||0; if(feLeft>0) fu++; else { let q=s0.lvl; while(q<=9&&!((DATA.left[q-1]||0)-Object.keys(sl).filter(z=>sl[z]===q).length>0)) q++; if(q<=9) sl[selK]=q; } this.setState({ hm: true, used: u, fu: fu, slv: sl }); return; }\n"
    +"  if (mine) { delete u[s0.slot]; delete sl[selK]; } else if (!isUsed) { u[s0.slot] = selK; if (s0.spell && s0.lvl) { let q=s0.lvl; while(q<=9&&!((DATA.left[q-1]||0)-Object.keys(sl).filter(z=>sl[z]===q).length>0)) q++; if(q<=9) sl[selK]=q; } } else return; this.setState({ used: u, slv: sl }); };\n"
    +"const sight=['x'];\n";
    sc=sc.slice(0,a)+js+sc.slice(b);
    // TK handlers: first weapon as default pick
    sc=sc.replace("x === S.main)","x === S.main)");
    // dropped lines that referenced old D keys after TK: none. Clean mockup single-cond usage.
    sc=sc.replace("sel: 'bow', main: 'bow', f: 'all', cond: 'poisoned', conds: [\"poisoned\"], t: 120, round: 3, used: {}, hm: false","sel: 'w0', main: 'w0', f: 'all', cond: '', t: 120, round: 1, used: {}, hm: false, slv: {}, fu: 0");
    sc=sc.replace("S.cond === 'poisoned' && !!s0.d20","condIn('poisoned') && !!s0.d20").replace("blind && sightOrRoll","blind && sightOrRoll").replace("S.cond === 'restrained' && !!s0.d20","condIn('restrained') && !!s0.d20").replace("S.cond === 'invisible' && !!s0.d20","condIn('invisible') && !!s0.d20");
    sc=sc.replace("sight.indexOf(S.sel) >= 0","(s0.sight||false)");
    sc=sc.replace(/\bS\.cond\b(?!s)/g,"((S.conds||[])[0]||'')");
    sc=sc.replace("Object.keys(C).forEach(k => { v['cb_' + k] = ((S.conds||[])[0]||'') === k; });","Object.keys(C).forEach(k => { v['cb_' + k] = condIn(k); });");
    return sc;
  };
  window.R6persist.combat=function(D,prev,next){
    var pv=prev.slv||{},nv=next.slv||{},o={},sp=Object.assign({},D.sh.spell_slots||{}),ch=false;
    Object.keys(nv).forEach(function(k){if(pv[k]!==nv[k]){sp[String(nv[k])]=(parseInt(sp[String(nv[k])])||0)+1;ch=true}});
    Object.keys(pv).forEach(function(k){if(nv[k]!==pv[k]&&!nv[k]){sp[String(pv[k])]=Math.max(0,(parseInt(sp[String(pv[k])])||0)-1);ch=true}});
    if(ch)o.spell_slots=sp;
    if((next.fu||0)>(prev.fu||0)){var lu=Object.assign({},D.sh.limited_use_spent||{});lu['Favored Enemy']=(parseInt(lu['Favored Enemy'])||0)+(next.fu-prev.fu);o.limited_use_spent=lu}
    if(Object.keys(o).length){var rd=D.sh;R6M.patchSheet(D,o)}
  };
})();
