# Knowledge Tree explorer

The shared header loads app.js on the Knowledge Tree home page. The explorer reads the existing search index and chapter HTML. It keeps the original SVG and branch controls available. WebGL 2 is required for 3D. Saved books and reader position are stored per browser and origin.

Rebuild from this directory with Node 22 or newer.

```sh
npm install --no-save --package-lock=false three@0.188.0 esbuild@0.28.2
sh build.sh
```

Run the build in a development checkout. Commit the compiled app.js alongside its source. Serve the repository root over HTTP and visit /knowledge/. Test the original tree as well as the 3D view. The model is generated directly from tree.mjs with one fruit per catalog book. Keep its layout array and the numbered branch key in sync when adding new branches.

The knowledge folder is regenerated externally. Carry the Water label comparison in knowledge/assets/site.js into the generator when available. Replacing that line with unconditional text writes will trigger the branch panel observer repeatedly.

## 3D reader

An apple opens a WebGL volume. Branch and shelf entries also offer Scroll view, which preserves selectable HTML and passage marks. The reader reflows each chapter at the chosen text size. The page number is local to that chapter and viewport. Reading progress uses the approximate text fraction, so a different screen size may restore a nearby line. The book uses CanvasTexture for the print, a hinged cover, curved sheets and separate front and back faces. The geometry is generated at runtime.

Test a direct apple tap and a branch selection separately. Check a two-page spread and a narrow single page, forward and reverse turns, chapter changes, text size, reduced motion, closing and resuming. Verify the legacy tree with WebGL unavailable. If a chapter cannot be loaded, the original Scroll view provides an external reader link.

## Living library

Keep forest.webp beside app.js when publishing. The forest asset is static and cached separately. The 3D tree is generated in the browser with a lower leaf count for small screens. An apple tap opens the book, a hold inspects the title, and a drag turns the tree. Desktop pointer hover previews the book. A page drag follows the pointer, while reduced motion uses a discrete page change. The book's close action restores the previous tree pose. Keep the original tree, scroll reader and chapter links available when editing this view.
