#!/usr/bin/env python3
"""
Standardized Younoya Rashi & Planet JSON Builder — v3.0.0
Complete 9-field Editorial + Tile-Compressed + 3-Tier Live Pricing Pipeline.

Reads:
  1. Source Rashi RTF manuscripts (`rashi-data/source-rtfs/*.rtf` or `Check It/*.rtf`)
  2. Live Medusa catalog snapshot (fetched from https://api.younoya.com/store/products)
     + local `backend/src/modules/younoya-astro/data/brooches.json`
     + `frontend/src/data/products.js` / `kalash.js` / `moneyAmplifier.js` / `navratri.js`
  3. Existing `backend/src/modules/younoya-astro/data/dashaMatrices/*.json`
  4. `frontend/src/data/giftRevealItems.js` & `giftRevealMedia.js` (photos & fallback descriptions)
  5. `Check It/YOUNOYA_Mercury_Antardasha_x_Zodiacs_Revised (1).docx` (Part A Mercury + Part B Ketu)
  6. `Check It/YOUNOYA_Brooch_Collection_Updated_Dimensions_Weights_Pricing.docx` (10 priced brooches)

Writes:
  - `rashi-data/<sign>.json` (12 files, 100% identical nested key tree, ZERO \\n, ZERO debug keys)
  - `rashi-data/items-catalog.json` (ALL unique recommended items w/ desc, howToUse, disclaimer, photo, price/Coming Soon)
  - `rashi-data/brooch-catalog.json` (10 detailed brooches from DOCX)
  - `rashi-data/mercury-intentions.json` (12x4 Mercury sets + 12 luxury add-ons)
  - `rashi-data/ketu-intentions.json` (12x4 Ketu sets + 12 luxury add-ons)
  - `rashi-data/_audit_report.json` (build verification stats only)
  - `frontend/src/data/rashiRuntime.json` (lean runtime index powering Results Page & Product Page!)

Strict Pricing Hierarchy (NEVER fabricate prices!):
  Tier 1: Source RTF/sheet explicit set price (`gemini.ketu=4999`, `gemini.venus=3499`, `gemini.sun=3500`)
  Tier 2: Live Medusa product catalog DB / `brooches.json` / `moneyAmplifier.js` / `kalash.js` / `navratri.js`
  Tier 3: `price: null`, `priceLabel: "Coming Soon"`
"""

from __future__ import annotations

import ast
import json
import re
import zipfile
import xml.etree.ElementTree as ET
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parents[1]
RASHI_DIR = ROOT / "rashi-data"
CHECK_IT_DIR = ROOT / "Check It"
FRONTEND_DATA_DIR = ROOT / "frontend" / "src" / "data"
LIVE_PRODUCTS_CACHE = Path(
    r"C:\Users\Palak\.gemini\antigravity\brain\229e3086-fe4b-4075-91ce-2bf90cffd622\scratch\live_products.json"
)
SCHEMA_VERSION = "3.0.0"

DASHAS = ["ketu", "venus", "sun", "moon", "mars", "rahu", "jupiter", "saturn", "mercury"]
SIGNS = [
    ("aries", "ARIES", "ARI", "♈"),
    ("taurus", "TAURUS", "TAU", "♉"),
    ("gemini", "GEMINI", "GEM", "♊"),
    ("cancer", "CANCER", "CAN", "♋"),
    ("leo", "LEO", "LEO", "♌"),
    ("virgo", "VIRGO", "VIR", "♍"),
    ("libra", "LIBRA", "LIB", "♎"),
    ("scorpio", "SCORPIO", "SCO", "♏"),
    ("sagittarius", "SAGITTARIUS", "SAG", "♐"),
    ("capricorn", "CAPRICORN", "CAP", "♑"),
    ("aquarius", "AQUARIUS", "AQU", "♒"),
    ("pisces", "PISCES", "PIS", "♓"),
]
PLANET_CODE = {
    "ketu": "KET", "venus": "VEN", "sun": "SUN", "moon": "MON", "mars": "MAR",
    "rahu": "RAH", "jupiter": "JUP", "saturn": "SAT", "mercury": "MER",
}
DEFAULT_DISCLAIMER = (
    "YOUNOYA products are thoughtfully curated for their craftsmanship, traditional symbolism "
    "and capacity to inspire reflection and intentional everyday rituals. Their symbolic "
    "associations do not guarantee health, emotional, financial or other outcomes."
)

SKIP_RTF_GROUPS = {
    "fonttbl", "colortbl", "stylesheet", "info", "pict", "object",
    "xmlnstbl", "latentstyles", "themedata", "colorschememapping", "datastore",
    "listtable", "listoverridetable",
}

# Only unambiguous 1-to-1 live catalog matches (never guess Copper Eagle as Antique Gold, etc.)
EXACT_BROOCH_RULES: list[tuple[str, str]] = [
    (r"\bchain\b.*\bjaguar\b|\bjaguar\b.*\bchain\b|\bblack metallic running jaguar\b", "wild-poise"),
    (r"\bred phoenix\b|\bphoenix\b.*\bred\b|\bred\b.*\bphoenix\b", "the-golden-flight"),
    (r"\bgreen\b.*\bphoenix\b|\bphoenix\b.*\bgreen\b", "the-verdant-rising"),
    (r"\bpurple\b.*\bflamingo\b|\bflamingo\b.*\bpurple\b", "flamingo-aura"),
    (r"\b(?:red|crystal[- ]embellished)\b.*\bflamingo\b|\bflamingo grace\b", "flamingo-grace"),
    (r"\b(?:multicolour(?:ed)?|multi[- ]colour(?:ed)?|crystal[- ]embellished)\b.*\btoucan\b", "vivid-toucan-muse"),
    (r"\bgolden instinct\b|\bblack metal squirrel\b|\bgolden squirrel\b.*\bblack\b|\bgolden[- ]and[- ]black\b.*\bsquirrel\b", "golden-instinct"),
    (r"\bruby[- ]red squirrel\b|\bscarlet\b.*\bsquirrel\b|\bred\b.*\bgolden squirrel\b", "ruby-red-squirrel"),
    (r"\bscorpion\b", "fire-and-radiance"),
    (r"\bcat['’]?s eye\b|\blong[- ]tailed cat\b|\bcrystal[- ]embellished cat brooch\b", "cats-eye"),
    (r"\binner kingdom\b|\bmulti[- ]animal brooch\b", "the-inner-kingdom"),
    (r"\ball[- ]seeing eye\b", "all-seeing-eye"),
    (r"\broaring legacy\b|\bgolden (?:walking|striding) lion\b|^striding lion brooch$", "roaring-legacy"),
    (r"\broyal harmony\b|\bcrystal[- ]embellished lotus elephant\b", "royal-harmony"),
    (r"\bsilver edge\b|\balligator\b.*\bbrooch\b|\b(?:metallic )?crocodile pocket brooch\b", "silver-edge"),
    (r"\bguardian gaze\b", "guardian-gaze"),
    (r"\bgold(?:en)?\b.*\bflying eagle brooch\b|\bwings of glory\b", "wings-of-glory"),
]

# Real reveal study / photograph media fallback by keyword (from frontend/public/media/reveal/)
REVEAL_MEDIA_RULES: list[tuple[str, str]] = [
    (r"black.*horse", "/media/reveal/black-horse-800.webp"),
    (r"white.*horse", "/media/reveal/white-horse-800.webp"),
    (r"running horse|horses", "/media/reveal/horse-study-800.webp"),
    (r"fluorite.*butterfly|butterfly", "/media/reveal/fluorite-butterfly-800.webp"),
    (r"rose quartz.*hamsa|love duck|ducks", "/media/reveal/rose-quartz-composition-800.webp"),
    (r"citrine.*tortoise|tortoise.*lamp", "/media/reveal/citrine-tortoise-800.webp"),
    (r"chakra.*massager|body massager", "/media/reveal/chakra-massager-800.webp"),
    (r"bismuth.*bowl|heart.*bismuth", "/media/reveal/bismuth-heart-800.webp"),
    (r"amethyst.*cup|amethyst.*cluster", "/media/reveal/amethyst-cup-800.webp"),
    (r"citrine.*cup|citrine.*cluster", "/media/reveal/citrine-cup-800.webp"),
    (r"crystal tree|seven[- ]colou?r.*tree", "/media/reveal/crystal-tree-800.webp"),
    (r"nazar|evil eye.*wall", "/media/reveal/nazar-wall-800.webp"),
    (r"jade.*bismuth|bismuth.*tray", "/media/reveal/jade-bismuth-800.webp"),
    (r"water bottle|tower bottle|crystal.*bottle|glass bottle", "/media/reveal/bottle-study-800.webp"),
    (r"\bitr\b|\battar\b|perfume|fragrance oil", "/media/reveal/itr-study-800.webp"),
]

