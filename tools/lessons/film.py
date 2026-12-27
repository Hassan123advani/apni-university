"""Makes real video files (MP4, Full HD) from the 3D lessons, for YouTube and WhatsApp.
A hidden Chrome draws every lesson picture by picture, and ffmpeg packs the pictures with the voice, so a slow computer makes the same smooth film, only later.
Usage: python film.py <scripts folder> <voices folder> <frontend folder> <output folder> [topic, topic.en or topic.ur ...]
Needs Chrome and `pip install playwright imageio-ffmpeg`. Settings: SITE=http://localhost:3200 (a website that is already running and has the film page), WORKERS=2 (films at a time), PRESET and CRF (how hard ffmpeg works, and how good the picture is).
Only new or changed lessons are made again, so it can be stopped and started at any time. The folder `YouTube ke liye` gets a thumbnail and a text for every film."""
import sys, os, re, json, time, glob, hashlib, shutil, subprocess, threading, urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import numpy as np, imageio_ffmpeg
from playwright.sync_api import sync_playwright
from voice import RATE, keep_file, lessons, mark_of, recorded, sentences, speak, steps_of, together

LOOK = 1  # raise this number when the films should look different, and all of them are made again
BEFORE, AFTER, FPS = 2.2, 5, 30  # seconds of the first and the last card, pictures in a second
NAMES, FFMPEG = {'ur': 'Urdu', 'en': 'English'}, imageio_ffmpeg.get_ffmpeg_exe()
SHORT = {'Computer Organization and Assembly Language': 'Computer Organization'}  # YouTube takes 100 letters for a title
CHROME = ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--disable-background-timer-throttling', '--disable-renderer-backgrounding']
say = lambda *x: print(time.strftime('%H:%M:%S'), *x, flush=True)

def plan(src, web, out):
    """Every film in the order of the semesters, with its folder and name."""
    all_ = {l['id']: l for l in lessons(src)}; topics = json.load(open(f'{web}/src/data/topics.json', encoding='utf8')); safe = lambda s: re.sub(r'[<>"|?*\\]', '', s.replace(': ', ' - ').replace('/', '-').replace(':', ' '))
    for lang, name in NAMES.items():
        for s in json.load(open(f'{web}/src/data/catalog.json', encoding='utf8')):
            ids = [i for i in topics if i.split('.')[0] == s['id']]; folder = f"{out}/{name}/{'Semester ' + str(s['semester']) if s['semester'] < 9 else 'Skills'} - {s['name']}"
            for n, i in enumerate(ids, 1):
                yield {'id': i, 'lang': lang, 'lesson': all_[i], 'title': topics[i], 'subject': s['name'], 'place': f'Lesson {n} of {len(ids)}', 'path': f"{folder}/{safe(SHORT.get(s['name'], s['name']))} {n:02d} - {safe(topics[i])} ({name}).mp4"}

def starts(a, text):
    """When each sentence of a step begins: voice.py puts .22 seconds of nothing after every sentence."""
    n = len(sentences(text)); edges = np.flatnonzero(np.diff(np.concatenate([[0], (a == 0).astype(np.int8), [0]]))).reshape(-1, 2); ends = [int(e) for b, e in edges if e - b >= int(RATE * .22)]
    if len(ends) != n: size = np.cumsum([0] + [len(s) for s in sentences(text)]); ends = list(size[1:] / size[-1] * len(a))  # a very long sentence was read in two halves
    return [x / RATE for x in [0, *ends[:-1]]]
def sound(job, cache):
    """The voice as it was recorded, not the small mp3 of the website, and the moment when every sentence starts."""
    a, scenes, length = together(None, job['lesson'], job['lang'], cache); still = lambda s: np.zeros(int(RATE * s), np.float32)
    said = [[[round(t + x, 2) for x in starts(speak(None, s, job['lang'], cache), s)] for t, s in zip(row, steps)] for row, steps in zip(scenes, steps_of(job['lesson'], job['lang']))]
    return np.concatenate([still(BEFORE), a, still(AFTER)]), said, length

