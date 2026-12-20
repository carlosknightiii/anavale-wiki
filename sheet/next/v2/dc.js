/* Minimal Design Component runtime for the approved Round 6 sheet pages.
   Supports: {{ dotted.path }} holes, <sc-if>, <sc-for>, on* events, class/for,
   DCLogic with state/setState/forceUpdate/componentDidMount/componentWillUnmount. */
(function(){
  var EVMAP={onClick:'click',onChange:'input',onInput:'input',onBlur:'focusout',onFocus:'focusin',onKeyDown:'keydown',onKeyUp:'keyup',
    onPointerDown:'pointerdown',onPointerMove:'pointermove',onPointerUp:'pointerup',onPointerLeave:'pointerleave',onPointerEnter:'pointerenter',
    onDragStart:'dragstart',onDragEnd:'dragend',onDragOver:'dragover',onDrop:'drop',onPaste:'paste',onMouseDown:'mousedown',onMouseUp:'mouseup',
    onMouseEnter:'mouseenter',onMouseLeave:'mouseleave',onSubmit:'submit',onDoubleClick:'dblclick'};
  var NOBUBBLE={pointerleave:1,pointerenter:1,mouseenter:1,mouseleave:1};
  var HOLE=/\{\{\s*([^}]*?)\s*\}\}/g, HOLE_T=/\{\{/, WHOLE=/^\s*\{\{\s*([^}]*?)\s*\}\}\s*$/;
  function lookup(path,scope){
    path=path.trim();
    if(path==='true')return true; if(path==='false')return false; if(path==='null')return null; if(path==='undefined')return undefined;
    if(/^-?\d+(\.\d+)?$/.test(path))return +path;
    if(/^(['"]).*\1$/.test(path))return path.slice(1,-1);
    var parts=path.split('.'),v=scope[parts[0]];
    for(var i=1;i<parts.length&&v!=null;i++)v=v[parts[i]];
    return v;
  }
  function interp(s,scope){return s.replace(HOLE,function(_,p){var v=lookup(p,scope);return v==null?'':String(v)})}
  function esc(s){return s}
  function build(node,scope,out){
    if(node.nodeType===3){
      var t=node.nodeValue; out.push(document.createTextNode(HOLE_T.test(t)?interp(t,scope):t)); return;
    }
    if(node.nodeType!==1)return;
    var tag=node.tagName.toLowerCase();
    if(tag==='sc-if'){
      var m=WHOLE.exec(node.getAttribute('value')||''),ok=m?lookup(m[1],scope):node.getAttribute('value');
      if(ok){for(var c=node.firstChild;c;c=c.nextSibling)build(c,scope,out)}
      return;
    }
    if(tag==='sc-for'){
      var lm=WHOLE.exec(node.getAttribute('list')||''),list=(lm?lookup(lm[1],scope):[])||[],as=node.getAttribute('as')||'item';
      for(var i=0;i<list.length;i++){var s2=Object.create(scope);s2[as]=list[i];s2.$index=i;
        for(var c2=node.firstChild;c2;c2=c2.nextSibling)build(c2,s2,out)}
      return;
    }
    var el=(node.namespaceURI&&node.namespaceURI.indexOf('svg')>=0)?document.createElementNS(node.namespaceURI,node.tagName):document.createElement(node.tagName.toLowerCase());
    var handlers=null;
    for(var a=0;a<node.attributes.length;a++){
      var at=node.attributes[a],n=at.name,v=at.value;
      if(n.indexOf('hint-')===0)continue;
      var lname=n; var ev=null;
      for(var k in EVMAP){if(k.toLowerCase()===n.toLowerCase()){ev=EVMAP[k];break}}
      if(ev){var wm=WHOLE.exec(v);if(wm){var fn=lookup(wm[1],scope);if(typeof fn==='function'){(handlers=handlers||{})[ev]=fn}}continue}
      var wm2=WHOLE.exec(v),val=wm2?lookup(wm2[1],scope):(HOLE_T.test(v)?interp(v,scope):v);
      if(n==='class'||n==='classname')n='class'; if(n==='htmlfor')n='for';
      if(val===false||val==null){continue}
      if(val===true)val='';
      try{el.setAttribute(n,String(val))}catch(e){}
    }
    if(handlers)el.__dc=handlers;
    var kids=[];for(var c3=node.firstChild;c3;c3=c3.nextSibling)build(c3,scope,kids);
    for(var j=0;j<kids.length;j++)el.appendChild(kids[j]);
    if(tag==='select'||tag==='input'||tag==='textarea'){el.__val=el.getAttribute('value')}
    out.push(el);
  }
  // ---- morph: patch `old` to look like `nw`, keeping live nodes (focus, animations, scroll) ----
  function morphAttrs(o,n){
    var i,a;
    for(i=o.attributes.length-1;i>=0;i--){a=o.attributes[i];if(!n.hasAttribute(a.name))o.removeAttribute(a.name)}
    for(i=0;i<n.attributes.length;i++){a=n.attributes[i];if(o.getAttribute(a.name)!==a.value)o.setAttribute(a.name,a.value)}
  }
  function morphNode(o,n){
    if(o.nodeType!==n.nodeType||o.nodeName!==n.nodeName){o.parentNode.replaceChild(n,o);return}
    if(o.nodeType===3){if(o.nodeValue!==n.nodeValue)o.nodeValue=n.nodeValue;return}
    if(o.nodeType!==1)return;
    morphAttrs(o,n); o.__dc=n.__dc;
    var tn=o.nodeName;
    if(tn==='INPUT'||tn==='TEXTAREA'||tn==='SELECT'){
      if(n.__val!=null&&o!==document.activeElement){if(o.value!==n.__val)o.value=n.__val}
      else if(n.__val!=null&&o===document.activeElement&&o.getAttribute('data-dc-controlled')!=null){if(o.value!==n.__val)o.value=n.__val}
      if(tn==='TEXTAREA'&&n.textContent!==o.value&&o!==document.activeElement){o.value=n.textContent}
    }
    // Never rewrite what the player is typing in a focused rich-text box (notes): a re-render would wipe unsaved text.
    if(o===document.activeElement&&o.isContentEditable)return;
    morphKids(o,n);
  }
  function morphKids(o,n){
    var oc=o.firstChild,nc=n.firstChild,next;
    while(nc){
      next=nc.nextSibling;
      if(!oc){o.appendChild(nc)}
      else{var on=oc.nextSibling;morphNode(oc,nc);oc=on}
      nc=next;
    }
    while(oc){var nx=oc.nextSibling;o.removeChild(oc);oc=nx}
  }
  // ---- component host ----
  function DCLogic(props){this.props=props||{};this.state={}}
  DCLogic.prototype.setState=function(o,cb){
    var s=typeof o==='function'?o(this.state,this.props):o;var prev=this.state;this.state=Object.assign({},this.state,s);
    if(this.__host&&this.__host.hooks.onState)this.__host.hooks.onState(prev,this.state);
    if(this.__host)this.__host.schedule();if(cb)cb()};
  DCLogic.prototype.forceUpdate=function(){if(this.__host)this.__host.schedule()};
  DCLogic.prototype.componentDidMount=function(){};DCLogic.prototype.componentWillUnmount=function(){};
  window.DCLogic=DCLogic;
  function Host(root,pageDoc,props,hooks){
    hooks=hooks||{};this.hooks=hooks;
    this.root=root;this.tpl=pageDoc.tpl;this.pending=false;
    var Comp=new Function('DCLogic',pageDoc.script+'\nreturn Component;')(DCLogic);
    this.logic=new Comp(props||{});this.logic.__host=this;if(hooks.beforeMount)hooks.beforeMount(this.logic);
    var self=this;
    var evs={};Object.keys(EVMAP).forEach(function(k){evs[EVMAP[k]]=1});
    this._listeners=[];
    Object.keys(evs).forEach(function(t){
      var cap=!!NOBUBBLE[t];
      var l=function(e){
        var el=e.target;
        while(el&&el!==root.parentNode){
          if(el.__dc&&el.__dc[t]){
            var ev=e,cur=el;
            var proxy=new Proxy(ev,{get:function(tg,k){if(k==='currentTarget')return cur;if(k==='nativeEvent')return ev;var v=tg[k];return typeof v==='function'?v.bind(tg):v}});
            el.__dc[t](proxy);
            if(NOBUBBLE[t])break;
          }
          if(NOBUBBLE[t])break;
          el=el.parentNode;
        }
      };
      root.addEventListener(t,l,true);self._listeners.push([t,l]);
    });
    this.paint(true);
    if(this.logic.componentDidMount)this.logic.componentDidMount();
  }
  Host.prototype.schedule=function(){
    if(this.dead||this.pending)return;this.pending=true;var self=this;
    Promise.resolve().then(function(){self.pending=false;self.paint(false)});
  };
  Host.prototype.paint=function(first){
    if(this.dead)return;
    var vals=this.logic.renderVals();var out=[];
    for(var c=this.tpl.firstChild;c;c=c.nextSibling)build(c,vals,out);
    if(first){this.root.innerHTML='';out.forEach(function(n){this.root.appendChild(n)},this);return}
    var holder=document.createElement('div');out.forEach(function(n){holder.appendChild(n)});
    morphKids(this.root,holder);
  };
  Host.prototype.setTpl=function(t){this.tpl=t;this.schedule()};
  Host.prototype.destroy=function(){
    this.dead=true;
    if(this.logic.componentWillUnmount)this.logic.componentWillUnmount();
    var r=this.root;this._listeners.forEach(function(p){r.removeEventListener(p[0],p[1],true)});
  };
  // ---- loader ----
  function parsePage(html){
    var doc=new DOMParser().parseFromString(html,'text/html');
    var xdc=doc.querySelector('x-dc');
    var css='';[].forEach.call(xdc.querySelectorAll('helmet style'),function(s){css+=s.textContent+'\n'});
    var h=xdc.querySelector('helmet');if(h)h.parentNode.removeChild(h);
    var sc=doc.querySelector('script[data-dc-script]');
    var tpl=document.createElement('div');tpl.innerHTML=xdc.innerHTML;
    // innerHTML re-parse keeps custom tags as plain elements
    return {css:css,tpl:tpl,script:sc?sc.textContent:''};
  }
  window.DC={parsePage:parsePage,Host:Host,lookup:lookup};
})();
