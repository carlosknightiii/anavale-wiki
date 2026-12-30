/* Sheet app: loads the real character, builds the approved Round 6 pages from it, switches pages in place. */
(function(){
  var PAGES={home:'Home',combat:'Combat',spells:'Spellbook',talk:'Talk',camp:'Camp',class:'Class',features:'Features',inv:'Inventory',notes:'Journal',story:'Story',level:'Level',conditions:'Conditions'};
  var FILE2KEY={Home:'home',Combat:'combat',Spellbook:'spells',Talk:'talk',Camp:'camp',Class:'class',Features:'features',Inventory:'inv',Journal:'notes',Story:'story',Level:'level',Conditions:'conditions'};
  var TOKEN=new URLSearchParams(location.search).get('token')||'';
  var root=document.getElementById('app'),man=null,D=null,M=null,host=null,cur=null,cache={};
  function fail(t,m){root.innerHTML='<div style="max-width:560px;margin:80px auto;padding:24px;border-radius:18px;background:#121829;border:1px solid #2c3757;color:#e8e8f0;font-family:Roboto,system-ui,sans-serif"><h2 style="margin:0 0 8px">'+t+'</h2><p style="color:#9aa5c2">'+m+'</p></div>'}
  function getPage(name){
    if(cache[name])return Promise.resolve(cache[name]);
    return fetch(R6BASE+'pages/R6-'+name+'.dc.html').then(function(r){return r.text()}).then(function(h){cache[name]=h;return h});
  }
  function spliceShell(html,key){
    var a=html.indexOf('<div class="r6-top '),t=html.indexOf('r6-abtog',a),m=/<\/button><\/div>\s*<\/div><\/div>/g;m.lastIndex=t;var x=m.exec(html);
    if(a<0||t<0||!x)throw new Error('shell not found');
    return html.slice(0,a)+window.R6shell(M,key)+html.slice(x.index+x[0].length);
  }
  function patchScript(sc){
    var st="hp: false, hpm: 'dmg', amt: 5, cur: 13, temp: 0, insp: true, conds: ['poisoned']";
    sc=sc.replace(st,"hp: false, hpm: 'dmg', amt: 5, cur: "+M.hp+", temp: "+M.temp+", insp: "+M.insp+", conds: "+JSON.stringify(M.conds));
    sc=sc.replace("const S = this.state, v = {};","const S = this.state, v = {}; v.hpMax = String(this.HPMAX);");
    sc=sc.split(' / 20 ').join(' / this.HPMAX ').split('Math.min(20,').join('Math.min(this.HPMAX,').split("max of 20, so").join("max of ' + this.HPMAX + ', so").split("up to 20.'").join("up to ' + this.HPMAX + '.'");
    if(cur==='level'&&window.R6levelPatch)sc=window.R6levelPatch(sc);
    if(cur==='combat'&&window.R6combatPatch)sc=window.R6combatPatch(sc);
    sc=sc.split('/_blob/8797f9639222960d82df291920cb2757').join(M.photo||'data:,');
    sc=sc.replace(/\/_blob\/([0-9a-f]{32})/g,function(m,id){return man[id]?R6BASE+'assets/'+man[id]:'data:,'});
    return sc;
  }
  var CONDNAME={fading:'Fading Stage 1',drained:'Color-Drained'};
  function condNames(keys){return keys.map(function(k){var n=CONDNAME[k];if(n)return n;var r=(D.condRows||[]).filter(function(c){return String(c.name).toLowerCase().replace(/[^a-z]/g,'')===k})[0];return r?r.name:k.charAt(0).toUpperCase()+k.slice(1)})}
  var saveT=null;
  function persist(prev,next){
    var o={};
    if(prev.cur!==next.cur)o.hp_current=next.cur;
    if(prev.cur===0&&next.cur>0&&((parseInt(D.sh.death_save_successes)||0)||(parseInt(D.sh.death_save_failures)||0))){o.death_save_successes=0;o.death_save_failures=0}
    if(prev.temp!==next.temp)o.hp_temp=next.temp;
    if(prev.insp!==next.insp)o.has_inspiration=next.insp;
    if(JSON.stringify(prev.conds)!==JSON.stringify(next.conds))o.conditions=condNames(next.conds||[]);
    if(window.R6persist&&window.R6persist[cur])window.R6persist[cur](D,prev,next);
    if(Object.keys(o).length){R6M.patchSheet(D,o);if('hp_current' in o)M.hp=next.cur;if('hp_temp' in o)M.temp=next.temp}
  }
  // Death saves (character_sheet.death_save_successes / _failures), same columns DM Tools uses.
  function deathVals(l,v){
    var down=(l.state&&l.state.cur)===0,sv=parseInt(D.sh.death_save_successes)||0,fv=parseInt(D.sh.death_save_failures)||0;
    v.dsDown=down;v.dsStatus=fv>=3?'Dead, talk to your DM':(sv>=3?'Stable':'0 HP');
    [1,2,3].forEach(function(i){
      v['dss'+i]=i<=sv?'on':'';v['dsf'+i]=i<=fv?'on':'';
      v['dsTs'+i]=function(){var n=sv===i?i-1:i;R6M.patchSheet(D,{death_save_successes:n});l.forceUpdate()};
      v['dsTf'+i]=function(){var n=fv===i?i-1:i;R6M.patchSheet(D,{death_save_failures:n});l.forceUpdate()};
    });
  }
  function buildDoc(key){
    return getPage(PAGES[key]).then(function(raw){
      var html=window.R6page&&window.R6page[key]?window.R6page[key](raw,M,D):raw;
      html=spliceShell(html,key).replace(/(<div class="r4-page[^>]*?)overflow: hidden/,'$1overflow: clip');
      html=html.replace(/href="R6-(\w+)\.dc\.html"/g,function(m,f){return 'href="#'+(FILE2KEY[f]||'home')+'"'});
      html=html.split('/_blob/8797f9639222960d82df291920cb2757').join(M.photo||'data:,');
      html=html.replace(/\/_blob\/([0-9a-f]{32})/g,function(m,id){return man[id]?R6BASE+'assets/'+man[id]:'data:,'});
      var pd=DC.parsePage(html);
      pd.script=patchScript(pd.script);window.R6LASTSC=pd.script;
      return pd;
    });
  }
  function mount(key){
    cur=key;
    return buildDoc(key).then(function(pd){
      document.getElementById('dc-css').textContent=pd.css;
      if(host)host.destroy();
      window.scrollTo(0,0);unlock();
      host=new DC.Host(root,pd,{},{beforeMount:function(l){l.HPMAX=M.hpMax;var rv=l.renderVals.bind(l);l.renderVals=function(){var v=rv();v.ifh=(window.R6ifh||900)+'px';v.M=M;deathVals(l,v);return v}},onState:persist});
      window.R6host=host;
    });
  }
  window.R6refresh=function(){
    return R6M.load(TOKEN).then(function(d){D=d;var st=host.logic.state;M=R6M.buildModel(D);M.hp=st.cur;M.temp=st.temp;return buildDoc(cur)}).then(function(pd){host.logic.HPMAX=M.hpMax;host.setTpl(pd.tpl)});
  };
  // Home shows live data (quests, party HP): coming back to the tab after a minute or more reloads it,
  // so a quest the DM moves during the session shows without a manual reload.
  var hidAt=0;
  document.addEventListener('visibilitychange',function(){
    if(document.hidden){hidAt=Date.now();return}
    if(!hidAt||Date.now()-hidAt<60000||cur!=='home'||!host||document.getElementById('r6-rn'))return;hidAt=0;
    window.R6refresh().catch(function(e){console.error(e)});
  });
  // The DM adds and removes conditions at any time, so an open sheet checks for a change (one small read)
  // and rebuilds the current page when there is one.
  function reload(){return R6M.load(TOKEN).then(function(d){D=d;window.R6D=d;M=window.R6Mdl=R6M.buildModel(D);var y=window.scrollY;return mount(cur).then(function(){window.scrollTo(0,y)})})}
  window.R6reload=reload;window.R6condName=function(k){return condNames([k])[0]};
  var exBusy=false;
  function condSig(s){return (s.exhaustion||0)+'|'+(s.conditions||[]).slice().sort().join(',')}
  function checkExhaustion(){
    if(exBusy||document.hidden||!D||!D.ch||!host)return;exBusy=true;
    R6M.client().from('character_sheet').select('exhaustion,conditions').eq('character_id',D.ch.id).maybeSingle().then(function(r){
      if(!r.data||condSig(r.data)===condSig(D.sh))return;
      return reload();
    }).then(function(){exBusy=false},function(e){exBusy=false;console.error(e)});
  }
  setInterval(checkExhaustion,20000);
  document.addEventListener('visibilitychange',checkExhaustion);
  function sendView(){var f=document.querySelector('iframe[title="Your inventory"]');if(!f||!f.contentWindow)return;f.contentWindow.postMessage({r6view:{top:Math.max(0,Math.round(-f.getBoundingClientRect().top)),h:Math.max(300,window.innerHeight-Math.max(0,Math.round(f.getBoundingClientRect().top)))}},'*')}
  // Keep the page from jumping when the top bar shrinks: hold its full height as a spacer while it is shrunk.
  // Top bar shrink: hold its full height as a spacer and release it in step with the scroll position (not a timer),
  // so the page never jumps; it just moves a little faster than the finger while the bar shrinks.
  var lockH=0,miniH=0,rootEl=document.documentElement,lockT=null,relT=null,RAMP=520,r0=36;
  function setSp(px){rootEl.style.setProperty('--r6h',Math.round(px)+'px')}
  function unlock(){lockH=0;miniH=0;r0=36;clearTimeout(lockT);clearTimeout(relT);rootEl.style.removeProperty('--r6h')}
  function spacer(y){var t=Math.max(0,Math.min(1,(y-r0)/RAMP));setSp(miniH?lockH-(lockH-miniH)*t:lockH)}
  window.addEventListener('scroll',function(){
    var y=window.scrollY||0,top=document.querySelector('.r6-top');if(!top)return;
    if(!lockH&&y>36){
      clearTimeout(relT);lockH=top.offsetHeight;if(lockH<=0){lockH=0;return}
      setSp(lockH);
      lockT=setTimeout(function(){var t=document.querySelector('.r6-top');if(!t||!lockH)return;
        var cs=getComputedStyle(t),h=parseFloat(cs.paddingTop)+parseFloat(cs.paddingBottom);
        [].forEach.call(t.children,function(c){h+=c.offsetHeight});
        miniH=Math.min(h,lockH);r0=Math.max(36,window.scrollY||0);spacer(window.scrollY||0)},450);
    }else if(lockH&&y<10){
      // the bar grows back to full size; keep the spacer until it has, then let go
      clearTimeout(lockT);setSp(lockH);clearTimeout(relT);
      relT=setTimeout(function(){if((window.scrollY||0)<10)unlock()},480);
    }else if(lockH){spacer(y)}
  },{passive:true,capture:true});
  window.addEventListener('scroll',sendView,{passive:true,capture:true});window.addEventListener('resize',sendView);
  window.addEventListener('message',function(e){var d=e.data;if(!d||!d.sheetEmbed)return;
    if(d.sheetEmbed==='needview')sendView();
    if(d.sheetEmbed==='height'){window.R6ifh=d.h;if(host)host.schedule()}
    else if(d.sheetEmbed==='changed'){window.R6refresh()}});
  function route(){var k=(location.hash||'#home').slice(1);if(k==='journal')k='notes';if(!PAGES[k])k='home';if(k!==cur||!host)mount(k).catch(function(e){console.error(e);fail('Something went wrong','Please reload the page.')})}
  window.addEventListener('hashchange',route);
  document.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('a[href^="#"]');if(a&&root.contains(a)){e.preventDefault();var h=a.getAttribute('href');if(h==='#'+cur){window.scrollTo(0,0)}else location.hash=h}});
  if(!TOKEN){fail('No character link','Open this page with your personal link, ending in ?token=...');return}
  fetch(R6BASE+'assets/manifest.json').then(function(r){return r.json()}).then(function(m){man=m;return R6M.load(TOKEN)}).then(function(d){D=d;M=R6M.buildModel(D);window.R6D=D;window.R6Mdl=M;route()}).catch(function(e){console.error(e);fail('Could not load your character','Check your link and try again.')});
})();
