import json

signs = ['aries', 'taurus', 'libra', 'scorpio']
dashas = ['Ketu', 'Venus', 'Sun', 'Moon', 'Mars', 'Rahu', 'Jupiter', 'Saturn', 'Mercury']

all_valid = True

for s in signs:
    p = f'younoya-web/src/data/dashaMatrices/{s}Dashas.json'
    d = json.load(open(p, encoding='utf-8'))
    print(f"\n==================== {s.upper()} ({len(d)} keys) ====================")
    for dasha in dashas:
        item = d.get(dasha)
        if not item:
            print(f"  MISSING {dasha}!")
            all_valid = False
            continue
        g = item['experiences']['gifting_someone_else']
        b = item['experiences']['buying_for_myself']
        col = item.get('collection', '')
        ks = item['keepsake'].get('name', '')
        rit = item['ritual'].get('name', '')
        v_dir = item['vastuPlacement'].get('direction', '')
        print(f"  {dasha:8s} | Art: {col:26s} | Vastu: {v_dir:12s} | Combo: {ks[:22]} + {rit[:22]}")
        
        if not g.get('intentionStatement'):
            print(f"    WARNING: missing gifting intention in {s} {dasha}")
            all_valid = False
        if not b.get('intentionStatement'):
            print(f"    WARNING: missing personal intention in {s} {dasha}")
            all_valid = False
        if not g.get('chapterText'):
            print(f"    WARNING: missing gifting chapterText in {s} {dasha}")
            all_valid = False
        if not b.get('chapterText'):
            print(f"    WARNING: missing personal chapterText in {s} {dasha}")
            all_valid = False

print(f"\nAll 36 Combinations Validated: {all_valid}")
