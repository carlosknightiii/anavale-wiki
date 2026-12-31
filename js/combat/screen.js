/* The new combat screen (approved mockups, 2026-12-29). Generated once from the mockup, then
   kept by hand. CombatScreen.component(DCLogic, data) returns the Design Component class that
   sheet/next/v2/dc.js runs with js/combat/screen.tpl.html. Everything it shows comes from data. */
(function (root) {
'use strict';
var A_ = 'img/combat/';
var U = {"dodge": "img/combat/dodge.webp", "handx": "img/combat/hand-crossbow.webp", "heavyx": "img/combat/heavy-crossbow.webp", "hide": "img/combat/hide.webp", "init": "img/combat/initart.webp", "legs": "img/combat/legs.webp", "opp": "img/combat/opp.webp", "shield": "img/combat/shield.webp", "sword": "img/combat/shortsword.webp", "dmeye": "img/combat/dm-only-magenta.svg"};
var CONDS = [{"k": "poisoned", "n": "Poisoned", "c": "#22c55e", "r": "34,197,94", "t": "Roll twice and keep the lower on attacks and checks.", "img": "img/combat/poisoned.svg"}, {"k": "blinded", "n": "Blinded", "c": "#94a3b8", "r": "148,163,184", "t": "You cannot see. Your attacks roll twice, keep lower. Attacks on you roll twice, keep higher.", "img": "img/combat/blinded.svg"}, {"k": "charmed", "n": "Charmed", "c": "#f472b6", "r": "244,114,182", "t": "You cannot attack the charmer. They have the edge when talking to you.", "img": "img/combat/charmed.svg"}, {"k": "deafened", "n": "Deafened", "c": "#a78bfa", "r": "167,139,250", "t": "You cannot hear. You fail any check that needs hearing.", "img": "img/combat/deafened.svg"}, {"k": "exhaustion", "n": "Exhaustion", "c": "#f59e0b", "r": "245,158,11", "t": "Each level: -2 to every d20 roll and -5 ft speed. Six levels is death.", "img": "img/combat/exhaustion.svg"}, {"k": "frightened", "n": "Frightened", "c": "#a855f7", "r": "168,85,247", "t": "Roll twice, keep lower while you can see the source. You cannot move closer to it.", "img": "img/combat/frightened.svg"}, {"k": "grappled", "n": "Grappled", "c": "#fb923c", "r": "251,146,60", "t": "Your speed is 0. Attacks against others roll twice, keep lower.", "img": "img/combat/grappled.svg"}, {"k": "incapacitated", "n": "Incapacitated", "c": "#facc15", "r": "250,204,21", "t": "No actions, bonus actions or reactions. You lose concentration.", "img": "img/combat/incapacitated.svg"}, {"k": "invisible", "n": "Invisible", "c": "#67e8f9", "r": "103,232,249", "t": "You cannot be seen. Your attacks roll twice, keep higher.", "img": "img/combat/invisible.svg"}, {"k": "paralyzed", "n": "Paralyzed", "c": "#38bdf8", "r": "56,189,248", "t": "Incapacitated, cannot move. Hits within 5 ft are critical hits.", "img": "img/combat/paralyzed.svg"}, {"k": "petrified", "n": "Petrified", "c": "#a8a29e", "r": "168,162,158", "t": "Turned to stone. Resistance to all damage. Incapacitated.", "img": "img/combat/petrified.svg"}, {"k": "prone", "n": "Prone", "c": "#fbbf24", "r": "251,191,36", "t": "Crawl or stand (half your speed). Close attacks on you roll twice, keep higher.", "img": "img/combat/prone.svg"}, {"k": "restrained", "n": "Restrained", "c": "#ef4444", "r": "239,68,68", "t": "Speed 0. Your attacks and DEX saves roll twice, keep lower.", "img": "img/combat/restrained.svg"}, {"k": "stunned", "n": "Stunned", "c": "#fde047", "r": "253,224,71", "t": "Incapacitated. You fail STR and DEX saves. Attacks on you roll twice, keep higher.", "img": "img/combat/stunned.svg"}, {"k": "unconscious", "n": "Unconscious", "c": "#64748b", "r": "100,116,139", "t": "Out cold. You drop what you hold and fall prone.", "img": "img/combat/unconscious.svg"}, {"k": "muted", "n": "Muted", "c": "#cbd5e1", "r": "203,213,225", "t": "Anavale: you cannot speak or cast spells with a voice part.", "img": "img/combat/muted.svg"}, {"k": "fading", "n": "Faded", "c": "#c4b5fd", "r": "196,181,253", "t": "Anavale: your color is slipping. Ask your DM what it costs you.", "img": "img/combat/fading.svg"}, {"k": "drained", "n": "Dimmed", "c": "#9ca3af", "r": "156,163,175", "t": "Anavale: the world loses its color for you. Ask your DM.", "img": "img/combat/drained.svg"}];
var DEBUFF = {"poisoned": "Disadvantage on their attacks and ability checks.", "blinded": "Can't see. Their attacks: disadvantage. Attacks on them: advantage.", "charmed": "Can't attack the charmer. Charmer has advantage talking to them.", "deafened": "Can't hear. Fails checks that need hearing.", "exhaustion": "Per level: -2 to d20 rolls and -5 ft speed.", "frightened": "Disadvantage while they see the source. Can't move closer.", "grappled": "Speed 0. Disadvantage attacking anyone but the grappler.", "incapacitated": "No actions or reactions. Loses concentration.", "invisible": "Their attacks: advantage. Attacks on them: disadvantage.", "paralyzed": "Can't act or move. Fails STR/DEX saves. Hits within 5 ft crit.", "petrified": "Stone. Fails STR/DEX saves. Resists all damage.", "prone": "Their attacks: disadvantage. Attacks on them: advantage within 5 ft.", "restrained": "Speed 0. Their attacks and DEX saves: disadvantage.", "stunned": "Can't act. Fails STR/DEX saves. Attacks on them: advantage.", "unconscious": "Out cold. Fails STR/DEX saves. Hits within 5 ft crit.", "muted": "Can't speak or cast spells with words.", "fading": "Color slipping. You decide what it costs.", "drained": "Dimmed. You decide the effect."};
var FXF = {blinded:'brightness(.3) blur(1px)',petrified:'grayscale(1) contrast(1.2)',drained:'grayscale(1)',unconscious:'brightness(.45)',invisible:'opacity(.4) drop-shadow(0 0 6px #67e8f9)',paralyzed:'saturate(.3)',exhaustion:'saturate(.7)',muted:'saturate(.5)'};
var fxFilter = function (cs, down) { return (down ? ['grayscale(1)'] : []).concat(cs.map(function (c) { return FXF[c]; }).filter(Boolean)).join(' ') || 'none'; };
var RED = '#f87171', BLUE = '#60a5fa', GREEN = '#4ade80', A = '#f0b429', P = '#c084fc';
var AB = ['STR', 'DEX', 'CON', 'INT', 'WIS', 'CHA'];
var ABKEY = { Strength: 0, Dexterity: 1, Constitution: 2, Intelligence: 3, Wisdom: 4, Charisma: 5 };
var CASTING = { druid: 4, cleric: 4, ranger: 4, monk: 4, wizard: 3, artificer: 3, warlock: 5, sorcerer: 5, bard: 5, paladin: 5 };
var COND_WORDS = ['blinded', 'charmed', 'deafened', 'frightened', 'grappled', 'incapacitated', 'invisible', 'paralyzed', 'petrified', 'poisoned', 'prone', 'restrained', 'stunned', 'unconscious'];
var clock = function (s) { var n = Math.abs(s); return (s < 0 ? '+' : '') + Math.floor(n / 60) + ':' + String(n % 60).padStart(2, '0'); };
var sg = function (n) { return (n >= 0 ? '+' : '') + n; };
var odds = function (bonus, ac) { return Math.max(5, Math.min(95, (21 - (ac - bonus)) * 5)); };
var moves = [
  { k: 'dash', slot: 'a', name: 'Dash', img: U.legs, sub: 'extra move', facts: [['MOVE', 'Double speed', '', 'Extra movement this turn only.']] },
  { k: 'dodge', slot: 'a', name: 'Dodge', img: U.dodge, sub: 'harder to hit', facts: [['UNTIL NEXT TURN', 'Harder to hit', '', 'Attacks on them roll twice and keep the lower.']] },
  { k: 'dis', slot: 'a', name: 'Disengage', img: U.legs, sub: 'slip away', facts: [['THIS TURN', 'Safe exit', '', 'Moving does not provoke opportunity attacks.']] },
  { k: 'hide', slot: 'a', name: 'Hide', img: U.hide, sub: 'beat 15', facts: [['STEALTH CHECK', '+0', 'add to d20', 'Needs to beat 15, out of sight.']] }];
var opp = function (hit, dmg, w) { return { k: 'opp', slot: 'r', name: 'Opportunity Attack', img: U.opp, sub: 'as they leave', atk: true, facts: [['TO HIT', hit, 'add to d20', w], ['DAMAGE', dmg, '', ''], ['WHEN', 'They leave', 'reach', 'An enemy moves away.']] }; };
function weaponArt(name, fallback) {
  var n = String(name).toLowerCase();
  if (/hand crossbow/.test(n)) return U.handx;
  if (/crossbow/.test(n)) return U.heavyx;
  if (/sword|dagger|knife/.test(n)) return U.sword;
  return fallback || U.sword;
}
function plain(html) {
  return String(html || '').replace(/<\/p>\s*/g, '\n').replace(/<[^>]+>/g, '').replace(/\[\[[a-z]+:[^|\]]+\|([^\]]+)\]\]/g, '$1')
    .replace(/\[for:[^\]]+\]/g, '').replace(/&amp;/g, '&').replace(/&nbsp;/g, ' ').replace(/[ \t]+/g, ' ').trim();
}

