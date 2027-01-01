(function(){
  var H=window.R6H,esc=H.esc;window.R6page=window.R6page||{};
  var AC={Strength:['#ff5816','em_str'],Dexterity:['#f9ff4d','em_dex'],Constitution:['#5fff4d','em_con'],Intelligence:['#ff00f3','em_int'],Wisdom:['#00bfff','em_wis'],Charisma:['#f0b429','em_cha']};
  var KIND={skill:['#4ade80','SKILL'],feat:['#c084fc','FEAT'],power:['#c084fc','POWER'],item:['#c79a6b','GEAR'],quest:['#fb923c','QUEST'],friend:['#f472b6','COMPANION'],story:['#b9a88a','STORY ONLY'],lang:['#60a5fa','LANGUAGE']};
  var SKI={Athletics:'legs',Acrobatics:'legs','Animal Handling':'speakanimals',Survival:'explorer',Arcana:'prism',Insight:'talk_masks',Deception:'talk_masks',Performance:'talk_masks',Persuasion:'talk_bubbles',Perception:'alert',Investigation:'alert',Stealth:'hide',Medicine:'cure',Nature:'goodberry',History:'quill'};
  var FEATI={Alert:'alert',Interception:'intercept',Tough:'shield'};
  // option -> [chapter title, text (N name, X possessive, O object), "you" line, effect text from the character creator, image]
  var RAISED={
    'grandparent':['A Grandparent\'s Kitchen','N was raised by an elder who had seen more than most and said less than N wanted. Long evenings of old stories taught N where Anavale had been, and a quiet respect for what came before.','Who raised you: a grandparent or elder.','+1 Wisdom, +1 History proficiency'],
    'kind-parents':['Kind Parents, Open Doors','N grew up with parents who listened. There was always a seat at the table and someone paying attention, and N learned to read a room by watching how gently people could be treated.','Who raised you: kind, loving parents.','+1 Wisdom, free Insight proficiency'],
    'single-parent':['A Parent Who Worked Too Hard','It was just the two of them. X parent worked from first frost to last light, so young N learned to carry wood, climb fences and keep up alone. N grew strong and hard to tire.','Who raised you: a single parent working too hard.','+1 Constitution, +1 Athletics proficiency'],
    'strict-religious':['A Strict and Quiet House','N was raised in a household of rules, prayers and careful words. N learned the old texts early, and learned just as early how to keep an opinion to X own.','Who raised you: a strict religious household.','+1 Intelligence, +1 Religion proficiency, -1 Charisma'],
    'the-streets':['The Streets Were Home','No one raised N, really. The streets did. N learned to be quick, to take what was offered, and to trust slowly.','Who raised you: the streets.','+1 Dexterity, +1 Sleight of Hand, -1 Wisdom']};
  var FRIEND={
    'animal':['A Friend With Fur and Feathers','N\'s dearest friend never said a single word. It was an animal, and it understood N better than any person did.','Your dearest friend: an animal.','+1 Animal Handling'],
    'imaginary':['A Friend Nobody Else Could See','N\'s dearest friend was one nobody else could see. They talked for hours, and N learned to notice small things the real world kept hiding.','Your dearest friend: an imaginary one.','+1 Perception'],
    'mentor':['An Older Voice','N\'s dearest friend was an older mentor, patient and a little stern, who taught N how to look closely at the world.','Your dearest friend: an older mentor figure.','+1 History or Medicine (your choice)'],
    'neighbor':['The Kid Next Door','The neighbor kid became N\'s dearest friend. They shared secrets, scraped knees and the habit of reading each other\'s moods.','Your dearest friend: a neighbor kid.','+1 Insight'],
    'no-one':['Going It Alone','N had no dearest friend, and learned early how to get by alone. N watched the land more than people.','Your dearest friend: no one.','+1 Survival']};
  var PET={
    'loyal-animal':['A loyal animal stayed by N\'s side too, and creatures that protect have trusted N quickly ever since.','Your pet: a loyal animal.','Creatures that protect tend to trust you faster'],
    'never-wanted':['N never wanted a pet, and the Fluffets of Anavale do not take it personally.','Your pet: none, never wanted one.','Neutral. The Fluffets don\'t take it personally.'],
    'unusual':['N once kept something unusual, and learned patience with strange things most people avoid.','Your pet: something unusual.','You have patience with strange things that most people don\'t'],
    'wanted-one':['N never had a pet, though N always wanted one. N notices animals, and sometimes they notice back.','Your pet: none, but you wanted one.','You notice animals. They sometimes notice back.']};
  var LOVE={
    'complicated':['A Love That Got Complicated','N fell in love once. It was not simple, and it is not quite over. Some threads are still attached, and that is not always a bad thing.','Have you fallen in love: yes, and it is complicated.','Some threads are still attached. That\'s not always a bad thing.'],
    'ended-badly':['A Love That Ended Badly','N loved once and it ended badly. The hurt is not closed so much as carefully kept, and N is careful now, which is not the same as cold.','Have you fallen in love: yes, and it ended badly.','You\'re not closed. You\'re careful. There\'s a difference.'],
    'ended-well':['A Love That Ended Well','N loved once and it ended well. N knows what it is like when it works, and is still looking for it.','Have you fallen in love: yes, and it ended well.','You know what it\'s like when it works. You\'re still looking for it.'],
    'not-for-me':['Something Else Instead','N decided love was not for N, and built something else instead. It is solid.','Have you fallen in love: not for you.','You\'ve built something else instead. It\'s solid.'],
    'not-yet':['Not Yet','N has not fallen in love yet. It seems like something that happens to other people, though N thinks about it sometimes.','Have you fallen in love: not yet.','You think about it sometimes. It seems like something that happens to other people.']};
  var ORG={
    'wanderkeep':['Walking With the Wanderkeep','The Wanderkeep found N, those wandering protectors who travel Anavale keeping color alive. With them N learned to read a place before arriving, to track and to move without leaving a trace.','Your organization: the Wanderkeep.','Wanderkeep Field Kit (DM adds), +1 Survival'],
    'brightcreed':['Under the Brightcreed','The Brightcreed took N in, an order of color, ritual and patience. N learned the festivals, the prayers and the quiet discipline of keeping something bright.','Your organization: the Brightcreed.','Brightcreed Token (DM adds), +1 Religion'],
    'fighting-company':['A Fighting Company','N signed on with a fighting company, where bruises were honest and loyalty was paid in bread and blood.','Your organization: a fighting company.','Common weapon of choice (DM adds), +1 Athletics'],
    'kept-to-myself':['Kept to Myself','N never joined anyone. N kept to X own company, learned to move quietly and to rely on nobody.','Your organization: none, you kept to yourself.','+1 Stealth, +1 any skill of your choice'],
    'merchant-guild':['The Merchant Guild','N joined a merchant guild and learned that every deal has a second meaning, and that a fair price is a kind of kindness.','Your organization: a merchant guild.','+50gp starting gold, +1 Persuasion']};
  var LEFT={
    'nothing':['Traveling Light','N left nothing behind and decided that not looking back was a strength.','What you left behind: nothing.','You don\'t look back. You\'ve decided that\'s a strength.'],
    'person':['A Name Left Behind','N left behind a person N loved. There is a name N does not say out loud in crowds.','What you left behind: a person you loved.','There\'s a name you don\'t say out loud in crowds.'],
    'place':['A Place the Dimming Took','N left behind a place the Dimming took. That is why the grey is personal.','What you left behind: a place that no longer exists.','A place the Dimming took. This is why the grey is personal.'],
    'promise':['The Promise and the Road','N left a promise behind that N never kept. N thinks about it in quiet moments.','What you left behind: a promise.','You think about it in quiet moments.'],
    'self':['A Version Left Behind','N left behind a version of N that cannot be returned to. N is still deciding if the change was good.','What you left behind: a version of yourself.','You changed. You\'re still deciding if that was good.']};
  var WHY={
    'ran-from-something':['And N ran from something, and has not stopped long enough to find out if it still follows.','Why you left: you ran from something.','Personal quest: Figure out if you can stop running.'],
    'received-message':['And then a message found N, a letter or a dream or a voice, and N followed it out the door.','Why you left: someone sent you a message.','Personal quest: Follow the thread.'],
    'restlessness':['And then restlessness grew until the road looked better than home, and N went to see what was out there.','Why you left: pure restlessness.','Personal quest: Discover something worth staying for.'],
    'saw-the-grey':['And then N saw the Grey arrive somewhere N thought was safe, and knew N could not stay still any longer.','Why you left: you saw the Grey arrive.','Personal quest: Push the grey back.'],
    'someone-disappeared':['And then someone N loved disappeared, and N went looking.','Why you left: someone you loved disappeared.','Personal quest: Find them, or find out what happened.']};
  var BGT={
    greywitnessed:['The Day the Grey Came','Then the Grey arrived. N was there when it reached somewhere that should have been safe, and watched the color drain from the world up close. N lived, and never stopped watching for it again.'],
    wildborn:['Grown in the Wild','N grew up where walls end, in forest, tundra and mountain pass, and the wild changed how N thinks. N reads weather and tracks the way others read signs.']};
  var CLS={ranger:'trained as a Ranger',druid:'trained as a Druid',warlock:'made a pact and became a Warlock',barbarian:'became a Barbarian',bard:'became a Bard',cleric:'became a Cleric',fighter:'trained as a Fighter',monk:'became a Monk',paladin:'swore an oath and became a Paladin',rogue:'became a Rogue',sorcerer:'became a Sorcerer',wizard:'became a Wizard'};
  var SKILLS=['Acrobatics','Animal Handling','Arcana','Athletics','Deception','History','Insight','Intimidation','Investigation','Medicine','Nature','Perception','Performance','Persuasion','Religion','Sleight of Hand','Stealth','Survival'];
  var ABIL=['Strength','Dexterity','Constitution','Intelligence','Wisdom','Charisma'];
  function cap(s){return String(s||'').replace(/-/g,' ').replace(/\b\w/g,function(c){return c.toUpperCase()})}
  function trunc(t,n){t=String(t||'').replace(/\s+/g,' ').trim();return t.length>n?t.slice(0,n-1).replace(/\s+\S*$/,'')+'...':t}
  function skiKey(t){t=String(t);if(SKI[t])return SKI[t];var k=Object.keys(SKI).filter(function(n){return t.indexOf(n)===0})[0];return k?SKI[k]:''}
  function chip(k,t,src,o){o=o||{};var c=o.c||KIND[k][0],lab=src?'FROM CHAPTER '+src:KIND[k][1],ic='';
    if(o.ab)ic='<img loading="lazy" decoding="async" class="vi" src="'+H.U(AC[o.ab][1])+'" alt="">';
    else if(o.html)ic=o.html;
    else if(skiKey(t))ic='<img loading="lazy" decoding="async" class="vi" src="'+H.U(skiKey(t))+'" alt="">';
    else if(o.img)ic='<img loading="lazy" decoding="async" class="vi" src="'+H.sm(o.img)+'" alt="">';
    else ic='<span class="vi" style="display: inline-flex; align-items: center; justify-content: center; background: #2b3555; color: '+c+'; font-weight: 700">'+esc(String(t).charAt(0))+'</span>';
    var v=o.v?'<span class="v">'+esc(o.v)+'</span>':'';
    return '<span class="s7-chip'+(k==='story'?' story':'')+'" style="--c: '+c+'"><span class="vb">'+ic+v+'</span><span><small>'+lab+'</small>'+esc(t)+'</span></span>'}
  // turn a creator effect string into chip descriptors
  function effects(txt,src){var out=[];String(txt||'').split(/,\s+(?=[+\-A-Za-z])/).forEach(function(p){p=p.trim();if(!p)return;var m;
    if((m=p.match(/^([+-]\d+)\s+(Strength|Dexterity|Constitution|Intelligence|Wisdom|Charisma)$/)))out.push({k:'ab',ab:m[2],v:m[1],t:m[2],src:src});
    else if((m=p.match(/^(?:\+1|free)\s+(.+?)\s+proficiency$/)))out.push({k:'skill',t:m[1],v:'+1',src:src});
    else if((m=p.match(/^\+1\s+(.+)$/))&&/(or|any)/.test(m[1]))out.push({k:'skill',t:m[1].replace(/ \(your choice\)/,' (your choice)'),v:'+1',src:src});
    else if((m=p.match(/^\+1\s+(.+)$/)))out.push({k:'skill',t:m[1],v:'+1',src:src});
    else if((m=p.match(/^(.+?) \(DM adds\)$/)))out.push({k:'item',t:m[1]+', from your DM',src:src});
    else if((m=p.match(/^\+(\d+)\s*gp starting gold$/)))out.push({k:'item',t:m[1]+' gold pieces',src:src});
    else if((m=p.match(/^Personal quest:\s*(.+?)\.?$/)))out.push({k:'quest',t:m[1],src:src});
    else out.push({k:'story',t:p,src:src})});
    return out}
  // art for every chip kind, so no badge falls back to a letter tile when real art exists
  var CHIPART=null;
  function chipArt(e){var A=CHIPART||{},t=String(e.t||'');
    if(e.k==='power'&&e.gg&&A.g)return {html:'<span class="vi" style="display: inline-flex; align-items: center; justify-content: center; background: '+A.g.color+'">'+H.ggIcon(A.g,26,window.R6C.ffIcon)+'</span>'};
    if(e.k==='power'&&/^Walking speed/.test(t))return {img:H.U('legs')};
    if(e.k==='power'&&/^Shapechanger/.test(t))return {img:H.U('shapechange')};
    if(e.k==='power'&&/Instincts/.test(t))return {img:H.U('talk_masks')};
    if(e.k==='power'&&A.clsn&&t.indexOf(A.clsn+':')===0)return {img:A.clsImg};
    if(e.k==='feat'){var f=e.feat||t.replace(/ feat$/,'').split(/[ (:]/)[0];if(FEATI[f])return {img:H.U(FEATI[f])}}
    if(e.k==='lang')return {img:H.U('language')};
    if(e.k==='item'&&/gold pieces$/.test(t))return {img:R6BASE+'assets/coins.webp'};
    if(e.k==='item')return {img:H.U('backpack')};
    if(e.k==='friend'&&A.att)return {img:A.att};
    if(e.k==='quest')return {img:H.U('quill')};
    if(e.k==='story'&&e.cimg)return {img:e.cimg};
    return {}}
  function chipHtml(e){if(e.k==='ab')return chip('skill',e.t,e.src,{ab:e.ab,v:e.v,c:AC[e.ab][0]});var a=chipArt(e);return chip(e.k,e.t,e.src,{v:e.v,img:a.img,html:a.html})}
  window.R6page.story=function(raw,M,D){
    var ch=D.ch,sp=D.species||{},bg=D.bg||{},g=M.gg,out=raw;
    var N=String(ch.name).split(' ')[0],pr=String(ch.pronouns||'').toLowerCase(),X=/^he/.test(pr)?'his':/^she/.test(pr)?'her':'their',O=/^he/.test(pr)?'him':/^she/.test(pr)?'her':'them';
    function T(s){return s.replace(/\bN\b/g,N).replace(/\bX\b/g,X).replace(/\bO\b/g,O)}
    var region=ch.home_region||'Anavale',spn=sp.name||cap(ch.species),clsn=cap(ch.class_id),rtr='';
    var sx=ch.gender==='female'?'f':ch.gender==='non-binary'?'nb':'m';
    var spimg=R6ROOT+'assets/images/species/sp-'+esc(ch.species)+'-'+sx+'.webp',rg=String(region).toLowerCase().replace(/[^a-z]/g,'');
    var regimg=R6ROOT+'assets/images/regions/img-'+rg+'-landscape.webp',P=R6ROOT+'assets/images/past/';
    var chapters=[],gains=[];
    var att0=(D.atts||[]).filter(function(a){return a.image_url})[0];
    CHIPART={g:g,clsn:clsn,clsImg:R6ROOT+'assets/images/classes/class-'+esc(ch.class_id)+'.webp',att:att0?att0.image_url:''};
    function ch_(n,lbl,main,inset,title,text,you,chips){chapters.push({n:n,lbl:lbl,main:main,inset:inset,title:title,text:text,you:you,chips:chips})}
    // 1 birth
    var firstSent=String(sp.description||'').split(/(?<=[.!?])\s/)[0]||'';
    var c1=[];
    var phb=String(sp.phb_equivalent||'').toLowerCase(),TR={changeling:[['Shapechanger: change your look at will'],['Changeling Instincts: 2 talking skills (ask your DM)']]}[phb]||[];
    TR.forEach(function(t){c1.push({k:'power',t:t[0],src:1})});
    var langs=[ch.language_extra,ch.language_extra_2].filter(Boolean).map(function(id){var l=(D.langs||[]).filter(function(x){return x.id===id})[0];return l?l.name:cap(id)});
    c1.push({k:'lang',t:'Speaks Common'+(langs.length?' and '+langs.join(' and '):''),src:1});
    c1.push({k:'power',t:'Walking speed '+(sp.speed_ft||30)+' ft',src:1,v:String(sp.speed_ft||30)});
    if(g)c1.push({k:'power',t:g.name+': '+trunc(g.desc,50),src:1,gg:1});
    ch_(1,'BIRTH',regimg,spimg,'Born '+spn+' in '+cap(region),T('N came into the world in '+cap(region)+', a '+spn+' child. '+(trunc(firstSent,150))+(g?' The '+g.name+' had already chosen O.':'')),'Your species, your home region and your Gigglegloom.',c1);
    var R=RAISED[ch.who_raised_you];if(R)ch_(2,'CHILDHOOD',P+'raised-'+ch.who_raised_you+'.webp','',R[0],T(R[1]),R[2],effects(R[3],2));
    var F=FRIEND[ch.dearest_friend],PT=PET[ch.had_pet],petTxt='',petYou='',petEff=[];
    if(PT){petTxt=' '+T(PT[0]);petYou=' '+PT[1].replace(/^Your pet/,'Your pet');petEff=effects(PT[2],3)}
    else if(ch.had_pet){petTxt=' '+T('Along the way came a companion: '+trunc(ch.had_pet,200).replace(/\.$/,'')+'.');petYou=' Your pet: '+trunc(ch.had_pet,60)}
    if(F)ch_(3,'GROWING UP',P+'friend-'+ch.dearest_friend+'.webp',PT?P+'pet-'+ch.had_pet+'.webp':'',F[0],T(F[1])+petTxt,F[2]+petYou,effects(F[3],3).concat(petEff));
    var bgd=BGT[ch.background_id],bgTxt=bgd?T(bgd[1]):trunc(bg.lore,330),bgT=bgd?bgd[0]:(bg.name||cap(ch.background_id)),c4=[];
    (bg.bonuses||[]).forEach(function(b){var m=String(b).match(/^\+(\d)\s+(\w+)/);if(m){var a=ABIL.filter(function(x){return x.toLowerCase().indexOf(m[2].toLowerCase())===0})[0];if(a)c4.push({k:'ab',ab:a,v:'+'+m[1],t:a,src:4})}else c4.push({k:'feat',t:b+' feat',src:4,feat:b})});
    (bg.skills||[]).forEach(function(s){c4.push({k:'skill',t:s,src:4})});
    if(bg.starting_gold!=null)c4.push({k:'item',t:bg.starting_gold+' gold pieces',src:4});
    ch_(4,'THE TURNING POINT',R6ROOT+'assets/images/backgrounds/bg-'+esc(ch.background_id)+'.webp','',bgT,bgTxt,'Your background: '+(bg.name||cap(ch.background_id))+'.',c4);
    var L=LOVE[ch.fallen_in_love];if(L)ch_(5,'THE HEART',P+'love-'+ch.fallen_in_love+'.webp','',L[0],T(L[1]),L[2],effects(L[3],5));
    var O2=ORG[ch.organization_joined],cn=CLS[ch.class_id]||('became a '+clsn);
    if(O2){var oe=effects(O2[3],6);oe.push({k:'power',t:clsn+': '+(window.R6CLASS&&window.R6CLASS[ch.class_id]?trunc(String(window.R6CLASS[ch.class_id]).split(/(?<=[.!?])\s/)[0],48):'your class'),src:6});
      ch_(6,'THE CALLING',P+'org-'+ch.organization_joined+'.webp','',O2[0],T(O2[1])+' '+N+' '+cn+'.',O2[2]+' Your class: '+clsn+'.',oe)}
    var LB=LEFT[ch.left_behind],WY=WHY[ch.why_you_left];
    if(LB){var le=effects(LB[3],7);if(WY)le=le.concat(effects(WY[2],7));
      ch_(7,'THE ROAD',P+'left-behind-'+ch.left_behind+'.webp',WY?P+'why-left-'+ch.why_you_left+'.webp':'',LB[0],T(LB[1])+(WY?' '+T(WY[0]):''),LB[2]+(WY?' '+WY[1]:''),le)}
    // 8 now
    var c8=[];(D.atts||[]).length&&c8.push({k:'friend',t:(D.atts||[]).map(function(a){return a.nickname||a.name}).join(' and ')+' travel'+((D.atts||[]).length>1?'':'s')+' with you',src:8});
    (ch.expertise_skills||[]).forEach(function(s){c8.push({k:'skill',t:s+' (Expertise now)',src:8})});
    var cares=trunc(ch.cares_about,200),fear=trunc(ch.deepest_fear,160),seek=trunc(ch.seeking,200);
    var now=N+' walks Anavale as a level '+ch.level+' '+clsn+(c8.length&&(D.atts||[]).length?' with '+(D.atts||[]).map(function(a){return a.nickname||a.name}).join(' and ')+' at '+X+' side':'')+'.'+(cares?' What matters most: '+cares:'')+(seek?' '+N+' is seeking: '+seek:'')+(fear?' What '+N+' fears most: '+fear:'');
    ch_(8,'TODAY',M.photo,'',N+' '+ch.name.split(' ').slice(1).join(' ')+', Level '+ch.level+' '+clsn,now.trim(),ch.personality_laugh?'And '+N+' still laughs at: '+trunc(ch.personality_laugh,100)+'.':'',c8);
    // gains summary
    var G={ab:[],skill:[],feat:[],comp:[],quest:[]};
    chapters.forEach(function(c){c.chips.forEach(function(e){var k=e.k;if(k==='ab')G.ab.push(e);else if(k==='skill')G.skill.push(e);else if(k==='feat'||k==='power'&&e.gg||k==='power'&&c.n===1)G.feat.push(e);else if(k==='item'||k==='friend')G.comp.push(e);else if(k==='quest')G.quest.push(e)})});
    (ch.feats||[]).forEach(function(f){if(!G.feat.some(function(e){return e.feat===f}))G.feat.push({k:'feat',t:f+' feat',src:4,feat:f})});
    var secs=[['Ability scores',G.ab],['Skills',G.skill],['Feats and powers',G.feat],['Companions and gear',G.comp],['Quests',G.quest]],gh='';
    secs.forEach(function(s){if(s[1].length)gh+='<div class="s7-cat"><span class="lb">'+s[0]+'</span><div class="s7-chips">'+s[1].map(chipHtml).join('')+'</div></div>'});
    var h='<div class="s7-title"><span class="r4-h" style="font-size: 30px">Your Story</span><span style="font-size: 15px; color: #9aa5c2">The tale of '+esc(ch.name)+', from '+X+' first breath to today</span></div>'
      +'<div class="s7-gains"><div class="hd"><b>What your story gave you</b><span style="font-size: 14px; color: #9aa5c2">Every bonus below is already counted on your sheet. The chapter it came from is in each badge.</span></div>'+gh+'</div><div class="s7-book"><div class="s7-spine"></div>';
    chapters.forEach(function(c,i){var side=i%2?'r':'l';
      h+='<div class="s7-ch '+side+'"><div class="s7-node"><i>'+c.n+'</i><span>'+c.lbl+'</span></div><div class="s7-pic" onPointerMove="{{par}}" onPointerLeave="{{parOff}}"><div class="fr"><img loading="lazy" decoding="async" class="main" src="'+c.main+'" alt="'+esc(c.title)+'"></div>'+(c.inset?'<img loading="lazy" decoding="async" class="inset" src="'+c.inset+'" alt="">':'')+'</div>'
       +'<div class="s7-page"><div class="chn">CHAPTER '+c.n+'</div><h3>'+esc(c.title)+'</h3><p>'+esc(c.text)+'</p>'+(c.you?'<div class="you">'+esc(c.you)+'</div>':'')
       +(c.chips.length?'<div class="s7-gave"><span class="lb">THIS GAVE YOU</span><div class="s7-chips">'+c.chips.map(function(e){return chipHtml(Object.assign({},e,{src:'',cimg:c.main}))}).join('')+'</div></div>':'')+'</div></div>'});
    h+='<div class="s7-end"><span>To be continued...</span></div></div>';
    return H.body(raw,h,0);
  };
})();