PIPES = {}
class Door(BaseHTTPRequestHandler):
    """Takes the pictures from Chrome and gives them to ffmpeg."""
    protocol_version = 'HTTP/1.1'
    def do_POST(self):
        data = memoryview(bytearray(int(self.headers['Content-Length']))); have = 0; ok = 200
        while have < len(data): have += self.rfile.readinto(data[have:])
        try: PIPES[self.path[1:]].stdin.write(data)
        except Exception: ok = 500
        self.send_response(ok); self.send_header('Access-Control-Allow-Origin', '*'); self.send_header('Content-Length', '0'); self.end_headers()
    def log_message(self, *_): pass

def make(browser, site, door, job, cache):
    key = f"{job['id']}.{job['lang']}"; begin = time.time(); a, said, length = sound(job, cache); os.makedirs(os.path.dirname(job['path']), exist_ok=True); part = f"{cache}/../film-{key}"
    a.astype('<f4').tofile(part + '.f32'); log = open(part + '.log', 'wb')
    p = PIPES[key] = subprocess.Popen([FFMPEG, '-hide_banner', '-loglevel', 'error', '-y', '-f', 'h264', '-framerate', str(FPS), '-i', 'pipe:0', '-f', 'f32le', '-ar', str(RATE), '-ac', '1', '-i', part + '.f32', '-map', '0:v', '-map', '1:a',
        '-c:v', 'libx264', '-preset', os.environ.get('PRESET', 'veryfast'), '-crf', os.environ.get('CRF', '20'), '-tune', 'animation', '-aq-mode', '3', '-profile:v', 'high', '-pix_fmt', 'yuv420p', '-g', str(FPS * 4), '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv',
        '-c:a', 'aac', '-b:a', '128k', '-ar', '48000', '-ac', '2', '-metadata', 'title=' + job['title'], '-metadata', 'artist=Apni University', '-metadata', 'album=' + job['subject'], '-metadata:s:a:0', 'language=' + {'ur': 'urd', 'en': 'eng'}[job['lang']], '-movflags', '+faststart', part + '.mp4'], stdin=subprocess.PIPE, stderr=log)
    page = browser.new_page(viewport={'width': 1920, 'height': 1080}, device_scale_factor=1)
    try:
        page.goto(f'{site}/qa/film'); page.wait_for_function('() => window.film', timeout=60000)
        info = page.evaluate('job => window.film(job)', {**{k: job[k] for k in ('id', 'lang', 'title', 'subject', 'place')}, 'to': f'{door}/{key}', 'before': BEFORE, 'after': AFTER, 'said': said}); p.stdin.close()
        if p.wait(): raise RuntimeError('ffmpeg: ' + open(part + '.log', encoding='utf8', errors='replace').read()[-600:])
        frames, seconds = look(part + '.mp4'); want = int((BEFORE + length + AFTER) * FPS + .5)  # as the page counts them: round() takes 5458.5 down
        if frames != want or abs(seconds - want / FPS) > .2 or info['late']: raise RuntimeError(f'{frames} pictures instead of {want}, {seconds} seconds, {info["late"]} times late')
        os.replace(part + '.mp4', job['path']); say(f"{key}: {seconds:.0f} s of film in {time.time() - begin:.0f} s, {os.path.getsize(job['path']) / 1e6:.1f} MB")
    finally:
        page.close(); log.close(); p.poll() is None and p.kill(); p.wait(); PIPES.pop(key); [os.remove(f) for f in glob.glob(glob.escape(part) + '.*')]
def look(path):
    """How many pictures and seconds are in a film."""
    r = subprocess.run([FFMPEG, '-hide_banner', '-i', path, '-map', '0:v', '-c', 'copy', '-f', 'null', '-'], capture_output=True, text=True, encoding='utf8', errors='replace').stderr
    h, m, s = re.search(r'Duration: (\d+):(\d+):([\d.]+)', r).groups(); return int(re.findall(r'frame=\s*(\d+)', r)[-1]), int(h) * 3600 + int(m) * 60 + float(s)

