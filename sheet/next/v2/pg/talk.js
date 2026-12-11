(function(){
  var H=window.R6H,esc=H.esc;window.R6page=window.R6page||{};
  function skillMap(M){var m={};(M.abilities||[]).forEach(function(a){(a.skills||[]).forEach(function(s){m[s.name]=s})});return m}
  function colFor(v){return v.charAt(0)==='-'?'#f87171':'#e8e8f0'}
  window.R6page.talk=function(raw,M,D){
    var ch=D.ch,sm=skillMap(M),atts=(D.atts||[]),out=raw;
    var cnames=atts.map(function(a){return a.nickname||a.name});
    function note(name){
      if(name==='Deception'&&String(D.species&&D.species.phb_equivalent).toLowerCase()==='changeling')return 'Shapechange can help.';
      if(name==='Animal Handling'&&cnames.length)return cnames.join(' and ')+(cnames.length>1?' listen':' listens')+' to you.';
      return '';
    }
    // ring nodes
    out=out.replace(/<button class="t5-node r4-tipwrap"[\s\S]*?<\/button>/g,function(b){
      var nm=(b.match(/<b style="flex: 1; font-size: 15px">([^<]*)<\/b>/)||[])[1],s=sm[nm];if(!s)return b;
      var v=s.val,c=colFor(v);
      b=b.replace(/(<span class="n" style="color: )[^"]*(">)[^<]*(<\/span>)/,'$1'+c+'$2'+v+'$3');
      b=b.replace(/(line-height: 1; color: )[^"]*(">)[^<]*(<\/span>)/,'$1'+(v.charAt(0)==='-'?'#f87171':'#fff')+'$2'+v+'$3');
      b=b.replace(/Add [+-]?\d+ to your d20\./,'Add '+v+' to your d20.');
      b=b.replace(/(font-size: 12px; color: #6b79a1">)[^<]*(<\/span>)/,'$1'+esc(s.basis)+'$2');
      b=b.replace(/<span style="display: block; margin-top: 8px; padding: 6px 8px;[^>]*>[^<]*<\/span>/,'');
      var n=note(nm);if(n)b=b.replace(/(<span style="display: block; margin-top: 6px; font-size: 12px; color: #6b79a1">[^<]*<\/span>)/,'$1<span style="display: block; margin-top: 8px; padding: 6px 8px; border-radius: 8px; background: #1b2440; font-size: 13px; color: #bcd9f5">'+esc(n)+'</span>');
      return b;
    });
    // list rows
    out=out.replace(/<div class="t6-li"[\s\S]*?<\/span><\/span><\/div>/g,function(r){
      var nm=(r.match(/<b style="color: [^"]*">([^<]*)<\/b>/)||[])[1],s=sm[nm];if(!s)return r;
      r=r.replace(/(<span class="v" style="color: )[^"]*(">)[^<]*(<\/span>)/,'$1'+colFor(s.val)+'$2'+s.val+'$3');
      r=r.replace(/<span class="x">[^<]*<\/span>/,'');
      var n=note(nm);if(n)r=r.replace(/(<\/span>)(<\/span><\/div>)$/,'$1<span class="x">'+esc(n)+'</span>$2');
      return r;
    });
    // side: your edge + you speak
    var i=out.indexOf('<div class="t6-side"'),j=out.indexOf('</x-dc>');
    var C=window.R6C,g=M.gg,edge='';
    function row(ic,nm,sub,tip,tag){return '<div class="t5-row r4-tipwrap">'+ic+'<span><b>'+esc(nm)+'</b><br><span style="font-size: 13px; color: #9aa5c2">'+esc(sub)+'</span></span>'+(tip?'<span class="r4-tip r4-right" style="width: 340px">'+tip+'</span>':'')+'</div>'}
    function dl(a){return '<dl class="t5-q">'+a.map(function(x){return '<dt>'+esc(x[0])+'</dt><dd>'+esc(x[1])+'</dd>'}).join('')+'</dl>'}
    var phb=String((D.species&&D.species.phb_equivalent)||'').toLowerCase();
    if(phb==='changeling')edge+=row('<img src="'+H.U('shapechange')+'" alt="" style="width: 48px; height: 48px; object-fit: contain">','Shapechange','Look like someone else','<b style="font-size: 15px">Shapechange</b>'+dl([['What it does','New face and voice. You can look Small or Medium.'],['Takes','Your action'],['Lasts','Until you use an action to change back'],['Limits','You cannot copy someone you have never seen. Your stats stay the same.']])+'<span class="t5-note">'+esc(D.species.name)+'.</span>');
    atts.forEach(function(a){var nm=a.nickname||a.name;edge+=row(a.image_url?'<img src="'+H.img(a.image_url)+'" alt="" style="width: 48px; height: 48px; object-fit: cover; border-radius: 12px">':'<span class="t5-glyph" style="background: #2c3757; color: #e8e8f0">'+esc(nm.charAt(0))+'</span>',nm,a.name!==nm?a.name:(a.attachment_type||'Companion'),'<b style="font-size: 15px">'+esc(nm)+'</b>'+(a.description?'<dl class="t5-q"><dt>About</dt><dd>'+esc(a.description)+'</dd></dl>':''))});
    if(g)edge+=row('<span class="t5-glyph" style="background: '+g.color+'">'+(g.key==='featherflow'?C.ffIcon36:esc(g.name.charAt(0)))+'</span>',g.name,g.element,'<b style="font-size: 15px">'+esc(g.name)+'</b>'+dl([['What it does',g.desc]]));
    var L=[{n:'Common',g:'Aa',c:'#2c3757',t:'#e8e8f0',sub:'Speak, read, write',tip:'The common tongue of Anavale.'}];
    [ch.language_extra,ch.language_extra_2].forEach(function(id){if(!id)return;var l=(D.langs||[]).filter(function(x){return x.id===id})[0];if(l)L.push({n:l.name,g:l.glyph,c:l.color,t:'#fff',sub:l.spoken_where||'',tip:l.tip||l.spoken_where||''});else L.push({n:String(id).replace(/-/g,' ').replace(/\b\w/g,function(c){return c.toUpperCase()}),g:'Aa',c:'#2c3757',t:'#e8e8f0',sub:'',tip:''})});
    var sp=L.map(function(l){return row('<span class="t5-glyph" style="background: '+esc(l.c)+'; color: '+l.t+'">'+esc(l.g)+'</span>',l.n,l.sub,l.tip?esc(l.tip):'')}).join('');
    var side='<div class="t6-side" style="flex: 0 0 330px; display: flex; flex-direction: column; gap: 14px">'+(edge?'<div class="t5-card"><div class="r4-eyebrow" style="color: #f0b429">YOUR EDGE</div>'+edge+'</div>':'')+'<div class="t5-card"><div class="r4-eyebrow" style="color: #9aa5c2">YOU SPEAK</div>'+sp+'</div></div></div></div>\n</div>\n';
    out=out.slice(0,i)+side+out.slice(j);
    return out;
  };
})();
