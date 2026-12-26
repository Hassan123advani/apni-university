"""Joins the scripts with the timing of the voices and writes what the website reads. Usage: python build.py <scripts folder> <voices folder> <frontend folder>"""
import sys, json, glob, os, shutil
from voice import recorded
src, voices, web = sys.argv[1:4]; out = f'{web}/public/lessons'; os.makedirs(out, exist_ok=True); done, titles = {}, {}
KINDS = {'row': 'cells', 'graph': 'nodes', 'stack': '', 'code': 'code', 'cards': 'items', 'bars': 'values', 'plot': 'fx', 'grid': 'rows', 'time': 'items', 'big': 'big', 'pic': ''}
for path in sorted(glob.glob(f'{src}/*.json')):
    for l in json.load(open(path, encoding='utf8')):
        l['pic'] = f"/img/topics/{l['id']}.webp"; titles[l['id']] = l['scenes'][0]['h']
        for i, s in enumerate(l['scenes']):
            where = f"{l['id']} scene {i + 1}"; assert s['k'] in KINDS, where + ' kind'; assert not KINDS[s['k']] or KINDS[s['k']] in s, where + ' data'
            n = len(s['en'].split('|')); assert n == len(s['ur'].split('|')), f"{where}: English has {n} steps, Urdu {len(s['ur'].split('|'))}"; assert len(s.get('steps', [])) <= n, where + ' has more picture steps than spoken steps'
            if s['k'] == 'graph':
                ids = set(s['nodes']); edges = {e.split(':')[0] for e in s.get('edges', [])}
                for e in edges: assert all(x in ids for x in e.replace('~', '>').split('>')), f'{where}: edge {e}'
                for st in s.get('steps', []):
                    for key in ('on', 'flow', 'show'):
                        v = st.get(key, []); v = v if isinstance(v, list) else [v]
                        for x in v: assert x in ids or x.lstrip('-') in edges, f'{where}: {key} {x}'
        base = f"{voices}/{l['id']}"
        if not all(recorded(l, x, voices) for x in ('en', 'ur')): print('no voice yet, or an old one:', l['id']); continue
        t = {x: json.load(open(f'{base}.{x}.json')) for x in ('en', 'ur')}
        l['timing'] = {x: {'length': t[x]['length'], 'scenes': t[x]['scenes']} for x in t}; json.dump(l, open(f"{out}/{l['id']}.json", 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':'))
        for x in t: shutil.copyfile(f'{base}.{x}.mp3', f"{out}/{l['id']}.{x}.mp3")
        done[l['id']] = [l['scenes'][0]['h'], round(t['ur']['length'])]
for f in glob.glob(f'{out}/*'):
    if os.path.basename(f).removesuffix('.json').removesuffix('.mp3').removesuffix('.en').removesuffix('.ur') not in done: os.remove(f)
json.dump(titles, open(f'{web}/src/data/topics.json', 'w', encoding='utf8', newline='\n'), indent=0, ensure_ascii=False)
json.dump(done, open(f'{web}/src/data/lessons.json', 'w', encoding='utf8', newline='\n'), indent=0, ensure_ascii=False); print(len(done), 'lessons ready')
