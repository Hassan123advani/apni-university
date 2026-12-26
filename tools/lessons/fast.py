"""The same voices as voice.py, about three times faster on an Intel laptop: the words are read on the processor,
and the sound is made on the graphics chip, 15 seconds at a time with many sentences side by side.
Usage: python fast.py <folder of the model> <lessons folder> <output folder>      (needs `pip install openvino`; OPENVINO=<folder> if it is installed elsewhere)
It stops by itself when it holds too much memory; run it again and it continues where it was."""
import sys, os, time, queue, threading, ctypes
sys.path.insert(0, os.environ.get('OPENVINO', '.'))
import numpy as np, openvino as ov
from openvino import opset13 as op
from kokoro_onnx import Kokoro
from voice import VOICE, RATE, phonemes, sentences, cached, join, store, steps_of, recorded, record, lessons

T, G = 600, '/decoder/decoder/generator/'  # 600 frames are 15 seconds
PITCH, ENERGY, SPEECH, TONE, LAST = '/encoder/Reshape', '/encoder/Reshape_1', '/encoder/MatMul_1', G + 'Concat_3', G + 'conv_post/Conv'  # where the model is cut
whole_numbers = lambda v: op.constant(np.array(v, np.int64))
def cut(whole, inputs, outputs, keep=()):
    """The part of the model between some inside points; inputs is {inside point: fixed shape}, keep names the real inputs it needs."""
    m = whole.clone(); n = {x.get_friendly_name(): x for x in m.get_ordered_ops()}; ps = [p for p in m.get_parameters() if p.get_friendly_name() in keep]; outs = [n[o].output(0) for o in outputs]
    for name, shape in inputs.items(): p = op.parameter(shape, np.float32, name=name); n[name].output(0).replace(p.output(0)); ps.append(p)
    b = ov.Model([op.result(o) for o in outs], ps); b.validate_nodes_and_infer_types(); return b
def flat(b):
    """The graphics chip only knows these steps in two dimensions, so they get a second one of size 1."""
    for o in b.get_ordered_ops():
        k = o.get_type_name()
        if k == 'Interpolate':  # every frame twice
            x = op.unsqueeze(o.input(0).get_source_output(), whole_numbers([3])); n = [d.get_length() for d in o.get_output_partial_shape(0)]
            o.output(0).replace(op.reshape(op.concat([x, x], 3), whole_numbers(n), False).output(0))
        if k in ('GroupConvolutionBackpropData', 'ConvolutionBackpropData'):
            a = o.get_attributes(); g = k[0] == 'G'; x = op.unsqueeze(o.input(0).get_source_output(), whole_numbers([2])); w = op.unsqueeze(o.input(1).get_source_output(), whole_numbers([3 if g else 2]))
            y = (op.group_convolution_backprop_data if g else op.convolution_backprop_data)(x, w, strides=[1, *a['strides']], pads_begin=[0, *a['pads_begin']], pads_end=[0, *a['pads_end']], dilations=[1, *a['dilations']], auto_pad=a['auto_pad'], output_padding=[0, *a['output_padding']])
            o.output(0).replace(op.squeeze(y, whole_numbers([2])).output(0))
    b.validate_nodes_and_infer_types(); return b