CARE_ITEM_KEYWORDS = {
    "bottle": ("bottle", "water", "hydration", "chamber", "isolated", "rinse", "drinking"),
    "itr": ("itr", "attar", "oil", "patch", "skin", "fragrance", "pulse", "sunlight"),
    "candle": ("candle", "wick", "trim", "burn", "flame", "wax", "unattended", "draft", "heat-resistant"),
    "brooch": ("brooch", "pin", "metal", "clasp", "moisture", "perfume", "fabric", "soft cloth", "blazer", "jacket"),
    "cufflink": ("cufflink", "metal", "moisture", "perfume", "soft cloth"),
    "jewel": ("ring", "bracelet", "pendant", "necklace", "earring", "jewel", "moisture", "perfume", "soft cloth"),
    "kalash": ("kalash", "brass", "copper", "dry", "wipe", "dust", "memento", "tarnish"),
    "bowl": ("bowl", "crystal", "dry", "wipe", "dust", "memento", "surface"),
    "tree": ("tree", "wire", "dust", "dry", "wipe", "crystal"),
    "horse": ("horse", "dust", "dry", "wipe", "figurine", "showpiece", "artwork"),
    "hanging": ("hanging", "wall", "dust", "dry", "wipe", "mount"),
    "massager": ("massager", "wood", "dry", "wipe", "gentle", "pressure"),
}


def clean_ws(value: Any) -> str | None:
    if value is None:
        return None
    s = str(value).replace("\u2028", " ").replace("\u2029", " ").replace("\u00a0", " ")
    s = re.sub(r"[\r\n\t]+", " ", s)
    s = re.sub(r"\s{2,}", " ", s).strip()
    return s if s else None


def strip_dash_rules(text: str | None) -> str | None:
    if not text:
        return None
    s = re.sub(r"(?:[-–—_]\s*){3,}", " ", text)
    s = re.sub(r"\s+[-–—]\s*$", "", s)
    return clean_ws(s)


def clean_list(value: Any) -> list[str]:
    if not value:
        return []
    raw_items = value if isinstance(value, list) else [value]
    return [c for item in raw_items if (c := clean_ws(item))]


def slugify(text: str) -> str:
    s = text.lower()
    s = s.replace("—", "-").replace("–", "-").replace("&", " and ").replace("’", "").replace("'", "")
    s = re.sub(r"\bsku\s*#?\s*\d+\b", "", s)
    s = re.sub(r"[^a-z0-9]+", "-", s).strip("-")
    return s[:72].rstrip("-") or "curated-piece"


def format_inr_label(price: int | None) -> str:
    if isinstance(price, (int, float)) and price > 0:
        return f"₹{int(price):,}"
    return "Coming Soon"


def compress_copy(text: str | None, max_words: int = 24) -> str | None:
    """Meaning-preserving editorial compressor for recommendation tiles.

    Removes filler lead-ins, collapses redundant clauses, keeps complete words/sentences.
    """
    c = clean_ws(text)
    if not c:
        return None
    # Tighten common verbose boilerplate without altering meaning
    swaps = [
        (r"^[“\"']+", ""),
        (r"[”\"']+$", ""),
        (r"^This gift was chosen to\s+", "Chosen to "),
        (r"(?<=:\s)Traditionally associated with\s+", "symbolises "),
        (r"^Traditionally associated with\s+", "Symbolises "),
        (r"^You may be entering a chapter where\s+", "A chapter where "),
        (r"^Perhaps you'?re ready to\s+", "Ready to "),
        (r"\bprovided the ([a-z ]+?) remains completely isolated from drinking water\b", r"keep \1 isolated from water"),
        (r"\bwhich is traditionally associated with\b", "for"),
        (r"\btraditionally associated in Vastu with\b", "Vastu for"),
        (r"\btraditionally associated with\b", "linked to"),
        (r"\bIn this chapter,?\s*", ""),
        (r"\s*—\s*", " — "),
        (r"\s*-\s*-\s*", " — "),
        (r"\s{2,}", " "),
    ]
    for pat, repl in swaps:
        c = re.sub(pat, repl, c, flags=re.I).strip()

    # Keep only balanced quotes after truncation
    def finalize(s: str) -> str:
        out = s.strip()
        if out.startswith(("“", '"')) and not out.endswith(("”", '"')):
            out = out[1:].strip()
        if out.endswith(("”", '"')) and not out.startswith(("“", '"')):
            out = out[:-1].strip()
        return out

    words = c.split()
    if len(words) <= max_words:
        return finalize(c)

    # Prefer stopping cleanly at sentence boundary inside budget
    sentences = re.split(r"(?<=[.!?])\s+", c)
    acc: list[str] = []
    count = 0
    for sent in sentences:
        sw = sent.split()
        if acc and count + len(sw) > max_words:
            break
        if not acc and len(sw) > max_words:
            cut = " ".join(sw[:max_words]).rstrip(",;:-–—")
            return finalize(cut if cut.endswith((".", "!", "?")) else f"{cut}…")
        acc.append(sent)
        count += len(sw)
    out = " ".join(acc).strip()
    return finalize(out if out else " ".join(words[:max_words]).rstrip(",;:-–—") + "…")


def rtf_to_text(rtf: str) -> str:
    out: list[str] = []
    i, n = 0, len(rtf)
    stack: list[bool] = []
    skip_depth = 0
    while i < n:
        c = rtf[i]
        if c == "{":
            m = re.match(r"\{\\\*?\\([a-z]+)", rtf[i:i + 35])
            dest = m.group(1) if m else ""
            is_skip = (skip_depth > 0) or (dest in SKIP_RTF_GROUPS)
            stack.append(is_skip)
            if is_skip:
                skip_depth += 1
            i += 1
        elif c == "}":
            if stack and stack.pop():
                skip_depth -= 1
            i += 1
        elif c == "\\":
            if i + 1 < n and rtf[i + 1] == "'":
                hx = rtf[i + 2:i + 4]
                if not skip_depth and re.match(r"[0-9a-fA-F]{2}", hx):
                    try:
                        out.append(bytes.fromhex(hx).decode("cp1252"))
                    except Exception:
                        pass
                i += 4
            elif i + 1 < n and rtf[i + 1] in "{}\\":
                if not skip_depth:
                    out.append(rtf[i + 1])
                i += 2
            elif i + 1 < n and rtf[i + 1] == "\n":
                if not skip_depth:
                    out.append("\n")
                i += 2
            else:
                m = re.match(r"\\([a-z]+)(-?\d+)? ?", rtf[i:])
                if m:
                    word, num = m.group(1), m.group(2)
                    if not skip_depth:
                        if word in ("par", "line", "sect", "page"):
                            out.append("\n")
                        elif word == "tab":
                            out.append(" ")
                        elif word == "u" and num:
                            code = int(num)
                            if code < 0:
                                code += 65536
                            if 32 <= code <= 0x10FFFF:
                                out.append(chr(code))
                            i += len(m.group(0))
                            if i < n and rtf[i] == "?":
                                i += 1
                            continue
                    i += len(m.group(0))
                else:
                    i += 1
        else:
            if not skip_depth and c not in "\r\n":
                out.append(c)
            i += 1
    txt = "".join(out)
    txt = re.sub(r"^.*?(?=[A-Z][a-zA-Z]+ MOON\s*[×xX])", "", txt, count=1, flags=re.S | re.I)
    txt = re.sub(r"\n{3,}", "\n\n", txt)
    return txt.strip()


