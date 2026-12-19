// The home page's garments, every one shown at once under the mystery box at its width (owner's choice): the product page's wardrobe (site/garment-wall-shape.mjs) in place of the old
// Garments strip and the witness photos. The old #products shelf stays in the page as #products-shelf, hidden,
// because shop-experience.mjs still fills its grid; links to #products land here.
const host = document.getElementById('products');
if (host) {
  let started = false;
  const start = () => {
    if (started) return; started = true;
    import('/site/garment-wall-shape.mjs?v=views-15').then(m => m.mountGarmentWall(host, {full: true})).catch(() => {});
  };
  // Fetched as the visitor nears it (or arrives with #products), so the page's first load is unchanged.
  if (location.hash === '#products' || !('IntersectionObserver' in window)) start();
  else {
    const io = new IntersectionObserver(entries => { if (entries.some(e => e.isIntersecting)) { io.disconnect(); start(); } }, {rootMargin: '900px 0px'});
    io.observe(host);
  }
}
