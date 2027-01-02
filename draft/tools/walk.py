"""Generate local metre polygons. --widths JSON maps edge IDs to half widths before margin."""
import argparse
import json
import math
import subprocess
import sys
from collections import defaultdict
from itertools import combinations
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
DRAFT = ROOT / 'draft'


def current_map(args):
    # Same event/closure rules as the browser, including unconfirmed move dates.
    script = """
    const Moves = require('./js/moves.js');
    const raw = JSON.parse(require('fs').readFileSync(0, 'utf8'));
    const live = Moves.apply(raw, process.argv[1] || Moves.today(), process.argv[2] === 'preview');
    process.stdout.write(JSON.stringify({nodes:live.nodes,edges:live.edges}));
    """
    return json.loads(subprocess.check_output(
        ['node', '-e', script, args.day, 'preview' if args.preview else 'live'],
        cwd=ROOT, input=args.map.read_bytes()))


def capsule(a, b, radius):
    # Circumscribed end caps keep the full tolerance even at a turn.
    angle = math.atan2(b[1]-a[1], b[0]-a[0])
    ring = []
    for p, start in [(b, angle-math.pi/2), (a, angle+math.pi/2)]:
        for i in range(4):
            t = start + (i+.5)*math.pi/4
            r = radius / math.cos(math.pi/8)
            ring.append([round(p[0]+r*math.cos(t), 5), round(p[1]+r*math.sin(t), 5)])
    return ring + [ring[0]]


def runs(rows):
    # Union only collinear neighbours with a common node and identical access.
    # Forks/corners overlap at their endpoints. Never dissolve a nearby parallel path.
    ends = defaultdict(list)
    for key, (a, b, _, _) in rows.items():
        ends[a].append(key)
        ends[b].append(key)
    todo = set(rows)
    for key, (a, b, r, access) in rows.items():
        if key not in todo:
            continue
        todo.remove(key)
        ids = [key]
        for _ in range(2):
            while len(ends[b]) == 2:
                k = next((v for v in ends[b] if v in todo), None)
                if k is None:
                    break
                u, v, width, rule = rows[k]
                c = u if v == b else v
                if width != r or access != rule or abs(math.dist(a[1:], b[1:]) +
                        math.dist(b[1:], c[1:]) - math.dist(a[1:], c[1:])) > 1e-8:
                    break
                ids.append(k)
                todo.remove(k)
                b = c
            a, b = b, a
        yield a[1:], b[1:], r, sorted(ids)


def parallel(rows):
    for (i, (a, b, r, _)), (j, (c, d, s, _)) in combinations(rows.items(), 2):
        if {a, b} & {c, d}:
            continue
        length = math.dist(a[1:], b[1:])
        ux, uy = (b[1]-a[1])/length, (b[2]-a[2])/length
        def project(p):
            x, y = p[1]-a[1], p[2]-a[2]
            return x*ux+y*uy, y*ux-x*uy
        (x, y), (z, w) = sorted([project(c), project(d)])
        if z <= 0 or x >= length or abs(w-y) > .18*(z-x):
            continue
        gap = min(abs(y), abs(w)) if y*w > 0 else 0
        if gap < r+s:
            yield i, j, round(gap, 2), r+s


def generate(src, widths):
    nodes = {n['id']: (n['id'], n['x'], n['y'], n['floor'])
             for n in src['nodes'] if not n.get('at')}
    floors, segments, features = defaultdict(dict), {}, []
    unknown = set(widths) - {e['id'] for e in src['edges'] if e['kind'] == 'walk'}
    if unknown:
        raise ValueError(f'Unknown walk IDs {sorted(unknown)}')
    for e in src['edges']:
        if e['kind'] != 'walk' or e.get('closed') or e.get('staff'):
            continue
        key = e['id']
        a, b = nodes.get(e['from']), nodes.get(e['to'])
        if not a or not b or a[1:3] == b[1:3]:
            raise ValueError(f'Invalid walk endpoints {key}')
        half = widths.get(key, e.get('wide') or (3 if e.get('outdoor') else 1.5))
        if type(half) not in (int, float) or not math.isfinite(half) or half <= 0:
            raise ValueError(f'Invalid half width {key}')
        r = half + .5
        segments[key] = [*a[1:3], *b[1:3], r]
        for floor in {a[3], b[3]}:
            floors[floor][key] = (a[:3], b[:3], r, e.get('shut'))
    for floor, rows in sorted(floors.items()):
        for a, b, r, ids in runs(rows):
            ring = capsule(a, b, r)
            features.append(dict(type='Feature', properties=dict(floor=floor, edges=ids),
                                 geometry=dict(type='Polygon', coordinates=[ring])))
        for i, j, gap, total in parallel(rows):
            print(f'floor {floor}  {i}  {j}  gap {gap} m < {total} m', file=sys.stderr)
    return dict(type='FeatureCollection', units='m', segments=segments, features=features)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--map', type=Path, default=DRAFT/'map.json')
    parser.add_argument('--widths', type=Path)
    parser.add_argument('--day', default='')
    parser.add_argument('--preview', action='store_true')
    parser.add_argument('--out', type=Path, default=DRAFT/'walk.geojson')
    args = parser.parse_args()
    data = generate(current_map(args), json.loads(args.widths.read_text()) if args.widths else {})
    args.out.write_text(json.dumps(data, separators=(',', ':'), allow_nan=False)+'\n')
    print(len(data['segments']), 'walks,', len(data['features']), 'polygons')
