(function(){
  var H=window.R6H,esc=H.esc;window.R6page=window.R6page||{};window.R6persist=window.R6persist||{};
  function featMax(f,lv){var m=f.max_at_level||{},best=0;Object.keys(m).map(Number).sort(function(a,b){return a-b}).forEach(function(k){if(k<=lv)best=m[k]});return best}
  function pmax(cls,lv,sc){var f=cls.prepared_count_formula;if(!f)return 0;var min=parseInt(f.min)||1;
    if(f.type==='fixed_table')return Math.max(min,parseInt((f.values||{})[String(lv)])||0);
    if(f.type==='ability_mod_plus_level'){var ab=cls.spellcasting_ability,m=ab?Math.floor(((parseInt(sc[ab])||10)-10)/2):0;return Math.max(min,m+Math.floor(lv/(parseInt(f.level_divisor)||1)))}
    return 0}
  var ABN={str:'Strength',dex:'Dexterity',con:'Constitution',int:'Intelligence',wis:'Wisdom',cha:'Charisma'},ABC={str:'#ff5816',dex:'#f9ff4d',con:'#6bff4d',int:'#e91eff',wis:'#00bfff',cha:'#ffb02e'};
  function rowsOf(D){
    var always=D.sh.always_prepared_spells||[];
    return (D.spells||[]).map(function(s){var ct=String(s.casting_time||'Action'),i=ct.indexOf(','),c1=i>=0?ct.slice(0,i):ct,c2=i>=0?ct.slice(i+1).trim():'';
      var low=c1.toLowerCase(),cc=low.indexOf('bonus')===0?'#60a5fa':low.indexOf('reaction')===0?'#c084fc':low.indexOf('action')===0?'#f0b429':'#dde1ec';
      var comp=Array.isArray(s.components)?s.components.join(', '):String(s.components||'');
      return {id:s.id,name:s.name,level:s.level||0,school:s.school||'',cast:ct,range:String(s.range||''),comp:comp,dur:String(s.duration||''),desc:String(s.spell_desc||s.description||''),always:always.indexOf(s.id)>=0,img:H.sm(s.image||''),sc:'#dde1ec',cast1:c1,cast2:c2,cc:cc,letter:String(s.name||'?').charAt(0).toUpperCase(),conc:!!s.concentration,ritual:!!s.ritual}});
  }
  window.R6page.spells=function(raw,M,D){
    var ch=D.ch,sh=D.sh,cls=D.cls||{},lv=ch.level||1,sc=ch.ability_scores||{},pb=M.pb;
    var prog=(cls.spell_slot_progression||{})[String(lv)]||[],pm=pmax(cls,lv,sc),ab=cls.spellcasting_ability;
    var LU=(Array.isArray(cls.limited_use_features)?cls.limited_use_features:[]).filter(function(f){return featMax(f,lv)>0});
    var rows=rowsOf(D),lvls={};rows.forEach(function(r){lvls[r.level]=1});
    var amod=ab?Math.floor(((parseInt(sc[ab])||10)-10)/2):0,sg=function(n){return (n>=0?'+':'-')+Math.abs(n)};
    // ---- body ----
    var title='<div class="sb-title"><span class="r4-h" style="font-size: 30px">Spells</span><span style="font-size: 15px; color: #9aa5c2">Your slots, your free casts and every spell you know, in one place</span></div>';
    var res='<div class="sb-res">';
    if(prog.some(function(x){return x>0})){
      res+='<sc-for list="{{slotCards}}" as="c"><div class="sb-card"><div class="sb-k" style="color: #00bfff">{{c.k}}</div><div class="sb-row"><sc-for list="{{c.items}}" as="s"><button class="sb-dia" onClick="{{s.t}}" aria-label="Spell slot" style="background: {{s.bg}}; box-shadow: {{s.sh}}"></button></sc-for><span class="sb-big" style="margin-left: 6px">{{c.left}}<span style="font-size: 15px; color: #9aa5c2"> of {{c.max}} left</span></span></div><span class="sb-sub">Casting a prepared spell uses one. Tap a diamond to mark it spent or get it back. A Long Rest refills them.</span></div></sc-for>';
    }
    if(pm)res+='<div class="sb-card"><div class="sb-k" style="color: #e8e8f0">PREPARED TODAY</div><div class="sb-prep"><sc-for list="{{pbox}}" as="b"><i class="{{b.c}}"></i></sc-for><span>{{prepCount}} of '+pm+'</span></div><span class="sb-sub">Prepare spells you know, up to your limit. Class abilities are always ready and do not count.</span></div>';
    res+='<sc-for list="{{luCards}}" as="c"><div class="sb-card"><div class="sb-k" style="color: #4ade80">{{c.k}}</div><div class="sb-row"><sc-for list="{{c.items}}" as="s"><button class="sb-pip" onClick="{{s.t}}" aria-label="Use one" style="background: {{s.bg}}; box-shadow: {{s.sh}}"></button></sc-for><span class="sb-big">{{c.left}}<span style="font-size: 15px; color: #9aa5c2"> of {{c.max}} left</span></span></div><span class="sb-sub">{{c.sub}}</span></div></sc-for>';
    if(ab)res+='<div class="sb-card"><div class="sb-k" style="color: #e8e8f0">YOUR SPELL NUMBERS</div><div class="sb-num"><div class="r4-tipwrap"><span>SAVE DC</span><b>'+(8+pb+amod)+'</b><span class="r4-tip" style="width: 220px">Enemies roll a save against '+(8+pb+amod)+'. 8 + proficiency '+pb+' + '+ab.toUpperCase()+' '+sg(amod)+'.</span></div><div class="r4-tipwrap"><span>SPELL ATTACK</span><b>'+sg(pb+amod-M.pen)+'</b><span class="r4-tip" style="width: 220px">Add '+sg(pb+amod-M.pen)+' to your d20 for spell attacks. '+(M.pen?'Includes exhaustion -'+M.pen+'. ':'')+'Proficiency '+pb+' + '+ab.toUpperCase()+' '+sg(amod)+'.</span></div><div class="r4-tipwrap"><span>CASTS WITH</span><b style="color: '+ABC[ab]+'">'+ab.toUpperCase()+'</b><span class="r4-tip r4-right" style="width: 200px">'+ABN[ab]+' '+sg(amod)+' powers your spells.</span></div></div><span class="sb-sub">Concentration: only one at a time. Taking damage means a CON save to keep it.</span></div>';
    res+='</div>';
    var lb=raw.indexOf('<div class="sb-lib">'),end=raw.lastIndexOf('</x-dc>');
    var lib=raw.slice(lb,end);
    lib=lib.replace(/<select class="sb-sel" aria-label="Level"[^>]*>.*?<\/select>/,'<select class="sb-sel" aria-label="Level" onChange="{{onLv}}"><option value="">All levels</option>'+Object.keys(lvls).sort(function(a,b){return a-b}).map(function(l){return '<option value="'+l+'">'+(l==0?'Cantrips':'Level '+l)+'</option>'}).join('')+'</select>');
    // strip trailing closers of lib (it was sliced to </x-dc>), re-added by H.body
    var libEnd=lib.replace(/\s*<\/div>\s*$/,'').replace(/\s*<\/div>\s*$/,'');
    var out=H.body(raw,title+res+libEnd,0);
    // ---- script ----
    var sp=sh.spell_slots||{},lus=sh.limited_use_spent||{};
    out=out.replace(/slotUsed: 2, hmUsed: 0, prep: \[[^\]]*\], fav: \[[^\]]*\]/,'spent: '+JSON.stringify(sp)+', lus: '+JSON.stringify(lus)+', prep: '+JSON.stringify((sh.prepared_spells||[]).filter(function(i){return (sh.always_prepared_spells||[]).indexOf(i)<0}))+', fav: '+JSON.stringify(sh.favorite_spells||[]));
    out=out.replace(/const v = this\.common\(\), S = this\.state, R = \[[\s\S]*?\];\n    const q =/,function(){return 'const v = this.common(), S = this.state, R = '+JSON.stringify(rows)+';\n    const q ='});
    out=out.replace('const full = S.prep.length >= 3;','const PM = '+pm+', full = S.prep.length >= PM;').replace("' · prepared list is full (3 of 3)'","' · prepared list is full ('+PM+' of '+PM+')'");
    var gen='const PROG = '+JSON.stringify(prog)+', LUF = '+JSON.stringify(LU.map(function(f){return {n:f.name,m:featMax(f,lv),d:f.description||f.rest||''}}))+';\n'
     +"    v.slotCards = []; PROG.forEach((m, i) => { if (!m) return; const lvk = String(i + 1), used = Math.min(m, parseInt((S.spent || {})[lvk]) || 0);\n"
     +"      v.slotCards.push({ k: 'SPELL SLOTS \\u00b7 LEVEL ' + lvk, max: m, left: m - used, items: Array.from({ length: m }, (_, j) => ({ bg: j < m - used ? '#00bfff' : '#2c3757', sh: j < m - used ? '0 0 12px #00bfff' : 'none', t: () => this.setState({ spent: Object.assign({}, S.spent, { [lvk]: j < m - used ? used + 1 : Math.max(0, used - 1) }) }) })) }); });\n"
     +"    v.luCards = LUF.map(f => { const used = Math.min(f.m, parseInt((S.lus || {})[f.n]) || 0); return { k: f.n.toUpperCase(), max: f.m, left: f.m - used, sub: f.d || 'Comes back after a rest.', items: Array.from({ length: f.m }, (_, j) => ({ bg: j < f.m - used ? '#4ade80' : '#2c3757', sh: j < f.m - used ? '0 0 12px #4ade80' : 'none', t: () => this.setState({ lus: Object.assign({}, S.lus, { [f.n]: j < f.m - used ? used + 1 : Math.max(0, used - 1) }) }) })) }; });\n"
     +"    v.pbox = Array.from({ length: PM }, (_, i) => ({ c: i < S.prep.length ? 'on' : '' })); v.prepCount = S.prep.length;\n";
    out=out.replace(/    const pip = \(used[\s\S]*?v\.prepCount = S\.prep\.length;\n/,gen);
    return out;
  };
  window.R6persist.spells=function(D,prev,next){
    var o={};
    if(prev.spent!==next.spent)o.spell_slots=next.spent;
    if(prev.lus!==next.lus)o.limited_use_spent=next.lus;
    if(prev.prep!==next.prep)o.prepared_spells=next.prep.concat((D.sh.always_prepared_spells||[]).filter(function(i){return next.prep.indexOf(i)<0}));
    if(prev.fav!==next.fav)o.favorite_spells=next.fav;
    if(Object.keys(o).length)R6M.patchSheet(D,o);
  };
})();
