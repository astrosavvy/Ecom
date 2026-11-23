import os
import re
import json

def clean_rtf_lines(file_path):
    with open(file_path, 'r', encoding='utf-8', errors='ignore') as f:
        content = f.read()
    # Normalize common RTF line breaks & escapes
    content = content.replace(r'\par', '\n').replace(r'\line', '\n').replace(r'\tab', '\t')
    content = content.replace(r"\'91", "'").replace(r"\'92", "'").replace(r"\'93", '"').replace(r"\'94", '"')
    content = content.replace(r"\'96", '-').replace(r"\'97", ' - ').replace(r"\'d7", 'x').replace(r"\'85", '...')
    # Remove RTF control words
    text = re.sub(r'\\[a-zA-Z]+-?\d*\s?', '', content)
    # Remove hex escapes
    text = re.sub(r"\'[0-9a-fA-F]{2}", '', text)
    # Remove braces
    text = re.sub(r'[{}]', '', text)
    
    raw_lines = [l.strip().rstrip('\\').strip() for l in text.split('\n')]
    
    clean = []
    for l in raw_lines:
        if not l:
            continue
        if l in ['d', 'deftab720', 'tightenfactor0', 'deftab720tightenfactor0', '\\'] or l.startswith('deftab') or l.startswith('tightenfactor'):
            continue
        # Join wrapped punctuation or continuation lines
        if clean and (l.startswith(',') or l.startswith('.') or l.startswith(';') or l.startswith(':') or l.startswith(')') or l.startswith(']')):
            clean[-1] = clean[-1] + l
        else:
            clean.append(l)
    return clean

DASHAS = ["Ketu", "Venus", "Sun", "Moon", "Mars", "Rahu", "Jupiter", "Saturn", "Mercury"]

SIGN_META = {
    'ARIES': {'name': 'Aries', 'code': 'ARI', 'symbol': '♈', 'file': 'ARIES YOUNOYA.rtf'},
    'TAURUS': {'name': 'Taurus', 'code': 'TAU', 'symbol': '♉', 'file': 'TAURUS YOUNOYA .rtf'},
    'LIBRA': {'name': 'Libra', 'code': 'LIB', 'symbol': '♎', 'file': 'LIBRA YOUNOYA .rtf'},
    'SCORPIO': {'name': 'Scorpio', 'code': 'SCO', 'symbol': '♏', 'file': 'SCORPIO YOUNOYA.rtf'},
}

CANONICAL_ART_TITLES = {
    'ARIES': {
        'Ketu': 'THE ART OF RENEWAL',
        'Venus': 'THE ART OF AFFECTION',
        'Sun': 'THE ART OF SELF-BELIEF',
        'Moon': 'THE ART OF INNER HARMONY',
        'Mars': 'THE ART OF COURAGE',
        'Rahu': 'THE ART OF AMBITION',
        'Jupiter': 'THE ART OF PROSPERITY',
        'Saturn': 'THE ART OF RESILIENCE',
        'Mercury': 'THE ART OF POSSIBILITY',
    },
    'TAURUS': {
        'Ketu': 'THE BEAUTY OF ENOUGH',
        'Venus': 'THE ART OF ADORATION',
        'Sun': 'THE ART OF CONFIDENCE',
        'Moon': 'THE ART OF TOGETHERNESS',
        'Mars': 'THE ART OF PURPOSE',
        'Rahu': 'THE ART OF INFLUENCE',
        'Jupiter': 'THE ART OF EXPANSION',
        'Saturn': 'THE ART OF PATIENCE',
        'Mercury': 'THE ART OF LEARNING',
    },
    'LIBRA': {
        'Ketu': 'THE ART OF CLARITY',
        'Venus': 'THE ART OF CHARM',
        'Sun': 'THE ART OF PRESENCE',
        'Moon': 'THE ART OF TOGETHERNESS',
        'Mars': 'THE ART OF EQUILIBRIUM',
        'Rahu': 'THE ART OF STRATEGY',
        'Jupiter': 'THE ART OF ELEVATION',
        'Saturn': 'THE ART OF POISE',
        'Mercury': 'THE ART OF INTELLECT',
    },
    'SCORPIO': {
        'Ketu': 'THE ART OF REBIRTH',
        'Venus': 'THE ART OF DEVOTION',
        'Sun': 'THE ART OF DISTINCTION',
        'Moon': 'THE ART OF HARMONY',
        'Mars': 'THE ART OF PURPOSE',
        'Rahu': 'THE ART OF INSTINCT',
        'Jupiter': 'THE ART OF VISION',
        'Saturn': 'THE ART OF PERSEVERANCE',
        'Mercury': 'THE ART OF DISCOVERY',
    }
}