HELP = {  # what stands under a film on YouTube
    'ur': ('{title} | {subject} {n} | BSCS Urdu', 'Aasaan Urdu aur 3D animation mein seekhein: {title}.\n{subject}, lesson {n} of {of}.', 'Is topic ke notes, quiz aur important questions, bilkul muft:', 'Is video mein:'),
    'en': ('{title} | {subject} {n} | BSCS English', 'Learn it in simple English with 3D animation: {title}.\n{subject}, lesson {n} of {of}.', 'Free notes, quiz and important questions for this topic:', 'In this video:')}
def papers(job, out, voices):
    """For YouTube: the first card as a picture (thumbnail), and the title, the description and the chapters as a text to copy."""
    base = job['path'].replace(out, f'{out}/YouTube ke liye', 1)[:-4]; os.makedirs(os.path.dirname(base), exist_ok=True); n, of = re.findall(r'\d+', job['place']); t = json.load(open(f"{voices}/{job['id']}.{job['lang']}.json"))
    begin = [0] + [int(BEFORE + s[0]) for s in t['scenes'][1:]]; end = int(BEFORE + t['length'] + AFTER); chapters = []
    for i, s in enumerate(job['lesson']['scenes']):
        if not chapters or (begin[i] - chapters[-1][0] >= 10 and end - begin[i] >= 10): chapters.append((begin[i], s['h']))  # YouTube wants ten seconds or more
    title, about, link, inside = [x.format(title=job['title'], subject=SHORT.get(job['subject'], job['subject']), n=n, of=of) for x in HELP[job['lang']]]; tag = re.sub(r'\W', '', job['subject'].title())
    text = '\n'.join([title, '', about, '', link, f"https://apni-university.vercel.app/topics/{job['id']}", '', inside, *(f'{a // 60}:{a % 60:02d} {h}' for a, h in chapters), '', f"#BSCS #{tag} #{NAMES[job['lang']]}"]).replace('->', 'to').replace('<', '').replace('>', '')  # YouTube does not take < and >
    keep_file(base + '.txt', lambda f: open(f, 'w', encoding='utf8').write(text))
    if not os.path.exists(base + '.jpg') or os.path.getmtime(base + '.jpg') < os.path.getmtime(job['path']): subprocess.run([FFMPEG, '-hide_banner', '-loglevel', 'error', '-y', '-i', job['path'], '-frames:v', '1', '-vf', 'scale=1280:720:flags=lanczos', '-q:v', '3', base + '.jpg'], check=True)

CLEARER = {  # small things that a large picture shows: the knot behind a formula is darker, and a steep tangent stays below the heading
    '<meshStandardMaterial color={INK} emissive={INK} emissiveIntensity={.35} /></mesh></group><Label key={big}': '<meshStandardMaterial color="#1e3190" emissive="#1e3190" emissiveIntensity={.12} /></mesh></group><Label key={big}',
    'k = (x1 - x0) * .2, f = fns[0](tan)': 'k = Math.min((x1 - x0) * .2, (y1 - y0) * .26 / Math.max(.001, Math.abs(m))), f = fns[0](tan)',
    # the notes beside a stack begin after its side wall, and a stack that lost its last block is a bare plate, not an empty room
    'position={[side ? -(side + .3) / 2 : 0, 0, 0]}>{items.map(': 'position={[side ? -(side + .75) / 2 : 0, 0, 0]}>{!items.length && <><mesh geometry={box(w, .12, 1.7, .05)} position={[0, -2.25, 0]}><meshStandardMaterial color="#2a4aa6" roughness={.5} /></mesh><Label key="empty" text="empty" at={[0, -1.05, .8]} size={.42} color="#c9d4fb" /></>}{items.map(',
    'text={sub} at={[w / 2 + .3, -2.25': 'text={sub} at={[w / 2 + .75, -2.25',
    # the label of a slanting arrow stays away from the block above it, and the lamp is not mirrored behind the letters of a lit block
    'return { off: [n.x * k, n.y * k], curve': 'const low = bend || Math.abs(n.x) < .35 ? n.y * k : n.y * k * (1 - .55 * Math.min(1, (Math.abs(n.x) - .35) / .35)); return { off: [Math.abs(n.x) < .35 ? n.x * k : (k - n.y * low) / n.x, low], curve',
    'ref={m} color={color} roughness={.34}': 'ref={m} color={color} roughness={lit ? .62 : .34}'}