/* One player's buttons: their equipped weapon(s), the common moves and every spell they have
   prepared right now (read from the live sheet, never a fixed list). */
function playerActs(f, src) {
  var sheet = src.sheets[f.ref] || {}, pc = src.players[f.ref] || {}, items = src.items;
  var str = Math.floor(((f.ab[0] || 10) - 10) / 2), dex = f.initMod, pb = 2 + Math.floor(((pc.level || 1) - 1) / 4);
  var cls = String(pc.class_id || pc.character_class || pc.class || '').toLowerCase();
  var cm = Math.floor(((f.ab[CASTING[cls] != null ? CASTING[cls] : 4] || 10) - 10) / 2);
  var acts = [], eq = sheet.equipped || {};
  ['hand_right', 'hand_left'].forEach(function (slot) {
    var it = items[eq[slot]];
    if (!it || !it.damage_dice) return;
    var props = it.properties || [];
    var m = (it.range_normal && it.weapon_type && /crossbow|bow|sling|dart/i.test(it.name)) ? dex : (props.indexOf('finesse') >= 0 ? Math.max(str, dex) : str);
    var dmg = it.damage_dice + (m ? (m > 0 ? ' + ' + m : ' - ' + (-m)) : '');
    var type = it.damage_type ? it.damage_type.charAt(0).toUpperCase() + it.damage_type.slice(1) : '';
    var range = it.range_normal ? ['RANGE', it.range_normal + ' ft', it.range_long ? 'up to ' + it.range_long + ', roll low' : ''] : ['REACH', '5 ft', 'next to them'];
    acts.push({ k: 'w' + acts.length, slot: 'a', w: true, atk: true, name: it.name, img: it.image_thumb || weaponArt(it.name), hit: sg(m + pb) + ' to hit', dmg: dmg, sub: 'Player rolls their own dice',
      facts: [['TO HIT', sg(m + pb), 'add to d20', ''], ['DAMAGE', dmg, type, ''], [range[0], range[1], range[2], '']] });
  });
  if (!acts.length) acts.push({ k: 'w0', slot: 'a', w: true, atk: true, name: 'Unarmed Strike', img: U.opp, hit: sg(str + pb) + ' to hit', dmg: String(Math.max(1, 1 + str)), sub: 'Player rolls their own dice', facts: [['TO HIT', sg(str + pb), 'add to d20', ''], ['DAMAGE', String(Math.max(1, 1 + str)), 'Bludgeoning', ''], ['REACH', '5 ft', '', '']] });
  acts = acts.concat(moves.filter(function (m) { return m.k !== 'dis'; }));
  var ids = {};
  [].concat(sheet.prepared_spells || [], sheet.always_prepared_spells || [], (sheet.learned_spells || []).filter(function (id) { var s = src.spells[id]; return s && s.level === 0; }))
    .forEach(function (id) { ids[id] = 1; });
  var saves = [];
  Object.keys(ids).forEach(function (id) {
    var s = src.spells[id];
    if (!s) return;
    var desc = String(s.spell_desc || ''), sv = saveOf(desc);
    var dc = 8 + pb + cm, dice = (desc.match(/\d+d\d+/) || [''])[0], heals = /regains?/i.test(desc) && /hit points/i.test(desc);
    var sub = sv ? 'DC ' + dc + ' ' + AB[ABKEY[sv[1]]] : (dice ? dice + (heals ? ' HP' : '') : (s.range || '').toLowerCase());
    var slot = /bonus/i.test(s.casting_time) ? 'b' : (/reaction/i.test(s.casting_time) ? 'r' : 'a');
    acts.push({ k: 'sp-' + id, slot: slot, magic: true, name: s.name, sub: sub, img: s.image_thumb || '',
      facts: [['SPELL', sub, '', desc.length > 260 ? desc.slice(0, 257).replace(/\s+\S*$/, '') + '...' : desc], ['RANGE', s.range || '', '', s.duration || '']] });
    if (sv) {
      var failed = desc.slice(desc.indexOf(sv[0]));
      var cond = COND_WORDS.filter(function (c) { return new RegExp('\\b' + c + '\\b|\\bfall ' + c + '\\b', 'i').test(failed); })[0];
      var o = {};
      if (cond) o.cond = cond;
      if (/damage/i.test(failed)) o.dmg = true;
      if (/half as much/i.test(failed)) o.half = true;
      if (/outlined/i.test(desc)) o.mark = 'lit';
      if (/subtract 1d4/i.test(failed)) o.mark = 'sliver';
      saves.push([id, s.name, ABKEY[sv[1]], dc, o, s.image_thumb || '']);
    }
  });
  var w = acts[0], hit = w.hit.replace(' to hit', '');
  acts.push(opp(hit, w.dmg, 'With the ' + w.name.toLowerCase() + '.'));
  return { acts: acts, saves: saves };
}

/* One NPC's buttons: the stat block's attacks, the common moves and the opportunity attack. */
function npcActs(f) {
  var w = f.acts.map(function (a) { var c = {}; for (var k in a) c[k] = a[k]; c.img = c.img || weaponArt(c.name); return c; });
  var melee = w.filter(function (a) { return a.facts[2] && a.facts[2][0] === 'REACH'; })[0] || w[0];
  var acts = w.concat(moves);
  if (melee) acts.push(opp(melee.facts[0][1], melee.dmg, 'With the ' + melee.name.toLowerCase() + '.'));
  return acts;
}

/* An NPC casts spells when its stat block has a "Spellcasting" trait or action written the usual
   way: "... spell save DC 13, +5 to hit ... Cantrips: fire bolt, mage hand. Level 1 (4 slots):
   magic missile, shield." The named spells come from the spells table. */
