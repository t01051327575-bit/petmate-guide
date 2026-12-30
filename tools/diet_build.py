#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""🍚 식이상담 → 보호자 GHN 식단 파일 만들기 (2026-12-30)

  원본  : Gcn 저장소 diet.json  (GFN 식이·영양 면담 기록 전체 · 원장님·근무자 확인용)
  결과  : assets/ghn/d/<GHN 기록 번호>.json  (아이 한 마리 것만 — 보호자 GHN·30일 식이표가 읽음)

  쓰는 법: python3 tools/diet_build.py ../Gcn/diet.json
  · GHN 기록 번호는 ghn-pet.js 와 같은 방법(PEPPER|아이|보호자 SHA-256)으로 assets/ghn/i/ 에서 찾는다.
  · 직원용 칸(nut 영양 수치, basis 근거, sent)은 보호자 파일에 넣지 않는다.
  · GHN 기록이 없는 아이는 건너뛰고 이름을 알려 준다(GHN 빌드 후 다시 돌리기).
"""
import hashlib, json, os, re, sys, unicodedata
PEPPER = 'gmpet-ghn-2026'
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

def norm(s):
    s = unicodedata.normalize('NFKC', str(s or '')).replace('（', '(').replace('）', ')')
    s = re.sub(r'\([^)]*\)', '', s)
    return re.sub(r"""[\s/\\·.,\-_\[\]{}:;’'"~!?|@#$%^&*+=<>]""", '', s).lower()

def slug(g, p):
    for gg, pp in ((g, p), (g, (g or ' ')[0] + p)):
        k = hashlib.sha256(f'{PEPPER}|{norm(pp)}|{norm(gg)}'.encode()).hexdigest()[:20]
        f = os.path.join(ROOT, 'assets/ghn/i', k[:2] + '.json')
        if os.path.exists(f):
            s = json.load(open(f, encoding='utf-8')).get(k)
            if s: return s
    return None

def main(src):
    data = json.load(open(src, encoding='utf-8'))
    by = {}
    for r in data.get('list', []):
        by.setdefault((r['g'], r['p']), []).append(r)
    os.makedirs(os.path.join(ROOT, 'assets/ghn/d'), exist_ok=True)
    for (g, p), L in by.items():
        s = slug(g, p)
        if not s:
            print('GHN 기록 없음 — 건너뜀:', p, g); continue
        L.sort(key=lambda r: r.get('d', ''), reverse=True)
        out = []
        for r in L:
            r = {k: v for k, v in r.items() if k not in ('sent', 'g30')}
            r['food'] = [{k: v for k, v in f.items() if k != 'nut'} for f in r.get('food', [])]
            r.pop('basis', None)
            out.append(r)
        json.dump({'g': g, 'p': p, 'list': out}, open(os.path.join(ROOT, 'assets/ghn/d', s + '.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
        print('✓', p, g, '→ assets/ghn/d/' + s + '.json', len(out), '건')

if __name__ == '__main__':
    main(sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, '..', 'gcn', 'diet.json'))