def page_in(web):
    """Puts the film page into the website of this computer. The folder qa is never published."""
    here = os.path.dirname(os.path.abspath(__file__)); to = f'{web}/src/app/qa/film'; os.makedirs(to, exist_ok=True); shutil.copyfile(f'{here}/film/page.tsx', f'{to}/page.tsx')
    stage = open(f'{web}/src/components/lesson/Stage.tsx', encoding='utf8').read().replace('from "./types"', 'from "@/components/lesson/types"')
    for a, b in CLEARER.items():
        if a not in stage: say('this correction does not fit any more:', a)
        stage = stage.replace(a, b)
    open(f'{to}/Stage.tsx', 'w', encoding='utf8', newline='\n').write(stage + '\nexport { Clock, Fit, KINDS, Room };\n')
def website(web, port=3200):
    page_in(web); say('building the website'); subprocess.run('npx next build', cwd=web, shell=True, check=True, stdout=subprocess.DEVNULL)
    p = subprocess.Popen(['node', 'node_modules/next/dist/bin/next', 'start', '-p', str(port)], cwd=web, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); return p, f'http://localhost:{port}'

def main():
    src, voices, web, out = sys.argv[1:5]; only = set(sys.argv[5:]); book = f'{voices}/films.json'; made = json.load(open(book)) if os.path.exists(book) else {}; lock = threading.Lock(); failed = []
    mark = lambda j: hashlib.sha1(json.dumps([LOOK, mark_of(j['lesson'], j['lang']), j['lesson'], j['title'], j['subject'], j['place']], ensure_ascii=False, sort_keys=True).encode()).hexdigest()[:12]
    todo = [j for j in plan(src, web, out) if recorded(j['lesson'], j['lang'], voices) and (not only or {j['id'], f"{j['id']}.{j['lang']}"} & only) and not (os.path.exists(j['path']) and made.get(f"{j['id']}.{j['lang']}") == mark(j))]
    if not todo: return print('every film is ready')
    say(len(todo), 'films to make'); own, site = (None, os.environ['SITE']) if os.environ.get('SITE') else website(web); server = ThreadingHTTPServer(('127.0.0.1', 0), Door); threading.Thread(target=server.serve_forever, daemon=True).start(); door = f'http://127.0.0.1:{server.server_port}'
    def worker():
        with sync_playwright() as p:
            browser = p.chromium.launch(channel='chrome', headless=True, args=CHROME)
            while True:
                with lock:
                    if not todo or os.path.exists(f'{voices}/stop-films'): break
                    job = todo.pop(0); key = f"{job['id']}.{job['lang']}"
                for again in range(3):
                    try: make(browser, site, door, job, f'{voices}/cache')
                    except Exception as e:
                        say(key, 'did not work:', str(e)[:700])
                        if not browser.is_connected(): browser = p.chromium.launch(channel='chrome', headless=True, args=CHROME)
                        if again == 2: failed.append(key)
                        continue
                    papers(job, out, voices)
                    with lock: made[key] = mark(job); keep_file(book, lambda f: open(f, 'w').write(json.dumps(made, indent=0)))
                    break
            browser.close()
    try:
        for _ in range(100):
            try: urllib.request.urlopen(site + '/qa/film', timeout=20); break
            except OSError: time.sleep(1)
        crew = [threading.Thread(target=worker) for _ in range(int(os.environ.get('WORKERS', '1')))]; [t.start() for t in crew]; [t.join() for t in crew]
    finally:
        if own: own.kill()
    say('ready;', 'not made: ' + ', '.join(failed) if failed else 'nothing went wrong')
if __name__ == '__main__': main()