def split_rtf_by_dasha(txt: str, sign_upper: str) -> dict[str, str]:
    pat = re.compile(
        rf"(?:^|\n)\s*(?:[\u2600-\u27bf\s]*)?{re.escape(sign_upper)}\s+MOON\s*[×xX]\s*(KETU|VENUS|SUN|MOON|MARS|RAHU|JUPITER|SATURN|MERCURY)\s+DASHA\b",
        re.I,
    )
    matches = list(pat.finditer(txt))
    sections: dict[str, str] = {}
    for idx, m in enumerate(matches):
        key = m.group(1).lower()
        end = matches[idx + 1].start() if idx + 1 < len(matches) else len(txt)
        body = txt[m.start():end].strip()
        if key not in sections or len(body) > len(sections[key]):
            sections[key] = body
    return sections


def extract_rtf_block(text: str, start_pat: str, stop_pats: list[str]) -> str | None:
    """Extract clean text between start heading regex and earliest stop heading regex."""
    m = re.search(start_pat, text, re.I | re.M)
    if not m:
        return None
    tail = text[m.end():]
    end_pos = len(tail)
    for sp in stop_pats:
        sm = re.search(sp, tail, re.I | re.M)
        if sm and sm.start() < end_pos:
            end_pos = sm.start()
    return strip_dash_rules(tail[:end_pos])


def parse_item_pair_from_block(block: str | None, name1: str | None, name2: str | None) -> tuple[str | None, str | None]:
    """Split a Product Description or How to Use block cleanly between item1 and item2."""
    c = clean_ws(block)
    if not c:
        return None, None
    # Try matching colon-prefixed lines using significant words from each item name
    def make_label_regex(name: str | None) -> str | None:
        if not name:
            return None
        words = [w for w in re.split(r"[\s—–\-&+,/()]+", name) if len(w) >= 4 and w.lower() not in ("with", "from", "glass", "metal", "metallic", "crystal", "embellished", "shaped", "scented", "tower", "coloured", "colored", "single", "infused", "natural", "decorative", "pure", "premium")]
        if not words:
            words = [w for w in re.split(r"\s+", name) if len(w) >= 3]
        if not words:
            return None
        # Match phrase starting with first key word or full prefix
        full_esc = re.escape(re.sub(r"\s*—\s*SKU\s*#?\d+", "", name, flags=re.I).strip())
        key_alt = "|".join(re.escape(w) for w in words[:3])
        return rf"(?:{full_esc}|(?:[A-Za-z0-9 &’'–-]+(?:{key_alt})[A-Za-z0-9 &’'–-]*))\s*:"

    # Prefer splitting by explicit exact prefix matches first
    positions: list[tuple[int, int, str]] = []
    for slot_key, nm in (("p1", name1), ("p2", name2)):
        if not nm:
            continue
        clean_nm = re.sub(r"\s*[—–-]\s*SKU\s*#?\s*\d+", "", nm, flags=re.I).strip()
        # Extract 2 distinctive tokens to find "<Label>:"
        tokens = [t for t in re.split(r"[^A-Za-z]+", clean_nm) if len(t) >= 4 and t.lower() not in ("crystal", "embellished", "metallic", "metal", "glass", "water", "scented", "with", "tower", "shaped", "infused", "stone", "coloured", "colored", "single")]
        found_pos = None
        # Direct full name search
        m_exact = re.search(rf"{re.escape(clean_nm)}\s*:?", c, re.I)
        if m_exact:
            found_pos = (m_exact.start(), m_exact.end())
        else:
            # Find label ending in ':' containing top distinctive tokens
            for m_lbl in re.finditer(r"(?:^|(?<=[.!?]\s)|(?<=\s))([A-Z][A-Za-z0-9 &’'–-]{3,55}):\s+", c):
                lbl_low = m_lbl.group(1).lower()
                if any(t.lower() in lbl_low for t in tokens[:3]):
                    if slot_key == "p2" and positions and m_lbl.start() <= positions[0][0]:
                        continue
                    found_pos = (m_lbl.start(), m_lbl.end())
                    break
        if found_pos:
            positions.append((found_pos[0], found_pos[1], slot_key))

    if len(positions) == 2:
        positions.sort()
        first_txt = clean_ws(c[positions[0][1]:positions[1][0]])
        second_txt = clean_ws(c[positions[1][1]:])
        mapping = {positions[0][2]: first_txt, positions[1][2]: second_txt}
        return mapping.get("p1"), mapping.get("p2")
    if len(positions) == 1:
        only_txt = clean_ws(c[positions[0][1]:])
        if positions[0][2] == "p1":
            return only_txt, None
        return None, only_txt

    # Fallback: split cleanly on "2)" or "The <second>" only if obvious, else attach full text to primary
    return c, None


def extract_rtf_journey_fields(raw_dasha: str | None, name1: str | None, name2: str | None) -> dict[str, Any]:
    """Extract clean Product Description, How to Use, Person/Chapter, Why, Means, Intention, Disclaimer."""
    empty = {
        "gifting": {"desc1": None, "desc2": None, "how1": None, "how2": None, "howRaw": [], "person": None, "why": None, "means": None, "intention": None},
        "self": {"desc1": None, "desc2": None, "how1": None, "how2": None, "howRaw": [], "chapter": None, "why": None, "means": None, "intention": None},
        "disclaimer": None,
        "price": None,
    }
    if not raw_dasha:
        return empty

    # Set price from RTF (strict!)
    pm = re.search(r"\bPRICE\s*:\s*(?:₹|Rs\.?|INR)?\s*([0-9][0-9,]{2,6})\b", raw_dasha, re.I)
    if not pm:
        pm = re.search(r"(?:₹|Rs\.?|INR)\s*([0-9][0-9,]{2,6})\b", raw_dasha, re.I)
    empty["price"] = int(pm.group(1).replace(",", "")) if pm else None

    # Split gifting vs self journey
    j2_m = re.search(r"(?:CUSTOMER\s+JOURNEY\s*0?2|EXPERIENCE\s*0?2|JOURNEY\s*0?2)\s*[—–\-:]?\s*BUYING\s+FOR\s+MYSELF", raw_dasha, re.I)
    if j2_m:
        j1_txt = raw_dasha[:j2_m.start()]
        j2_txt = raw_dasha[j2_m.start():]
    else:
        j1_txt, j2_txt = raw_dasha, ""

    stops_desc = [r"^\s*(?:2\.\s*)?INSIDE\s+THE\s+BOX", r"^\s*What\s+This\s+Gift\s+Means", r"^\s*How\s+to\s+Use", r"^\s*DISCLAIMER"]
    stops_how = [r"^\s*DISCLAIMER", r"^\s*[-–—_]{3,}", r"^\s*(?:CUSTOMER\s+JOURNEY|EXPERIENCE|JOURNEY)\s*0?2"]
    stops_person = [r"^\s*Why\s+This", r"^\s*Product\s+Description", r"^\s*A\s+Closer\s+Look", r"^\s*Luxury\s+Product"]
    stops_why = [r"^\s*Product\s+Description", r"^\s*A\s+Closer\s+Look", r"^\s*Luxury\s+Product", r"^\s*(?:2\.\s*)?INSIDE\s+THE\s+BOX"]
    stops_means = [r"^\s*The\s+Giver'?s\s+Intention", r"^\s*Your\s+(?:Personal\s+)?Intention", r"^\s*How\s+to\s+Use", r"^\s*DISCLAIMER"]
    stops_int = [r"^\s*How\s+to\s+Use", r"^\s*DISCLAIMER", r"^\s*[-–—_]{3,}"]

    for key, chunk in (("gifting", j1_txt), ("self", j2_txt)):
        if not chunk:
            continue
        desc_block = extract_rtf_block(chunk, r"^\s*(?:Product\s+Description|A\s+Closer\s+Look|Luxury\s+Product\s+Description)\s*:?\s*$", stops_desc)
        d1, d2 = parse_item_pair_from_block(desc_block, name1, name2)

        how_block = extract_rtf_block(chunk, r"^\s*How\s+to\s+Use\s*:?\s*$", stops_how)
        h1, h2 = parse_item_pair_from_block(how_block, name1, name2)
        how_raw = [clean_ws(x) for x in (how_block.split("\n") if how_block else []) if clean_ws(x)]

        pc_pat = r"^\s*The\s+Person\s+You['’]?re\s+Gifting\s*:?\s*$" if key == "gifting" else r"^\s*(?:The\s+Chapter\s+You['’]?re\s+In|This\s+Chapter)\s*:?\s*$"
        pc_txt = extract_rtf_block(chunk, pc_pat, stops_person)
        why_txt = extract_rtf_block(chunk, r"^\s*Why\s+This(?:\s+Gift)?\s+Was\s+Chosen(?:\s+for\s+(?:You|Them))?\s*:?\s*$", stops_why)
        means_txt = extract_rtf_block(chunk, r"^\s*What\s+This\s+Gift\s+Means\s*:?\s*$", stops_means)
        int_txt = extract_rtf_block(chunk, r"^\s*(?:The\s+Giver['’]?s\s+Intention|Your\s+(?:Personal\s+)?Intention)\s*:?\s*$", stops_int)

        empty[key] = {
            "desc1": d1, "desc2": d2,
            "how1": h1, "how2": h2,
            "howRaw": how_raw,
            "person" if key == "gifting" else "chapter": pc_txt,
            "why": why_txt,
            "means": means_txt,
            "intention": int_txt,
        }

    disc = extract_rtf_block(raw_dasha, r"^\s*DISCLAIMER(?:\s+NOTE)?\s*:?", [r"^\s*(?:CUSTOMER\s+JOURNEY|EXPERIENCE|JOURNEY)\s*0?2", r"^\s*[-–—_]{3,}", r"\n\n"])
    empty["disclaimer"] = strip_dash_rules(disc)
    return empty