class Voice:
    def __init__(self, folder, threads):
        path = f'{folder}/kokoro.onnx'; core = ov.Core(); core.set_property({'CACHE_DIR': f'{folder}/ovcache'}); cpu = {'INFERENCE_NUM_THREADS': threads}; start = time.time(); whole = core.read_model(path)
        ready = lambda m, where='CPU', **more: core.compile_model(m, where, {**cpu, **more} if where == 'CPU' else {}).create_infer_request()
        self.words = ready(cut(whole, {}, [PITCH, ENERGY, SPEECH], ('tokens', 'style', 'speed')), CPU_RUNTIME_CACHE_CAPACITY=0)
        self.tone = ready(cut(whole, {PITCH: [1, 2 * T]}, [TONE])); self.tail = ready(cut(whole, {LAST: [1, 22, 120 * T + 1]}, ['audio']))
        b = flat(cut(whole, {PITCH: [1, 2 * T], ENERGY: [1, 2 * T], SPEECH: [1, 512, T], TONE: [1, 22, 120 * T + 1]}, [LAST], ('style',))); self.names = [p.get_friendly_name() for p in b.get_parameters()]; self.sound = ready(b, 'GPU')
        self.k = Kokoro.from_session(type('Session', (), {'_model_path': path, 'get_inputs': lambda s: []})(), f'{folder}/voices.bin'); self.spent = dict.fromkeys(('words', 'tone', 'sound', 'tail', 'waiting'), 0.0); print('ready in', round(time.time() - start), 's', flush=True)
    def ask(self, what, inputs):
        start = time.time(); r = getattr(self, what).infer(inputs); r = [np.array(r[i]) for i in range(len(r))]; self.spent[what] += time.time() - start; return r
    def read(self, text, lang):
        """Pitch, energy and speech of one sentence, with its style. A sentence longer than the window is read in two halves."""
        voice, speed = VOICE[lang]; tokens = self.k.tokenizer.tokenize(phonemes(self.k, text, lang)[:510]); style = np.asarray(self.k.get_voice_style(voice))[len(tokens)].reshape(1, 256).astype(np.float32)
        got = self.ask('words', [np.array([[0, *tokens, 0]], np.int64), style, np.array([speed], np.float32)]) + [style]
        if got[2].shape[2] <= T: return [got]
        w = text.split(' '); return self.read(' '.join(w[:len(w) // 2]), lang) + self.read(' '.join(w[len(w) // 2:]), lang)
    def say(self, parts):
        n = [p[2].shape[2] for p in parts]; rest = T - sum(n); row = lambda i, k: np.concatenate([p[i] for p in parts] + ([np.repeat(parts[-1][i][..., -1:], rest * k, -1)] if rest else []), -1)
        have = {'style': np.mean([p[3] for p in parts], 0), PITCH: row(0, 2), ENERGY: row(1, 2), SPEECH: row(2, 1)}; have[TONE] = self.ask('tone', [have[PITCH]])[0]
        a = self.ask('tail', self.ask('sound', [have[x] for x in self.names]))[0].ravel(); ends = np.cumsum(n) * 600
        if not np.isfinite(a).all(): raise ValueError('the graphics chip returned noise')
        return np.split(a, ends)[:len(n)]
def memory():
    """Gigabytes this program holds."""
    class C(ctypes.Structure): _fields_ = [('cb', ctypes.c_ulong), ('faults', ctypes.c_ulong)] + [(x, ctypes.c_size_t) for x in 'abcdefghi']
    c = C(); c.cb = ctypes.sizeof(c); ctypes.windll.psapi.GetProcessMemoryInfo(ctypes.c_void_p(-1), ctypes.byref(c), c.cb); return c.g / 2 ** 30

def main():
    model, src, out = sys.argv[1:4]; cache = f'{out}/cache'; os.makedirs(cache, exist_ok=True)
    todo = [(l, lang) for l in lessons(src) for lang in ('en', 'ur') if not recorded(l, lang, out)]
    if not todo: return print('everything is recorded')
    v = Voice(model, int(os.environ.get('THREADS', '5'))); line = queue.Queue(60); stop = threading.Event(); limit = float(os.environ.get('MEMORY', '4'))
    def reader():
        asked = set()
        try:
            for l, lang in todo:
                for text in dict.fromkeys(t for s in steps_of(l, lang) for t in s):
                    if stop.is_set(): return line.put(None)
                    if (text, lang) in asked or os.path.exists(cached(cache, text, lang)): continue
                    asked.add((text, lang))
                    line.put(('step', text, lang, [p for s in sentences(text) for p in v.read(s, lang)]))
                line.put(('lesson', l, lang))
            line.put(None)
        except BaseException as e: line.put(e)
    threading.Thread(target=reader, daemon=True).start(); wait, sounds, order, made, start = [], {}, [], 0, time.time()
    def flush():
        """Fills one window with waiting sentences, the oldest first, and finishes what became complete."""
        nonlocal wait, made
        row, rest, room = [], [], T
        for w in wait:
            n = w[2][2].shape[2]
            if n <= room: row.append(w); room -= n
            else: rest.append(w)
        for (key, i, _), a in zip(row, v.say([p for *_, p in row])): sounds[key][i] = a; made += len(a) / RATE
        wait = rest; settle()
    def settle():
        while order:
            kind, *x = order[0]
            if kind == 'step':
                text, lang = x
                if any(a is None for a in sounds[text, lang]): return
                store(cached(cache, text, lang), join(sounds.pop((text, lang))))
            else: record(None, *x, out); print(f'   {made / (time.time() - start):.1f} times real time, {memory():.1f} GB, seconds: ' + ', '.join(f'{k} {x:.0f}' for k, x in v.spent.items()), flush=True)
            order.pop(0)
    while True:
        begin = time.time(); got = line.get(); v.spent['waiting'] += time.time() - begin
        if isinstance(got, BaseException): raise got
        if got is None: break
        if got[0] == 'step':
            _, text, lang, parts = got; sounds[text, lang] = [None] * len(parts); order.append(('step', text, lang)); wait += [((text, lang), i, p) for i, p in enumerate(parts)]
            while sum(p[2].shape[2] for *_, p in wait) > 2 * T: flush()
        else: order.append(got); settle()
        if memory() > limit and not stop.is_set(): stop.set(); print('pausing to free the memory', flush=True)
    while wait: flush()
    settle(); print('done for now', flush=True)
if __name__ == '__main__': main()
