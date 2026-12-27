"""Turns lesson scripts into speech with the open Kokoro voice model (Apache 2.0), on this computer and for free.
Urdu narration is written in Devanagari, because that spelling has the vowels; English terms inside it stay in English letters.
Every step of a scene is spoken on its own, so the animation knows exactly when each step starts.
Usage: python voice.py <folder of the model> <lessons folder> <output folder> [topic ...]
Settings: THREADS=5, BACKWARDS=1 (start from the last lesson, for a second worker). On an Intel laptop use fast.py, it is about three times faster."""
import sys, re, json, os, hashlib, glob
import numpy as np, lameenc, onnxruntime
from kokoro_onnx import Kokoro
from phonemizer.backend import EspeakBackend

RATE = 24000
VOICE = {'en': ('af_heart', 1.0), 'ur': ('hf_alpha', 1.1)}
WAY = {'en': [], 'ur': [2]}  # raise the number when the way of reading changes, and everything in that language is spoken again
SAY = {'C++': 'C plus plus', '==': 'double equals', '!=': 'not equal', '<=': 'less than or equal', '>=': 'greater than or equal', '&&': 'and', '||': 'or', '%': ' percent', '=': ' equals ', '+': ' plus ', '*': ' times ', '<': ' less than ', '>': ' greater than '}

LIKE = {'MAC': 'mack', 'CAP': 'cap', 'SYN': 'sin', 'enum': 'ee num', 'cin': 'see in', 'FIFO': 'fye foe', 'LIFO': 'lye foe', 'BIOS': 'bye oss', 'Kleene': 'klay nee', 'OSI': 'O S I', **{w: w.lower() for w in 'RAM ROM LAN MAN WAN MIN MAX NAT PIN'.split()}}  # words the voice reads wrongly (inside a sentence it spells short words in capitals), and how they sound
SOUND = {  # and those that no spelling helps, in the alphabet of sounds: poisson, eigen-, distributed, passkey, demultiplexer, dequeue, memoization, modulo, conjugate, uses, preorder, cout, viva, Salam, Sara, Ayesha, Omar, Bilal, Asif
    'pˈɔɪsən': 'pwɑːsˈoʊn', 'ˈaɪdʒənv': 'ˈaɪɡənv', 'dˈɪstɹɪbjˌuːɾᵻd': 'dɪstɹˈɪbjuːɾᵻd', 'pˈæski': 'pˈæskˌiː', 'dˈɛməltˌɪplɛksɚ': 'dˌiːmˈʌltɪplˌɛksɚ', 'dˈɛkjuː': 'dˌiːkjˈuː', 'mˌɛmɔɪzˈeɪʃən': 'mˌɛmoʊɪzˈeɪʃən',
    'mədʒˈuːloʊ': 'mˈɑːdʒəlˌoʊ', 'kˈɑːndʒuːɡˌeɪt': 'kˈɑːndʒəɡət', 'jˈuːsᵻz': 'jˈuːzᵻz', 'pɹɪˈɔːɹdɚ': 'pɹˈiːˌɔːɹdɚ', 'kˈaʊt ': 'sˈiːˌaʊt ', 'vˈiːvə': 'vˈaɪvə', 'sˈælæm': 'səlˈɑːm', 'sˈɛɹə': 'sˈɑːɹə', 'aɪˈɛʃə': 'ˈɑːiːʃə', 'ˈoʊmɑːɹ': 'ˈʊmɚ', 'bˈɪləl': 'bɪlˈɑːl', 'ɐsˈɪf': 'ˈɑːsɪf'}
def corrected(sounds):
    for k, v in SOUND.items(): sounds = sounds.replace(k, v)
    return sounds
