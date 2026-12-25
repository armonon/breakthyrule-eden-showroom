// The home page's garments, under the mystery box at its width, one row and a See all button (owner's choice): the product page's wardrobe (site/garment-wall-shape.mjs) in place of the old
// Garments strip and the witness photos. The old #products shelf stays in the page as #products-shelf, hidden,
// because shop-experience.mjs still fills its grid; links to #products land here.
const host = document.getElementById('products');
if (host) {
  let started = false;
  const start = () => {
    if (started) return; started = true;
    // Turning 3D models (owner's choice, December 2026); the Polaroid wardrobe only if that cannot be shown.
    const wardrobe = () => import('/site/garment-wall-shape.mjs?v=views-17').then(m => m.mountGarmentWall(host)).catch(() => {});
    import('/site/garment-models.mjs?v=1').then(m => m.mountGarmentModels(host)).then(ok => { if (!ok) wardrobe(); }).catch(wardrobe);
  };
  // Fetched as the visitor nears it (or arrives with #products), so the page's first load is unchanged.
  if (location.hash === '#products' || !('IntersectionObserver' in window)) start();
  else {
    const io = new IntersectionObserver(entries => { if (entries.some(e => e.isIntersecting)) { io.disconnect(); start(); } }, {rootMargin: '900px 0px'});
    io.observe(host);
  }
}