def load_live_catalog_prices() -> dict[str, dict[str, Any]]:
    """Build single verified catalog map from live Medusa DB + brooches.json + specialty products."""
    catalog: dict[str, dict[str, Any]] = {}

    # 1. Local brooches.json (17 brooches with photos & INR prices)
    bpath = ROOT / "backend" / "src" / "modules" / "younoya-astro" / "data" / "brooches.json"
    if bpath.exists():
        for b in json.loads(bpath.read_text(encoding="utf-8")):
            h = b.get("handle")
            if h:
                catalog[h] = {
                    "handle": h,
                    "title": b.get("title"),
                    "price": int(b["price"]) if isinstance(b.get("price"), (int, float)) else None,
                    "photo": b.get("thumbnail"),
                    "source": "brooches.json",
                }

    # 2. Live Medusa DB snapshot (authoritative override!)
    if LIVE_PRODUCTS_CACHE.exists():
        for p in json.loads(LIVE_PRODUCTS_CACHE.read_text(encoding="utf-8")):
            h = p.get("handle")
            if not h:
                continue
            price = None
            for v in (p.get("variants") or []):
                for pr in (v.get("prices") or []):
                    if str(pr.get("currency_code", "")).lower() == "inr" and isinstance(pr.get("amount"), (int, float)):
                        price = int(pr["amount"])
                        break
                if price is not None:
                    break
            prev = catalog.get(h, {})
            catalog[h] = {
                "handle": h,
                "title": p.get("title") or prev.get("title"),
                "price": price if price is not None else prev.get("price"),
                "photo": prev.get("photo") or p.get("thumbnail"),
                "source": "medusa-live",
            }

    # 3. Active specialty storefront products (festival products diwali-wealth-kalash & navratri-shringaar-box archived!)
    catalog.setdefault("money-amplifier-protector-set", {
        "handle": "money-amplifier-protector-set",
        "title": "YOUNOYA Money Amplifier & Protector Set",
        "price": 7799,
        "photo": "/media/money-amplifier/card.webp",
        "source": "moneyAmplifier.js",
    })
    # Ensure archived festival SKUs never attach to active recommendations
    catalog.pop("diwali-wealth-kalash", None)
    catalog.pop("navratri-shringaar-box", None)
    return catalog


def match_live_sku(item_name: str | None, catalog: dict[str, dict[str, Any]]) -> tuple[str | None, int | None, str | None]:
    """Match unambiguous active live SKU handle, confirmed INR price, and real photo.
    Archived festival products (diwali-wealth-kalash, navratri-shringaar-box) are intentionally excluded.
    """
    if not item_name:
        return None, None, None
    low = item_name.lower()
    if "money amplifier" in low or ("tortoise" in low and "hamsa" in low):
        c = catalog["money-amplifier-protector-set"]
        return c["handle"], c["price"], c["photo"]

    if "brooch" in low:
        for pat, handle in EXACT_BROOCH_RULES:
            if re.search(pat, low, re.I):
                c = catalog.get(handle)
                if c:
                    return handle, c.get("price"), c.get("photo")
                return handle, None, None
    return None, None, None


def match_reveal_photo(item_name: str | None) -> str | None:
    if not item_name:
        return None
    low = item_name.lower()
    for pat, path in REVEAL_MEDIA_RULES:
        if re.search(pat, low, re.I):
            return path
    return None


def classify_item_category(name: str | None) -> str | None:
    if not name:
        return None
    low = name.lower()
    if any(k in low for k in ("brooch", "pin", "pendant", "necklace", "bracelet", "ring", "earring", "jewel", "locket", "charm", "cufflink")):
        return "wearable"
    if any(k in low for k in ("bottle", "candle", "itr", "attar", "oil", "incense", "diffuser", "mist", "spray", "perfume", "tea", "shringaar", "potli", "dhoop", "roll-on", "roll on", "scent", "sage", "palo santo", "massager")):
        return "usable"
    return "keepsake"


def extract_item_care_note(item_name: str | None, raw_care_source: str | None) -> str | None:
    if not item_name or not raw_care_source:
        return None
    low_name = item_name.lower()
    active_kws: set[str] = set()
    for token, kw_tuple in CARE_ITEM_KEYWORDS.items():
        if token in low_name or (token == "itr" and ("attar" in low_name or "oil" in low_name)):
            active_kws.update(kw_tuple)
    if not active_kws:
        return None
    sentences = re.split(r"(?<=[.!?])\s+", clean_ws(raw_care_source) or "")
    matched: list[str] = []
    for s in sentences:
        low_s = s.lower()
        if not re.search(r"isolated|dry|wipe|clean|water|dust|damp|care|direct sunlight|trim|heat|keep away|patch[- ]test|moisture|perfume|soft cloth", low_s):
            continue
        if any(k in low_s for k in active_kws):
            if "brooch" in low_name and any(x in low_s for x in ("drinking water", "hydration", "isolated from", "wick", "candle")):
                continue
            if "bottle" in low_name and any(x in low_s for x in ("wick", "candle", "patch-test", "patch test", "skin")):
                continue
            matched.append(s.strip())
    return clean_ws(" ".join(matched)) if matched else None


def extract_vastu_direction(text: str | None) -> str | None:
    if not text:
        return None
    for d in ("North-East", "Northeast", "North-West", "Northwest", "South-East", "Southeast", "South-West", "Southwest", "North", "South", "East", "West"):
        if re.search(rf"\b{re.escape(d)}\b", text, re.I):
            return d.replace("-", "").title().replace("east", "East").replace("west", "West")
    return None


def unwrap_inside_the_box(raw_val: Any) -> dict[str, Any] | None:
    if isinstance(raw_val, dict):
        return raw_val
    if isinstance(raw_val, str):
        s = raw_val.strip()
        if s.startswith("{") and s.endswith("}") and ("'headline'" in s or '"headline"' in s):
            try:
                parsed = ast.literal_eval(s)
                if isinstance(parsed, dict):
                    return parsed
            except Exception:
                try:
                    parsed = json.loads(s)
                    if isinstance(parsed, dict):
                        return parsed
                except Exception:
                    return None
    return None


