"""Joins the scripts with the timing of the voices and writes what the website reads. Usage: python build.py <scripts folder> <voices folder> <frontend folder>"""
import sys, json, glob, os, shutil
src, voices, web = sys.argv[1:4]; out = f'{web}/public/lessons'; os.makedirs(out, exist_ok=True); done = {}
KINDS = {'row': 'cells', 'graph': 'nodes', 'stack': '', 'code': 'code', 'cards': 'items', 'bars': 'values', 'plot': 'fx', 'grid': 'rows', 'time': 'items', 'big': 'big', 'pic': ''}
for path in sorted(glob.glob(f'{src}/*.json')):
    for l in json.load(open(path, encoding='utf8')):
        l['pic'] = f"/img/topics/{l['id']}.webp"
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
        if not all(os.path.exists(f'{base}.{x}.{e}') for x in ('en', 'ur') for e in ('json', 'mp3')): print('no voice yet:', l['id']); continue
        t = {x: json.load(open(f'{base}.{x}.json')) for x in ('en', 'ur')}
        if not all([len(a) for a in t[x]['scenes']] == [len(s[x].split('|')) for s in l['scenes']] for x in t): print('voice is older than the script:', l['id']); continue
        l['timing'] = {x: {'length': t[x]['length'], 'scenes': t[x]['scenes']} for x in t}; json.dump(l, open(f"{out}/{l['id']}.json", 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':'))
        for x in t: shutil.copyfile(f'{base}.{x}.mp3', f"{out}/{l['id']}.{x}.mp3")
        done[l['id']] = [l['scenes'][0]['h'], round(t['ur']['length'])]
json.dump(done, open(f'{web}/src/data/lessons.json', 'w', encoding='utf8', newline='\n'), indent=0, ensure_ascii=False); print(len(done), 'lessons ready')
