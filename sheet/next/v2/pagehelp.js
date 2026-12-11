/* Helpers shared by the page builders. */
(function(){
  var C=window.R6C;
  var H=window.R6H={
    esc:function(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})},
    svg:function(p,s,sw){return '<svg width="'+s+'" height="'+s+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="'+(sw||2)+'" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex: none">'+p+'</svg>'},
    U:function(k){return '/_blob/'+C.U[k]},
    /* replace everything after the shell with `body`, closing `closers` wrapper divs */
    body:function(raw,body,closers){
      var a=raw.indexOf('<div class="r6-top '),t=raw.indexOf('r6-abtog',a),m=/<\/button><\/div>\s*<\/div><\/div>/g;m.lastIndex=t;var x=m.exec(raw);
      var end=raw.lastIndexOf('</x-dc>');
      var pre=raw.slice(raw.indexOf('</helmet>'),a),n=(pre.match(/<div[\s>]/g)||[]).length-(pre.match(/<\/div>/g)||[]).length,cl='';for(var i=0;i<n;i++)cl+='</div>';
      return raw.slice(0,x.index+x[0].length)+'\n'+body+'\n'+cl+'\n'+raw.slice(end);
    },
    img:function(u){if(!u)return '';return /^(https?:|data:|\.\.\/|\/)/.test(u)?u:'../../'+u},
    pips:function(n,full,col){var o='';for(var i=0;i<n;i++)o+='<span class="h-pip" style="background: '+(i<full?col:'#2c3757')+'"></span>';return o},
    eyebrow:function(t,col){return '<div class="r4-eyebrow" style="color: '+(col||'#9aa5c2')+'">'+t+'</div>'}
  };
})();
