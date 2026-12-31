# Knowledge Tree explorer

The shared header loads app.js on the Knowledge Tree home page. The explorer reads the existing search index and the Archive reading data. It keeps the original SVG and branch controls available. WebGL 2 is required for 3D. Saved books and reader position are stored per browser and origin.

Rebuild from this directory with Node 22 or newer.

```sh
npm install --no-save --package-lock=false three@0.188.0 esbuild@0.28.2
sh build.sh
```

Run the build in a development checkout. Commit the compiled app.js alongside its source. Serve the repository root over HTTP and visit /knowledge/. Test the original tree as well as the 3D view. The model is generated directly from tree.mjs with one fruit per catalog book. Keep its layout array and the numbered branch key in sync when adding new branches.

The knowledge folder is regenerated externally. Carry the Water label comparison in knowledge/assets/site.js into the generator when available. Replacing that line with unconditional text writes will trigger the branch panel observer repeatedly.

## Shared page reader

Apples, chapters, spines and research passages open the Archive reader. Paragraph identifiers stay stable across layouts. The reader restores the exact leaf when layout and block still match. Changes in screen or text size fall back to the saved paragraph.

Test a direct apple tap and a branch selection separately. Check a two-page spread and a narrow single page, forward and reverse turns, chapter changes, text size, reduced motion, closing and resuming. Verify the legacy tree with WebGL unavailable. Use the Archive reader’s text controls to switch between the open book and scrolling.

## Living library

Keep forest.webp beside app.js when publishing. The forest asset is static and cached separately. The 3D tree is generated in the browser with a lower leaf count for small screens. An apple tap opens the book, a hold inspects the title, and a drag turns the tree. Desktop pointer hover previews the book. A page drag follows the pointer, while reduced motion uses a discrete page change. The book's close action restores the previous tree pose. Keep the original tree, scroll reader and chapter links available when editing this view.

## Research and the Archive

The tree bundles the same reader.mjs, reading-store.mjs, reading-data.mjs and reading-room.css as the Archive. Rebuild with sh build.sh after editing any shared reader file. The published site uses the Archive JSON on demand. The standalone preview has compressed copies embedded. The nine separately linked PDFs have no paragraph index.

Run node migrate.cjs from this directory only when updating repairs or editions. The generated edition.mjs contains matches scoped to the original chapter, block, offset and token. Existing block identifiers are retained for links. Projects use browser storage shared within one origin and export as plain text. Connections use paragraph document frequencies learned in the browser from the current 24 volumes, with matches grouped by book.

## Subjects and navigation

The tree and area index supply the subject and topic names. To regenerate the references, run a local llama.cpp embedding server on 127.0.0.1 port 18977 using nomic-embed-text with mean pooling and a 4096-token batch. In this folder run `node topics.mjs`, `node verify.mjs`, then `sh build.sh`. EMBED_CACHE optionally names a local JSONL file of embeddings outside the repository. Use a fresh cache for each model version. The published reader uses the generated references directly and requires no inference service.

BM25 supplies candidates. Semantic similarity, source terms and subject membership determine which passages appear. The category labels describe retrieval matches. Topic cards and the reader use the same passage index. An active subject limits results to that subject. Other reading uses visible indexed paragraphs with semantic similarity and uncommon shared terms. Browser history stores prior books and the visited set for a trail. My library retains up to 20 recent trails locally. The verify script walks every topic entry until all other matching books have been exhausted. Each illustration identifies its own chapter, which may differ from the excerpt. The separate PDFs are excluded from the paragraph index.

Check a subject, a topic and its filtered bookcase using the Back button. For example, #subject/sun-sky/1 opens Sun Temples. Test the archive reader via an apple, via a topic, and via the 2D tree. The fixed phone navigation should leave room for the last item in each view.

## Research map and word exploration

The shared reader and the subject views use atlas.mjs. Its small subject vocabulary is a curated starting set. Counts and edges are extracted from the available transcribed paragraphs. They represent textual matches, including selected spelling variants. A match alone cannot establish authorship, historical influence or agreement. Explore accepts terms outside the vocabulary. It ranks matching passages by shared indexed terms and groups them by volume. Model inference stays in the offline build.

Select a phrase and choose Explore. In Sources, use Map to inspect visited and unvisited works, filter by a term, or pin a map. On the subject page Timeline uses the year listed for each edition. Search and Discover both expose the index and captioned illustrations. Notebook pins and maps use the existing research store. The research queue uses btr-requests-v1 on the current browser. No request is transmitted to a curator.

The scan panel opens Internet Archive on demand. The printed page comes from the nearest preceding page marker. Check the image and use the adjacent page controls when a paragraph crosses pages or the scan numbering differs. Offline reading, caption search and map traversal in the packed preview do not require a scan connection.

Run node verify.mjs after rebuilding the topic index. The illustration check needs the images/book-pictures directory. Open Dream Temples, select Homer in Hamilton, open Clodd, then reopen Map. Both volumes should connect to Homer. Test a pinned passage and a map in My library after reload.

## Local passage matching

From site/orchard, rebuild neighbors.mjs with the following commands.

```sh
OPENBLAS_NUM_THREADS=2 VECLIB_MAXIMUM_THREADS=2 uv run --with scikit-learn python semantic.py
node verify.mjs
sh build.sh
```

The local TF-IDF and truncated SVD model fits the full transcription corpus. Only cross-volume candidates passing the similarity and lexical evidence checks are exported. These supplement the existing Nomic links. The recurring names and phrases in the index are automatically extracted candidates across multiple books. Check the printed source for spelling and OCR errors.

In the reader, enable word exploration to tap a word directly. Test Compare with two passages and check Both on mobile. In Sacred Architecture, page through the map and check that the source details follow the selected book. Map state and desk items stay in the current browser.

## Investigations and expanded maps

Running semantic.py now writes both neighbors.mjs and concepts.mjs. The latter contains SVD word neighbours and automatically proposed alternative spellings. Check proposals against the printed pages before adding them to the approved list in lexicon.mjs. The original transcription is preserved. Context ranking uses local vocabulary, overlap, proximity and a small set of ambiguity rules. Related wording is displayed separately from literal matches. These are leads for inspection, never evidence of historical influence.

Select a source and choose a term in Research map. The branch control adds up to four passages from other volumes. Additional expansions preserve the existing graph. Pin map stores a snapshot in the active investigation. Re-pin after editing a saved snapshot. Local searches, trail links and saved sources use browser storage.

Run node verify.mjs for data integrity and relevance cases. From an environment with Playwright and Chromium installed, run the following against the packed preview.

```sh
node experience.cjs /absolute/path/to/Knowledge-Tree-3D.html
```

This exercises touch and keyboard input, viewport overflow, map labels, repeated expansion, undo, saving and reopening, alternate phrasing and word sense at three widths. It prints elapsed times for startup through opening the map and a branch. For physical-device checks, use the same Dream Temples and Homer route on iOS Safari and Android Chrome. Record time to first interaction, branch latency, touch scrolling and memory pressure across five books. Check the keyboard, landscape rotation and return from the scan viewer. Chromium emulation cannot measure these devices.
