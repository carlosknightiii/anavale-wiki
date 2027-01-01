(function(){
  var H=window.R6H,esc=H.esc;window.R6page=window.R6page||{};window.R6persist=window.R6persist||{};
  var QUILL='/_blob/d8422af15b38c31d458c285e5c2d3628';
  var DEF=[{id:'general',name:'General',icon:'scroll',color:'#f0b429',pin:false},{id:'places',name:'Places',icon:'pin',color:'#60a5fa',pin:false},{id:'names',name:'Names',icon:'heart',color:'#4ade80',pin:false},{id:'things',name:'Things',icon:'coins',color:'#fb923c',pin:false},{id:'misc',name:'Misc',icon:'folder',color:'#8b93a7',pin:false}];
  // first whole-word match of x in s (case-insensitive), or -1
  var fiS=null,fiL='',fiX={};
  window.R6fi=function(s,x){if(s!==fiS){fiS=s;fiL=s.toLowerCase()}var l=fiL,t=fiX[x]||(fiX[x]=x.toLowerCase()),i=-1,from=0;for(;;){i=l.indexOf(t,from);if(i<0)return -1;var a=i>0?l.charAt(i-1):' ',b=i+t.length<l.length?l.charAt(i+t.length):' ';if(!/[a-z0-9]/.test(a)&&!/[a-z0-9]/.test(b))return i;from=i+1}};
  function htmlToText(h){var d=document.createElement('div');d.innerHTML=String(h||'').replace(/<br\s*\/?>/gi,'\n').replace(/<\/(div|p|li)>/gi,'\n').replace(/<(div|p|li)[^>]*>/gi,'');return d.textContent.replace(/\n{3,}/g,'\n\n').replace(/\n+$/,'')}
  function textToHtml(t){return esc(t).replace(/\n/g,'<br>')}
  function meta(D){var cc=D.sh.class_choices||{};return cc.notes_meta||{}}
  function cols(D){var m=meta(D);return (m.cols&&m.cols.length)?m.cols:DEF.map(function(c){return Object.assign({},c)})}
  function arr(x){return Array.isArray(x)?x:[]}
  // Short, player-safe text for the hover card and quick look: the wiki summary, cut at a sentence near 220 characters.
  function brief(t){t=String(t||'').replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim();if(t.length>220){var c=t.slice(0,220),i=c.lastIndexOf('. ');t=i>60?c.slice(0,i+1):c.replace(/\s+\S*$/,'')+'...'}return t}
  function entities(D){
    var W=window.R6ROOT||'../',E={},add=function(n,img,type,d,u){n=String(n||'').trim();if(n.length<3||E[n])return;E[n]={img:img||QUILL,type:type,d:brief(d),u:u||''}};
    (D.party||[]).forEach(function(p){var ph=(D.partyPhotos&&D.partyPhotos[p.id])||'',d='Level '+(p.level||1)+' '+String(p.class_id||'').replace(/^./,function(c){return c.toUpperCase()})+'. Travels with you.';add(String(p.name).split(' ')[0],ph,'People',d);add(p.name,ph,'People',d)});
    arr(D.entPeople).forEach(function(c){add(c.name,c.image,'People',c.summary||c.role,W+'index.html#character/'+c.id)});
    arr(D.entCities).forEach(function(c){add(c.name,c.image,'Places',c.summary,W+'index.html#city/'+c.id)});
    arr(D.entPois).forEach(function(c){add(c.name,c.image,'Places',c.summary,W+'index.html#poi/'+c.id)});
    Object.keys(D.invItems||{}).forEach(function(k){var i=D.invItems[k];add(i.name,i.image,'Items',i.summary||i.description,i.id&&i.id===k&&i.image!==undefined?W+'index.html#item/'+i.id:'')});
    (D.atts||[]).forEach(function(a){var e=(D.attEnt||{})[a.entity_id]||{};add(a.nickname||a.name,a.image_url?H.img(a.image_url):'','Companions',e.summary||e.read_aloud||a.notes,a.attachment_type==='character'&&a.entity_id?W+'index.html#character/'+a.entity_id:'')});
    // Short names for people: "Gerald" links to Gobblewump Gerald, "Marvok" to Marvok Benn. Each person gets the first word
    // of their name that no other entry uses ("Gobblewump" is shared by Gerald, Nell and the Crossing, so Gerald gets "Gerald").
    var STOP={the:1,and:1,mother:1,father:1,old:1,little:1,brother:1,sister:1,captain:1,lord:1,lady:1},cnt={};
    var words=function(n){return n.split(/[^A-Za-z'-]+/).filter(function(w){return w.length>=4&&/^[A-Z]/.test(w)&&!STOP[w.toLowerCase()]})};
    Object.keys(E).forEach(function(n){var seen={};words(n).forEach(function(w){var k=w.toLowerCase();if(!seen[k]){seen[k]=1;cnt[k]=(cnt[k]||0)+1}})});
    Object.keys(E).forEach(function(n){if(E[n].type!=='People'||n.indexOf(' ')<0)return;var w=words(n).filter(function(x){return cnt[x.toLowerCase()]===1})[0];if(w&&!E[w])E[w]={img:E[n].img,type:'People',d:E[n].d,u:E[n].u,full:n,alias:1}});
    // "The Forres Brothers Inn" also links as "Forres Brothers Inn"
    Object.keys(E).forEach(function(n){var m=n.match(/^The (.{3,})$/);if(m&&!E[m[1]])E[m[1]]={img:E[n].img,type:E[n].type,d:E[n].d,u:E[n].u,full:n,alias:1}});
    return E;
  }
  // Note text from the editable box: one newline per line break or new line, never the extra blank lines innerText adds.
  window.R6noteText=function(el){
    var out='';
    (function walk(n){for(var c=n.firstChild;c;c=c.nextSibling){
      if(c.nodeType===3){out+=c.nodeValue;continue}
      if(c.nodeType!==1)continue;
      if(c.nodeName==='BR'){out+='\n';continue}
      var block=/^(DIV|P|LI)$/.test(c.nodeName);
      if(block&&out&&out.slice(-1)!=='\n')out+='\n';
      walk(c);
    }})(el);
    return out.replace(/\n$/,'');
  };
  window.R6page.notes=function(raw,M,D){
    recover(D);
    var m=meta(D),cl=cols(D),ids={},del={};(m.del||[]).forEach(function(i){del[i]=1});
    var ck={};cl.forEach(function(c){ck[c.id]=1});
    var rows=(D.notes||[]).filter(function(r){return !del[r.id]});
    // Old saves turned every name link into one or two line breaks ("gave the pendant to <br><br>Hana"). Undo that on load:
    // a break right after "word + space" and right before a known name is removed. The note saves clean on its next edit.
    var E0=entities(D),nmRe=Object.keys(E0).concat([String(D.ch.name||''),String(D.ch.name||'').split(' ')[0]].filter(function(x){return x.length>=3})).sort(function(a,b){return b.length-a.length}).map(function(n){return n.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')}).join('|');
    var unbreak=function(t){return nmRe?t.replace(new RegExp('([A-Za-z]) \\n+(?=(?:'+nmRe+')(?![A-Za-z0-9]))','gi'),'$1 '):t};
    var nts=rows.map(function(r){var mm=(m.n||{})[r.id]||{},col=ck[mm.col]?mm.col:(ck[r.tab]?r.tab:'general'),lid=LID[r.id]||(LID[r.id]=++LN);ids[lid]=r.id;
      return {id:lid,col:col,color:mm.color||'grey',ts:Date.parse(r.updated_at)||0,pin:!!r.is_favorite,pic:mm.pic||null,title:r.title||'Untitled note',body:unbreak(htmlToText(r.content))}});
    D._nids=ids;
    var first=nts.slice().sort(function(a,b){return b.ts-a.ts})[0];
    var E=E0,out=raw;window.R6notesE=E;
    out=out.replace(/notes: \[\{"id": 1[\s\S]*?\], cols: \[[\s\S]*?\], sel: 1,/,function(){return 'notes: '+JSON.stringify(nts)+', cols: '+JSON.stringify(cl)+', sel: '+(first?first.id:'null')+','});
    out=out.replace(/nextId: 8,/,'nextId: '+(LN+1)+',');
    out=out.replace(/E = \{"Gerald":[\s\S]*?\}, C = \{"grey"/,function(){return 'E = '+JSON.stringify(E)+', C = {"grey"'});
    out=out.split("c.id !== 'c0'").join("c.id !== 'general'").split("{ col: 'c0' }").join("{ col: 'general' }").split('ts: 100 + id').join('ts: Date.now()');
    // Speed: which names a note links is worked out once per note text, not again on every redraw (it ran for every note,
    // several times per redraw, and made the Notes tab slow).
    out=out.replace('const linksIn = t => {','const linksIn0 = t => {');
    out=out.replace('const pic = n =>',"const nk = names.join('|'), lc = (window.R6lc && window.R6lc.k === nk) ? window.R6lc : (window.R6lc = { k: nk, m: new Map() }); const linksIn = t => { let r = lc.m.get(t); if (!r) { r = linksIn0(t); if (lc.m.size > 500) lc.m.clear(); lc.m.set(t, r); } return r; };\n    const pic = n =>");
    out=out.split('s.toLowerCase().indexOf(x.toLowerCase())').join('window.R6fi(s, x)').split('t.toLowerCase().indexOf(x.toLowerCase())').join('window.R6fi(t, x)');
    var ex=Object.keys(E).slice(0,3);out=out.replace('Type a name like Gerald, Marvok or the prism and it becomes a link.','Type @ to pick a person, place or item, or just type a name you know. It becomes a link.');
    // Autosave while typing: the design only committed the note text on blur, so any re-render or reload before
    // clicking away lost it. Keep state in step with every keystroke (no re-render) and save through the normal path.
    out=out.replace('onBlur="{{onBodyBlur}}"','onBlur="{{onBodyBlur}}" onInput="{{onBodyInput}}"');
    out=out.replace('onBodyBlur: e => upd(n.id, { body: e.target.innerText }),','onBodyBlur: e => upd(n.id, { body: window.R6noteText(e.target) }), onBodyInput: e => window.R6noteType(this, n.id, window.R6noteText(e.target)),');
    // Name links: hover card shows what the link is (after the design's short wait), and a click opens the quick look,
    // in view mode and while editing. The quick look shows the wiki summary and opens the real wiki page.
    out=out.replace('img: p ? E[p].img : quill','img: p ? window.R6H.sm(E[p].img) : quill').replace('heroImg: p ? E[p].img : quill','heroImg: p ? window.R6H.sm(E[p].img) : quill');
    out=out.replace('img: E[nm].img, open: openE(nm),','img: window.R6H.sm(E[nm].img), full: E[nm].full || nm, ty: E[nm].type === \'People\' ? \'Person\' : E[nm].type.replace(/s$/, \'\'), d: E[nm].d || \'\', open: openE(nm),');
    out=out.replace('<span class="j-lpop"><span class="in">','<span class="j-lpop"><span class="in"><span class="j-ltip"><i>{{s.ty}}</i><b>{{s.full}}</b>{{s.d}}</span>');
    out=out.replace('<span class="j-tok" contentEditable="false">','<span class="j-tok" contentEditable="false" onClick="{{s.open}}">');
    out=out.replace('qlImg: e.img, qlName: S.ql, qlType: e.type,','qlImg: e.img, qlName: e.full || S.ql, qlType: e.type, qlDesc: e.d || \'Nothing written about this yet. Ask your DM.\', qlUrl: e.u, qlHasUrl: !!e.u,');
    out=out.replace('What the party knows about {{qlName}}, from the player wiki. Nothing secret.','{{qlDesc}}');
    out=out.replace('<a href="#" style="font-size: 13.5px; font-weight: 700; color: #f0b429">Open full wiki page</a>','<sc-if value="{{qlHasUrl}}" hint-placeholder-val="{{ true }}"><a href="{{qlUrl}}" target="_blank" rel="noopener" style="font-size: 13.5px; font-weight: 700; color: #f0b429">Open full wiki page</a></sc-if>');
    // Cancel while editing: put the note back the way it was when editing started (a brand-new note is removed).
    var swaps=[
      ["toggleEdit: () => this.setState({ edit: !S.edit })","toggleEdit: () => { const T = this.state, cur = T.notes.find(x => x.id === T.sel); this.setState(T.edit ? { edit: false, snap: null } : { edit: true, snap: cur ? Object.assign({}, cur) : null }); }, cancelEdit: () => { const ae = document.activeElement; if (ae && ae.blur && ae.closest && ae.closest('.j-edit, .j-tfield')) ae.blur(); const T = this.state, sp = T.snap; if (sp && sp.isNew) { const rest = T.notes.filter(x => x.id !== sp.id); this.setState({ notes: rest, sel: rest.length ? rest[0].id : null, edit: false, snap: null }); } else if (sp) this.setState({ notes: T.notes.map(x => x.id === sp.id ? sp : x), edit: false, snap: null }); else this.setState({ edit: false, snap: null }); }"],
      ["sel: id, nextId: id + 1, edit: true, q: '', fset: [] });","sel: id, nextId: id + 1, edit: true, snap: { id, isNew: true }, q: '', fset: [] });"],
      ['<button class="j6-edit" onClick="{{toggleEdit}}">','<sc-if value="{{editing}}" hint-placeholder-val="{{ false }}"><button class="j6-cancel" onMouseDown="{{noBlur}}" onClick="{{cancelEdit}}"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex: none"><path d="M6 6l12 12M18 6L6 18"/></svg>Cancel</button></sc-if><button class="j6-edit" onClick="{{toggleEdit}}">'],
      ["editLbl: S.edit ? 'Done' : 'Edit note',","editLbl: S.edit ? 'Done' : 'Edit note', noBlur: e => e.preventDefault(),"]]
    swaps.forEach(function(w){if(out.split(w[0]).length!==2)console.warn('notes patch miss',w[0].slice(0,40));out=out.replace(w[0],function(){return w[1]})});
    out=out.replace("!inn('.j-ql') && !inn('.j-link')","!inn('.j-ql') && !inn('.j-link') && !inn('.j-tok')");
    // an empty journal opens with nothing selected: the design shows its empty state through noNote
    return out;
  };
  window.R6noteType=function(l,id,text){
    var prev=l.state,next=Object.assign({},prev,{notes:prev.notes.map(function(x){return x.id===id?Object.assign({},x,{body:text,ts:Date.now()}):x})});
    l.state=next;if(l.__host&&l.__host.hooks.onState)l.__host.hooks.onState(prev,next);
  };
  // ---- @ suggestions: typing @ in a note lists matching people, places, companions and items; pick one to insert it ----
  (function(){
    var box=null,list=[],sel=0,ctx=null,ORDER={People:1,Companions:2,Places:3,Items:4};
    function close(){if(box){box.remove();box=null}ctx=null}
    function editor(){var a=document.activeElement;return a&&a.classList&&a.classList.contains('j-edit')?a:null}
    function query(){
      var ed=editor(),s=window.getSelection();if(!ed||!s.rangeCount||!s.isCollapsed)return null;
      var r=s.getRangeAt(0),n=r.startContainer;if(n.nodeType!==3||!ed.contains(n))return null;
      var before=n.nodeValue.slice(0,r.startOffset),m=before.match(/(^|[\s(])@([^\s@]{0,24}(?: [^\s@]{0,24})?)$/);
      if(!m)return null;return {node:n,start:r.startOffset-m[2].length-1,end:r.startOffset,q:m[2].toLowerCase(),rect:r.getBoundingClientRect()};
    }
    function matches(q){
      var E=window.R6notesE||{},out=[];
      Object.keys(E).forEach(function(n){if(E[n].alias)return;var l=n.toLowerCase(),sc=!q?2:(l.indexOf(q)===0?0:(l.split(/[^a-z0-9']+/).some(function(w){return w.indexOf(q)===0})?1:(l.indexOf(q)>=0?2:-1)));if(sc>=0)out.push({n:n,e:E[n],sc:sc})});
      out.sort(function(a,b){return a.sc-b.sc||(ORDER[a.e.type]||9)-(ORDER[b.e.type]||9)||a.n.localeCompare(b.n)});
      return out.slice(0,8);
    }
    function esc2(t){return String(t).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
    function render(){
      if(!box){box=document.createElement('div');box.className='r6-at';box.setAttribute('role','listbox');document.body.appendChild(box);
        box.addEventListener('pointerdown',function(e){e.preventDefault();var it=e.target.closest('[data-i]');if(it)pick(+it.getAttribute('data-i'))})}
      box.innerHTML=list.length?list.map(function(x,i){var img=x.e.img&&x.e.img.indexOf('/_blob/')!==0?'<img loading="lazy" decoding="async" src="'+esc2(window.R6H.sm(x.e.img))+'" alt="">':'<span class="r6-atl">'+esc2(x.n.charAt(0))+'</span>';
        return '<div class="r6-ati'+(i===sel?' on':'')+'" role="option" data-i="'+i+'">'+img+'<span class="r6-atn">'+esc2(x.n)+'</span><span class="r6-att">'+esc2(x.e.type==='People'?'Person':x.e.type.replace(/s$/,''))+'</span></div>'}).join('')
        :'<div class="r6-ate">No match yet. Keep typing, or press Esc.</div>';
      var r=ctx.rect,w=300,x=Math.max(8,Math.min(r.left,window.innerWidth-w-8)),y=r.bottom+6;
      box.style.left=x+'px';box.style.top=(y+box.offsetHeight>window.innerHeight-8?Math.max(8,r.top-box.offsetHeight-6):y)+'px';
    }
    function update(){ctx=query();if(!ctx){close();return}list=matches(ctx.q);sel=0;render()}
    function pick(i){
      var x=list[i];if(!x||!ctx)return;var ed=editor();if(!ed)return close();
      var r=document.createRange();r.setStart(ctx.node,ctx.start);r.setEnd(ctx.node,ctx.end);r.deleteContents();
      // Insert the name as a link chip right away, styled like the saved links, then a space to keep typing after it.
      var tok=document.createElement('span');tok.className='j-tok';tok.setAttribute('contenteditable','false');
      if(x.e.img&&x.e.img.indexOf('/_blob/')!==0){var im=document.createElement('img');im.src=window.R6H.sm(x.e.img);im.alt='';tok.appendChild(im)}
      tok.appendChild(document.createTextNode(x.n));var t=document.createTextNode(' ');
      r.insertNode(t);r.insertNode(tok);var s=window.getSelection(),c=document.createRange();c.setStart(t,1);c.collapse(true);s.removeAllRanges();s.addRange(c);
      close();ed.dispatchEvent(new Event('input',{bubbles:true}));
    }
    document.addEventListener('input',function(e){if(e.target&&e.target.classList&&e.target.classList.contains('j-edit'))update()},true);
    document.addEventListener('keydown',function(e){if(!box||!ctx)return;
      if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();sel=(sel+(e.key==='ArrowDown'?1:list.length-1))%Math.max(1,list.length);render()}
      else if((e.key==='Enter'||e.key==='Tab')&&list.length){e.preventDefault();e.stopPropagation();pick(sel)}
      else if(e.key==='Escape'){e.preventDefault();close()}},true);
    document.addEventListener('selectionchange',function(){if(box&&!query())close()});
    document.addEventListener('focusout',function(e){if(box&&e.target&&e.target.classList&&e.target.classList.contains('j-edit'))setTimeout(function(){if(!editor())close()},0)},true);
    window.addEventListener('scroll',function(){if(box)close()},true);
  })();
  // ---- saving ----
  // Every change is written down on this device first and stays there until the database confirms it.
  // A failed save says so on screen and retries; anything still waiting is sent again the next time Notes opens.
  var KEY='anv-notes-unsaved-',Q={},bar=null,LID={},LN=0,META='anv-notes-meta-',MQ=null;
  function drafts(cid){try{return JSON.parse(localStorage.getItem(KEY+cid))||{}}catch(e){return {}}}
  function putDraft(cid,uid,rec){var d=drafts(cid);if(rec)d[uid]=rec;else delete d[uid];try{if(Object.keys(d).length)localStorage.setItem(KEY+cid,JSON.stringify(d));else localStorage.removeItem(KEY+cid)}catch(e){}}
  function newId(){return window.crypto&&crypto.randomUUID?crypto.randomUUID():'xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx'.replace(/x/g,function(){return Math.floor(Math.random()*16).toString(16)})}
  // what the database holds for a note, to tell whether another device has changed it since
  function stamp(r){return String(r.title||'')+'\u0000'+String(r.content||'')}
  function banner(){
    var bad=Object.keys(Q).some(function(u){return Q[u].failed})||!!(MQ&&MQ.failed);
    if(!bad){if(bar){bar.remove();bar=null}return}
    if(bar)return;
    bar=document.createElement('div');bar.setAttribute('role','alert');
    bar.textContent='Your note is not saved yet. Keep this page open, it will keep trying.';
    bar.style.cssText='position:fixed;left:50%;bottom:16px;transform:translateX(-50%);z-index:9600;width:max-content;max-width:90vw;padding:10px 16px;border-radius:12px;background:#d62b2b;color:#fff;font:700 14px Roboto,sans-serif;text-align:center';
    document.body.appendChild(bar);
  }
  function say(text){
    var n=document.createElement('div');n.setAttribute('role','alert');n.textContent=text+' (tap to close)';
    n.style.cssText='position:fixed;left:50%;top:16px;transform:translateX(-50%);z-index:9600;width:max-content;max-width:90vw;padding:10px 16px;border-radius:12px;background:#f0b429;color:#0a0a0f;font:700 14px Roboto,sans-serif;text-align:center;cursor:pointer';
    n.addEventListener('click',function(){n.remove()});document.body.appendChild(n);
  }
  // The note was changed on another device since this page loaded it: leave that text alone and save this one beside it.
  function split(uid,cloud){
    var q=Q[uid],D=q.D,id=newId(),r=q.row;
    var full={character_id:q.cid,token:D.ch.token,sort_order:0,title:(r.title||'Untitled note')+' (other copy)',content:r.content,tab:r.tab,is_favorite:r.is_favorite};
    clearTimeout(q.timer);delete Q[uid];
    Object.keys(D._nids||{}).forEach(function(k){if(D._nids[k]===uid)D._nids[k]=id});
    if(LID[uid]){LID[id]=LID[uid];delete LID[uid]}
    var mine=Object.assign({},full,{id:id,updated_at:new Date().toISOString()});
    D.notes=(D.notes||[]).map(function(x){return x.id===uid?mine:x}).concat([Object.assign({},r,{id:uid,title:cloud.title,content:cloud.content,updated_at:new Date().toISOString()})]);
    D._base[uid]=stamp(cloud);
    queue(D,id,full,true);putDraft(q.cid,uid,null);
    say('This note was also changed on another device. Both versions are kept. Reload to see them.');
  }
  // ---- collections, colors and pictures (kept on the character sheet row) ----
  function metaDraft(cid){try{return JSON.parse(localStorage.getItem(META+cid))}catch(e){return null}}
  function saveMeta(D,mo){
    var was=metaDraft(D.ch.id),base=was?was.base:meta(D);
    try{localStorage.setItem(META+D.ch.id,JSON.stringify({mo:mo,base:base}))}catch(e){}
    D.sh.class_choices=Object.assign({},D.sh.class_choices||{},{notes_meta:mo});
    MQ=MQ||{};MQ.D=D;MQ.v=(MQ.v||0)+1;MQ.mo=mo;MQ.base=base;
    sendMeta();
  }
  function sendMeta(){
    var q=MQ;if(!q||q.busy)return;clearTimeout(q.timer);q.busy=true;
    var v=q.v,cid=q.D.ch.id,sb=window.R6M.client();
    Promise.resolve(sb.from('character_sheet').select('class_choices').eq('character_id',cid)).then(function(x){
      if(x.error)return x;
      var cc=Object.assign({},(x.data&&x.data[0]||{}).class_choices||{}),cloud=cc.notes_meta||{},mo=q.mo,had={},have={};
      ((q.base||{}).cols||[]).forEach(function(c){had[c.id]=1});(mo.cols||[]).forEach(function(c){have[c.id]=1});
      // collections made on another device since this page loaded are kept
      var out={cols:(mo.cols||[]).concat((cloud.cols||[]).filter(function(c){return !had[c.id]&&!have[c.id]})),n:Object.assign({},cloud.n||{},mo.n||{}),del:(cloud.del||[]).concat((mo.del||[]).filter(function(i){return (cloud.del||[]).indexOf(i)<0}))};
      cc.notes_meta=out;
      return sb.from('character_sheet').update({class_choices:cc}).eq('character_id',cid);
    }).then(null,function(e){return {error:e}}).then(function(x){
      q.busy=false;
      if(x&&x.error){console.error(x.error);q.failed=true;q.timer=setTimeout(sendMeta,4000)}
      else{q.failed=false;if(q.v===v){MQ=null;try{localStorage.removeItem(META+cid)}catch(e){}}else q.timer=setTimeout(sendMeta,300)}
      banner();
    });
  }
  function queue(D,uid,row,isNew){
    var cid=D.ch.id,q=Q[uid]||(Q[uid]={cid:cid,v:0,row:{},D:D});
    q.row=Object.assign({},q.row,row);q.isNew=q.isNew||!!isNew;q.v++;
    putDraft(cid,uid,{row:q.row,isNew:q.isNew,base:(D._base||{})[uid],sent:(D._sent||{})[uid]});
    if(!q.busy){clearTimeout(q.timer);q.timer=setTimeout(function(){send(uid)},isNew?0:500)}
  }
  function send(uid){
    var q=Q[uid];if(!q||q.busy)return;clearTimeout(q.timer);q.busy=true;
    var v=q.v,sb=window.R6M.client(),sent=Object.assign({},q.row);
    function update(){var r=Object.assign({},q.row);delete r.id;return sb.from('character_notes').update(r).eq('id',uid).select('id')}
    // before changing a note, check that nobody else has changed it since this page saw it
    function check(){return sb.from('character_notes').select('title,content').eq('id',uid).then(function(x){
      if(x.error)return x;
      var c=x.data&&x.data[0],base=(q.D._base||{})[uid],s=c&&stamp(c);
      if(c&&base!=null&&s!==base&&s!==(q.D._sent||{})[uid]&&s!==stamp(q.row)){
        if(stamp(q.row)!==base)return {conflict:c};
        delete sent.title;delete sent.content; // only pinned or moved here: keep the newer words
        return sb.from('character_notes').update({tab:q.row.tab,is_favorite:q.row.is_favorite}).eq('id',uid).select('id');
      }
      (q.D._sent=q.D._sent||{})[uid]=stamp(q.row);putDraft(q.cid,uid,{row:q.row,isNew:false,base:base,sent:q.D._sent[uid]});
      return update();
    })}
    var job=q.isNew?sb.from('character_notes').insert(Object.assign({id:uid},q.row)).select('id').then(function(x){return x.error&&x.error.code==='23505'?update():x}):check();
    Promise.resolve(job).then(null,function(e){return {error:e}}).then(function(x){
      q.busy=false;
      if(x.conflict){split(uid,x.conflict);banner();return}
      if(x.error){console.error(x.error);q.failed=true;q.timer=setTimeout(function(){send(uid)},4000)}
      else{
        q.failed=false;q.isNew=false;
        q.D._base=q.D._base||{};if(sent.content!==undefined){q.D._base[uid]=stamp(Object.assign({},q.base||{},sent));q.base=sent}
        if(Q[uid]===q){
          if(q.v===v){delete Q[uid];putDraft(q.cid,uid,null)}
          else{putDraft(q.cid,uid,{row:q.row,isNew:false,base:q.D._base[uid]});q.timer=setTimeout(function(){send(uid)},300)}
        }
      }
      banner();
    });
  }
  function flush(){Object.keys(Q).forEach(send);sendMeta()}
  window.addEventListener('online',flush);
  window.addEventListener('pagehide',flush);
  document.addEventListener('visibilitychange',function(){if(document.hidden)flush()});
  window.addEventListener('beforeunload',function(e){if(Object.keys(Q).length||MQ){flush();e.preventDefault();e.returnValue=''}});
  // Puts back anything typed on this device that never reached the database, and sends it again.
  function recover(D){
    D._base=D._base||{};
    (D.notes||[]).forEach(function(r){if(!(r.id in D._base))D._base[r.id]=stamp(r)});
    var md=metaDraft(D.ch.id);
    if(md&&!MQ){D.sh.class_choices=Object.assign({},D.sh.class_choices||{},{notes_meta:md.mo});MQ={D:D,v:1,mo:md.mo,base:md.base};sendMeta()}
    var d=drafts(D.ch.id);
    Object.keys(d).forEach(function(uid){
      if(Q[uid])return;
      var rec=d[uid],row=rec.row||{},have=(D.notes||[]).filter(function(r){return r.id===uid})[0];
      if(have&&have.title===row.title&&have.content===row.content&&!!have.is_favorite===!!row.is_favorite&&have.tab===row.tab){putDraft(D.ch.id,uid,null);return}
      var full=Object.assign({character_id:D.ch.id,token:D.ch.token,sort_order:0},row),id=uid,isNew=!have;
      // Changed somewhere else since: keep both, the waiting text goes in its own note.
      if(have&&rec.base!=null&&stamp(have)!==rec.base&&stamp(have)!==rec.sent){
        putDraft(D.ch.id,uid,null);id=newId();isNew=true;have=null;full.title=(full.title||'Untitled note')+' (recovered)';
      }
      var shown=Object.assign({},full,{id:id,updated_at:new Date().toISOString()});
      if(have)Object.assign(have,shown);else D.notes=(D.notes||[]).concat([shown]);
      queue(D,id,isNew?full:row,isNew);
    });
  }
  window.R6persist.notes=function(D,prev,next){
    if(prev.notes===next.notes&&prev.cols===next.cols)return;
    var L=D._nl=D._nl||{mt:null,latest:null};L.latest=next;
    var pm={},nm={};prev.notes.forEach(function(n){pm[n.id]=n});next.notes.forEach(function(n){nm[n.id]=n});
    var metaDirty=prev.cols!==next.cols;
    function flushMeta(){clearTimeout(L.mt);L.mt=setTimeout(function(){
      var st=L.latest,mo={cols:st.cols,n:{},del:(meta(D).del||[])};
      st.notes.forEach(function(n){var u=D._nids[n.id];if(u)mo.n[u]={col:n.col,color:n.color,pic:n.pic}});
      saveMeta(D,mo)},500)}
    function row(n){return {title:n.title,content:textToHtml(n.body),is_favorite:!!n.pin,tab:n.col}}
    next.notes.forEach(function(n){var p=pm[n.id];
      if(!p){var id=newId(),r=Object.assign({character_id:D.ch.id,token:D.ch.token,sort_order:0},row(n));
        D._nids[n.id]=id;LID[id]=n.id;LN=Math.max(LN,n.id);D.notes=(D.notes||[]).concat([Object.assign({id:id,updated_at:new Date().toISOString()},r)]);queue(D,id,r,true);flushMeta()}
      else if(p!==n){if(p.title!==n.title||p.body!==n.body||p.pin!==n.pin||p.col!==n.col){var u=D._nids[n.id];if(u){var c=row(n);
          var dr=(D.notes||[]).filter(function(x){return x.id===u})[0];if(dr)Object.assign(dr,c,{updated_at:new Date().toISOString()});
          queue(D,u,c,false)}}
        if(p.col!==n.col||p.color!==n.color||p.pic!==n.pic)metaDirty=true}});
    var gone=[];prev.notes.forEach(function(p){if(!nm[p.id]){var u=D._nids[p.id];if(u)gone.push(u)}});
    if(gone.length){gone.forEach(function(u){if(Q[u]){clearTimeout(Q[u].timer);delete Q[u]}putDraft(D.ch.id,u,null)});banner();var mo=Object.assign({},meta(D));mo.del=(mo.del||[]).concat(gone);var cc=Object.assign({},D.sh.class_choices||{});cc.notes_meta=Object.assign({},cc.notes_meta||{},{del:mo.del});D.sh.class_choices=cc;D.notes=(D.notes||[]).filter(function(x){return gone.indexOf(x.id)<0});metaDirty=true}
    if(metaDirty)flushMeta();
  };
})();
