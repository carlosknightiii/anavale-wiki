/* Helpers shared by the page builders. */
(function(){
  var C=window.R6C;
  var H=window.R6H={
    /* 2024 PHB Fighting Style feats: [tag, plain-language text]. Used by the Class and Special Abilities tabs. */
    FS:{Archery:['RANGED ATTACKS','+2 to attack rolls with ranged weapons.'],'Blind Fighting':['SENSES','You have Blindsight out to 10 feet.'],Defense:['ARMOR CLASS','+1 to your AC while you wear light, medium or heavy armor.'],Dueling:['MELEE DAMAGE','+2 damage when you hold a melee weapon in one hand and no other weapon.'],'Great Weapon Fighting':['MELEE DAMAGE','With a two-handed or versatile weapon in both hands, treat any 1 or 2 on a damage die as a 3.'],Interception:['REACTION','When a creature you can see hits an ally within 5 feet with an attack, use your reaction to reduce the damage by 1d10 plus your Proficiency Bonus.'],Protection:['REACTION','Holding a shield, when a creature attacks someone else within 5 feet of you, use your reaction to give that attack Disadvantage, and every other attack on them until your next turn.'],'Thrown Weapon Fighting':['THROWN WEAPONS','Draw a thrown weapon as part of the attack, and add +2 damage when you throw it.'],'Two-Weapon Fighting':['TWO WEAPONS','Add your ability modifier to the damage of the extra attack you make with a Light weapon.'],'Unarmed Fighting':['UNARMED','Your unarmed strikes deal 1d6 + STR (1d8 with no weapon or shield), and you deal 1d4 to a creature you are grappling at the start of your turn.']},
    esc:function(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})},
    svg:function(p,s,sw){return '<svg width="'+s+'" height="'+s+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="'+(sw||2)+'" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex: none">'+p+'</svg>'},
    U:function(k){return '/_blob/'+C.U[k]},
    /* Gigglegloom type art: Featherflow has bundled assets, the others use assets/icons + assets/videos */
    GGT:{bubbleseed:1,flamerage:1,steelfist:1},
    ggIcon:function(g,sz,ff){if(g.key==='featherflow')return ff;if(H.GGT[g.key])return '<img src="'+(window.R6ROOT||'')+'assets/icons/icon-'+g.key+'.svg" alt="" width="'+sz+'" height="'+sz+'" style="flex: none; filter: brightness(0) invert(1)">';return '<span style="font-size:'+Math.round(sz*1.1)+'px;font-weight:700;color:#fff">'+H.esc(g.name.charAt(0))+'</span>'},
    ggVideo:function(g){var src=g.key==='featherflow'?H.U('featherflow'):H.GGT[g.key]?(window.R6BASE||'')+'assets/gg-'+g.key+'.mp4':'';return src?'<video src="'+src+'" autoplay muted loop playsinline aria-hidden="true"></video>':''},
    /* replace everything after the shell with `body`, closing `closers` wrapper divs */
    body:function(raw,body,closers){
      var a=raw.indexOf('<div class="r6-top '),t=raw.indexOf('r6-abtog',a),m=/<\/button><\/div>\s*<\/div><\/div>/g;m.lastIndex=t;var x=m.exec(raw);
      var end=raw.lastIndexOf('</x-dc>');
      var pre=raw.slice(raw.indexOf('</helmet>'),a),n=(pre.match(/<div[\s>]/g)||[]).length-(pre.match(/<\/div>/g)||[]).length,cl='';for(var i=0;i<n;i++)cl+='</div>';
      return raw.slice(0,x.index+x[0].length)+'\n'+body+'\n'+cl+'\n'+raw.slice(end);
    },
    sm:function(u){return window.anvThumb?window.anvThumb(u):u},
    img:function(u){if(!u)return '';return /^(https?:|data:|\.\.\/|\/)/.test(u)?u:R6ROOT+u},
    pips:function(n,full,col){var o='';for(var i=0;i<n;i++)o+='<span class="h-pip" style="background: '+(i<full?col:'#2c3757')+'"></span>';return o},
    compRows:function(D,a){var e=(D.attEnt&&a.entity_id&&D.attEnt[a.entity_id])||{},r=[],ab=e.description||e.summary||'';
      if(ab)r.push(['About',ab]);if(e.appearance)r.push(['Looks',e.appearance]);
      if(a.description&&a.description!==ab)r.push(['Why they are with you',a.description]);
      if(a.effect_text)r.push(['What they do for you',a.effect_text]);
      var b=e.behavior||e.personality;if(b)r.push(['Behavior',b]);
      r.push(['With you',a.mode==='permanent'?'Stays with you from session to session.':'With you for now, for a specific reason or scene.']);return r},
    eyebrow:function(t,col){return '<div class="r4-eyebrow" style="color: '+(col||'#9aa5c2')+'">'+t+'</div>'}
  };
})();
