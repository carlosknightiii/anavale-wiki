(function(){
  var H=window.R6H;window.R6page=window.R6page||{};
  window.R6page.inv=function(raw,M,D){
    var tok=encodeURIComponent(new URLSearchParams(location.search).get('token')||'');
    var h='<iframe title="Your inventory" src="'+(window.R6CLASSIC||'../../index.html')+'?token='+tok+'&embed=inventory" style="width: 100%; height: {{ifh}}; min-height: 600px; border: 0; background: transparent; display: block" scrolling="no"></iframe>';
    return H.body(raw,h,2);
  };
})();