def is_lead_line_edit_title(title: str | None) -> bool:
    if not title:
        return False
    low = title.lower().strip()
    return (
        low.startswith("for someone ")
        or low.startswith("the person you")
        or low.startswith("for those who ")
        or low.startswith("experience ")
    )


def fix_how_to_use_list(lines: list[str]) -> list[str]:
    out = []
    for ln in lines:
        c = clean_ws(ln)
        if not c:
            continue
        c = re.sub(r"\s+[A-Z][A-Za-z0-9 &’'–-]+:\s*$", "", c).strip()
        if c.endswith(":"):
            c = c[:-1].strip()
        if c:
            out.append(c)
    return out


def extract_docx_lines(docx_path: Path) -> list[str]:
    ns = {"w": "http://schemas.openxmlformats.org/wordprocessingml/2006/main"}
    with zipfile.ZipFile(docx_path) as z:
        root = ET.fromstring(z.read("word/document.xml"))
    body = root.find("w:body", ns)
    lines: list[str] = []
    if body is None:
        return lines
    for child in body:
        tag = child.tag.split("}")[-1]
        if tag == "p":
            parts = []
            for el in child.iter():
                etag = el.tag.split("}")[-1]
                if etag == "t" and el.text:
                    parts.append(el.text)
                elif etag == "br":
                    parts.append("\n")
                elif etag == "tab":
                    parts.append(" ")
            for sub in "".join(parts).split("\n"):
                s = clean_ws(sub)
                if s:
                    lines.append(s)
        elif tag == "tbl":
            lines.append("[TABLE]")
            for tr in child.findall("w:tr", ns):
                cells = [clean_ws(" ".join(x.text for x in tc.findall(".//w:t", ns) if x.text)) or "" for tc in tr.findall("w:tc", ns)]
                lines.append(" | ".join(cells))
            lines.append("[/TABLE]")
    return lines


def parse_price_range(text: str | None) -> dict[str, Any] | None:
    if not text:
        return None
    m = re.search(r"₹\s*([0-9,]+)\s*[–\-]\s*₹?\s*([0-9,]+)", text)
    if not m:
        return None
    return {"min": int(m.group(1).replace(",", "")), "max": int(m.group(2).replace(",", "")), "currency": "INR", "confirmed": False}


def parse_brooch_catalog_docx(docx_path: Path, catalog: dict[str, dict[str, Any]]) -> dict[str, Any]:
    lines = extract_docx_lines(docx_path)
    title_to_handle = {
        "WILD POISE": "wild-poise",
        "PHOENIX RENEWAL- RISE": "the-golden-flight",
        "PHOENIX RENEWAL- FLOURISH": "the-verdant-rising",
        "FLAMINGO GRACE": "flamingo-grace",
        "VIVID TOUCAN MUSE": "vivid-toucan-muse",
        "GOLDEN INSTINCT": "golden-instinct",
        "FIRE & RADIANCE": "fire-and-radiance",
        "FLAMINGO AURA": "flamingo-aura",
        "CAT'S EYE": "cats-eye",
        "THE INNER KINGDOM": "the-inner-kingdom",
    }
    indices = sorted([(i, t) for t in title_to_handle for i, ln in enumerate(lines) if ln.upper() == t.upper()])
    records = []
    for idx, (start, title) in enumerate(indices):
        end = indices[idx + 1][0] if idx + 1 < len(indices) else len(lines)
        chunk = lines[start:end]
        subtitle = chunk[1] if len(chunk) > 1 else None
        section_headers = {"THE SYMBOL", "THE YOUNOYA INTENTION", "ASTROLOGICAL SYMBOLISM", "ASTROLOGICAL GUIDANCE", "WEAR IT / GIFT IT"}
        sections: dict[str, list[str]] = {"intro": []}
        cur = "intro"
        table_row, pack_details = None, None
        for ln in chunk[2:]:
            if ln.startswith("Pack Details:"):
                pack_details = clean_ws(ln.replace("Pack Details:", ""))
                continue
            if ln == "[TABLE]":
                cur = "table"
                continue
            if ln == "[/TABLE]":
                cur = "post"
                continue
            if ln.upper() in section_headers:
                cur = ln.upper()
                sections.setdefault(cur, [])
                continue
            if cur == "table" and "Product Dimension" not in ln and "|" in ln:
                table_row = [clean_ws(x) for x in ln.split("|")]
                continue
            sections.setdefault(cur, []).append(ln)
        dims, weight_g, color, price = None, None, None, None
        if table_row and len(table_row) >= 4:
            dims = table_row[0]
            wm = re.search(r"([0-9]+(?:\.[0-9]+)?)\s*g", table_row[1] or "", re.I)
            weight_g = float(wm.group(1)) if wm else None
            color = table_row[2]
            pm = re.search(r"(?:Rs\.?|₹|INR)\s*([0-9,]+)", table_row[3] or "", re.I)
            price = int(pm.group(1).replace(",", "")) if pm else None
        handle = title_to_handle[title]
        live = catalog.get(handle, {})
        final_price = price if price is not None else live.get("price")
        records.append({
            "handle": handle,
            "name": clean_ws(title),
            "subtitle": clean_ws(subtitle),
            "price": final_price,
            "priceLabel": format_inr_label(final_price),
            "currency": "INR",
            "dimensions": dims,
            "weightG": weight_g,
            "color": color,
            "packDetails": pack_details,
            "photo": live.get("photo"),
            "description": clean_ws(" ".join(sections.get("intro", []))),
            "symbolism": clean_ws(" ".join(sections.get("THE SYMBOL", []))),
            "intentionCopy": clean_ws(" ".join(sections.get("THE YOUNOYA INTENTION", []))),
            "astrologicalSymbolism": clean_ws(" ".join(sections.get("ASTROLOGICAL SYMBOLISM") or sections.get("ASTROLOGICAL GUIDANCE") or [])),
            "wearAndGift": clean_ws(" ".join(sections.get("WEAR IT / GIFT IT", []))),
        })
    return {"schemaVersion": SCHEMA_VERSION, "count": len(records), "brooches": records}


