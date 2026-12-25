# 3D video lessons

1. `scripts/*.json` holds the lessons: what is said in English and Urdu, and what the 3D scene shows at each step (`|` separates steps).
2. `python voice.py <model folder> scripts <voices folder>` records both voices with the open Kokoro model (Apache 2.0). It needs `kokoro-onnx`, `lameenc`, and the files `kokoro.onnx` and `voices.bin` from the kokoro-onnx releases.
3. `python build.py scripts <voices folder> ../../frontend` checks the scripts and writes `frontend/public/lessons`.

The scenes are drawn by `frontend/src/components/lesson/Stage.tsx`.
