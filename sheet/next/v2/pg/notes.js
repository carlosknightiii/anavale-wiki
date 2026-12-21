(function(){
  var H=window.R6H,esc=H.esc;window.R6page=window.R6page||{};window.R6persist=window.R6persist||{};
  var QUILL='/_blob/d8422af15b38c31d458c285e5c2d3628';
  var DEF=[{id:'general',name:'General',icon:'scroll',color:'#f0b429',pin:false},{id:'places',name:'Places',icon:'pin',color:'#60a5fa',pin:false},{id:'names',name:'Names',icon:'heart',color:'#4ade80',pin:false},{id:'things',name:'Things',icon:'coins',color:'#fb923c',pin:false},{id:'misc',name:'Misc',icon:'folder',color:'#8b93a7',pin:false}];
  // first whole-word match of x in s (case-insensitive), or -1
  window.R6fi=function(s,x){var l=s.toLowerCase(),t=x.toLowerCase(),i=-1,from=0;for(;;){i=l.indexOf(t,from);if(i<0)return -1;var a=i>0?l.charAt(i-1):' ',b=i+t.length<l.length?l.charAt(i+t.length):' ';if(!/[a-z0-9]/.test(a)&&!/[a-z0-9]/.test(b))return i;from=i+1}};
  function htmlToText(h){var d=document.createElement('div');d.innerHTML=String(h||'').replace(/<br\s*\/?>/gi,'\n').replace(/<\/(div|p|li)>/gi,'\n').replace(/<(div|p|li)[^>]*>/gi,'');return d.textContent.replace(/\n{3,}/g,'\n\n').replace(/\n+$/,'')}
  function textToHtml(t){return esc(t).replace(/\n/g,'<br>')}
  function meta(D){var cc=D.sh.class_choices||{};return cc.notes_meta||{}}
  function cols(D){var m=meta(D);return (m.cols&&m.cols.length)?m.cols:DEF.map(function(c){return Object.assign({},c)})}
  function arr(x){return Array.isArray(x)?x:[]}
  function entities(D){
    var E={},add=function(n,img,type){n=String(n||'').trim();if(n.length<3||E[n])return;E[n]={img:img||QUILL,type:type}};
    (D.party||[]).forEach(function(p){add(String(p.name).split(' ')[0],(D.partyPhotos&&D.partyPhotos[p.id])||'', 'People');add(p.name,(D.partyPhotos&&D.partyPhotos[p.id])||'','People')});
    arr(D.entPeople).forEach(function(c){add(c.name,c.image,'People')});
    arr(D.entCities).forEach(function(c){add(c.name,c.image,'Places')});
    arr(D.entPois).forEach(function(c){add(c.name,c.image,'Places')});
    Object.keys(D.invItems||{}).forEach(function(k){var i=D.invItems[k];add(i.name,i.image,'Items')});
    (D.atts||[]).forEach(function(a){add(a.nickname||a.name,a.image_url?H.img(a.image_url):'','Companions')});
    // Short names for people: "Gerald" links to Gobblewump Gerald, "Marvok" to Marvok Benn. Each person gets the first word
    // of their name that no other entry uses ("Gobblewump" is shared by Gerald, Nell and the Crossing, so Gerald gets "Gerald").
    var STOP={the:1,and:1,mother:1,father:1,old:1,little:1,brother:1,sister:1,captain:1,lord:1,lady:1},cnt={};
    var words=function(n){return n.split(/[^A-Za-z'-]+/).filter(function(w){return w.length>=4&&/^[A-Z]/.test(w)&&!STOP[w.toLowerCase()]})};
    Object.keys(E).forEach(function(n){var seen={};words(n).forEach(function(w){var k=w.toLowerCase();if(!seen[k]){seen[k]=1;cnt[k]=(cnt[k]||0)+1}})});
    Object.keys(E).forEach(function(n){if(E[n].type!=='People'||n.indexOf(' ')<0)return;var w=words(n).filter(function(x){return cnt[x.toLowerCase()]===1})[0];if(w&&!E[w])E[w]={img:E[n].img,type:'People'}});
    // "The Forres Brothers Inn" also links as "Forres Brothers Inn"
    Object.keys(E).forEach(function(n){var m=n.match(/^The (.{3,})$/);if(m&&!E[m[1]])E[m[1]]={img:E[n].img,type:E[n].type}});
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
    var m=meta(D),cl=cols(D),ids={},del={};(m.del||[]).forEach(function(i){del[i]=1});
    var ck={};cl.forEach(function(c){ck[c.id]=1});
    var rows=(D.notes||[]).filter(function(r){return !del[r.id]});
    var nts=rows.map(function(r,i){var mm=(m.n||{})[r.id]||{},col=ck[mm.col]?mm.col:(ck[r.tab]?r.tab:'general');ids[i+1]=r.id;
      return {id:i+1,col:col,color:mm.color||'grey',ts:Date.parse(r.updated_at)||0,pin:!!r.is_favorite,pic:mm.pic||null,title:r.title||'Untitled note',body:htmlToText(r.content)}});
    D._nids=ids;
    var first=nts.slice().sort(function(a,b){return b.ts-a.ts})[0];
    var E=entities(D),out=raw;
    out=out.replace(/notes: \[\{"id": 1[\s\S]*?\], cols: \[[\s\S]*?\], sel: 1,/,function(){return 'notes: '+JSON.stringify(nts)+', cols: '+JSON.stringify(cl)+', sel: '+(first?first.id:'null')+','});
    out=out.replace(/nextId: 8,/,'nextId: '+(nts.length+1)+',');
    out=out.replace(/E = \{"Gerald":[\s\S]*?\}, C = \{"grey"/,function(){return 'E = '+JSON.stringify(E)+', C = {"grey"'});
    out=out.split("c.id !== 'c0'").join("c.id !== 'general'").split("{ col: 'c0' }").join("{ col: 'general' }").split('ts: 100 + id').join('ts: Date.now()');
    out=out.split('s.toLowerCase().indexOf(x.toLowerCase())').join('window.R6fi(s, x)').split('t.toLowerCase().indexOf(x.toLowerCase())').join('window.R6fi(t, x)');
    var ex=Object.keys(E).slice(0,3);out=out.replace('Type a name like Gerald, Marvok or the prism and it becomes a link.',ex.length?'Type a name like '+ex.map(esc).join(', ')+' and it becomes a link.':'Type a name you know and it becomes a link.');
    // Autosave while typing: the design only committed the note text on blur, so any re-render or reload before
    // clicking away lost it. Keep state in step with every keystroke (no re-render) and save through the normal path.
    out=out.replace('onBlur="{{onBodyBlur}}"','onBlur="{{onBodyBlur}}" onInput="{{onBodyInput}}"');
    out=out.replace('onBodyBlur: e => upd(n.id, { body: e.target.innerText }),','onBodyBlur: e => upd(n.id, { body: window.R6noteText(e.target) }), onBodyInput: e => window.R6noteType(this, n.id, window.R6noteText(e.target)),');
    // an empty journal opens with nothing selected: the design shows its empty state through noNote
    return out;
  };
  window.R6noteType=function(l,id,text){
    var prev=l.state,next=Object.assign({},prev,{notes:prev.notes.map(function(x){return x.id===id?Object.assign({},x,{body:text,ts:Date.now()}):x})});
    l.state=next;if(l.__host&&l.__host.hooks.onState)l.__host.hooks.onState(prev,next);
  };
  // ---- saving ----
  window.R6persist.notes=function(D,prev,next){
    if(prev.notes===next.notes&&prev.cols===next.cols)return;
    var L=D._nl=D._nl||{pend:{},t:{},mt:null,latest:null,toS:{}};L.latest=next;
    var sb=window.R6M.client(),pm={},nm={};prev.notes.forEach(function(n){pm[n.id]=n});next.notes.forEach(function(n){nm[n.id]=n});
    var metaDirty=prev.cols!==next.cols;
    function flushMeta(){clearTimeout(L.mt);L.mt=setTimeout(function(){
      var st=L.latest,mo={cols:st.cols,n:{},del:(meta(D).del||[])};
      st.notes.forEach(function(n){var u=D._nids[n.id];if(u)mo.n[u]={col:n.col,color:n.color,pic:n.pic}});
      var cc=Object.assign({},D.sh.class_choices||{});cc.notes_meta=mo;window.R6M.patchSheet(D,{class_choices:cc})},500)}
    function row(n){return {title:n.title,content:textToHtml(n.body),is_favorite:!!n.pin,tab:n.col}}
    function save(id){clearTimeout(L.t[id]);L.t[id]=setTimeout(function(){var n=L.latest.notes.filter(function(x){return x.id===id})[0];if(!n)return;
      Promise.resolve(L.pend[id]).then(function(){var u=D._nids[id];if(!u)return;var r=row(n);
        var dr=(D.notes||[]).filter(function(x){return x.id===u})[0];if(dr)Object.assign(dr,r,{updated_at:new Date().toISOString()});
        sb.from('character_notes').update(r).eq('id',u).then(function(x){if(x&&x.error)console.error(x.error)})})},500)}
    next.notes.forEach(function(n){var p=pm[n.id];
      if(!p){var r=Object.assign({character_id:D.ch.id,token:D.ch.token,sort_order:0},row(n));
        L.pend[n.id]=sb.from('character_notes').insert(r).select('*').single().then(function(x){if(x.error){console.error(x.error);return}D._nids[n.id]=x.data.id;D.notes=(D.notes||[]).concat([x.data]);flushMeta()});}
      else if(p!==n){if(p.title!==n.title||p.body!==n.body||p.pin!==n.pin||p.col!==n.col)save(n.id);if(p.col!==n.col||p.color!==n.color||p.pic!==n.pic)metaDirty=true}});
    var gone=[];prev.notes.forEach(function(p){if(!nm[p.id]){var u=D._nids[p.id];if(u)gone.push(u)}});
    if(gone.length){var mo=Object.assign({},meta(D));mo.del=(mo.del||[]).concat(gone);var cc=Object.assign({},D.sh.class_choices||{});cc.notes_meta=Object.assign({},cc.notes_meta||{},{del:mo.del,cols:next.cols});D.sh.class_choices=cc;D.notes=(D.notes||[]).filter(function(x){return gone.indexOf(x.id)<0});metaDirty=true}
    if(metaDirty)flushMeta();
  };
})();