def parse_mercury_and_ketu_docx(docx_path: Path) -> tuple[dict[str, Any], dict[str, Any]]:
    lines = extract_docx_lines(docx_path)
    sign_names = [s[1] for s in SIGNS]
    sign_pat = re.compile(rf"({'|'.join(sign_names)})\s+MOON\s*[×xX]\s*.*?(MERCURY|KETU)\s+DASHA", re.I)
    blocks = [
        (i, m.group(1).lower(), m.group(2).lower())
        for i, ln in enumerate(lines)
        if (m := sign_pat.search(ln)) and len(ln) < 120 and "LUXURY PIECE" not in ln.upper()
    ]
    mercury_signs: dict[str, Any] = {}
    ketu_signs: dict[str, Any] = {}
    world_map_merc = {
        "1": ("love-connection", "LOVE & CONNECTION"),
        "2": ("confidence-power", "CONFIDENCE & PERSONAL POWER"),
        "3": ("vitality-balance", "VITALITY & INNER BALANCE"),
        "4": ("wealth-prosperity", "WEALTH & PROSPERITY"),
    }
    for bi, (start, sign, planet) in enumerate(blocks):
        end = blocks[bi + 1][0] if bi + 1 < len(blocks) else len(lines)
        chunk = lines[start:end]
        if planet == "mercury":
            theme_line = chunk[1] if len(chunk) > 1 else None
            sets: dict[str, Any] = {}
            sec_indices = [(j, sm.group(1)) for j, ln in enumerate(chunk) if (sm := re.match(r"^([1-4])\.\s+", ln))]
            sig_idx = next((j for j, ln in enumerate(chunk) if "MERCURY SIGNATURE" in ln.upper()), None)
            tbl_idx = next((j for j, ln in enumerate(chunk) if ln == "[TABLE]"), len(chunk))
            for k_idx, (sj, num) in enumerate(sec_indices):
                se = sec_indices[k_idx + 1][0] if k_idx + 1 < len(sec_indices) else (sig_idx if sig_idx is not None else tbl_idx)
                sub = chunk[sj:se]
                slug, label = world_map_merc[num]
                set_title, items, keywords, combo_id, narrative_parts, why_chosen = None, [], None, None, [], None
                mode = "head"
                for sl in sub[1:]:
                    low = sl.lower()
                    if low == "your intention": mode = "intention"; continue
                    if low == "why this was chosen for you": mode = "why"; continue
                    if low in ("what’s inside", "what's inside"): mode = "inside"; continue
                    if low.startswith("younoya price"): mode = "price"; continue
                    if low.startswith("internal younoya tags"): mode = "tags"; continue
                    if mode == "head":
                        if " set" in low and set_title is None and len(sl) < 70: set_title = clean_ws(sl)
                        elif not keywords and "•" in sl and len(sl) < 100: keywords = clean_ws(sl)
                        else: narrative_parts.append(sl)
                    elif mode == "intention":
                        keywords = keywords or clean_ws(sl); mode = "idle"
                    elif mode == "why":
                        why_chosen = clean_ws((why_chosen + " " if why_chosen else "") + sl)
                    elif mode == "inside":
                        im = re.match(r"^[12]\)\s*(.+)$", sl)
                        if im: items.append(clean_ws(im.group(1)))
                    elif mode == "tags":
                        cm = re.search(r"Combination ID:\s*([A-Z0-9\-]+)", sl)
                        if cm: combo_id = cm.group(1)
                sets[slug] = {
                    "world": label, "combinationId": combo_id, "setTitle": set_title,
                    "keywords": [clean_ws(x) for x in keywords.split("•") if clean_ws(x)] if keywords else [],
                    "narrative": clean_ws(" ".join(narrative_parts)), "whyChosen": why_chosen,
                    "items": items[:2] if len(items) >= 2 else items + [None] * (2 - len(items)),
                    "price": None, "priceLabel": "Coming Soon",
                }
            lux_text = clean_ws(" ".join(chunk[sig_idx + 1:tbl_idx])) if sig_idx is not None else None
            mercury_signs[sign] = {
                "sign": sign.title(), "theme": clean_ws(theme_line), "sets": sets,
                "signatureAddOn": {"description": lux_text, "suggestedPriceRange": parse_price_range(lux_text), "price": None, "priceLabel": "Coming Soon"},
            }
        else:
            underlying_theme = next((clean_ws(re.sub(r"^underlying theme\s*:\s*", "", ln, flags=re.I)) for ln in chunk[1:4] if ln.lower().startswith("underlying theme")), None)
            cat_specs = [
                ("love-connection", "LOVE & RELATIONSHIPS", r"LOVE\s*&\s*RELATIONSHIPS"),
                ("wealth-prosperity", "FINANCE & PROSPERITY", r"FINANCE\s*&\s*PROSPERITY"),
                ("vitality-balance", "VITALITY & INNER BALANCE", r"VITALITY\s*&\s*INNER\s*BALANCE"),
                ("confidence-power", "CAREER & CONFIDENCE", r"CAREER\s*&\s*CONFIDENCE"),
            ]
            found = sorted([
                (j, slug, label)
                for slug, label, pat in cat_specs
                for j in [next((idx for idx, ln in enumerate(chunk) if re.search(pat, ln, re.I) and len(ln) < 60), None)]
                if j is not None
            ])
            lux_idx = next((j for j, ln in enumerate(chunk) if any(k in ln.upper() for k in ("LUXURY GIFT", "LUXURY ADD-ON", "SIGNATURE LUXURY"))), len(chunk))
            sets = {}
            for k_idx, (sj, slug, label) in enumerate(found):
                se = found[k_idx + 1][0] if k_idx + 1 < len(found) else lux_idx
                sub = chunk[sj:se]
                pair_title = sub[1] if len(sub) > 1 and "WHAT YOU" not in sub[1].upper() else None
                going_through, why_chosen, items, tags, mode = [], [], [], None, "head"
                for sl in sub[1:]:
                    up = sl.upper()
                    if "WHAT YOU MIGHT BE GOING THROUGH" in up: mode = "through"; continue
                    if "WHY THIS WAS CHOSEN" in up: mode = "why"; continue
                    if "WHAT’S INSIDE" in up or "WHAT'S INSIDE" in up: mode = "inside"; continue
                    if up.startswith(("YOUNOYA PRICE", "YOUNOYA GIFTING PROMISE", "#1ST ASTROLOGY")) or sl in ("Premium Quality", "Premium Packaging", "Fast Delivery"): mode = "skip"; continue
                    if up.startswith("INTERNAL TAGS"): mode = "tags"; continue
                    if mode == "through": going_through.append(sl)
                    elif mode == "why": why_chosen.append(sl)
                    elif mode == "inside" and re.match(r"^1\s*[×xX]", sl): items.append(clean_ws(re.sub(r"^1\s*[×xX]\s*", "", sl)))
                    elif mode == "tags":
                        if tags is None: tags = clean_ws(sl)
                        mode = "skip"
                sets[slug] = {
                    "world": label, "pairTitle": clean_ws(pair_title),
                    "goingThrough": clean_ws(" ".join(going_through)), "whyChosen": clean_ws(" ".join(why_chosen)),
                    "items": items[:2] if len(items) >= 2 else items + [None] * (2 - len(items)),
                    "tags": [clean_ws(x) for x in tags.split("|") if clean_ws(x)] if tags else [],
                    "price": None, "priceLabel": "Coming Soon",
                }
            lux_clean = []
            if lux_idx < len(chunk):
                skip_mode = False
                for sl in chunk[lux_idx + 1:]:
                    up = sl.upper()
                    if up.startswith(("ADDITIONAL PRICE", "INTERNAL TAGS", "YOUNOYA GIFTING PROMISE", "#1ST ASTROLOGY")): skip_mode = True; continue
                    if sl in ("Premium Quality", "Premium Packaging", "Fast Delivery"): continue
                    if not skip_mode: lux_clean.append(sl)
            ketu_signs[sign] = {
                "sign": sign.title(), "underlyingTheme": underlying_theme, "sets": sets,
                "signatureAddOn": {"description": clean_ws(" ".join(lux_clean)), "price": None, "priceLabel": "Coming Soon"},
            }
    return (
        {"schemaVersion": SCHEMA_VERSION, "matrix": "mercury-antardasha-x-zodiacs", "signCount": len(mercury_signs), "signs": mercury_signs},
        {"schemaVersion": SCHEMA_VERSION, "matrix": "ketu-dasha-x-zodiacs", "signCount": len(ketu_signs), "signs": ketu_signs},
    )


