/* Add and remove conditions on any character sheet. A "Conditions" button (top bar and Home card) opens
   one window with every condition as an on/off button, plus the exhaustion level. */
(function(){
  var ov=null,row=null,busy=false;
  function key(n){return String(n).toLowerCase().replace(/[^a-z]/g,'').replace(/^(fadingstage.*|faded)$/,'fading').replace(/^(colordrained|dimmed)$/,'drained')}
  function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
  function table(){return window.R6M.client().from('character_sheet')}
  function read(){return table().select('conditions,exhaustion').eq('character_id',window.R6D.ch.id).single().then(function(r){if(r.error)throw r.error;return r.data})}
  function write(o){return table().update(o).eq('character_id',window.R6D.ch.id).select('conditions,exhaustion').single().then(function(r){if(r.error)throw r.error;return r.data})}
  function render(err){
    if(!ov)return;
    var have=(row?row.conditions||[]:[]).map(key),lv=row?row.exhaustion||0:0;
    var btns=window.R6C.COND.filter(function(c){return c[0]!=='exhaustion'}).map(function(c){
      var on=have.indexOf(c[0])>=0;
      return '<button type="button" class="r6-cd-c'+(on?' on':'')+'" data-cd="'+c[0]+'" aria-pressed="'+on+'" style="--c:'+c[3]+'" title="'+esc(c[5])+'"><span>'+window.R6C.condSvg[c[0]]+'</span>'+esc(c[1])+'</button>';
    }).join('');
    ov.querySelector('.r6-cd-body').innerHTML=!row?'<p class="r6-cd-note">'+(err||'Loading...')+'</p>':
      (err?'<p class="r6-cd-err" role="alert">'+err+'</p>':'')
      +'<div class="r6-cd-grid">'+btns+'</div>'
      +'<div class="r6-cd-ex"><b>Exhaustion</b><button type="button" class="r6-cd-minus" data-ex="-1" aria-label="Remove one level of exhaustion"'+(lv?'':' disabled')+'>&#8722;</button><span class="r6-cd-lv">'+lv+'</span><button type="button" class="r6-cd-plus" data-ex="1" aria-label="Add one level of exhaustion"'+(lv<6?'':' disabled')+'>+</button>'
      +'<span class="r6-cd-note">'+(lv>=6?'Level 6 is death':lv?'-'+(2*lv)+' to d20 rolls, -'+(5*lv)+' ft speed':'')+'</span></div>';
  }
  function save(change){
    if(busy||!row)return;busy=true;
    read().then(function(now){return write(change(now))}).then(function(now){row=now;render();return window.R6reload()})
      .catch(function(e){console.error(e);render('Could not save. Check your connection and try again.')}).then(function(){busy=false});
  }
  function close(){if(ov){ov.remove();ov=null;document.removeEventListener('keydown',onKey,true)}}
  function onKey(e){if(e.key==='Escape')close()}
  function open(){
    close();row=null;
    ov=document.createElement('div');ov.className='r6-cd-ov';
    ov.innerHTML='<div class="r6-cd-box" role="dialog" aria-label="Conditions"><div class="r6-cd-hd"><span class="r4-h">Conditions</span><button type="button" class="r6-cd-x" aria-label="Close">&#215;</button></div><div class="r6-cd-note">Tap to add. Tap again to remove.</div><div class="r6-cd-body"></div></div>';
    document.body.appendChild(ov);
    ov.addEventListener('mousedown',function(e){if(e.target===ov)close()});
    ov.addEventListener('click',function(e){
      var t=e.target.closest('button');if(!t)return;
      if(t.classList.contains('r6-cd-x'))return close();
      var k=t.getAttribute('data-cd'),ex=parseInt(t.getAttribute('data-ex'));
      if(k)save(function(now){var list=now.conditions||[],has=list.some(function(n){return key(n)===k});
        return {conditions:has?list.filter(function(n){return key(n)!==k}):list.concat(window.R6condName(k))}});
      else if(ex)save(function(now){return {exhaustion:Math.max(0,Math.min(6,(now.exhaustion||0)+ex))}});
    });
    document.addEventListener('keydown',onKey,true);
    render();
    read().then(function(r){row=r;render()}).catch(function(e){console.error(e);render('Could not load your conditions.')});
  }
  var st=document.createElement('style');
  st.textContent='.r6-cd-btn{display:inline-flex;align-items:center;gap:6px;height:32px;padding:0 14px;border:0;border-radius:999px;background:#f0b429;color:#0a0a0f;font:700 13px Roboto,system-ui,sans-serif;cursor:pointer;margin-top:8px;align-self:flex-start}.r6-cd-btn:hover{background:#ffc93d}'
    +'.mini .r6-id .r6-cd-btn{margin-top:4px;height:28px}'
    +'.r6-cd-ov{position:fixed;inset:0;z-index:99000;background:rgba(5,7,14,.72);display:flex;align-items:center;justify-content:center;padding:16px;font-family:Roboto,system-ui,sans-serif}'
    +'.r6-cd-box{width:min(520px,100%);max-height:100%;overflow:auto;box-sizing:border-box;background:#121829;border:2px solid #2c3757;border-radius:18px;padding:18px;color:#e8e8f0;box-shadow:0 20px 50px rgba(0,0,0,.6);display:flex;flex-direction:column;gap:10px}'
    +'.r6-cd-hd{display:flex;align-items:center;justify-content:space-between;font-size:22px}.r6-cd-x{width:36px;height:36px;border:0;border-radius:50%;background:#2c3757;color:#e8e8f0;font-size:20px;cursor:pointer}'
    +'.r6-cd-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(142px,1fr));gap:8px}'
    +'.r6-cd-c{display:flex;align-items:center;gap:8px;height:42px;padding:0 10px;border-radius:12px;border:2px solid #2c3757;background:#16203a;color:#e8e8f0;font:700 13px Roboto,system-ui,sans-serif;cursor:pointer;text-align:left}.r6-cd-c span{color:var(--c);display:inline-flex}.r6-cd-c:hover{border-color:var(--c)}.r6-cd-c.on{border-color:var(--c);background:#0a0a0f;color:var(--c);box-shadow:0 0 12px var(--c)}'
    +'.r6-cd-ex{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-top:12px}.r6-cd-ex button{width:40px;height:40px;border:0;border-radius:12px;font-size:20px;font-weight:700;cursor:pointer}.r6-cd-minus{background:#c53030;color:#fff}.r6-cd-plus{background:#f0b429;color:#0a0a0f}.r6-cd-ex button:disabled{opacity:.35;cursor:default}.r6-cd-lv{min-width:24px;text-align:center;font-size:22px;font-weight:700}'
    +'.r6-cd-note{font-size:13px;color:#9aa5c2;margin:0}.r6-cd-err{font-size:13px;color:#f87171;margin:0 0 8px}';
  document.head.appendChild(st);
  document.addEventListener('click',function(e){if(e.target.closest&&e.target.closest('[data-r6-conds]')){e.preventDefault();e.stopPropagation();open()}});
})();