function npcCaster(f, spells) {
  var text = f.spellText;
  if (!text) return null;
  var dc = +((text.match(/save DC\s*(\d+)/i) || [])[1] || 10);
  var atk = +((text.match(/\+\s*(\d+)\s*to hit/i) || [])[1] || (dc - 8));
  var slots = {}, re = /(?:level\s*(\d)|(\d)(?:st|nd|rd|th)[- ]level)\s*\((\d+)\s*slots?\)/gi, m;
  while ((m = re.exec(text))) slots[m[1] || m[2]] = +m[3];
  var low = text.toLowerCase(), acts = [];
  Object.keys(spells).forEach(function (id) {
    var s = spells[id];
    if (!new RegExp('\\b' + s.name.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b').test(low)) return;
    var desc = String(s.spell_desc || ''), sv = saveOf(desc);
    var dice = (desc.match(/\d+d\d+/) || [''])[0], attack = /spell attack/i.test(desc) || /never misses|automatically hits/i.test(desc) || /dart/i.test(desc);
    var level = s.level || 0;
    if (level && !slots[level]) slots[level] = 1;
    var stat = sv ? AB[ABKEY[sv[1]]] : '';
    var facts = [];
    if (sv) facts.push(['SAVE', stat + ' DC ' + dc, '', '']);
    if (/spell attack/i.test(desc)) facts.push(['TO HIT', sg(atk), 'add to d20', '']);
    if (dice) facts.push(['DAMAGE', dice, '', '']);
    facts.push(['RANGE', s.range || '', '', s.duration || '']);
    facts.push(['SPELL', level ? 'Level ' + level + ' slot' : 'Cantrip', '', desc.length > 260 ? desc.slice(0, 257).replace(/\s+\S*$/, '') + '...' : desc]);
    var a = { k: 'sp-' + id, slot: /bonus/i.test(s.casting_time) ? 'b' : (/reaction/i.test(s.casting_time) ? 'r' : 'a'), magic: true, spell: true, level: level,
      name: s.name, sub: sv ? 'DC ' + dc + ' ' + stat : (dice || (s.range || '').toLowerCase()), img: s.image_thumb || '', facts: facts, conc: !!s.concentration };
    if (sv) {
      var failed = desc.slice(desc.indexOf(sv[0]));
      var cond = COND_WORDS.filter(function (c) { return new RegExp('\\b' + c + '\\b', 'i').test(failed); })[0];
      a.stat = stat;
      if (cond) { a.save = true; a.cond = cond; } else if (/damage/i.test(failed)) { a.save = true; a.dmgSave = true; }
    } else if (attack) a.atk = true;
    acts.push(a);
  });
  return { dc: dc, atk: atk, slots: slots, con: sg(Math.floor(((f.ab[2] || 10) - 10) / 2)), acts: acts };
}

/* Story prompts from the saved encounter's events. */
function beatsFrom(events, chars, byPc) {
  var beats = [], art = {}, roundAt = {}, check = {};
  (events || []).forEach(function (e) {
    var text = [], feat = [], skill = '', who = '', dc = '';
    (e.blocks || []).forEach(function (b) {
      var t = plain(b.html);
      (b.featured || []).concat(b.speaker ? [b.speaker] : []).forEach(function (x) { feat.push(x.id); });
      var re = /\[\[character:([^|\]]+)\|/g, m;
      while ((m = re.exec(b.html || ''))) feat.push(m[1]);
      var head = /<strong>([^<]*?)\s+DC\s*(\d+)<\/strong>/.exec(b.html || '');
      if (head) {
        skill = head[1]; dc = +head[2];
        var fo = /\[for:([^\]]+)\]/.exec(b.html);
        who = !fo || fo[1] === 'all' ? 'Anyone' : fo[1].split(',').map(function (s) { return s.trim().replace(/^./, function (c) { return c.toUpperCase(); }); }).join(', ') + ' only';
        t = t.replace(/^\ud83c\udfb2[^\n]*\n?/, '');
      }
      var label = b.category === 'read_aloud' ? 'READ ALOUD' : (b.category === 'spoken_dialogue' ? (b.label || 'SAY') : (b.label || ''));
      if (t) text.push((label ? label.toUpperCase() + '\n' : '') + t);
    });
    var pics = [];
    feat.forEach(function (id) { var c = chars[id] || byPc[id]; if (c && c.image && pics.indexOf(c.image) < 0) pics.push(c.image); });
    var id = e.id, when = e.round ? 'ROUND ' + e.round : 'ANY TIME';
    beats.push([id, when, e.title, text.join('\n\n')]);
    art[id] = [pics[0] || U.dmeye, pics[1] || '', dc];
    if (e.round) roundAt[id] = e.round;
    if (skill) check[id] = [skill, who];
  });
  return { beats: beats, art: art, roundAt: roundAt, check: check };
}

function component(DCLogic, data) {
var F = data.fighters, ORDER = data.order, COIN = data.coin;
var PCS = Object.keys(F).filter(function (k) { return F[k].pc; });
var SAVES = data.saves, SPECIAL = data.special, TRAITS = data.traits;
var LOOT = data.loot.map(function (l) { return [l.id, l.name, l.qty, l.img]; });
var TIPS = {}, DOCS = {}, BULK = [];
data.loot.forEach(function (l) { TIPS[l.id] = [l.note, l.more || '']; if (l.text) DOCS[l.id] = l.text; if (l.qty > 5) BULK.push(l.id); });
var BEATS = data.beats.beats, ROUNDAT = data.beats.roundAt, BEATART = data.beats.art, CHECK = data.beats.check, BEATATK = {};
var HUNTER = data.hunter || 'the ranger';
class Component extends DCLogic {
 constructor(p){super(p);this.state=Object.assign({fate:{},fled:{},ask:null,loot:{},split:true,ready:{},where:data.where,turn:0,round:1,el:0,t:120,paused:false,view:null,hp:Object.assign({},data.start.hp),temp:Object.assign({},data.start.temp),conds:Object.assign({},data.start.conds),used:{},spent:{},conc:{},check:null,shield:{},f:'all',sel:{},hpFor:null,mode:'dmg',amt:5,cond:false,last:null,open:'',stats:{},ds:{},gg:'none',marks:{},react:{},done:{},alert:null,stamp:null,allFx:false,psave:null,sres:{}},data.saved||{},{view:null,hpFor:null,cond:false,doc:null,tip:null,stamp:null,final:false});}
 componentDidMount(){this.iv=setInterval(()=>{const s=this.state;if(!ORDER.every(o=>F[o[0]].team!=='e'||s.hp[o[0]]===0||(s.fled||{})[o[0]]||((s.away||{})[o[0]]&&!(s.pending||{})[o[0]])))this.setState({el:s.el+1,t:s.paused?s.t:s.t-1});},1000);}
 componentWillUnmount(){clearInterval(this.iv);}
 applyHp(id,mode,amt){const S=this.state,hp=Object.assign({},S.hp),temp=Object.assign({},S.temp),conds=Object.assign({},S.conds),last={id:id,hp:hp[id],temp:temp[id]||0,conds:S.conds[id]||[]};
  if(mode==='dmg'){const t=temp[id]||0,used=Math.min(t,amt);temp[id]=t-used;hp[id]=Math.max(0,hp[id]-(amt-used));}
  else if(mode==='heal'){hp[id]=Math.min(F[id].max,hp[id]+amt);} else temp[id]=Math.max(temp[id]||0,amt);
  const by=ORDER[S.turn][0],stats=Object.assign({},S.stats),add=(k,f,v)=>{const o=Object.assign({dealt:0,taken:0,healed:0,hit:0,foes:0},stats[k]);if(f==='hit')o.hit=Math.max(o.hit,v);else o[f]+=v;stats[k]=o;};
  last.stats=S.stats;
  if(mode==='dmg'&&amt>0){const real=last.hp-hp[id]+Math.min(last.temp,amt);add(id,'taken',real);if(F[by].team!==F[id].team){add(by,'dealt',real);add(by,'hit',real);if(hp[id]===0&&last.hp>0&&F[id].team==='e')add(by,'foes',1);}}
  if(mode==='heal'){add(by,'healed',hp[id]-last.hp);}
  let up={hp:hp,temp:temp,conds:conds,last:last,hpFor:null,stats:stats};const c=S.conc[id];
  if(c&&mode==='dmg'&&amt>0){if(hp[id]===0)up=this.endConc(id,up);else up.check={id:id,dc:Math.min(30,Math.max(10,Math.floor(amt/2)))};}
  if(F[id].team==='e'&&mode==='dmg'&&hp[id]===0&&last.hp>0)up.ask=id;
  this.setState(up);}
 endConc(id,extra){const S=this.state,c=S.conc[id];if(!c)return extra||{};const base=extra||{},conds=Object.assign({},base.conds||S.conds);c.targets.forEach(t=>{conds[t]=(conds[t]||[]).filter(x=>x!==c.cond);});const conc=Object.assign({},S.conc);delete conc[id];return Object.assign({},base,{conds:conds,conc:conc,check:null});}
 spend(id,e){const S=this.state,u=Object.assign({},S.used[id]||{});u[e.slot]=true;const up={used:Object.assign({},S.used,{[id]:u})};
  if(e.level){const sp=Object.assign({},S.spent[id]||{});if((sp[e.level]||0)>=F[id].caster.slots[e.level])return null;sp[e.level]=(sp[e.level]||0)+1;up.spent=Object.assign({},S.spent,{[id]:sp});}
  if(e.k==='sp-shield')up.shield=Object.assign({},S.shield,{[id]:true});return up;}
 renderVals(){
  const S=this.state,active=ORDER[S.turn][0],id=S.view||active,me=F[id],hp=S.hp[id],conds=S.conds[id]||[];
  const cid=S.condFor||id,cc=S.conds[cid]||[];
  const extra=(k,f,cs,down)=>{const marks=(S.marks||{})[k]||[],has=x=>cs.includes(x),mk=x=>marks.includes(x);
   const setMark=(x,on)=>Object.assign({},S.marks,{[k]:on?marks.filter(y=>y!==x).concat(x):marks.filter(y=>y!==x)});
   const adv=['restrained','paralyzed','stunned','blinded','unconscious'].some(has)||mk('lit');
   let hit=adv?'Attacks on them: ADVANTAGE':'Attacks on them: normal roll';
   if(has('prone'))hit='Attacks on them: advantage up close, disadvantage from range';
   if(has('invisible'))hit='Attacks on them: DISADVANTAGE';
   if(has('paralyzed')||has('unconscious'))hit+='. Hits from 5 ft crit';
   const changed=hit!=='Attacks on them: normal roll';
   const tg=(n,on,tap)=>({n:n,tap:tap,bg:on?'#60a5fa':'#1a2236',fg:on?'#0a0a0f':'#e8e8f0',bd:on?'#60a5fa':'#47547f'});
   const reacted=!!(S.react||{})[k];
   const toggles=[tg(mk('hm')?"Marked: +1d6":"Hunter's Mark",mk('hm'),()=>this.setState({marks:setMark('hm',!mk('hm'))})),tg(reacted?'Reaction used':'Reaction ready',!reacted,()=>this.setState({react:Object.assign({},S.react,{[k]:!reacted})}))];
   if(mk('lit'))toggles.push(tg('Faerie Fire \u2715',true,()=>this.setState({marks:setMark('lit',false)})));
   if(mk('sliver'))toggles.push(tg('-1d4 save \u2715',true,()=>this.setState({marks:setMark('sliver',false)})));
   const c=(SAVES[id]||[]).find(x=>x[0]===S.psave),out={hitting:hit,hitBg:changed?'#3a2f10':'#1a2236',hitFg:changed?'#f0b429':'#9aa5c2',toggles:toggles,saving:!!c&&!down};
   if(c){const i=c[2],m=Math.floor((f.ab[i]-10)/2),o=c[4],res=(S.sres||{})[k],auto=i<2&&['paralyzed','stunned','unconscious'].some(has);
    out.mod=(m<0?'':'+')+m;out.saveNote=AB[i]+' save, needs '+c[3]+(auto?'. Fails automatically':'')+(i===1&&has('restrained')?'. Disadvantage':'')+(mk('sliver')?'. Minus 1d4':'');
    const done=(v,up)=>this.setState(Object.assign({sres:Object.assign({},S.sres,{[k]:v})},up));
    out.fail=()=>{const up={};if(o.cond&&!has(o.cond))up.conds=Object.assign({},S.conds,{[k]:cs.concat(o.cond)});if(o.mark)up.marks=setMark(o.mark,true);if(o.dmg)Object.assign(up,{hpFor:k,mode:'dmg',amt:5,cond:false});done('fail',up);};
    out.pass=()=>done('pass',o.half?{hpFor:k,mode:'dmg',amt:3,cond:false}:{});
    out.failBg=res==='fail'?'#f87171':'#2c3757';out.failFg=res==='fail'?'#0a0a0f':'#e8e8f0';out.passBg=res==='pass'?'#4ade80':'#2c3757';out.passFg=res==='pass'?'#0a0a0f':'#e8e8f0';}
   return out;};
  const C=k=>CONDS.find(c=>c.k===k)||{k:k,n:k.replace(/^./,x=>x.toUpperCase()),c:'#c3cadb',r:'195,202,219',t:'',img:U.dmeye};
  const away=S.away||{},foes=ORDER.map(o=>o[0]).filter(k=>F[k].team==='e'&&(!away[k]||(S.pending||{})[k])),gone=k=>S.hp[k]===0||!!(S.fled||{})[k],over=foes.every(gone);
  // An enemy who flees or surrenders is out of the fight with their hit points as they are.
  const flee=(k,on)=>()=>{const up={fled:Object.assign({},S.fled,{[k]:on}),hpFor:null,cond:false,view:null};this.setState(on&&S.conc[k]?this.endConc(k,up):up);};
  let ni=S.turn,wrap=false;do{ni=(ni+1)%ORDER.length;if(ni===0)wrap=true;}while(ni!==S.turn&&(away[ORDER[ni][0]]||(F[ORDER[ni][0]].team==='e'&&gone(ORDER[ni][0]))));
  const order=ORDER.map((o,i)=>{const k=o[0],f=F[k],on=i===S.turn,seen=k===id,down=gone(k);return {init:String(o[1]),short:f.short,label:'Show '+f.name,img:f.img,side:on?A:f.side,w:on?112:92,ps:on?52:44,bg:on?'#2d3250':'#1a2236',bd:on?'3px solid #f0b429':(seen?'3px solid #e8e8f0':'2px solid '+f.side),glow:on?'0 0 16px rgba(240,180,41,.6)':'none',op:on?1:(down?0.75:0.42),fate:down&&S.fate[k]?(S.fate[k]==='ko'?'img/combat/ko.webp':'img/combat/dead.webp'):'',hasFate:down&&!!S.fate[k],filter:fxFilter(S.conds[k]||[],down),pct:Math.round(100*S.hp[k]/f.max),icons:(S.conds[k]||[]).slice(0,3).map(C),view:()=>this.setState({view:i===S.turn?null:k,hpFor:null,cond:false})};}).filter((_,i)=>!away[ORDER[i][0]]);
  const c0=conds.length?C(conds[0]):null;
  const used=S.used[id]||{};
  const list=me.acts.filter(e=>S.f==='all'||(S.f==='magic'?!!e.magic:!e.magic));
  const selK=me.acts.some(e=>e.k===S.sel[id])?S.sel[id]:(me.caster&&me.caster.acts[0]?me.caster.acts[0].k:me.acts[0].k);
  const se=me.acts.find(e=>e.k===selK);
  const pick=k=>()=>this.setState({sel:Object.assign({},S.sel,{[id]:k})});
  const out=e=>!!(me.caster&&e.level&&((S.spent[id]||{})[e.level]||0)>=me.caster.slots[e.level]);
  const col={a:A,b:BLUE,r:P},nm={a:'ACTION',b:'BONUS',r:'REACTION'};
  const rows=['a','b','r'].map(s=>{const es=list.filter(e=>e.slot===s),ws=es.filter(e=>e.w);return {n:nm[s],c:col[s],hasW:ws.length>0,weapons:ws.map(e=>({special:/Multiattack/.test(e.sub),plain:!/Multiattack/.test(e.sub),name:e.name,img:e.img,hit:e.hit,dmg:e.dmg,sub:e.sub,bd:selK===e.k?col[s]:'#2c3757',pick:pick(e.k)})),items:es.filter(e=>!e.w).map(e=>({name:e.name,sub:e.spell&&me.caster?(e.level?'L'+e.level+' · ':'free · ')+e.sub:e.sub,op:out(e)?0.3:1,img:e.img||'',hasImg:!!e.img,noImg:!e.img,letter:e.name.charAt(0),ring:selK===e.k?col[s]:col[s]+'77',glow:selK===e.k?'0 0 0 3px '+col[s]+'66':'none',pick:pick(e.k)})),any:es.length};}).filter(r=>r.any);
  const isUsed=!!used[se.slot];
  const flip=s=>()=>{const u=Object.assign({},used);u[s]=!u[s];this.setState({used:Object.assign({},S.used,{[id]:u})});};
  const hid=S.hpFor||id,h=F[hid],from=S.hp[hid],amt=S.amt;
  const to=S.mode==='dmg'?Math.max(0,from-Math.max(0,amt-(S.temp[hid]||0))):S.mode==='heal'?Math.min(h.max,from+amt):from;
  const MODES=[['dmg','Took damage',RED,'#3a1416'],['heal','Got healed',GREEN,'#12301f'],['temp','Temp HP',BLUE,'#122340']];
  const md=MODES.find(m=>m[0]===S.mode);
  const quick=n=>()=>this.applyHp(id,'dmg',n);
  return {
   over:over&&!S.ask,fighting:!over,canRevive:!!S.last,
   fledList:foes.filter(k=>(S.fled||{})[k]).map(k=>({label:'Bring back '+F[k].name,back:flee(k,false)})),
   asking:!!S.ask,askName:S.ask?F[S.ask].name:'',askImg:S.ask?F[S.ask].img:'',askKo:()=>this.setState({ask:null,fate:Object.assign({},S.fate,{[S.ask]:'ko'})}),askDead:()=>this.setState({ask:null,fate:Object.assign({},S.fate,{[S.ask]:'dead'})}),
   fallen:foes.filter(k=>S.hp[k]===0).map(k=>{const v=S.fate[k]||'ko',set=x=>()=>this.setState({fate:Object.assign({},S.fate,{[k]:x})});return {n:F[k].name,img:F[k].img,icon:v==='ko'?'img/combat/ko.webp':'img/combat/dead.webp',label:v==='ko'?'KNOCKED OUT':'KILLED',c:v==='ko'?'#c084fc':'#f87171',koBg:v==='ko'?'#f0b429':'#2c3757',koFg:v==='ko'?'#0a0a0f':'#e8e8f0',deadBg:v==='dead'?'#f0b429':'#2c3757',deadFg:v==='dead'?'#0a0a0f':'#e8e8f0',ko:set('ko'),dead:set('dead')}}),
   where:S.where,typeWhere:e=>this.setState({where:e.target.value}),splitDone:S.split,splitOpen:!S.split,split:()=>this.setState({split:true}),unsplit:()=>this.setState({split:false}),
   sending:!!S.pv&&!S.final&&!S.mini,openSend:()=>this.setState({pv:PCS[0]}),closeSend:()=>this.setState({pv:null}),send:()=>this.setState({sent:true}),sendLabel:S.sent?'Sent to players \u2713':'Send to players',sendGo:S.sent?'Sent \u2713':'Send to all three',
   docOpen:!!S.doc,docName:S.doc?LOOT.find(l=>l[0]===S.doc)[1]:'',docText:S.doc?DOCS[S.doc]:'',closeDoc:()=>this.setState({doc:null}),
   pool:LOOT.map(([k,n,q,img])=>{const got=S.loot[k]||{},left=q-Object.values(got).reduce((a,b)=>a+b,0),mine=got[S.pv]||0,takers=Object.keys(got).filter(p=>p!==S.pv&&got[p]).map(p=>({img:F[p].img,label:F[p].short+(q>1?' took '+got[p]:' took it')}));
     const status=q>1?(left?left+' of '+q+' still free':'None left'):(mine?'In your bag':takers.length?'':'Free to take');
     const set=g=>this.setState({loot:Object.assign({},S.loot,{[k]:g})}),add=c=>{if(left>0)set(Object.assign({},got,{[S.pv]:mine+c}));},each=Math.floor(left/PCS.length);
     return {n:n,img:img||'',status:status,showStatus:q>1,statusC:left?'#4ade80':'#9aa5c2',takers:takers,bd:mine?'#4ade80':'#1a2236',single:q===1&&(mine>0||left>0),multi:q>1&&(left>0||mine>0),big:q>5&&left>0,allText:takers.length?'Take '+left:'Take All',lessOp:mine?1:0.35,countC:mine?'#4ade80':'#9aa5c2',tword:mine?'\u2713 Yours':'Take',tbg:mine?'#10261a':'#f0b429',tfg:mine?'#4ade80':'#0a0a0f',tbd:mine?'#4ade80':'#f0b429',toggleLabel:(mine?'Put back ':'Take ')+n,toggle:()=>{const g=Object.assign({},got);if(mine)delete g[S.pv];else g[S.pv]=1;set(g);},mine:mine>0,count:String(mine),moreOp:left>0?1:0.35,takeLabel:'One more '+n,lessLabel:'Put back one '+n,take:()=>add(1),less:()=>{if(!mine)return;const g=Object.assign({},got);if(mine>1)g[S.pv]=mine-1;else delete g[S.pv];set(g);},stack:left>1,left:String(left),all:()=>add(left),allLabel:takers.length?'Take the '+left+' left, '+n:'Take all '+n,canShare:each>0,each:String(each),shareLabel:'Share '+n+' evenly',share:()=>{const g=Object.assign({},got);PCS.forEach(p=>g[p]=(g[p]||0)+each);set(g);},tip:S.tip==='p'+k,tipPos:S.tipUp?'bottom:100%':'top:100%',info:(TIPS[k]||[''])[0],more:DOCS[k]?'Press Read for the full text.':(TIPS[k]||['',''])[1],isDoc:!!DOCS[k],readLabel:'Read '+n,openDoc:()=>{clearTimeout(this.tt);this.setState({doc:k,tip:null});},enter:e=>{const b=e.currentTarget,sc=b.closest('.loot-scroll').getBoundingClientRect(),up=b.getBoundingClientRect().top-sc.top>sc.height/2;clearTimeout(this.tt);this.tt=setTimeout(()=>this.setState({tip:'p'+k,tipUp:up}),500);},leave:()=>{clearTimeout(this.tt);this.setState({tip:null});}};}),
   ...(()=>{const n=LOOT.filter(([k,,q])=>Object.values(S.loot[k]||{}).reduce((a,b)=>a+b,0)<q).length,w=[n?n+(n===1?' item':' items'):'',''].filter(Boolean).join(' and ');return {backOn:!!over&&!S.ask&&!w,backOff:!!over&&!S.ask&&!!w,backWhy:'Still to assign: '+w,goLabel:S.final?'Finishing\u2026':'Finalize loot and return to the Field Guide \u2192',goSub:S.final?'Saving the loot':'Gives the loot and coin, then closes the fight',finCan:!w&&!S.final,finCant:!!w&&!S.final,final:!!S.final,finalize:()=>{if(S.final)return;this.setState({final:true});data.onFinalize(S.loot,S.where);},leaveOn:!!over&&!S.ask&&!!w&&!S.final&&!S.leaveAsk,leaveAsking:!!over&&!!w&&!S.final&&!!S.leaveAsk,leaveText:'Drop '+w+' nobody took? Picked loot and coin are still handed out.',askLeave:()=>this.setState({leaveAsk:true}),stay:()=>this.setState({leaveAsk:false}),leave:()=>{if(S.final)return;this.setState({final:true,leaveAsk:false});data.onFinalize(S.loot,S.where,true);},isReady:!!(S.ready||{})[S.pv],notReady:!(S.ready||{})[S.pv],toggleReady:()=>this.setState({ready:Object.assign({},S.ready,{[S.pv]:!(S.ready||{})[S.pv]})}),readyList:PCS.map(p=>{const y=!!(S.ready||{})[p];return {img:F[p].img,label:F[p].short+(y?' \u2713':' choosing'),c:y?'#4ade80':'#9aa5c2'};}),mini:()=>this.setState({mini:true}),maxi:()=>this.setState({mini:false}),miniOn:!!S.solo&&!!S.mini&&!S.final};})(),
   awards:[['MOST DAMAGE DEALT','dealt','damage','#f87171','dealt'],['MOST DAMAGE TAKEN','taken','damage','#60a5fa','taken'],['MOST HEALING GIVEN','healed','HP healed','#4ade80','healed'],['BIGGEST SINGLE HIT','hit','in one blow','#c084fc','hit'],['MOST FOES TAKEN DOWN','foes','down','#cfd6e4','foes']].map(a=>{const best=ORDER.map(o=>o[0]).filter(k=>F[k].team==='h').map(k=>[k,((S.stats||{})[k]||{})[a[1]]||0]).sort((x,y)=>y[1]-x[1])[0];return best&&best[1]>0?{title:a[0],who:F[best[0]].short,img:F[best[0]].img,n:String(best[1]),unit:a[2],c:a[3],art:'img/combat/aw-'+a[4]+'.webp'}:null;}).filter(Boolean),
   foesDown:foes.filter(k=>S.hp[k]===0).length+' of '+foes.length,totalDealt:String(foes.reduce((n,k)=>n+(((S.stats||{})[k]||{}).taken||0),0)),totalHealed:String(Object.values(S.stats||{}).reduce((n,x)=>n+x.healed,0)),
   hasCoin:!!COIN.total,coinParts:String(COIN.each).split(', ').filter(Boolean).map(t=>({n:t,c:{gp:'#f0b429',sp:'#cfd6e4',cp:'#d08a53'}[t.split(' ')[1]]||'#f0b429'})),coinLine:COIN.total+' split evenly:',coinEach:COIN.each,hasLoot:LOOT.length>0,closeFight:()=>data.onClose(),restartFight:()=>data.onRestart(),restartAsk:!!S.restartAsk,askRestart:()=>this.setState({restartAsk:!S.restartAsk}),
   sharedLoot:data.shared(),
   party:PCS.map(k=>{const cs=S.conds[k]||[],h=S.hp[k],d=(S.ds||{})[k]||{s:0,f:0},st=S.stamp&&S.stamp!=='hm'?S.stamp:null;
     const pips=(key,colr,word)=>[1,2,3].map(n=>({label:F[k].short+' death save '+word+' '+n,bg:d[key]>=n?colr:'transparent',bd:colr,tap:()=>this.setState({ds:Object.assign({},S.ds,{[k]:Object.assign({},d,{[key]:d[key]===n?n-1:n})})})}));
     return {n:F[k].short,img:F[k].img,hp:String(h),max:String(F[k].max),temp:S.temp[k]?'+'+S.temp[k]+' temp':'',pct:Math.round(100*h/F[k].max),bd:st?'#f0b429':'#60a5fa',label:st?'Apply to '+F[k].name:'Damage or heal '+F[k].name,
       tap:()=>{if(st)this.setState({conds:Object.assign({},S.conds,{[k]:cs.includes(st)?cs.filter(y=>y!==st):cs.concat(st)})});else this.setState({hpFor:k,mode:'dmg',amt:5,cond:false});},
       fx:cs.map(c=>Object.assign({},C(c),{label:'Remove '+C(c).n+' from '+F[k].short,off:()=>this.setState({conds:Object.assign({},S.conds,{[k]:cs.filter(y=>y!==c)})})})),
       down:h===0,wins:pips('s','#4ade80','passed'),fails:pips('f','#f87171','failed')};}),
   ggBtns:['none','drained','amplified'].map(m=>{const on=(S.gg||'none')===m;return {n:m.replace(/^./,x=>x.toUpperCase()),bg:on?'#f0b429':'#0a0a0f',c:on?'#0a0a0f':'#c3cadb',on:on,tap:()=>this.setState({gg:m})};}),
   ggOn:!!S.gg&&S.gg!=='none',ggLines:((data.gg||{})[S.gg]||[]),ggEmpty:!!S.gg&&S.gg!=='none'&&!((data.gg||{})[S.gg]||[]).length,
   lootFree:LOOT.filter(([k,,q])=>Object.values(S.loot[k]||{}).reduce((a,b)=>a+b,0)<q).length,
   pvName:S.pv?F[S.pv].short:'',pvSplit:!!S.split,pvNoCoin:!S.split,poolCount:LOOT.length,scrollMore:e=>e.currentTarget.previousElementSibling.scrollBy({top:420,behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'}),pvSide:!S.solo,pvCoin:S.split?'143 gp, 3 sp, 3 cp':'No coin yet. Split it first.',
   pvItems:LOOT.filter(l=>((S.loot[l[0]]||{})[S.pv]||0)>0).map(l=>({n:l[1],img:l[3]||'',q:S.loot[l[0]][S.pv]>1?'x'+S.loot[l[0]][S.pv]:''})),pvNone:!LOOT.some(l=>((S.loot[l[0]]||{})[S.pv]||0)>0),
   pvTabs:PCS.map(k=>({n:F[k].short,bg:S.pv===k?'#60a5fa':'#1a2236',fg:S.pv===k?'#0a0a0f':'#e8e8f0',tap:()=>this.setState({pv:k})})),
   shares:PCS.map(k=>({n:F[k].short,img:F[k].img,bd:S.split?'#4ade80':'#2c3757'})),
   loot:LOOT.map(([k,n,q,img],ix)=>{const got=S.loot[k]||{},left=q-Object.values(got).reduce((a,b)=>a+b,0),step=BULK.includes(k)?left:1;return {canSplit:PCS.length>1&&left>=PCS.length,splitLabel:'Split '+n+' evenly',splitIt:()=>{if(S.final)return;if(data.shared()){data.share(k);return;}const g=Object.assign({},got),e=Math.floor(left/PCS.length);PCS.forEach(p=>g[p]=(g[p]||0)+e);this.setState({loot:Object.assign({},S.loot,{[k]:g})});},isDoc:!!DOCS[k],readLabel:'Read '+n,openDoc:()=>{clearTimeout(this.tt);this.setState({doc:k,tip:null});},tip:S.tip===k,info:(TIPS[k]||[''])[0],more:DOCS[k]?'Press Read for the full text.':(TIPS[k]||['',''])[1],pos:S.tipUp?'bottom:100%':'top:100%',enter:e=>{const b=e.currentTarget,sc=b.closest('.loot-scroll').getBoundingClientRect(),up=b.getBoundingClientRect().top-sc.top>sc.height/2;clearTimeout(this.tt);this.tt=setTimeout(()=>this.setState({tip:k,tipUp:up}),500);},takers:Object.keys(got).filter(p=>got[p]).map(p=>({img:F[p].img,label:F[p].short+(q>1?' took '+got[p]:' took it')})),showStatus:q>1,status:left?left+' of '+q+' still free':'None left',statusC:left?'#4ade80':'#9aa5c2',leave:()=>{clearTimeout(this.tt);this.setState({tip:null});},n:n,q:q>1?(left<q?left+' of '+q+' left':'x'+q):'',img:img||'',hasImg:!!img,noImg:!img,letter:n.replace(/^(The|A) /,'').charAt(0),dim:left?1:0.6,
     who:PCS.map(p=>({img:F[p].img,label:'Give '+n+' to '+F[p].short,bd:got[p]?'#4ade80':'#47547f',has:!!got[p],count:got[p]>1?String(got[p]):'\u2713',give:()=>{if(S.final)return;if(data.shared()){data.claim(p,k,left>0?step:-(got[p]||0));return;}const g=Object.assign({},got);if(left>0)g[p]=(g[p]||0)+step;else delete g[p];this.setState({loot:Object.assign({},S.loot,{[k]:g})});}}))};}),
   round:String(S.round),elapsed:clock(S.el),turnClock:clock(S.t),ringC:S.t<0?'#d62b2b':S.t<30?A:'#22c55e',pauseLabel:S.paused?'PAUSED':'TURN',pause:()=>this.setState({paused:!S.paused}),
   order:order,nextName:F[ORDER[ni][0]].short,nextImg:F[ORDER[ni][0]].img,
   next:()=>{const k=ORDER[ni][0],u=Object.assign({},S.used);u[k]={};this.setState({shield:Object.assign({},S.shield,{[k]:false}),turn:ni,round:S.round+(wrap?1:0),psave:null,sres:{},alert:wrap?(Object.keys(ROUNDAT).find(x=>ROUNDAT[x]===S.round+1&&!(S.done||{})[x])||null):null,t:120,paused:false,view:null,hpFor:null,cond:false,used:u,f:'all'});},
   me:{canFlee:me.team==='e'&&hp>0&&!(S.fled||{})[id],fled:!!(S.fled||{})[id],fleeLabel:me.name+' flees or surrenders',flee:flee(id,true),back:flee(id,false),name:me.name,upper:me.short.toUpperCase(),img:me.img,line:me.line,hp:String(hp),max:String(me.max),pct:Math.round(100*hp/me.max),tempText:S.temp[id]?'+'+S.temp[id]+' temp':'',note:me.note,filter:hp===0||conds.includes('petrified')?'grayscale(1)':'none',badges:conds.map(k=>Object.assign({},C(k),{off:()=>this.setState({conds:Object.assign({},S.conds,{[id]:conds.filter(x=>x!==k)})})}))},
   porRing:c0?'0 0 0 3px '+c0.c+',0 0 18px '+c0.c:'0 0 0 2px '+me.side,porTilt:conds.includes('prone')?'rotate(-6deg)':'none',porOp:conds.includes('invisible')?0.4:1,porTint:c0?c0.c+'33':'transparent',
   condText:hp===0?'Down at 0 HP.':(c0?c0.n+': '+c0.t.replace(/\bYou\b/g,'They').replace(/\byou\b/g,'them').replace(/\byour\b/gi,'their'):'No status effects.'),
   tiles:[{img:U.shield,v:String(me.ac+(S.shield[id]?5:0)),l:S.shield[id]?'SHIELD':'AC'},{img:U.legs,v:String(me.speed),l:'SPEED'},{img:U.init,v:me.init,l:'INIT'}],
   abil:['STR','DEX','CON','INT','WIS','CHA'].map((n,i)=>({n:n,s:String(me.ab[i]),m:sg(Math.floor((me.ab[i]-10)/2)),c:['#ff6a2b','#f9ff4d','#62ff4d','#e000ff','#00bfff','#ffc14d'][i]})),
   looking:id!==active,activeName:F[active].short,back:()=>this.setState({view:null,hpFor:null,cond:false}),
   tokens:['a','b','r'].map(s=>({n:nm[s],c:col[s],op:used[s]?0.35:1,left:used[s]?'Used · undo':'Tap when used',flip:flip(s)})),
   tabs:[['all','Everything'],['fight','Weapons and moves'],['magic','Magic']].map(t=>({n:t[1],bd:S.f===t[0]?'#e8e8f0':'#2c3757',pick:()=>this.setState({f:t[0]})})),
   rows:rows,
   sel:{name:se.name,kind:nm[se.slot]+(se.atk?' · ATTACK':''),img:se.img||'',hasImg:!!se.img,canHit:!!se.atk,canSave:!!se.save,saveHead:se.conc?'CAST: TAP WHOEVER FAILS THE SAVE':'TAP WHOEVER FAILS THE SAVE',facts:se.facts.map(x=>({l:x[0],b:x[1],u:x[2],h:x[3],c:x[0]==='DAMAGE'?'#fca5a5':'#e8e8f0'}))},
   use:se.spell&&me.caster?()=>{if(isUsed||out(se))return;let up=this.spend(id,se);if(!up)return;if(se.conc){up=this.endConc(id,up);up.conc=Object.assign({},up.conc||S.conc,{[id]:{k:se.k,name:se.name,cond:se.cond,targets:[]}});}this.setState(up);}:flip(se.slot),useLabel:se.spell&&me.caster?(isUsed?nm[se.slot].charAt(0)+nm[se.slot].slice(1).toLowerCase()+' already used':out(se)?'No level '+se.level+' slots left':se.level?'Cast, uses a level '+se.level+' slot':'Cast'):isUsed?'Undo: '+nm[se.slot].toLowerCase()+' not used':'Use '+nm[se.slot].toLowerCase(),useBg:isUsed?'#202739':col[se.slot],useFg:isUsed?col[se.slot]:'#0a0a0f',
   isCaster:!!me.caster,spDc:me.caster?String(me.caster.dc):'',spAtk:me.caster?String(me.caster.atk):'',
   slots:me.caster?Object.keys(me.caster.slots).map(L=>{const n=me.caster.slots[L],sp=(S.spent[id]||{})[L]||0;return {n:L,pips:Array.from({length:n},(_,i)=>({label:'Level '+L+' slot '+(i+1),bg:i<n-sp?'#c084fc':'transparent',flip:()=>this.setState({spent:Object.assign({},S.spent,{[id]:Object.assign({},S.spent[id]||{},{[L]:i<n-sp?n-i:n-i-1})})})}))};}):[],
   concOn:!!S.conc[id],concName:S.conc[id]?S.conc[id].name:'',dropConc:()=>this.setState(this.endConc(id)),
   checkOpen:!!S.check,checkName:S.check?F[S.check.id].name:'',checkDc:S.check?String(S.check.dc):'',checkBonus:S.check?F[S.check.id].caster.con:'',checkSpell:S.check&&S.conc[S.check.id]?S.conc[S.check.id].name:'',
   kept:()=>this.setState({check:null}),lost:()=>this.setState(this.endConc(S.check.id)),
   saveTargets:ORDER.map(o=>o[0]).filter(k=>F[k].team!==me.team&&!away[k]).map(k=>{const held=se.conc&&S.conc[id]&&S.conc[id].targets.includes(k);return {n:F[k].name,short:F[k].short,img:F[k].img,ring:held?'#c084fc':F[k].side,note:held?'held':(se.stat||'WIS')+' save',fail:()=>{
     if(se.dmgSave){const up=isUsed?{}:this.spend(id,se);this.setState(Object.assign(up,{hpFor:k,mode:'dmg',amt:S.hp[k]<F[k].max?7:5,cond:false}));return;}
     let up={};const cur=S.conc[id];if(!cur||cur.k!==se.k){if(isUsed)return;up=this.spend(id,se);if(!up)return;up=this.endConc(id,up);}
     const conds=Object.assign({},up.conds||S.conds),have=conds[k]||[],t=cur&&cur.k===se.k?cur.targets:[];
     conds[k]=held?have.filter(x=>x!==se.cond):have.concat(se.cond);up.conds=conds;
     up.conc=Object.assign({},up.conc||S.conc,{[id]:{k:se.k,name:se.name,cond:se.cond,targets:held?t.filter(x=>x!==k):t.concat(k)}});this.setState(up);}};}),
   targets:ORDER.map(o=>o[0]).filter(k=>F[k].team!==me.team&&!away[k]).map(k=>({n:F[k].name,short:F[k].short.replace(/^Collector (\d)$/,'No. $1').replace('Collector Captain','Captain'),img:F[k].img,side:F[k].side,ac:String(F[k].ac),odds:(se.facts.find(x=>x[0]==='TO HIT'))?odds(parseInt(se.facts.find(x=>x[0]==='TO HIT')[1],10),F[k].ac+(S.shield[k]?5:0))+'% hit':'',hit:()=>this.setState({hpFor:k,mode:'dmg',amt:5,cond:false})})),
   openHp:()=>this.setState({hpFor:S.hpFor?null:id,mode:'dmg',amt:5,cond:false}),closeHp:()=>this.setState({hpFor:null}),hpOpen:!!S.hpFor,hpBd:S.hpFor?A:'#2c3757',hpName:h.name,hpFrom:String(from),hpTo:String(to),amt:String(amt),
   modes:MODES.map(m=>({n:m[1],bd:S.mode===m[0]?m[2]:'transparent',bg:S.mode===m[0]?m[3]:'#202739',fg:S.mode===m[0]?m[2]:'#e8e8f0',pick:()=>this.setState({mode:m[0]})})),
   dn:()=>this.setState({amt:Math.max(1,amt-1)}),up:()=>this.setState({amt:amt+1}),typeAmt:e=>this.setState({amt:Math.max(0,parseInt(e.target.value)||0)}),chips:[1,5,10,15].map(n=>({n:String(n),pick:()=>this.setState({amt:n})})),
   resC:md[2],applyBg:S.mode==='dmg'?'#d62b2b':md[2],applyFg:S.mode==='dmg'?'#fff':'#0a0a0f',applyLabel:S.mode==='dmg'?'Take '+amt+' damage':S.mode==='heal'?'Heal '+amt:'Add '+amt+' temp HP',apply:()=>this.applyHp(hid,S.mode,amt),
   q1:quick(1),q5:quick(5),q10:quick(10),
   undo:()=>{const l=S.last;if(!l)return;this.setState({stats:l.stats||S.stats,hp:Object.assign({},S.hp,{[l.id]:l.hp}),temp:Object.assign({},S.temp,{[l.id]:l.temp}),ask:null,fate:Object.assign({},S.fate,{[l.id]:undefined}),last:null});},
   openCond:()=>this.setState({cond:!S.cond,condFor:null,hpFor:null}),closeCond:()=>this.setState({cond:false,condFor:null}),condOpen:S.cond,condName:F[cid].name,
   condList:CONDS.map(c=>{const on=cc.includes(c.k);return Object.assign({},c,{bd:on?c.c:'#2c3757',bg:on?'#25304f':'#141a2c',flip:()=>this.setState({conds:Object.assign({},S.conds,{[cid]:on?cc.filter(x=>x!==c.k):cc.concat(c.k)})})});}),
   playerView:PCS.includes(id),npcView:!PCS.includes(id),pvTitle:me.short+(id===active?"'s turn":''),
   stampHint:S.stamp?'Now tap who gets it. Tap the icon again to stop.':'Tap an icon, then who it lands on. Tap a picture to damage or heal.',
   stamps:(()=>{const first=['prone','restrained','poisoned','frightened','stunned','blinded','grappled','charmed'],list=first.map(C).concat(S.allFx?CONDS.filter(c=>!first.includes(c.k)):[]);
     const tk=(key,n,o)=>Object.assign({n:n,label:(S.stamp===key?'Stop applying ':'Apply ')+n,on:S.stamp===key,bd:S.stamp===key?'#f0b429':'#2c3757',glow:S.stamp===key?'0 0 0 4px rgba(240,180,41,.35),0 0 18px #f0b429':'none',img:'',cross:false,more:'',tap:()=>this.setState({stamp:S.stamp===key?null:key})},o);
     return list.map(c=>tk(c.k,c.n,{img:c.img})).concat(tk('hm',"Hunter's Mark",{cross:true}));})(),
   moreLabel:S.allFx?'Show fewer':(CONDS.length-8)+' more',moreFx:()=>this.setState({allFx:!S.allFx}),
   npcs:ORDER.map(o=>o[0]).filter(k=>!PCS.includes(k)&&!away[k]).map(k=>{const f=F[k],h=S.hp[k],cs=S.conds[k]||[],down=h===0;return {canFlee:f.team==='e'&&h>0&&!(S.fled||{})[k],fled:!!(S.fled||{})[k],fleeLabel:f.name+' flees or surrenders',flee:flee(k,true),back:flee(k,false),n:f.name,img:f.tall||f.img,side:f.side,hp:String(h),max:String(f.max),ac:String(f.ac+(S.shield[k]?5:0)),pct:Math.round(100*h/f.max),filter:(S.fled||{})[k]?'grayscale(1) brightness(.6)':fxFilter(cs,down),fxCls:cs.map(c=>'cfx-'+c).join(' '),layers:cs.slice(0,1).map(c=>({cls:'lyt lyt-'+c})).concat(cs.map(c=>({cls:'ly ly-'+c}))),hasFate:down&&!!S.fate[k],fate:S.fate[k]==='dead'?'img/combat/dead.webp':'img/combat/ko.webp',badges:cs.map(x=>Object.assign({},C(x),{off:()=>this.setState({conds:Object.assign({},S.conds,{[k]:cs.filter(y=>y!==x)})})})),open:()=>this.setState({view:k,hpFor:null,cond:false}),dmg:()=>this.setState({hpFor:k,mode:'dmg',amt:5,cond:false}),eff:()=>this.setState({cond:true,condFor:k,hpFor:null}),canUndo:!!S.last&&S.last.id===k,...extra(k,f,cs,down),...(()=>{const x=extra(k,f,cs,down),marks=(S.marks||{})[k]||[],reacted=!!(S.react||{})[k],st=S.stamp;
     const drop=m=>()=>this.setState({marks:Object.assign({},S.marks,{[k]:marks.filter(y=>y!==m)})});
     const fx=cs.map(c=>Object.assign({cross:false,d:DEBUFF[c]||''},C(c),{off:()=>this.setState({conds:Object.assign({},S.conds,{[k]:cs.filter(y=>y!==c)})})}));
     if(marks.includes('hm'))fx.push({n:'Marked +1d6',d:'Takes an extra 1d6 from '+HUNTER+"'s hits.",c:'#4ade80',img:'',cross:true,off:drop('hm')});
     if(marks.includes('lit'))fx.push({n:'Faerie Fire',d:"Attacks on them: advantage. Can't turn invisible.",c:'#c084fc',img:'',cross:true,off:drop('lit')});
     if(marks.includes('sliver'))fx.push({n:'-1d4 save',d:'Subtract 1d4 from their next save.',c:'#60a5fa',img:'',cross:true,off:drop('sliver')});
     const txt=x.hitting==='Attacks on them: normal roll'?'':x.hitting.replace('Attacks on them: ','');
     const up=/advantage up close/.test(txt),dis=/DISADVANTAGE/.test(txt);
     return {fx:fx,ribbon:txt?(dis?'\u25BC ':'\u25B2 ')+txt.charAt(0).toUpperCase()+txt.slice(1).toLowerCase():'',ribbonBg:dis?'#f87171':up?'#f0b429':'#4ade80',
       aim:st?'#f0b429':'transparent',tapLabel:st?'Apply to '+f.name:'Damage or heal '+f.name,
       tap:()=>{if(st==='hm')x.toggles[0].tap();else if(st)this.setState({conds:Object.assign({},S.conds,{[k]:cs.includes(st)?cs.filter(y=>y!==st):cs.concat(st)})});else this.setState({hpFor:k,mode:'dmg',amt:5,cond:false});},
       react:x.toggles[1].tap,reactText:reacted?'Reacted':'Reaction',reactFg:reacted?'#9aa5c2':'#fff',reactLabel:reacted?'Already used their reaction this round. Tap to undo.':'Has a reaction: one extra strike if someone walks away. Tap when they use it.',reactBd:reacted?'#47547f':'#f0b429',reactFill:reacted?'#5b6485':'#f0b429'};})()};}),
   castLabel:(SAVES[id]||[]).length?'CASTING A SPELL? TAP IT TO GET EACH SAVE':'NO SAVE SPELLS ON THIS SHEET',
   casts:(SAVES[id]||[]).map(c=>({img:c[5]||'',noImg:!c[5],letter:c[1].charAt(0),n:c[1],save:AB[c[2]]+' '+c[3],bg:S.psave===c[0]?'#60a5fa':'#1a2236',fg:S.psave===c[0]?'#0a0a0f':'#e8e8f0',tap:()=>this.setState({psave:S.psave===c[0]?null:c[0],sres:{}})})),
   hasSpecial:!!SPECIAL[id]&&S.f!=='magic',special:(SPECIAL[id]||[]).map(a=>({n:a[0],t:a[1],multi:a[0]==='Multiattack',pack:a[0]==='Pack Tactics',cunning:a[0]==='Cunning Action',tool:a[0]==='Extraction Tool'})),canUndo:!!S.last&&S.last.id===id,eye:U.dmeye,showNote:S.open!=='now',gear:me.acts.filter(e=>e.w&&e.img).map(e=>({img:e.img,n:e.name})),traits:(TRAITS[id]||[]).map(n=>({n:n})),
   beats:BEATS.map(b=>{const at=ROUNDAT[b[0]],done=!!(S.done||{})[b[0]]||(at&&S.round>at),live=!done&&at===S.round,open=S.open===b[0];return {state:done?'\u2713 DONE':live?'\u26A1 HAPPENING NOW':at?'WAITING \u00B7 STARTS ROUND '+at:'IF A PLAYER TRIES IT',barBg:live?'#ff00f3':'rgba(0,0,0,.35)',barFg:live?'#0a0a0f':'#ff9df8',op:done?0.45:(at&&!live?0.5:1),anim:live?'trig 1.6s ease-in-out infinite':'none',doneLabel:done?'Not done yet':'Mark done',done:e=>{e&&e.stopPropagation&&e.stopPropagation();this.setState({done:Object.assign({},S.done,{[b[0]]:!done}),open:''});},skill:(CHECK[b[0]]||[''])[0],who:(CHECK[b[0]]||['',''])[1],atks:(BEATATK[b[0]]||[]).map(a=>({img:a[0],n:a[1],hit:a[2],dmg:a[3],odds:'Hits '+odds(4,11)+'% · Captain '+odds(4,12)+'%'})),img:BEATART[b[0]][0],hasImg2:!!BEATART[b[0]][1],img2:BEATART[b[0]][1],hasDc:!!BEATART[b[0]][2],dc:String(BEATART[b[0]][2]||''),when:b[1],head:b[2],text:b[3],open:open,bd:live?'3px solid #ff00f3':'1px solid rgba(255,0,243,.35)',tap:()=>this.setState({open:S.open===b[0]?'':b[0]})}}),
   alertOpen:!!S.alert,alertHead:S.alert?BEATS.find(b=>b[0]===S.alert)[2]:'',alertText:S.alert?BEATS.find(b=>b[0]===S.alert)[3]:'',alertImg:S.alert?BEATART[S.alert][0]:'',alertOk:()=>this.setState({alert:null,open:S.alert}),
  };
 }
}
return Component;
}

/* src: { data (from CombatData.build), rolls, creatures, players, sheets, items, spells, characters, thumb } */
function prepare(src) {
  var d = src.data, fighters = d.fighters, saves = {}, special = {}, traits = {}, hunter = '';
  Object.keys(fighters).forEach(function (k) {
    var f = fighters[k];
    f.short = f.short.replace(/^(\w+) (\d)$/, '$1 $2');
    if (f.pc) {
      var r = playerActs(f, src);
      f.acts = r.acts; saves[k] = r.saves;
      var sh = src.sheets[f.ref] || {};
      if ([].concat(sh.prepared_spells || [], sh.always_prepared_spells || []).indexOf('hunter-s-mark') >= 0) hunter = f.short;
      f.note = 'Their sheet, read only. Damage and statuses you set here show on their sheet.';
      traits[k] = ['Player'];
    } else {
      f.acts = npcActs(f);
      var caster = npcCaster(f, src.spells);
      if (caster) { f.caster = caster; f.acts = f.acts.concat(caster.acts); }
      special[k] = f.special.map(function (s) { return [s[0], s[1]]; });
      traits[k] = (f.team === 'h' ? ['Ally'] : []).concat(f.special.slice(0, 2).map(function (s) { return s[0]; }));
    }
  });
  var chars = {}, byPc = {};
  (src.characters || []).forEach(function (c) { chars[c.id] = c; });
  Object.keys(fighters).forEach(function (k) { if (fighters[k].pc) byPc[fighters[k].ref] = { image: fighters[k].img }; });
  var n = Object.keys(fighters).filter(function (k) { return fighters[k].pc; }).length || 1;
  var cp = d.coins.gp * 100 + d.coins.sp * 10 + d.coins.cp, each = Math.floor(cp / n);
  var fmt = function (v) { return [[Math.floor(v / 100), 'gp'], [Math.floor(v % 100 / 10), 'sp'], [v % 10, 'cp']].filter(function (x) { return x[0]; }).map(function (x) { return x[0] + ' ' + x[1]; }).join(', ') || '0 gp'; };
  return {
    fighters: fighters, order: src.order, saves: saves, special: special, traits: traits, hunter: hunter,
    loot: d.loot, coin: { total: cp ? fmt(cp) : 0, each: fmt(each), eachCp: each },
    start: d.start, beats: beatsFrom(d.events, chars, byPc), where: src.where || d.name
  };
}

  // Spell text says both "Wisdom saving throw" and "Wisdom save". Advantage on a save is a buff, not a save to make.
  function saveOf(desc) {
    return desc.replace(/(advantage|disadvantage) on [^.]{0,60}?sav(ing throws?|es?)\b/gi, '').match(/\b(Strength|Dexterity|Constitution|Intelligence|Wisdom|Charisma) sav(?:ing throws?|es?)\b/);
  }

var api = { component: component, prepare: prepare };
if (typeof module !== 'undefined') module.exports = api; else root.CombatScreen = api;
})(this);