DEFAULT_DISCLAIMER = "YOUNOYA products are thoughtfully curated for their craftsmanship, traditional symbolism and capacity to inspire reflection and intentional everyday rituals. Their symbolic associations do not guarantee health, emotional, financial or other outcomes."

def find_dasha_blocks(lines, sign_name):
    blocks = {}
    current_dasha = None
    dasha_start_idx = None
    
    for i, line in enumerate(lines):
        is_header = False
        matched_d = None
        for d in DASHAS:
            u_line = line.upper()
            if f"{d.upper()} DASHA" in u_line and len(line) < 70 and ("MOON" in u_line or "X" in u_line or sign_name.upper() in u_line):
                is_header = True
                matched_d = d
                break
        
        if is_header:
            if current_dasha and dasha_start_idx is not None:
                blocks[current_dasha] = lines[dasha_start_idx:i]
            current_dasha = matched_d
            dasha_start_idx = i
            
    if current_dasha and dasha_start_idx is not None:
        blocks[current_dasha] = lines[dasha_start_idx:]
        
    return blocks

def parse_block(sign_key, dasha, lines):
    meta = SIGN_META[sign_key]
    dasha_code = dasha[:3].upper()
    combo_id = f"{meta['code']}-{dasha_code}-HAMPER-01"
    
    res = {
        "combinationId": combo_id,
        "profile": f"MOON_{meta['name'].upper()} • DASHA_{dasha.upper()}",
        "sign": meta['name'],
        "signCode": meta['code'],
        "signSymbol": meta['symbol'],
        "dasha": dasha,
        "collection": "",
        "setTitle": "",
        "productsSummary": "",
        "tagline": "",
        "story": "",
        "whatYouMightBeGoingThrough": "",
        "whyChosen": "",
        "emotionalTheme": "",
        "keywords": [],
        "symbolicIntention": "",
        "keepsake": {
            "name": "",
            "role": "Sacred Keepsake Anchor",
            "symbolism": "",
            "description": "",
            "howToUse": ""
        },
        "ritual": {
            "name": "",
            "role": "Sensory Daily Ritual",
            "symbolism": "",
            "description": "",
            "howToUse": ""
        },
        "togetherSummary": "",
        "vastuPlacement": {
            "direction": "Northeast",
            "room": "Personal sanctuary or reflection space",
            "instructions": "",
            "contemplationPrompt": ""
        },
        "experiences": {
            "gifting_someone_else": {},
            "buying_for_myself": {}
        },
        "disclaimer": DEFAULT_DISCLAIMER
    }
    
    # 1. Header attributes (Emotional theme, Selected combination, Symbolic intention, Combination Name)
    combo_name = ""
    for i, l in enumerate(lines[:35]):
        u = l.upper()
        if u.startswith('COMBINATION NAME:'):
            combo_name = l.split(':', 1)[1].strip()
        elif u.startswith('EMOTIONAL THEME:'):
            val = l.split(':', 1)[1].strip()
            if not val and i + 1 < len(lines):
                val = lines[i+1].strip()
            res['emotionalTheme'] = val
        elif u.startswith('SELECTED COMBINATION:'):
            val = l.split(':', 1)[1].strip().rstrip('.')
            if not val and i + 1 < len(lines):
                val = lines[i+1].strip().rstrip('.')
            res['productsSummary'] = val
        elif u.startswith('SYMBOLIC INTENTION:'):
            val = l.split(':', 1)[1].strip()
            if not val and i + 1 < len(lines):
                val = lines[i+1].strip()
            res['symbolicIntention'] = val

    # Keywords extraction
    if res['emotionalTheme']:
        raw = [k.strip().rstrip('.') for k in re.split(r'[,;]|\band\b', res['emotionalTheme']) if k.strip()]
        res['keywords'] = [k.title() for k in raw if len(k) > 2 and not k.lower().startswith('the ')]
        res['keywords'] = list(dict.fromkeys(res['keywords']))[:6]

    # Split into Journey 01 and Journey 02
    j1_idx = -1
    j2_idx = -1
    for i, l in enumerate(lines):
        u = l.upper()
        if re.search(r'(CUSTOMER JOURNEY|EXPERIENCE)\s*0?1', u):
            j1_idx = i
        elif re.search(r'(CUSTOMER JOURNEY|EXPERIENCE)\s*0?2', u):
            j2_idx = i

    j1_lines = lines[j1_idx:j2_idx] if (j1_idx != -1 and j2_idx != -1) else []
    j2_lines = lines[j2_idx:] if j2_idx != -1 else []

    # Helper for Art Title
    def extract_art_title(j_lines):
        if combo_name:
            if combo_name.upper().startswith('THE ART OF') or combo_name.upper().startswith('THE BEAUTY OF'):
                return combo_name.upper()
            return f"THE ART OF {combo_name.upper()}"

        for i, l in enumerate(j_lines):
            u = l.upper()
            if l.isupper() and (u.startswith('THE ART OF') or u.startswith('THE BEAUTY OF')):
                return l.strip()
            if 'THE COLLECTION' in u and any(k in u for k in ['ART OF', 'BEAUTY OF', 'ENOUGH']):
                cleaned = re.sub(r'THE COLLECTION\s*-\s*[A-Z\s]+', '', l).strip(' -:')
                if cleaned: return cleaned
            # Check uppercase line right before the tagline 'For ...'
            if i + 1 < len(j_lines) and j_lines[i+1].startswith('For ') and l.isupper() and len(l) < 50:
                if not any(skip in l for skip in ['CUSTOMER JOURNEY', 'EXPERIENCE', 'YOUNOYA', 'DISCLAIMER', 'WEBSITE', 'COMBINATION', 'THEME']):
                    if l.startswith('THE ART OF') or l.startswith('THE BEAUTY OF'):
                        return l
                    return f"THE ART OF {l}"

        for l in j_lines:
            if 'THE ART OF' in l.upper():
                m = re.search(r'THE ART OF [A-Z\s]+', l.upper())
                if m: return m.group(0).strip()
            if 'THE BEAUTY OF' in l.upper():
                m = re.search(r'THE BEAUTY OF [A-Z\s]+', l.upper())
                if m: return m.group(0).strip()
        return ""

    art_title = extract_art_title(j1_lines) or extract_art_title(j2_lines) or CANONICAL_ART_TITLES.get(sign_key, {}).get(dasha) or f"THE ART OF {dasha.upper()}"
    res['collection'] = art_title
    res['setTitle'] = art_title.title() + " Set"

    # Products summary extraction from Product Description if not at top
    if not res['productsSummary']:
        # scan for item headers in Product Description
        items = []
        for l in lines:
            if l.endswith(':') and len(l) < 70 and not l.startswith('1.') and not l.startswith('2.') and not l.isupper():
                clean_name = l[:-1].strip()
                if any(w in clean_name.lower() for w in ['candle', 'brooch', 'hamsa', 'attar', 'itr', 'bottle', 'bismuth', 'cufflinks', 'tortoise', 'cup', 'bracelet', 'ducks', 'horses', 'elephant', 'clock']):
                    if clean_name not in items:
                        items.append(clean_name)
        if len(items) >= 2:
            res['productsSummary'] = f"{items[0]} + {items[1]}"
        elif len(items) == 1:
            res['productsSummary'] = items[0]

    # Parse individual products
    if '+' in res['productsSummary']:
        parts = [p.strip() for p in res['productsSummary'].split('+', 1)]
        p1, p2 = parts[0], parts[1]
        brooch_markers = ['brooch', 'cufflinks', 'bottle', 'hamsa', 'horses', 'cup', 'keepsake', 'bowl', 'clock', 'sculpture', 'bracelet', 'tortoise', 'ducks']
        if any(w in p1.lower() for w in brooch_markers):
            res['keepsake']['name'] = p1
            res['ritual']['name'] = p2
        else:
            res['ritual']['name'] = p1
            res['keepsake']['name'] = p2
    elif res['productsSummary']:
        res['keepsake']['name'] = res['productsSummary']

    # Vastu placement extraction
    DIRECTIONS = ['Northeast', 'North-East', 'Southwest', 'South-West', 'Northwest', 'North-West', 'Southeast', 'South-East', 'East', 'West', 'North', 'South']
    vastu_dir = ""
    vastu_inst = ""
    prompt = ""
    
    for i, l in enumerate(lines):
        u = l.upper()
        if 'VASTU' in u or 'HOW TO USE' in u:
            ctx = " ".join(lines[max(0, i-2):min(len(lines), i+8)])
            for d in DIRECTIONS:
                if re.search(r'\b' + re.escape(d) + r'\b', ctx, re.IGNORECASE):
                    if not vastu_dir:
                        vastu_dir = d.replace('-', '')
                    break
            if not vastu_dir and 'dressing' in ctx.lower():
                vastu_dir = 'Dressing sanctuary'

        if 'HOW TO USE' in u:
            usage_lines = lines[i+1:min(len(lines), i+10)]
            for ul in usage_lines:
                if 'reflect on' in ul.lower() or 'a thought to sit with' in ul.lower():
                    prompt = ul.strip()
                elif any(k in ul.lower() for k in ['northeast', 'southwest', 'north', 'south', 'east', 'west', 'surface', 'flame', 'living room', 'reflection space', 'desk']):
                    if not vastu_inst:
                        vastu_inst = ul.strip()

    if vastu_dir:
        res['vastuPlacement']['direction'] = vastu_dir
    if vastu_inst:
        res['vastuPlacement']['instructions'] = vastu_inst
    if prompt:
        res['vastuPlacement']['contemplationPrompt'] = prompt

    # Parse Disclaimer
    for i, l in enumerate(lines):
        if 'DISCLAIMER' in l.upper():
            disc_lines = []
            for dl in lines[i+1:min(len(lines), i+5)]:
                if dl.startswith('CUSTOMER') or dl.startswith('EXPERIENCE') or dl.startswith('---'):
                    break
                disc_lines.append(dl.strip())
            if disc_lines:
                res['disclaimer'] = " ".join(disc_lines)

    # Process Journeys
    for j_key, j_sublines in [('gifting_someone_else', j1_lines), ('buying_for_myself', j2_lines)]:
        is_self = j_key == 'buying_for_myself'
        exp = {
            'dedication': '',
            'artTitle': art_title,
            'tagline': '',
            'headline': '',
            'subtitle': '',
            'chapterTitle': 'The Chapter You\'re In' if is_self else 'The Person You\'re Gifting',
            'chapterText': '',
            'whyChosen': '',
            'whyChosenBreakdown': {
                'keepsake': '',
                'ritual': '',
                'together': ''
            },
            'luxuryDescription': '',
            'productDescriptions': {
                'keepsake': '',
                'ritual': ''
            },
            'insideTheBox': {
                'headline': '',
                'whatThisGiftMeans': '',
                'intentionHeading': 'Your Personal Intention' if is_self else 'The Giver\'s Intention',
                'intentionStatement': '',
                'howToUse': ''
            },
            'whatThisGiftMeans': '',
            'intentionHeading': 'Your Personal Intention' if is_self else 'The Giver\'s Intention',
            'intentionStatement': '',
            'howToUse': '',
            'contemplationPrompt': prompt
        }

        # Dedication & Tagline
        for i, l in enumerate(j_sublines):
            u = l.upper()
            if 'CHOSEN TO' in u and len(l) < 160:
                exp['dedication'] = l.strip()
            elif l.startswith('For ') and len(l) < 140 and not l.isupper():
                if not exp['tagline']:
                    exp['tagline'] = l.strip()
                elif not exp['subtitle']:
                    exp['subtitle'] = l.strip()
            elif ('BECAUSE ' in u or 'A REMINDER ' in u) and len(l) < 180:
                exp['subtitle'] = l.strip()
            elif u in ['A CHAPTER WORTH CELEBRATING', 'THE CHAPTER YOU\'RE IN', 'THE PERSON YOU\'RE GIFTING', 'FOR SOMEONE WHO MAKES THE ORDINARY FEEL SPECIAL', 'FOR THE LIFE YOU\'RE LEARNING TO APPRECIATE']:
                if not exp['headline'] and ('FOR SOMEONE' in u or 'FOR THE LIFE' in u):
                    exp['headline'] = l.strip()
                else:
                    exp['chapterTitle'] = l.strip()

        # Chapter narrative text
        for i, l in enumerate(j_sublines):
            u = l.upper()
            if u in ['A CHAPTER WORTH CELEBRATING', 'THE CHAPTER YOU\'RE IN', 'THE PERSON YOU\'RE GIFTING', '1. WEBSITE CONTENT']:
                c_paras = []
                for cl in j_sublines[i+1:min(len(j_sublines), i+15)]:
                    if any(stop in cl.upper() for stop in ['WHY THIS GIFT', 'THE COLLECTION', '2. INSIDE', 'PRODUCT DESCRIPTION', 'LUXURY PRODUCT']):
                        break
                    # skip section headers like "The Person You're Gifting"
                    if cl.upper() in ['THE PERSON YOU\'RE GIFTING', 'THE CHAPTER YOU\'RE IN', 'A CHAPTER WORTH CELEBRATING', '1. WEBSITE CONTENT']:
                        continue
                    c_paras.append(cl.strip())
                if c_paras and not exp['chapterText']:
                    exp['chapterText'] = " ".join(c_paras)

        # Why chosen & Breakdown
        for i, l in enumerate(j_sublines):
            u = l.upper()
            if 'WHY THIS GIFT WAS CHOSEN' in u:
                w_paras = []
                current_item = None
                keepsake_lines = []
                ritual_lines = []
                together_lines = []

                for wl in j_sublines[i+1:min(len(j_sublines), i+25)]:
                    if any(stop in wl.upper() for stop in ['PRODUCT DESCRIPTION', 'LUXURY PRODUCT', '2. INSIDE', 'WHAT THIS GIFT MEANS']):
                        break
                    
                    if res['keepsake']['name'] and res['keepsake']['name'].lower()[:15] in wl.lower():
                        current_item = 'keepsake'
                    elif res['ritual']['name'] and res['ritual']['name'].lower()[:15] in wl.lower():
                        current_item = 'ritual'
                    elif 'together' in wl.lower() or 'pairing' in wl.lower():
                        current_item = 'together'
                    
                    if current_item == 'keepsake':
                        keepsake_lines.append(wl.strip())
                    elif current_item == 'ritual':
                        ritual_lines.append(wl.strip())
                    elif current_item == 'together':
                        together_lines.append(wl.strip())
                    w_paras.append(wl.strip())

                exp['whyChosen'] = " ".join(w_paras)
                exp['whyChosenBreakdown']['keepsake'] = " ".join(keepsake_lines)
                exp['whyChosenBreakdown']['ritual'] = " ".join(ritual_lines)
                exp['whyChosenBreakdown']['together'] = " ".join(together_lines)
                if exp['whyChosenBreakdown']['together']:
                    res['togetherSummary'] = exp['whyChosenBreakdown']['together']

        # Product Descriptions
        for i, l in enumerate(j_sublines):
            u = l.upper()
            if any(p in u for p in ['PRODUCT DESCRIPTION', 'LUXURY PRODUCT DESCRIPTION']):
                pd_paras = []
                for pdl in j_sublines[i+1:min(len(j_sublines), i+15)]:
                    if any(stop in pdl.upper() for stop in ['2. INSIDE', 'WHAT THIS GIFT MEANS', 'INTENTION', 'HOW TO USE']):
                        break
                    pd_paras.append(pdl.strip())
                exp['luxuryDescription'] = " ".join(pd_paras)

        # What This Gift Means (Inside the box)
        for i, l in enumerate(j_sublines):
            u = l.upper()
            if 'WHAT THIS GIFT MEANS' in u:
                m_paras = []
                for ml in j_sublines[i+1:min(len(j_sublines), i+10)]:
                    if any(stop in ml.upper() for stop in ['INTENTION', 'HOW TO USE', 'DISCLAIMER', 'CUSTOMER JOURNEY', 'EXPERIENCE']):
                        break
                    m_paras.append(ml.strip())
                if m_paras:
                    if not exp['headline']:
                        exp['headline'] = m_paras[0]
                        exp['whatThisGiftMeans'] = " ".join(m_paras[1:] if len(m_paras) > 1 else m_paras)
                    else:
                        exp['whatThisGiftMeans'] = " ".join(m_paras)
                exp['insideTheBox']['headline'] = exp['headline']
                exp['insideTheBox']['whatThisGiftMeans'] = exp['whatThisGiftMeans']

        # Intention quote statement
        for i, l in enumerate(j_sublines):
            u = l.upper()
            if any(k in u for k in ['THE GIVER\'S INTENTION', 'YOUR PERSONAL INTENTION']):
                q_lines = []
                for ql in j_sublines[i+1:min(len(j_sublines), i+6)]:
                    if ql.startswith('"') or (q_lines and not ql.startswith('How to Use') and not ql.isupper()):
                        q_lines.append(ql.strip().strip('"'))
                        if ql.endswith('"'): break
                    elif not q_lines and ('I ' in ql or 'May ' in ql or 'We ' in ql):
                        q_lines.append(ql.strip().strip('"'))
                if q_lines:
                    statement = " ".join(q_lines).strip('"')
                    exp['intentionStatement'] = statement
                    exp['insideTheBox']['intentionStatement'] = statement

        # How to Use
        for i, l in enumerate(j_sublines):
            u = l.upper()
            if 'HOW TO USE' in u:
                u_paras = []
                for ul in j_sublines[i+1:min(len(j_sublines), i+12)]:
                    if any(stop in ul.upper() for stop in ['DISCLAIMER', 'CUSTOMER JOURNEY', 'EXPERIENCE', '---']):
                        break
                    u_paras.append(ul.strip())
                how_to_use_text = " ".join(u_paras)
                exp['howToUse'] = how_to_use_text
                exp['insideTheBox']['howToUse'] = how_to_use_text

        # Contemplation prompt
        for l in j_sublines:
            if 'reflect on' in l.lower() or 'a thought to sit with' in l.lower():
                exp['contemplationPrompt'] = l.strip()

        res['experiences'][j_key] = exp

    # Default top-level shortcuts
    res['tagline'] = res['experiences']['gifting_someone_else'].get('tagline') or res['experiences']['buying_for_myself'].get('tagline')
    res['story'] = res['experiences']['gifting_someone_else'].get('chapterText') or res['experiences']['buying_for_myself'].get('chapterText')
    res['whatYouMightBeGoingThrough'] = res['experiences']['buying_for_myself'].get('chapterText')
    res['whyChosen'] = res['experiences']['gifting_someone_else'].get('whyChosen') or res['experiences']['buying_for_myself'].get('whyChosen')

    return res

