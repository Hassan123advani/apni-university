# 3D video lessons

1. `scripts/*.json` holds the lessons: what is said in English and Urdu, and what the 3D scene shows at each step (`|` separates steps). The Urdu is written in Devanagari, because that spelling has the vowels; the website shows it in Roman Urdu.
2. Record both voices with the open Kokoro model (Apache 2.0). The model folder needs `kokoro.onnx` and `voices.bin` from the kokoro-onnx releases; the tools need `pip install kokoro-onnx lameenc`.
   - any computer: `python voice.py <model folder> scripts <voices folder>`
   - an Intel laptop, about three times faster: `pip install openvino`, then `python fast.py <model folder> scripts <voices folder>`
   Only new or changed text is spoken again.
3. `python build.py scripts <voices folder> ../../frontend` checks the scripts and writes `frontend/public/lessons` and `frontend/src/data/lessons.json`.

The scenes are drawn by `frontend/src/components/lesson/Stage.tsx`, and `LessonPlayer.tsx` plays them. The recorded voice is the clock: every step of a scene starts exactly when its words start.

`python cards.py ../../frontend` makes the pictures that WhatsApp shows for a shared topic or subject (`frontend/public/img/share`). Run it again when a title changes.
