/* Small copies of pictures for lists. A picture stored under t1/ has a
   thumbnail at the same path under t1-thumb/; any other URL is used as is. */
window.anvThumb = function(url) {
  return typeof url === 'string' ? url.replace(/(\/storage\/v1\/object\/public\/[^/]+)\/t1\//, '$1/t1-thumb/') : url;
};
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
      canvas.toBlob(function(b) {
        if (b && b.type === 'image/webp') return resolve(b);
        canvas.toBlob(resolve, 'image/png');  // Safari cannot write WebP
      }, 'image/webp', 0.75);
    };
    img.src = src;
  });
};