def generate_sign_matrix(sign_key):
    meta = SIGN_META[sign_key]
    lines = clean_rtf_lines(meta['file'])
    blocks = find_dasha_blocks(lines, sign_key)
    
    matrix = {}
    INTENTIONS = ["love-connection", "confidence-power", "vitality-balance", "wealth-prosperity"]
    
    for d in DASHAS:
        if d not in blocks:
            print(f"ERROR: {sign_key} missing {d}!")
            continue
        blk = blocks[d]
        item = parse_block(sign_key, d, blk)
        
        # 1. Capitalized dasha key: "Ketu"
        matrix[d] = item
        # 2. Lowercase dasha key: "ketu"
        matrix[d.lower()] = item
        # 3. Sign-Dasha key: "ARIES-Ketu"
        matrix[f"{meta['name'].upper()}-{d}"] = item
        # 4. Sign-Dasha-Intention keys: "ARIES-Ketu-love-connection", etc.
        for intention in INTENTIONS:
            matrix[f"{meta['name'].upper()}-{d}-{intention}"] = item

    return matrix

def main():
    out_dirs = [
        "younoya-web/src/data/dashaMatrices",
        "backend/src/modules/younoya-astro/data/dashaMatrices"
    ]
    for d in out_dirs:
        os.makedirs(d, exist_ok=True)

    filenames = {
        'ARIES': 'ariesDashas.json',
        'TAURUS': 'taurusDashas.json',
        'LIBRA': 'libraDashas.json',
        'SCORPIO': 'scorpioDashas.json',
    }

    for sign_key, fname in filenames.items():
        print(f"Generating matrix for {sign_key} -> {fname}...")
        matrix = generate_sign_matrix(sign_key)
        print(f"  Generated {len(matrix)} lookup keys.")
        
        # Write to both frontend and backend directories
        for d in out_dirs:
            p = os.path.join(d, fname)
            with open(p, 'w', encoding='utf-8', newline='') as f:
                json.dump(matrix, f, indent=2, ensure_ascii=False)
            print(f"  Wrote {p} ({os.path.getsize(p)} bytes)")

    # Also sync root data/taurusDashas.json for 100% backward compatibility
    tau_p_web = "younoya-web/src/data/taurusDashas.json"
    tau_p_back = "backend/src/modules/younoya-astro/data/taurusDashas.json"
    with open("younoya-web/src/data/dashaMatrices/taurusDashas.json", 'r', encoding='utf-8') as f:
        tau_data = f.read()
    with open(tau_p_web, 'w', encoding='utf-8', newline='') as f:
        f.write(tau_data)
    with open(tau_p_back, 'w', encoding='utf-8', newline='') as f:
        f.write(tau_data)
    print("Synchronized legacy taurusDashas.json files.")

if __name__ == '__main__':
    main()
