"""Turns lesson scripts into speech with the open Kokoro voice model (Apache 2.0), on this computer and for free.
Urdu narration is written in Devanagari, because that spelling has the vowels; English terms inside it stay in English letters.
Every step of a scene is spoken on its own, so the animation knows exactly when each step starts.
Usage: python voice.py <folder of the model> <lessons folder> <output folder> [topic ...]"""
import sys, re, json, os, hashlib, glob
import numpy as np, lameenc, onnxruntime
from kokoro_onnx import Kokoro

RATE = 24000
VOICE = {'en': ('af_heart', 1.0), 'ur': ('hf_alpha', 1.1)}
SAY = {'C++': 'C plus plus', '==': 'double equals', '!=': 'not equal', '<=': 'less than or equal', '>=': 'greater than or equal', '&&': 'and', '||': 'or', '%': ' percent', '=': ' equals ', '+': ' plus ', '*': ' times ', '<': ' less than ', '>': ' greater than '}

def clean(text):
    for k, v in SAY.items(): text = text.replace(k, v)
    return re.sub(r'\s+', ' ', text).strip()
def phonemes(k, text, lang):
    text = clean(text)
    if lang == 'en': return k.tokenizer.phonemize(text, 'en-us')
    out = []
    for part in re.findall(r"[A-Za-z][A-Za-z0-9 '\-]*|[^A-Za-z]+", text):
        latin = re.match('[A-Za-z]', part); p = k.tokenizer.phonemize(part, 'en-us' if latin else 'hi').strip()
        if p: out.append(p)
    return re.sub(r'\s+([,.?!।])', r'\1', ' '.join(out)).replace('।', '.')
def trim(a):
    loud = np.where(np.abs(a) > 0.01)[0]
    return a if not len(loud) else a[max(0, loud[0] - 600):loud[-1] + 1800]
def speak(k, text, lang, cache=None):
    voice, speed = VOICE[lang]; parts = []; keep = cache and f"{cache}/{hashlib.sha1(json.dumps([text, voice, speed]).encode()).hexdigest()[:16]}.npy"
    if keep and os.path.exists(keep): return np.load(keep).astype(np.float32) / 32767  # said before, so no need to say it again
    for s in re.findall(r'[^.?!।]+[.?!।]*', text):  # one sentence at a time keeps the voice steady
        if s.strip(): a, _ = k.create(phonemes(k, s, lang), voice=voice, speed=speed, is_phonemes=True); parts += [trim(a), np.zeros(int(RATE * .22), np.float32)]
    a = np.concatenate(parts)
    if keep: np.save(keep, (np.clip(a, -1, 1) * 32767).astype(np.int16))
    return a
def mp3(a):
    e = lameenc.Encoder(); e.set_bit_rate(32); e.set_in_sample_rate(RATE); e.set_channels(1); e.set_quality(2)
    a = a / max(.01, np.abs(a).max()) * .92; return bytes(e.encode((a * 32767).astype(np.int16).tobytes()) + e.flush())

def main():
    model, src, out, only = sys.argv[1], sys.argv[2], sys.argv[3], set(sys.argv[4:]); o = onnxruntime.SessionOptions(); o.intra_op_num_threads = int(os.environ.get('THREADS', '0')); back = os.environ.get('BACKWARDS')
    k = Kokoro.from_session(onnxruntime.InferenceSession(f'{model}/kokoro.onnx', o, providers=['CPUExecutionProvider']), f'{model}/voices.bin'); os.makedirs(f'{out}/cache', exist_ok=True)
    for path in sorted(glob.glob(f'{src}/*.json'), reverse=bool(back)):
        for lesson in json.load(open(path, encoding='utf8'))[::-1 if back else 1]:
            if only and lesson['id'] not in only: continue
            for lang in ('en', 'ur'):
                texts = [[p.strip() for p in s[lang].split('|')] for s in lesson['scenes']]
                mark = hashlib.sha1(json.dumps([texts, VOICE[lang], 1], ensure_ascii=False).encode()).hexdigest()[:10]; base = f"{out}/{lesson['id']}.{lang}"
                if os.path.exists(base + '.json') and json.load(open(base + '.json', encoding='utf8')).get('mark') == mark: continue
                t, audio, scenes = 0.6, [np.zeros(int(RATE * .6), np.float32)], []
                for steps in texts:
                    starts = []
                    for s in steps: starts.append(round(t, 2)); a = speak(k, s, lang, f'{out}/cache'); audio.append(a); t += len(a) / RATE
                    scenes.append(starts); audio.append(np.zeros(int(RATE * .55), np.float32)); t += .55
                open(base + '.mp3', 'wb').write(mp3(np.concatenate(audio))); json.dump({'mark': mark, 'length': round(t, 2), 'scenes': scenes}, open(base + '.json', 'w'))
                print(lesson['id'], lang, round(t), 's', flush=True)
if __name__ == '__main__': main()
