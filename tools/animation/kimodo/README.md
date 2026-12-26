# Moves from sentences

COWNinja's fights, falls and idles come from here: a line of text in `moves.json` ("A martial artist performs a spinning
back kick.") becomes a body movement on the game's own skeleton. It costs nothing, needs no graphics card (about ten
seconds a take on four processor cores) and no account.

1. Fetch the models once into one folder, `<models>` (about 2.4 GB, never into the repository):
   - `m/`: `kimodo_denoiser.onnx`, `kimodo_decode.onnx`, `kimodo_meta.json` from huggingface.co/fernandotonon/QtMeshEditor-kimodo-onnx
   - `qwen/`: huggingface.co/Qwen/Qwen3-Embedding-0.6B (config, tokenizer files, `model.safetensors`)
   - `ad/`: `config.json`, `adapter.safetensors` from huggingface.co/ubaada/kimodo-qwen3-0.6b-adapter
2. `pip install torch transformers safetensors onnxruntime numpy pillow`
3. `python generate.py <models> <takes>` makes whatever is missing (add ids or kinds to make only those).
4. `python sheet.py <models> <takes> sheet.png kick heavy` draws them as stick figures. Look at them. `choices.json`
   picks a take by hand (`"jab4": 2`) or drops a move (`"flip3": 0`).
5. `python bake.py <models> <takes> --report` trims each one round its blow and writes `assets/anim/cowninja.json`.
   See them on the real ninja at `view.html?only=heavy` (serve the repository). Raise `?v=` on that file in `cowninja/moves.js`.

`cowninja/moves.js` picks from a kind (`jab`, `heavy`, `tackle`, `hurtLight`, ...) without repeating until all are used,
and every clip has a mirrored twin, so one line is two moves. A new kind needs only a name here and a `moves.play` there.

Licences: the model is NVIDIA Kimodo-SOMA-RP v1.2 under the NVIDIA Open Model License, which allows commercial use and
makes no claim on what the model produces. The text encoder and its adapter are Apache-2.0. Only the movements are in
this repository, not the models.