def letter_a(text, lang):
    """The voice takes the letter A for the small word "a", so the letter is written the way it sounds. In Urdu it is always the letter."""
    if lang == 'ur': return re.sub(r"(?<![A-Za-z'])(?<!\bis )(?<!\bAs )[aA](?![A-Za-z])", 'eigh', text)
    text = re.sub(r"(?<![.?!] )(?<!^)\bA\b", 'eigh', text)
    text = re.sub(r"\bA\b(?= (?:or|and|has|on the side|times|star|costs|does|changes|writes|unlocks|[A-Z])\b)(?! D (?:F|B M S)\b)", 'eigh', text)
    return re.sub(r"\ba\b(?='s\b|\s*[,.;?!]|\s*$|\s+[a-z]\b|\s+(?:and|or)(?:\s+then)?\s+[a-z]\b|\s+plus\s+[a-z]\b|\s+comes\b|\s+points\b|\s+zero is\b|\s+is (?:how|two|blue))", 'eigh', text)
def by_ear(text, lang):
    """Words that are written the same and said in two ways: to use and the use, to live and a live show, to close and close by."""
    if lang == 'ur': return re.sub(r'\bclose\b', 'cloze', re.sub(r'\b[Uu]se\b(?! case)', 'yooz', text))
    text = re.sub(r'(?<!\bin )(?<!\bof )(?<!\ba )\b[Uu]se\b(?! case)', 'yooz', text); text = re.sub(r'\b[Cc]lose\b(?= the\b| your\b|[,.])', 'cloze', text)
    return re.sub(r'(?<!our )(?<!their )\blives\b', 'livz', re.sub(r'\blive\b(?= (?:there|those|on|in|inside)\b)|(?<=page )live\b', 'liv', text))
def keep_file(path, write):
    """Writes next to the file first, so that a power cut never leaves half a file."""
    write(path + '.part'); os.replace(path + '.part', path)

def clean(text):
    for k, v in SAY.items(): text = text.replace(k, v)
    text = re.sub(r'\b(' + '|'.join(LIKE) + r')\b', lambda m: LIKE[m.group()], text)
    return re.sub(r'\s+', ' ', text.replace('।', '.')).strip()  # the Hindi full stop would be read out by its name, "poorn viram"
READERS = {}
def sounds_of(k, text, lang):
    """Letters to sounds. One reader for each language is kept, because phonemizer leaves a copy of its library in the temp folder for every new one."""
    if lang not in READERS: READERS[lang] = EspeakBackend(lang, preserve_punctuation=True, with_stress=True)
    return ''.join(c for c in READERS[lang].phonemize([text.strip()])[0] if c in k.tokenizer.vocab).strip()
def phonemes(k, text, lang):
    text = by_ear(letter_a(clean(text), lang), lang)
    if lang == 'en': return corrected(sounds_of(k, text, 'en-us'))
    out = []
    for part in re.findall(r"[A-Za-z][A-Za-z0-9 '\-]*|[^A-Za-z]+", text):
        if not re.search(r'\w', part): out.append(part.strip()); continue  # only a comma or a full stop
        latin = re.match('[A-Za-z]', part); p = sounds_of(k, part, 'en-us' if latin else 'hi')
        if p: out.append(p)
    return corrected(re.sub(r'\s+([,.?!])', r'\1', ' '.join(out)))
def trim(a):
    loud = np.where(np.abs(a) > 0.01)[0]
    return a if not len(loud) else a[max(0, loud[0] - 600):loud[-1] + 1800]
def sentences(text): return [s for s in re.findall(r'[^.?!।]+[.?!।]*', text) if s.strip()]  # one sentence at a time keeps the voice steady
def cached(cache, text, lang): return f"{cache}/{hashlib.sha1(json.dumps([text, *VOICE[lang], *WAY[lang]]).encode()).hexdigest()[:16]}.npy"
def join(sounds): return np.concatenate([x for a in sounds for x in (trim(a), np.zeros(int(RATE * .22), np.float32))])
def store(path, a):
    def write(part):
        with open(part, 'wb') as f: np.save(f, (a / max(1, np.abs(a).max()) * 32767).astype(np.int16))  # the Urdu voice is loud: make it smaller, never cut it
    keep_file(path, write)
def speak(k, text, lang, cache):
    path = cached(cache, text, lang); voice, speed = VOICE[lang]
    if os.path.exists(path): return np.load(path).astype(np.float32) / 32767  # said before, so no need to say it again
    a = join([k.create(phonemes(k, s, lang), voice=voice, speed=speed, is_phonemes=True)[0] for s in sentences(text)]); store(path, a); return a