def main() -> None:
    RASHI_DIR.mkdir(parents=True, exist_ok=True)
    catalog = load_live_catalog_prices()

    rtf_sources: dict[str, Path] = {}
    for folder in (RASHI_DIR / "source-rtfs", CHECK_IT_DIR, ROOT):
        if not folder.exists():
            continue
        for p in folder.glob("*.rtf"):
            m = re.match(r"^(ARIES|TAURUS|GEMINI|CANCER|LEO|VIRGO|LIBRA|SCORPIO|SAGITTARIUS|CAPRICORN|AQUARIUS|PISCES)\b", p.name, re.I)
            if m and m.group(1).lower() not in rtf_sources:
                rtf_sources[m.group(1).lower()] = p

    existing_dir = ROOT / "backend" / "src" / "modules" / "younoya-astro" / "data" / "dashaMatrices"
    existing_matrices = {
        p.name.replace("Dashas.json", "").lower(): json.loads(p.read_text(encoding="utf-8"))
        for p in existing_dir.glob("*Dashas.json")
    } if existing_dir.exists() else {}

    items_catalog: dict[str, dict[str, Any]] = {}
    runtime_signs: dict[str, dict[str, Any]] = {}
    total_sign_bytes = 0
    stats = {"desc_filled": 0, "how_filled": 0, "priced_items": 0, "coming_soon_items": 0, "set_prices": [], "sign_reports": []}

    for sign_lower, sign_upper, sign_abbr, sign_symbol in SIGNS:
        rtf_path = rtf_sources.get(sign_lower)
        rtf_sections = split_rtf_by_dasha(rtf_to_text(rtf_path.read_text(encoding="latin-1", errors="ignore")), sign_upper) if rtf_path else {}
        existing = existing_matrices.get(sign_lower, {})

        # Hoist clean sign disclaimer
        sign_disclaimer = None
        for d_key in DASHAS:
            base = existing.get(d_key.title()) or existing.get(d_key) or existing.get(f"{sign_upper}-{d_key.title()}")
            if isinstance(base, dict) and (cand := strip_dash_rules(base.get("disclaimer"))):
                sign_disclaimer = cand
                break
        if not sign_disclaimer and rtf_sections:
            for sec_txt in rtf_sections.values():
                parsed = extract_rtf_journey_fields(sec_txt, None, None)
                if parsed["disclaimer"]:
                    sign_disclaimer = parsed["disclaimer"]
                    break
        if not sign_disclaimer:
            sign_disclaimer = DEFAULT_DISCLAIMER

        dashas_out: dict[str, Any] = {}
        runtime_dashas: dict[str, Any] = {}
        complete_c, partial_c = 0, 0

        for dasha in DASHAS:
            dasha_title = dasha.title()
            base = existing.get(dasha_title) or existing.get(dasha) or existing.get(f"{sign_upper}-{dasha_title}")
            b = base if isinstance(base, dict) else {}
            raw_section = rtf_sections.get(dasha)

            k_obj = b.get("keepsake") if isinstance(b.get("keepsake"), dict) else {}
            r_obj = b.get("ritual") if isinstance(b.get("ritual"), dict) else {}
            name1 = clean_ws(k_obj.get("name"))
            name2 = clean_ws(r_obj.get("name"))

            rtf_fields = extract_rtf_journey_fields(raw_section, name1, name2)
            exps = b.get("experiences") if isinstance(b.get("experiences"), dict) else {}
            g_exp = exps.get("gifting_someone_else") if isinstance(exps.get("gifting_someone_else"), dict) else {}
            s_exp = exps.get("buying_for_myself") if isinstance(exps.get("buying_for_myself"), dict) else {}
            g_unw = unwrap_inside_the_box(g_exp.get("insideTheBox")) or {}
            s_unw = unwrap_inside_the_box(s_exp.get("insideTheBox")) or {}

            vastu_base = b.get("vastuPlacement") if isinstance(b.get("vastuPlacement"), dict) else {}
            vastu_dir = clean_ws(vastu_base.get("direction")) or extract_vastu_direction(raw_section)
            vastu_room = clean_ws(vastu_base.get("room"))
            vastu_instr = clean_ws(vastu_base.get("instructions"))

            # Build both items with FULL description, item-specific howToUse, photo, live price / Coming Soon!
            items = []
            for idx, (slot_name, src_obj, desc_cand, how_cand) in enumerate([
                ("primary", k_obj, rtf_fields["gifting"]["desc1"] or rtf_fields["self"]["desc1"], rtf_fields["gifting"]["how1"] or rtf_fields["self"]["how1"]),
                ("secondary", r_obj, rtf_fields["gifting"]["desc2"] or rtf_fields["self"]["desc2"], rtf_fields["gifting"]["how2"] or rtf_fields["self"]["how2"]),
            ]):
                nm = clean_ws(src_obj.get("name"))
                cat = classify_item_category(nm)
                role = clean_ws(src_obj.get("role"))
                sku_handle, live_price, live_photo = match_live_sku(nm, catalog)
                slug = sku_handle if sku_handle else (slugify(nm) if nm else None)
                photo = live_photo or match_reveal_photo(nm)
                desc = clean_ws(desc_cand) or clean_ws(src_obj.get("description"))
                how_item = clean_ws(how_cand) or clean_ws(src_obj.get("howToUse"))
                if how_item:
                    how_item = re.sub(r"\s+[A-Z][A-Za-z0-9 &’'–-]+:\s*$", "", how_item).strip()
                    if how_item.endswith(":"):
                        how_item = how_item[:-1].strip() or None
                care_src = how_item or vastu_instr
                care = extract_item_care_note(nm, care_src)

                if desc:
                    stats["desc_filled"] += 1
                if how_item:
                    stats["how_filled"] += 1
                if nm:
                    if live_price is not None:
                        stats["priced_items"] += 1
                    else:
                        stats["coming_soon_items"] += 1

                p_label = format_inr_label(live_price)
                item_obj = {
                    "slot": slot_name,
                    "name": nm,
                    "slug": slug,
                    "category": cat,
                    "role": role,
                    "skuHandle": sku_handle,
                    "price": live_price,
                    "priceLabel": p_label,
                    "photo": photo,
                    "description": desc,
                    "howToUse": how_item,
                    "careNote": care,
                }
                items.append(item_obj)

                # Merge into global items_catalog (so EVERY recommended item has a full Product Page!)
                if slug and nm:
                    prev = items_catalog.get(slug)
                    if not prev:
                        items_catalog[slug] = {
                            "slug": slug,
                            "name": nm,
                            "category": cat,
                            "role": role,
                            "skuHandle": sku_handle,
                            "price": live_price,
                            "priceLabel": p_label,
                            "photo": photo,
                            "description": desc,
                            "howToUse": how_item,
                            "careNote": care,
                            "disclaimer": sign_disclaimer,
                            "editions": [f"{sign_lower}:{dasha}"],
                        }
                    else:
                        if not prev["description"] and desc:
                            prev["description"] = desc
                        if not prev["howToUse"] and how_item:
                            prev["howToUse"] = how_item
                        if not prev["careNote"] and care:
                            prev["careNote"] = care
                        if not prev["photo"] and photo:
                            prev["photo"] = photo
                        if prev["price"] is None and live_price is not None:
                            prev["price"] = live_price
                            prev["priceLabel"] = p_label
                        ed_key = f"{sign_lower}:{dasha}"
                        if ed_key not in prev["editions"]:
                            prev["editions"].append(ed_key)

            raw_title = clean_ws(b.get("collection") or b.get("setTitle"))
            edit_title = None if is_lead_line_edit_title(raw_title) else raw_title
            tagline = clean_ws(b.get("tagline") or g_exp.get("tagline"))
            pair_summary = clean_ws(" + ".join([x for x in (name1, name2) if x])) or None

            # Tier 1 Set price (RTF/sheet confirmed ONLY!) -> else null + "Coming Soon"
            set_price = b.get("price") if isinstance(b.get("price"), int) else rtf_fields["price"]
            if set_price is not None:
                stats["set_prices"].append((sign_lower, dasha, set_price))
            set_price_label = format_inr_label(set_price)

            def build_journey(jkey: str, exp: dict[str, Any], unw: dict[str, Any], rf: dict[str, Any]) -> dict[str, Any]:
                is_self = jkey == "self"
                lead = clean_ws(exp.get("dedication")) or (
                    "Honour the chapter you're in and who you're becoming." if is_self
                    else "Chosen to celebrate who they are today and what lies ahead."
                ) if raw_section else None
                ch_title = "The Chapter You're In" if is_self else "The Person You're Gifting"
                ch_text = clean_ws(rf.get("chapter" if is_self else "person")) or clean_ws(exp.get("chapterText"))
                why_text = clean_ws(rf.get("why")) or clean_ws(exp.get("whyChosen"))
                means_text = clean_ws(rf.get("means")) or clean_ws(exp.get("whatThisGiftMeans") or unw.get("whatThisGiftMeans"))
                int_head = "Your Personal Intention" if is_self else "The Giver's Intention"
                int_quote = clean_ws(rf.get("intention")) or clean_ws(exp.get("intentionStatement") or unw.get("intentionStatement"))
                card_head = clean_ws(unw.get("headline") or exp.get("headline"))
                if card_head and card_head.startswith("{") and "'headline'" in card_head:
                    card_head = None
                htu_steps = fix_how_to_use_list(clean_list(exp.get("howToUse") or unw.get("howToUse") or rf.get("howRaw")))
                return {
                    "leadLine": lead,
                    "chapterTitle": ch_title,
                    "chapterText": ch_text,
                    "chapterSummary": compress_copy(ch_text, 24),
                    "whyChosen": why_text,
                    "whyChosenSummary": compress_copy(why_text, 24),
                    "whatThisGiftMeans": means_text,
                    "meaningSummary": compress_copy(means_text, 22),
                    "intentionHeading": int_head,
                    "intentionQuote": int_quote,
                    "intentionSummary": compress_copy(int_quote, 22),
                    "cardHeadline": card_head,
                    "howToUse": htu_steps,
                }

            g_journey = build_journey("gifting", g_exp, g_unw, rtf_fields["gifting"])
            s_journey = build_journey("self", s_exp, s_unw, rtf_fields["self"])

            # Pre-compressed Recommendation Tile payload (matches Example #9 hierarchy!)
            def build_tile(j: dict[str, Any], is_self: bool) -> dict[str, Any]:
                return {
                    "lead": compress_copy(j["leadLine"], 16),
                    "title": edit_title,
                    "tagline": compress_copy(tagline, 14),
                    "pair": pair_summary,
                    "contextLabel": "The Chapter You're In" if is_self else "The Person You're Gifting",
                    "context": j["chapterSummary"],
                    "means": j["meaningSummary"],
                    "intentionLabel": j["intentionHeading"],
                    "intention": j["intentionSummary"],
                    "why": j["whyChosenSummary"],
                }

            if raw_section and b and any(it["name"] for it in items):
                d_status = "complete"; complete_c += 1
            elif raw_section or b:
                d_status = "partial"; partial_c += 1
            else:
                d_status = "pending"

            dasha_entry = {
                "combinationId": f"{sign_abbr}-{PLANET_CODE[dasha]}-HAMPER-01",
                "status": d_status,
                "editTitle": edit_title,
                "tagline": tagline,
                "theme": clean_ws(b.get("emotionalTheme")),
                "keywords": clean_list(b.get("keywords")),
                "productsSummary": pair_summary,
                "price": set_price,
                "priceLabel": set_price_label,
                "vastu": {"direction": vastu_dir, "room": vastu_room},
                "items": items,
                "journeys": {"gifting": g_journey, "self": s_journey},
                "tile": {"gifting": build_tile(g_journey, False), "self": build_tile(s_journey, True)},
            }
            dashas_out[dasha] = dasha_entry

            if d_status != "pending":
                runtime_dashas[dasha] = {
                    "id": dasha_entry["combinationId"],
                    "editTitle": edit_title,
                    "tagline": tagline,
                    "keywords": dasha_entry["keywords"],
                    "productsSummary": pair_summary,
                    "price": set_price,
                    "priceLabel": set_price_label,
                    "vastu": dasha_entry["vastu"],
                    "items": [
                        {"slot": it["slot"], "name": it["name"], "slug": it["slug"], "category": it["category"], "role": it["role"], "skuHandle": it["skuHandle"], "price": it["price"], "priceLabel": it["priceLabel"], "photo": it["photo"]}
                        for it in items
                    ],
                    "tile": dasha_entry["tile"],
                    "journeys": {
                        "gifting": {k: g_journey[k] for k in ("leadLine", "chapterTitle", "chapterText", "whyChosen", "whatThisGiftMeans", "intentionHeading", "intentionQuote", "cardHeadline", "howToUse")},
                        "self": {k: s_journey[k] for k in ("leadLine", "chapterTitle", "chapterText", "whyChosen", "whatThisGiftMeans", "intentionHeading", "intentionQuote", "cardHeadline", "howToUse")},
                    },
                }

        sign_status = "complete" if complete_c == 9 else ("partial" if (complete_c + partial_c) > 0 else "pending")
        payload = {
            "schemaVersion": SCHEMA_VERSION,
            "sign": sign_lower.title(),
            "signCode": sign_upper,
            "signSymbol": sign_symbol,
            "status": sign_status,
            "disclaimer": sign_disclaimer,
            "dashas": dashas_out,
        }
        out_path = RASHI_DIR / f"{sign_lower}.json"
        out_path.write_text(json.dumps(payload, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
        sz = out_path.stat().st_size
        total_sign_bytes += sz
        stats["sign_reports"].append({"sign": sign_lower, "status": sign_status, "complete": complete_c, "partial": partial_c, "fileKB": round(sz / 1024, 1)})
        if runtime_dashas:
            runtime_signs[sign_lower] = {"sign": sign_lower.title(), "signSymbol": sign_symbol, "disclaimer": sign_disclaimer, "dashas": runtime_dashas}

    # Write items-catalog.json (single source for Product Pages of ALL recommended items!)
    ic_payload = {"schemaVersion": SCHEMA_VERSION, "count": len(items_catalog), "items": dict(sorted(items_catalog.items()))}
    (RASHI_DIR / "items-catalog.json").write_text(json.dumps(ic_payload, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

    # Write lean frontend runtime bundle (powers Results Page + Product Page directly!)
    FRONTEND_DATA_DIR.mkdir(parents=True, exist_ok=True)
    rt_payload = {"schemaVersion": SCHEMA_VERSION, "defaultDisclaimer": DEFAULT_DISCLAIMER, "signs": runtime_signs, "items": ic_payload["items"]}
    rt_path = FRONTEND_DATA_DIR / "rashiRuntime.json"
    rt_path.write_text(json.dumps(rt_payload, separators=(",", ":"), ensure_ascii=False) + "\n", encoding="utf-8")

    # Companion DOCX catalogs
    brooch_docx = CHECK_IT_DIR / "YOUNOYA_Brooch_Collection_Updated_Dimensions_Weights_Pricing.docx"
    if brooch_docx.exists():
        (RASHI_DIR / "brooch-catalog.json").write_text(json.dumps(parse_brooch_catalog_docx(brooch_docx, catalog), indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    mk_docx = CHECK_IT_DIR / "YOUNOYA_Mercury_Antardasha_x_Zodiacs_Revised (1).docx"
    if mk_docx.exists():
        merc_obj, ketu_obj = parse_mercury_and_ketu_docx(mk_docx)
        (RASHI_DIR / "mercury-intentions.json").write_text(json.dumps(merc_obj, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
        (RASHI_DIR / "ketu-intentions.json").write_text(json.dumps(ketu_obj, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

    report = {
        "schemaVersion": SCHEMA_VERSION,
        "totalSignKB": round(total_sign_bytes / 1024, 1),
        "runtimeBundleKB": round(rt_path.stat().st_size / 1024, 1),
        "uniqueCuratedItems": len(items_catalog),
        "itemsWithDescription": sum(1 for x in items_catalog.values() if x["description"]),
        "itemsWithHowToUse": sum(1 for x in items_catalog.values() if x["howToUse"]),
        "itemsWithPhoto": sum(1 for x in items_catalog.values() if x["photo"]),
        "itemsWithLivePrice": sum(1 for x in items_catalog.values() if x["price"] is not None),
        "itemsComingSoon": sum(1 for x in items_catalog.values() if x["price"] is None),
        "dashaSlotsWithDesc": stats["desc_filled"],
        "dashaSlotsWithHowTo": stats["how_filled"],
        "dashaSlotsPriced": stats["priced_items"],
        "dashaSlotsComingSoon": stats["coming_soon_items"],
        "confirmedSetPrices": [{"sign": s, "dasha": d, "price": p} for s, d, p in stats["set_prices"]],
        "signs": stats["sign_reports"],
    }
    (RASHI_DIR / "_audit_report.json").write_text(json.dumps(report, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(report, indent=2))


if __name__ == "__main__":
    main()
