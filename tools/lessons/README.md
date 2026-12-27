# 3D video lessons

1. `scripts/*.json` holds the lessons: what is said in English and Urdu, and what the 3D scene shows at each step (`|` separates steps). The Urdu is written in Devanagari, because that spelling has the vowels; the website shows it in Roman Urdu.
2. Record both voices with the open Kokoro model (Apache 2.0). The model folder needs `kokoro.onnx` and `voices.bin` from the kokoro-onnx releases; the tools need `pip install kokoro-onnx lameenc`.
   - any computer: `python voice.py <model folder> scripts <voices folder>`
   - an Intel laptop, about three times faster: `pip install openvino`, then `python fast.py <model folder> scripts <voices folder>`
   Only new or changed text is spoken again.
3. `python build.py scripts <voices folder> ../../frontend` checks the scripts and writes `frontend/public/lessons` and `frontend/src/data/lessons.json`.

The scenes are drawn by `frontend/src/components/lesson/Stage.tsx`, and `LessonPlayer.tsx` plays them. The recorded voice is the clock: every step of a scene starts exactly when its words start.

`python cards.py ../../frontend` makes the pictures that WhatsApp shows for a shared topic or subject (`frontend/public/img/share`). Run it again when a title changes.

## Video files (MP4)

`python film.py scripts <voices folder> <frontend folder> <output folder>` makes a Full HD film of every lesson in both languages, for YouTube and WhatsApp, with a first card, captions and a last card that shows the address of the website. It needs Chrome and `pip install playwright imageio-ffmpeg`, and the voices that `voice.py` or `fast.py` recorded.

- A hidden Chrome draws the lesson picture by picture (`film/page.tsx`, with the same `Stage.tsx` as the website), so the film is smooth on any computer. An Intel laptop makes 1.5 minutes of film in a minute, all 190 films take about five hours and 3.5 GB.
- Only new or changed lessons are made again. Create `<voices folder>/stop-films` to stop after the film that is being made. For one film add its name: `pf.loops`, `pf.loops.en` or `pf.loops.ur`.
- The program puts the page `src/app/qa/film` into the frontend folder and builds it. Use a copy of the frontend folder if somebody works on the website at the same time, and `SITE=http://localhost:3200` if that copy is already running.
- `CLEARER` in `film.py` changes a few small things of `Stage.tsx` for the films only, because a large picture shows them. The program says so when one of them does not fit any more.
- `YouTube ke liye` in the output folder has a thumbnail and a text (title, description, chapters) for every film.