def level(a, loud=.178):
    """Every step is equally loud, in both languages (-15 dB while somebody speaks), which a small phone can still play clearly."""
    w = RATE // 50; e = np.sqrt(np.mean(a[:len(a) // w * w].reshape(-1, w) ** 2, axis=1)); v = e[e > .1 * e.max()]; return a * (loud / np.sqrt(np.mean(v ** 2)))
def soften(a, top=.89):
    """Holds back the few peaks that are too high. The volume goes down and up within some milliseconds, so nothing is cut."""
    w = 48; n = -(-len(a) // w); need = np.minimum(1, top / np.maximum(np.abs(np.pad(a, (0, n * w - len(a)))).reshape(n, w).max(axis=1), .01))
    look = lambda x, r: np.lib.stride_tricks.sliding_window_view(np.pad(x, r, constant_values=1), 2 * r + 1); gain = look(look(need, 5).min(axis=1), 4).mean(axis=1)
    return a * np.interp(np.arange(len(a)), np.arange(n) * w + w / 2, gain)
def mp3(a):
    e = lameenc.Encoder(); e.set_bit_rate(32); e.set_in_sample_rate(RATE); e.set_channels(1); e.set_quality(2)
    return bytes(e.encode((a * 32767).astype(np.int16).tobytes()) + e.flush())

def steps_of(lesson, lang): return [[p.strip() for p in s[lang].split('|')] for s in lesson['scenes']]
def mark_of(lesson, lang): return hashlib.sha1(json.dumps([steps_of(lesson, lang), VOICE[lang], 3, *WAY[lang]], ensure_ascii=False).encode()).hexdigest()[:10]
def recorded(lesson, lang, out):
    path = f"{out}/{lesson['id']}.{lang}.json"; return os.path.exists(path) and json.load(open(path, encoding='utf8')).get('mark') == mark_of(lesson, lang)
def together(k, lesson, lang, cache):
    """Puts one lesson together and remembers when each step starts."""
    t, audio, scenes = 0.6, [np.zeros(int(RATE * .6), np.float32)], []
    for steps in steps_of(lesson, lang):
        starts = []
        for s in steps: starts.append(round(t, 2)); a = level(speak(k, s, lang, cache)); audio.append(a); t += len(a) / RATE
        scenes.append(starts); audio.append(np.zeros(int(RATE * .55), np.float32)); t += .55
    return soften(np.concatenate(audio)), scenes, round(t, 2)
def record(k, lesson, lang, out):
    base = f"{out}/{lesson['id']}.{lang}"; a, scenes, length = together(k, lesson, lang, f'{out}/cache'); sound = mp3(a)
    keep_file(base + '.mp3', lambda p: open(p, 'wb').write(sound))
    keep_file(base + '.json', lambda p: open(p, 'w').write(json.dumps({'mark': mark_of(lesson, lang), 'length': length, 'scenes': scenes})))
    print(lesson['id'], lang, round(length), 's', flush=True)
def lessons(src, back=False): return [l for path in sorted(glob.glob(f'{src}/*.json'), reverse=back) for l in json.load(open(path, encoding='utf8'))[::-1 if back else 1]]

def main():
    model, src, out, only = sys.argv[1], sys.argv[2], sys.argv[3], set(sys.argv[4:]); o = onnxruntime.SessionOptions(); o.intra_op_num_threads = int(os.environ.get('THREADS', '0')); o.enable_cpu_mem_arena = False
    k = Kokoro.from_session(onnxruntime.InferenceSession(f'{model}/kokoro.onnx', o, providers=['CPUExecutionProvider']), f'{model}/voices.bin'); os.makedirs(f'{out}/cache', exist_ok=True)
    for lesson in lessons(src, bool(os.environ.get('BACKWARDS'))):
        for lang in ('en', 'ur'):
            if (not only or lesson['id'] in only) and not recorded(lesson, lang, out): record(k, lesson, lang, out)
if __name__ == '__main__': main()
