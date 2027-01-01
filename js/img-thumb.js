/* Small copies of pictures for lists. A picture stored under t1/ has a
   thumbnail at the same path under t1-thumb/; any other URL is used as is. */
window.anvThumb = function(url) {
  return typeof url === 'string' ? url.replace(/(\/(?:storage\/v1\/object\/public|media)\/[^/]+)\/t1\//, '$1/t1-thumb/') : url;
};
/* The 800px copy, for large cards. Only the website has these. */
window.anvMid = function(url) {
  return typeof url === 'string' ? url.replace(/(\/media\/world-images)\/t1\/(?!items\/|spells\/|battle-map-assets\/)/, '$1/t1-mid/') : url;
};
/* A canvas as a WebP blob. Safari cannot write WebP itself, so there the
   encoder in js/vendor/webp/ (from @jsquash/webp 1.4.0) is loaded on demand.
   If that fails the browser's own PNG fallback is returned. */
(function() {
  var base = document.currentScript.src.replace(/img-thumb\.js.*$/, 'vendor/webp/');
  var encoder = null;
  function loadEncoder() {
    if (!encoder) {
      encoder = import(base + 'webp_enc.js').then(function(m) { return m.default({ noInitialRun: true }); });
      encoder.catch(function() { encoder = null; });
    }
    return encoder;
  }
  window.anvCanvasToWebP = function(canvas, quality) {
    return new Promise(function(resolve) {
      canvas.toBlob(function(native) {
        if (native && native.type === 'image/webp') return resolve(native);
        loadEncoder().then(function(mod) {
          var d = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height);
          var out = mod.encode(d.data, d.width, d.height, {
            quality: Math.round(quality * 100), target_size: 0, target_PSNR: 0, method: 4,
            sns_strength: 50, filter_strength: 60, filter_sharpness: 0, filter_type: 1,
            partitions: 0, segments: 4, pass: 1, show_compressed: 0, preprocessing: 0,
            autofilter: 0, partition_limit: 0, alpha_compression: 1, alpha_filtering: 1,
            alpha_quality: 100, lossless: 0, exact: 0, image_hint: 0, emulate_jpeg_size: 0,
            thread_level: 0, low_memory: 0, near_lossless: 100, use_delta_palette: 0,
            use_sharp_yuv: 0 });
          if (!out) throw new Error('WebP encoding failed');
          resolve(new Blob([out], { type: 'image/webp' }));
        }).catch(function(e) { console.warn(e); resolve(native); });
      }, 'image/webp', quality);
    });
  };
})();
/* A 400px copy of an image blob. Resolves null if it cannot be made. */
window.anvMakeThumb = function(blob) {
  return new Promise(function(resolve) {
    var img = new Image(), src = URL.createObjectURL(blob);
    img.onerror = function() { URL.revokeObjectURL(src); resolve(null); };
    img.onload = function() {
      URL.revokeObjectURL(src);
      var scale = Math.min(1, 400 / Math.max(img.naturalWidth, img.naturalHeight));
      var canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
      canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
      anvCanvasToWebP(canvas, 0.75).then(resolve);
    };
    img.src = src;
  });
};
/* If the website's copy of a picture ever fails to load, show the one in
   Supabase instead. Capture phase, so it runs before a page's own onerror. */
window.addEventListener('error', function(e) {
  var el = e.target, src = el && el.tagName === 'IMG' ? el.getAttribute('src') : '';
  var m = src && src.match(/^(?:https:\/\/carlosknightiii\.github\.io\/anavale-wiki\/)media\/((?:world-images|character-photos)\/.*)$/);
  if (!m) return;
  e.stopImmediatePropagation();
  el.removeAttribute('srcset');
  // A missing 800px copy falls back to the full picture first
  el.src = m[1].indexOf('/t1-mid/') > -1 ? src.replace('/t1-mid/', '/t1/')
    : 'https://ebppsgaftzyvftemfeom.supabase.co/storage/v1/object/public/' + m[1];
}, true);
