"""Turn the Readymag project export (_source/project.json) into data.js for the local renderer.

Run from volume-site/:  python -I _tools/build.py
"""
import json, os, re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src = json.load(open(os.path.join(ROOT, '_source', 'project.json'), encoding='utf-8'))
mag = src['mag']
amap = json.load(open(os.path.join(ROOT, '_source', 'assetmap.json')))

PAGE_URI = {p['_id']: p['uri'] for p in mag['pages']}
LAYOUT = ['x', 'y', 'w', 'h', 'z', 'hidden', 'cropX', 'cropY', 'cropW', 'cropH', 'originalW', 'originalH',
          'fixed_position', 'is_full_width', 'is_full_height', 'angle', 'opacity']
DROP = {'_id', '__v', 'pid', 'originId', 'pack_id', 'checksum', 'blurHash', 'viewport_phone_portrait',
        'viewport_tablet_portrait', 'name', 'is_locked', '_variationY', 'noun_url', 'noun_id', 'rm_id',
        'firstFrameLambdaUrl', 'totalSize', 'lightbox', 'modifiers', 'flags', 'version', '_hidden', '_z',
        'raster2xUrl', 'raster3xUrl', 'textDirection'}


# Design system: one typeface for the whole site. Live text set in any other family is moved onto it here,
# so the Readymag export stays untouched. (Code embeds get the same font in rm.js.)
SYSTEM_FONT = 'custom_75223'  # "Retro Gaming"
OFF_SYSTEM_FONTS = {'Inter', 'Arial', 'Roboto', 'Georgia', 'Navigo'}


def systemize_text(w):
    for s in w.get('styles') or []:
        iv = s.get('inlineStyles') or {}
        keys, vals = iv.get('keys', []), iv.get('values', [])
        if 'FONT_FAMILY' not in keys:
            continue
        # values are shared by index across ranges; swap the family values in place
        for r in iv.get('styles', []):
            for pair in r['styles']:
                ki, vi = map(int, pair.split(';'))
                if keys[ki] == 'FONT_FAMILY' and vals[vi] in OFF_SYSTEM_FONTS:
                    vals[vi] = SYSTEM_FONT
        # weights/variable axes made for Inter don't exist in the pixel font
        for k, v in list(zip(keys, vals)):
            if k == 'FONT_VARIABLE':
                vals[keys.index(k)] = ''


def local(url):
    if not isinstance(url, str):
        return url
    return 'rm/' + amap[url] if url in amap else url


def link(w):
    l = w.get('clickLink')
    if not l or l == '__rm_anchor':
        return None
    if l in PAGE_URI:
        return {'href': '#' + PAGE_URI[l], 'target': '_self'}
    if re.fullmatch(r'[0-9a-f]{24}', l):
        return None  # page that no longer exists
    return {'href': l, 'target': w.get('clickTarget') or '_self'}


SNIPPET_FIX = [
    # the typing script ships with the site
    ('https://cdn.jsdelivr.net/npm/typed.js@2.0.12', 'rm/typed-2.0.12.js'),
    # the boot password redirected to the Readymag preview; go to the local home page instead
    ("window.location.href = 'https://my.readymag.com/edit/4563037/preview/zuhause/';",
     "window.top.location.hash = '#zuhause';"),
    ("window.location.href = url;", "window.top.location.href = url;"),
    # both Enter handlers fire; keep the search redirect from racing the password (a hash change can't cancel it)
    ("if (searchText.trim() !== '') {", "if (searchText.trim() !== '' && searchText.trim().toLowerCase() !== 'v01um3') {"),
    # Retro Gaming runs ~30% wider than the Times/Arial fallback these embeds were sized with:
    # the boot placeholder clipped on the 268px phone embed, the manifesto overflowed its 480x360 box
    ("      color: white; /* Set the font color to black */\n    }\n\n\n  </style>",
     "      color: white; /* Set the font color to black */\n    }\n    @media (max-width: 300px) { #search-input { font-size: 11px; } }\n\n\n  </style>"),
    ("font-size:100%;", "font-size:12px; line-height:1.35;"),
]


def clean(w):
    t = w['type']
    out = {k: v for k, v in w.items() if k not in DROP and v not in ('', None)}
    out['id'] = w['_id']
    if t == 'picture':
        out['src'] = local(w['picture']['url'])
        out.pop('picture', None)
        for k in ('clickLink', 'clickPage', 'clickTarget', 'scale', 'ratio', 'alt', 'anchor_link_pos'):
            out.pop(k, None)
    elif t == 'shape':
        if w.get('rasterUrl'):
            out['src'] = local(w.get('raster2xUrl') or w['rasterUrl'])
        out.pop('rasterUrl', None)
    elif t == 'shots':
        sid = w['basePath'].rsplit('/', 1)[1]
        out['frames'] = f'rm/shots/{sid}/'
        out.pop('basePath', None)
    elif t == 'iframe':
        code = w.get('code', '')
        for a, b in SNIPPET_FIX:
            code = code.replace(a, b)
        out['code'] = code
        for k in list(out):
            if k.startswith('full_') or k in ('options', 'clear_content', 'use_iframe'):
                out.pop(k)
    elif t == 'background':
        out = {'type': 'background', 'color': w.get('color', '000000'), 'opacity': w.get('opacity', 1)}
        sel = w.get('selectedType') or ('video' if (w.get('video') or {}).get('url') else 'color')
        pic = (w.get('picture') or {}).get('url')
        if sel == 'picture' and pic:
            out['src'] = local(pic)
        vid = (w.get('video') or {}).get('url')
        if sel == 'video' and vid:
            out['video'] = 'rm/bg-' + PAGE_URI[w['pid']] + '.mp4'  # downloaded from v-p.rmcdn.net/<url>
            out['videoOpacity'] = (w['video'].get('opacity', 100)) / 100
            out['loop'] = w['video'].get('loop', True)
        return out
    elif t == 'button':
        out = {k: v for k, v in out.items() if not k.startswith(('current-', 'icon', 'hover-icon'))}
        if out.get('font-family') in OFF_SYSTEM_FONTS:
            out['font-family'] = SYSTEM_FONT
    elif t == 'text':
        out['styles'] = json.loads(json.dumps(w.get('styles') or []))
        systemize_text(out)
    lk = link(w)
    if lk:
        out['link'] = lk
    for k in ('clickLink', 'clickPage', 'clickTarget'):
        out.pop(k, None)
    if w.get('animation'):
        out['animation'] = [{k: a.get(k) for k in ('type', 'steps', 'trigger', 'loop')} for a in w['animation']]
    ph = w.get('viewport_phone_portrait') or {}
    phone = {k: ph[k] for k in LAYOUT if k in ph}
    if 'picture' in ph and t == 'picture':
        phone['src'] = local(ph['picture']['url'])
    if phone:
        out['phone'] = phone
    return out


# global widgets live on one page but show on every page, with a per-page z (_z) and per-page hiding (_hidden)
GLOBAL = [w for p in mag['pages'] for w in p['wids'] if w.get('is_global')]

pages = []
for p in mag['pages']:
    if p.get('hidden'):
        continue
    ph = p.get('viewport_phone_portrait') or {}
    wids = [clean(w) for w in p['wids'] if not w.get('is_global')]
    for g in GLOBAL:
        if p['_id'] in (g.get('_hidden') or []):
            continue
        c = clean(g)
        zs = {z['pid']: z['value'] for z in g.get('_z') or []}
        c['z'] = zs.get(p['_id'], zs.get('default', g.get('z')))
        wids.append(c)
    pages.append({'uri': p['uri'], 'title': p.get('title') or p['uri'], 'height': p['height'],
                  'phoneHeight': ph.get('height') or p['height'], 'wids': wids})

# ---------- Phase 2: colour tokens ----------
# Volume Browser palette (mirrored as CSS variables in shell.css). Live colours in the export are snapped onto it;
# colours baked into PNG exports can't be touched here (that's phase 3).
TOKENS = {
    'bg': '000000',     # page / terminal black
    'panel': '0C0C0C',  # browser chrome
    'raised': '161616', # header bar, cards, inactive tabs
    'line': '3A3A3A',   # dividers
    'text': 'D9D9D9',   # cmd grey
    'red': 'FF2A2A',    # the one accent: links, active tab, buttons
}


def tok(hexa):
    """Snap an RRGGBB(AA) colour onto the token palette, keeping Readymag's alpha suffix."""
    if not isinstance(hexa, str) or len(hexa) < 6:
        return hexa
    h, a = hexa[:6].upper(), hexa[6:]
    r, g, b = (int(h[i:i + 2], 16) for i in (0, 2, 4))
    if r >= 0xA0 and g < 0x70 and b < 0x90:
        return TOKENS['red'] + a                      # every red (FF0000, C80000, FF3B62 ...)
    if h in ('000000', 'FFFFFF'):
        return h + a
    if max(r, g, b) < 0x30:
        return TOKENS['raised'] + a                   # 161616 / 1C1C1C / 0E0E0E
    if abs(r - g) < 12 and abs(g - b) < 12 and max(r, g, b) < 0xC0:
        return TOKENS['line'] + a                     # mid greys (919191 dividers)
    if abs(r - g) < 12 and abs(g - b) < 12:
        return h + a                                  # light greys stay (EFEFEF etc.)
    return TOKENS['red'] + a                          # off-system hues (cyan, green) -> accent


def tokenize(w):
    t = w['type']
    if t == 'shape':
        for k in ('bg_color', 'color'):
            if k in w: w[k] = tok(w[k])
    elif t == 'button':
        for k in list(w):
            if k.endswith('color') and isinstance(w[k], str): w[k] = tok(w[k])
    elif t == 'text':
        for s in w.get('styles') or []:
            iv = s.get('inlineStyles') or {}
            for i, k in enumerate(iv.get('keys', [])):
                if k == 'COLOR':
                    for r in iv.get('styles', []):
                        for pair in r['styles']:
                            ki, vi = map(int, pair.split(';'))
                            if ki == i: iv['values'][vi] = tok(iv['values'][vi])
    elif t == 'form':
        # the order button was cyan with a green hover: make it the red accent, filled on hover
        w['style-colored-button-default'].update({'color': TOKENS['red'], 'opacity': 0, 'border-color': TOKENS['red'],
                                                  'text-color': TOKENS['red'], 'border-width': 3})
        w['style-colored-button-hover'].update({'color': TOKENS['red'], 'opacity': 100, 'border-color': TOKENS['red'],
                                                'text-color': TOKENS['bg']})


# ---------- Volume Browser: Settings becomes a cmd window ----------
# On each page the Settings tab image triggers a panel (random page, instagram, music embed). The panel is dropped;
# the trigger opens the shell's cmd window instead, and the music moves to one player that survives page changes.
for page in pages:
    for w in page['wids']:
        tokenize(w)
    audio = [w for w in page['wids'] if w['type'] == 'iframe' and 'myAudio' in w.get('code', '')]
    if not audio:
        continue
    trig = {t for a in audio[0].get('animation', []) for t in (a.get('trigger') or [])}
    for w in page['wids']:
        if w.get('id') in trig:
            w['role'] = 'settings'
        elif any(a['type'] == 'click' and set(a.get('trigger') or []) & trig for a in w.get('animation') or []):
            w['role'] = 'settingsPanel'

# ---------- Phase 3: live UI instead of PNG exports ----------
# Pictures that were really text (tabs, cards, results, windows, articles) become `ui` widgets rendered by ui.js.
# Position, size, z, links and animations stay those of the original widget, so behaviour is unchanged.
TAB_AT = {186: ('All', 'all'), 224: ('Images', 'images'), 279: ('Videos', 'videos'), 333: ('News', 'news'),
          374: ('Shopping', 'shopping'), 443: ('Maps', 'maps'), 490: ('Settings', 'settings')}
SCI = 'volume://scholar'
HOME = {
    (187, 102): ('translate', {}),
    (183, 428): ('imageBlock', {}),
    (191, 653): ('result', {'fav': 'V', 'site': 'Vikipedia', 'url': 'volume://viki/volume', 'title': 'Volume', 'style': 'red',
                            'body': ['Volume is a project which started when I was 15 years old and has', 'changed to become more of a process driven adventure.',
                                     'Volume (disambiguation) · Unit · Specific volume · Volumetric flow']}),
    (199, 728): ('result', {'fav': 'gold', 'site': 'Scientific Volume', 'url': SCI + '/trauma', 'title': 'Trauma',
                            'body': ['Trauma is something that matters to all of us. Trauma prevents', 'us from being present, we simply react based on our past.']}),
    (199, 801): ('result', {'fav': 'gold', 'site': 'Scientific Volume', 'url': SCI + '/trust', 'title': 'Trust', 'style': 'u',
                            'body': ['Trust is when there is no doubt, no requestioning, no feeling', 'hindering the knowing that it should be the way it is.']}),
    (199, 869): ('result', {'fav': 'gold', 'site': 'Scientific Volume', 'url': SCI + '/trauma', 'title': 'Understanding Collective Trauma', 'style': 'u',
                            'body': ['Collective trauma is what affects us all and connects us deeply', 'together. We are conditioned by our trauma and thus make', 'decisions based on our fear system.']}),
    (200, 946): ('relatedHead', {}),
    (192, 1076): ('more', {}),
}
PILLS = {(361, 964): 'what is volume?', (200, 965): 'volume formula', (199, 994): 'volume sound', (361, 994): 'what is volume in measurement',
         (198, 1020): 'Volume in maths', (361, 1020): 'volume unit', (360, 1046): 'volume examples', (199, 1046): 'volume - chemistry'}
_V = {
    1: dict(title='Trauma T-shirt', rating='4.3', reviewIcon='cursor', reviews='781', price='24.99.-', seller='Volume', delivery='meetup delivery', quality='(2.2K)'),
    2: dict(title='Trust T-shirt', rating='4.2', reviewIcon='star', reviews='860', price='24.99.-', seller='Volume', delivery='meetup delivery', quality='(468)', buy=True),
    3: dict(title='Trauma T-shirt', rating='4.2', reviewIcon='star', reviews='1,375', price='24.99.-', was='50.00.-', seller='volumedesigns', delivery='meetup delivery'),
    4: dict(title='Trust T-shirt', rating='4.3', reviewIcon='cursor', reviews='1,159', price='24.99.-', seller='vOlume - thrifty.1', delivery='Delivery by Wed, J', buy=True),
}
CARD_VARIANTS = [1, 2, 3, 4, 2, 1, 4, 3, 1, 2, 3, 4, 2, 1, 4, 3]  # reading order, as in the exports
WIN = {  # frame PNG -> where the frame and its title bar sat inside the widget box (measured from the exports)
    'image-74220c46-4ae3-46f3-a539-0579ee270a80.png': {'inset': [0, 0, 0, 0], 'bar': [8, 39.2]},
    'image-82493ce8-d20b-4945-9ef7-36dea3b14f7d.png': {'inset': [9, 6, 9, 9], 'bar': [14, 40]},
}
WIN_X = 'image-0fac2603-08c7-4d1f-b924-f1fb39a3ed5d.png'
WIN_OK = 'image-33e975f5-7bcc-4f26-b197-40cff6193b61.png'
CERTS = {'image-b36cbf26-02a6-4db4-9bfc-43204d8f2cb9.png', 'image-99fd6cf8-c2c1-4646-b070-63b7e84e9423.png',
         'image-52595767-7a8a-4f67-b44c-7ef12e157a89.png', 'image-e0aae5d6-2f2a-4a3a-b2ab-3fcb4c2269d1.png'}
ABSTRACT = {
    'trustdef': ('Trust', ['Trust is when there is no doubt, no requestioning, no feeling hindering the knowing that it should be the way it is. It is the surrender of trying to understand.',
                           'Trust is letting go and letting things fall into place. When the path finds itself.',
                           'Trust is the acceptance of how things are. Accepting the exterior state while being aware of your inner state. Because the exterior state is only a reflection of your inner state. Your awareness and mindset shape your reality.',
                           'Trust is the truth, the essence of being connected to the inner self.',
                           'Trust is based on the relationship you have with yourself.',
                           'Love yourself for who you are and trust yourself in loving you.']),
    'traumadef': ('Trauma', ['Trauma is something that matters to all of us. Trauma prevents us from being present, we simply react based on our past. Not only did most of us experience traumatic situations in the past, but we are born into a traumatized world. Our societal matrix is tarnished by our individual, ancestral and collective trauma. We carry the pain of our ancestors which stays frozen as long as it stays unconscious. If our ancestors were not in peace, we can’t be. Many of the biggest challenges we face today are from frozen and unresolved collective and ancestral traumata. We not only carry our own backpack, but we also carry the ones of our parents which included the backpacks of their parents. Collective trauma is what affects us all and connects us deeply together.',
                             'Collective trauma is still happening today, may that be through socioeconomic, political, financial or climate crises. Trauma still plays a significant role because it shapes our reality and the way we choose to live. We are conditioned by our trauma and thus make decisions based on our fear system out of an instinct to survive. It is important to identify where these traumas come from and make them aware in our daily life. So that we can start deciding and creating our own future instead of being led by the transgenerational fear system.']),
}


def to_ui(w, kind, props):
    w['type'] = 'ui'; w['kind'] = kind; w['props'] = props
    for k in ('cropX', 'cropY', 'cropW', 'cropH', 'originalW', 'originalH', 'border_radius'):
        w.pop(k, None)
    if 'phone' in w:
        for k in ('src', 'cropX', 'cropY', 'cropW', 'cropH', 'originalW', 'originalH'):
            w['phone'].pop(k, None)


converted = 0
for page in pages:
    u = page['uri']
    pics = [w for w in page['wids'] if w['type'] == 'picture']
    cards = sorted([w for w in pics if u == 'shopping' and round(w['w']) == 169], key=lambda w: (round(w['y']), w['x']))
    for w in pics:
        name, at = os.path.basename(w['src']), (round(w['x']), round(w['y']))
        if 78 <= round(w['y']) <= 84 and round(w['h']) in (16, 17) and round(w['x']) in TAB_AT:
            label, icon = TAB_AT[round(w['x'])]; to_ui(w, 'tab', {'label': label, 'icon': icon})
        elif u == 'zuhause' and at in HOME:
            to_ui(w, *HOME[at])
        elif u == 'zuhause' and at in PILLS:
            to_ui(w, 'pill', {'text': PILLS[at]})
        elif u == 'shopping' and at == (0, 111):
            to_ui(w, 'filters', {})
        elif w in cards:
            props = dict(_V[CARD_VARIANTS[cards.index(w)]], photo=w['src']); to_ui(w, 'product', props)
        elif name in WIN:
            to_ui(w, 'win', WIN[name])
        elif name == WIN_X:
            to_ui(w, 'winX', {})
        elif name == WIN_OK:
            to_ui(w, 'winOk', {})
        elif name in CERTS:
            w['role'] = 'invert'; continue
        elif u in ABSTRACT and round(w['w']) == 1024:
            title, abstract = ABSTRACT[u]
            # the long Trauma text needs a smaller size to stay inside its 523px page in the pixel font
            to_ui(w, 'article', {'title': title, 'abstract': abstract, 'absSize': 6 if u == 'traumadef' else 8})
        else:
            continue
        converted += 1
print('phase 3: pictures turned into live UI:', converted)

MUSIC = re.search(r'<source src="([^"]+)"', next(w['code'] for p in pages for w in p['wids']
                                                   if w['type'] == 'iframe' and 'myAudio' in w.get('code', ''))).group(1)

# ---------- Volume Browser pages: search, videos, images, shop, Δ, maps ----------
GRID = json.load(open(os.path.join(ROOT, 'rm', 'grid', 'grid.json'), encoding='utf-8'))
P = {p['uri']: p for p in pages}


def add_ui(page, wid, kind, box, phone, z, props=None, cls=None):
    x, y, w_, h = box
    px_, py, pw, ph_ = phone
    item = {'id': wid, 'type': 'ui', 'kind': kind, 'props': props or {}, 'x': x, 'y': y, 'w': w_, 'h': h, 'z': z,
            'phone': {'x': px_, 'y': py, 'w': pw, 'h': ph_, 'z': z}}
    if cls:
        item['cls'] = cls
    page['wids'].append(item)
    return item


for page in pages:
    for w in page['wids']:
        # every search bar becomes a live one that answers (answers.js) instead of leaving for DuckDuckGo
        if w['type'] == 'iframe' and 'id="search-input"' in w.get('code', ''):
            kind = 'bootSearch' if 'Search Volume or type a URL' in w['code'] else 'search'
            w.pop('code'); to_ui(w, kind, {})
            w['z'] = 900
            if 'phone' in w:
                w['phone']['z'] = 900
        if w.get('kind') == 'tab':
            if w['props']['label'] == 'Videos':      # plays in a window now
                w['role'] = 'video'; w.pop('link', None)
            if w['props']['label'] == 'News':        # News is the Δ definition now
                w['props'] = {'label': 'Define', 'icon': 'delta', 'tight': True}
        if (w.get('link') or {}).get('href') == '#def':
            w['link']['href'] = '#news'

# Images: the meme stream becomes a Google-style grid of the collection
p = P['bilder']
p['wids'] = [w for w in p['wids'] if not (w['type'] == 'picture' and w['y'] > 200)]
add_ui(p, 'vb-grid', 'imageGrid', (40, 124, 944, 500), (8, 100, 304, 400), 330)
p['height'] = 660; p['phoneHeight'] = 520

# Shopping: filter column + 16 card widgets become one interactive shop
p = P['shopping']
cards = sorted([w for w in p['wids'] if w.get('kind') == 'product'], key=lambda w: (round(w['y']), w['x']))
shop_cards = [dict(w['props'], uri=w['link']['href'].lstrip('#')) for w in cards]
p['wids'] = [w for w in p['wids'] if w.get('kind') not in ('product', 'filters')
             and not (w['type'] == 'text' and any(b['text'] == 'All results' for b in w.get('blocks', [])))]
add_ui(p, 'vb-shop', 'shop', (16, 116, 992, 700), (6, 96, 308, 500), 330, {'cards': shop_cards})
p['height'] = 860; p['phoneHeight'] = 620

# News becomes volume://define/delta; the separate def page merges into it
p = P['news']
p['wids'] = [w for w in p['wids'] if not (w['type'] == 'text' and 'Kinda crazy' in ' '.join(b['text'] for b in w.get('blocks', [])))
             and not (w['type'] == 'picture' and w['y'] > 200)]
add_ui(p, 'vb-delta', 'delta', (187, 124, 650, 620), (10, 100, 300, 700), 330)
p['height'] = 800; p['phoneHeight'] = 820
pages = [q for q in pages if q['uri'] != 'def']

# Maps: Street View under a HUD, the order form inside an order.exe window
p = P['contact']
for w in p['wids']:
    if w['type'] == 'iframe':                    # the HUD fits its height to the window
        w.update(x=0, y=101, w=1024, h=540, cls='streetview', z=301)
        w['code'] = w['code'].replace('" width="600"', '&hl=en" width="600"')
        w['phone'] = {'x': 0, 'y': 87, 'w': 320, 'h': 560, 'z': 301}
    elif w['type'] == 'form':
        w.update(x=640, y=152, w=340, h=330, z=304); w['button_caption_after_submit'] = 'Thanks for your interest!'
        w['phone'] = {'x': 22, 'y': 134, 'w': 276, 'h': 340, 'z': 304}
        w['style-colored-fields'].update({'color': TOKENS['bg'], 'opacity': 100, 'border-radius': 0, 'border-width': 1, 'border-color': TOKENS['line'],
                                          'text-color': TOKENS['text'], 'font-size': 12, 'letter-spacing': 0.4, 'gutter': 10, 'field-height': 38})
        w['style-colored-button-default'].update({'border-width': 1, 'border-radius': 0, 'letter-spacing': 1, 'font-size': 12})
    elif w['type'] == 'picture' and w['y'] > 1000:   # VOLUME wordmark, at the foot of the window
        w.update(x=642, y=490, w=115, h=32, z=305)
        w['phone'].update({'x': 24, 'y': 482, 'w': 115, 'h': 32, 'z': 305})
    elif w.get('is_global'):
        w['z'] = 330
add_ui(p, 'vb-hud', 'mapHud', (0, 101, 1024, 540), (0, 87, 320, 560), 302, cls='hud')
add_ui(p, 'vb-order', 'win', (626, 112, 368, 420), (14, 98, 292, 424), 303,
       {'inset': [0, 0, 0, 0], 'bar': [0, 30], 'title': 'C:\\VOLUME\\order.exe'})
p['height'] = 540; p['phoneHeight'] = 540

# Article pages get a single-column phone layout instead of a cropped desktop one
for u in ('trustdef', 'traumadef'):
    for w in P[u]['wids']:
        if w.get('kind') == 'article':
            w['phone'] = {'x': 0, 'y': 0, 'w': 320, 'h': 600, 'z': w.get('z', 301)}
    P[u]['phoneHeight'] = 600

# ---------- Cleanup: every link stays inside the collection, template leftovers go ----------
from urllib.parse import quote
for w in P['zuhause']['wids']:
    k = w.get('kind')
    if k == 'pill':                                     # related searches ask the answer engine
        w['link'] = {'href': '#zuhause?q=' + quote(w['props']['text']), 'target': '_self'}
    elif k == 'relatedHead':
        w.pop('link', None)
    elif k == 'more':
        w['link'] = {'href': '#bilder', 'target': '_self'}
    elif k == 'result' and w['props']['title'].startswith('Understanding'):
        w['link'] = {'href': '#traumadef', 'target': '_self'}
    elif w['type'] == 'picture' and round(w['y']) in (460, 461):   # the two tees on All open their product pages
        w['link'] = {'href': '#trust' if round(w['x']) == 203 else '#trauma', 'target': '_self'}
for page in pages:
    kept = []
    for w in page['wids']:
        if w.get('tp') == 'line':                       # divider boxes must not act as links over the tabs
            w.pop('link', None)
        gone = w.get('role') == 'settingsPanel' or (w['type'] == 'iframe' and not w.get('code')) \
            or (w['type'] == 'iframe' and '7777' in w.get('code', '')) or w.get('x', 0) >= 1024 \
            or (w.get('hidden') and (w.get('phone') or {}).get('hidden', True))
        if not gone:
            kept.append(w)
    page['wids'] = kept

# ---------- Tab bar and phone search ----------
for page in pages:
    if any(w.get('kind') == 'tab' for w in page['wids']):
        page['wids'] = [w for w in page['wids'] if w.get('kind') != 'tab'
                        and not (w.get('tp') == 'line' and round(w['w']) < 1000)]   # old underlines and hover lines
        add_ui(page, 'vb-tabs', 'tabbar', (186, 80, 560, 21), (0, 68, 320, 19), 350, {'active': page['uri']})
    for w in page['wids']:
        if w.get('kind') == 'search':
            w['phone'].update({'x': 10, 'y': 20, 'w': 300, 'h': 38})
        elif w.get('kind') == 'bootSearch':
            w['phone'].update({'x': 10, 'w': 300})

# Maps uses the same header as every search page
import copy
for w in P['news']['wids']:
    if (w.get('tp') == 'rectangle' and w['y'] < 5) or (w.get('tp') == 'line') or w.get('kind') in ('search', 'tabbar'):
        c = copy.deepcopy(w)
        if c.get('kind') == 'tabbar':
            c['props'] = {'active': 'contact'}
        if c.get('tp'):
            c['z'] = 320 if c['tp'] == 'rectangle' else 321
            if 'phone' in c:
                c['phone']['z'] = c['z']
        P['contact']['wids'].append(c)

# Videos: a real search tab, with the same header as the others
VIDEOS = json.load(open(os.path.join(ROOT, 'rm', 'vid', 'videos.json'), encoding='utf-8'))
vp = {'uri': 'videos', 'title': 'videos', 'height': 660, 'phoneHeight': 520, 'wids': []}
for w in P['news']['wids']:
    if w['type'] == 'background' or w.get('is_global') or (w.get('tp') == 'rectangle' and w['y'] < 5) or w.get('tp') == 'line' or w.get('kind') in ('search', 'tabbar'):
        c = copy.deepcopy(w)
        if c.get('kind') == 'tabbar':
            c['props'] = {'active': 'videos'}
        vp['wids'].append(c)
add_ui(vp, 'vb-videos', 'videoGrid', (40, 124, 944, 500), (8, 100, 304, 400), 330)
pages.insert(pages.index(P['bilder']) + 1, vp)

# ---------- Sold out: the drop is over ----------
def set_text(w, text):
    w['blocks'] = w['blocks'][:1]; w['blocks'][0]['text'] = text
    key = w['blocks'][0]['key']
    w['styles'] = [s for s in w['styles'] if s['key'] == key]
    for s in w['styles']:
        ranges = (s.get('inlineStyles') or {}).get('styles') or []
        for r in ranges:
            r['offset'] = 0; r['length'] = len(text)


for u in ('trust', 'trauma'):
    wids = P[u]['wids']
    for w in wids:
        if w['type'] == 'text':
            t = ''.join(b['text'] for b in w['blocks'])
            if t.startswith('Buy T-Shirt'):
                set_text(w, 'Sold out. 40 of 40')
            elif t.startswith('Per size'):
                set_text(w, 'There were 5 per size')
    # Ok used to lead to the order form; now it closes its own window, like the X
    wins = [w for w in wids if w.get('kind') == 'win']
    for ok in [w for w in wids if w.get('kind') == 'winOk']:
        ok.pop('link', None)
        cx, cy = ok['x'] + ok['w'] / 2, ok['y'] + ok['h'] / 2
        frames = [f for f in wins if f['x'] <= cx <= f['x'] + f['w'] and f['y'] <= cy <= f['y'] + f['h'] and f.get('z', 0) < ok.get('z', 0)]
        if not frames:
            continue
        f = max(frames, key=lambda v: v.get('z', 0))
        xs = [x for x in wids if x.get('kind') == 'winX' and f['x'] <= x['x'] + x['w'] / 2 <= f['x'] + f['w'] and f['y'] <= x['y'] + x['h'] / 2 <= f['y'] + 70 and x.get('z', 0) > f.get('z', 0)]
        if not xs:
            continue
        x = min(xs, key=lambda v: v.get('z', 0))
        for w in wids:
            for a in w.get('animation') or []:
                if a['type'] != 'click':
                    continue
                t = a.get('trigger') or []
                if x['id'] in t and ok['id'] not in t:
                    t.append(ok['id'])
                elif w is x and not t:
                    a['trigger'] = [x['id'], ok['id']]
p = P['contact']
p['wids'] = [w for w in p['wids'] if w['type'] != 'form']
add_ui(p, 'vb-soldout', 'soldOut', (640, 152, 340, 330), (22, 134, 276, 340), 304)

# Text keeps its proportion in the narrower phone windows
for page in pages:
    for w in page['wids']:
        if w['type'] == 'text' and (w.get('phone') or {}).get('w') and w['phone']['w'] < w['w']:
            w['phone']['textScale'] = round(w['phone']['w'] / w['w'], 3)
            copy_text = ' '.join(b['text'] for b in w['blocks'])
            if copy_text.startswith('100% Cotton'):
                w['phone']['textScale'] = 0.44   # the two long popup texts need more room above their Ok
            elif 'Set-in sleeve' in copy_text:
                w['phone']['textScale'] = 0.46

# ---------- Image descriptions ----------
ALT = {'Image-8f033569': 'Animated Volume logo', 'image-763c2f71': 'Volume logo', 'image-8bef4590': 'VOLUME', 'image-14bc47a2': 'TRUST T-shirt', 'image-c62e3bd5': 'TRAUMA T-shirt',
       'image-ce3dfd8a': 'Model wearing the TRUST T-shirt', 'image-f813061c': 'Model wearing the TRAUMA T-shirt', 'image-b36cbf26': 'GOTS organic certification',
       'image-99fd6cf8': 'OEKO-TEX Standard 100 certification', 'image-52595767': 'PETA-approved vegan', 'image-e0aae5d6': 'Fair Wear leader'}
for page in pages:
    for w in page['wids']:
        if w['type'] == 'picture':
            w['alt'] = ALT.get(os.path.basename(w['src'])[:14], '')
            if page['uri'] == 'zuhause' and round(w['y']) in (460, 461):
                w['alt'] = 'TRUST T-shirt' if round(w['x']) == 203 else 'TRAUMA T-shirt'

# ---------- English page ids everywhere ----------
ENGLISH = {'zuhause': 'home', 'bilder': 'images', 'news': 'define', 'contact': 'maps'}
to_en = lambda s: re.sub(r'(^#?)(zuhause|bilder|news|contact)\b', lambda m: m.group(1) + ENGLISH[m.group(2)], s)
for page in pages:
    page['uri'] = ENGLISH.get(page['uri'], page['uri']); page['title'] = page['uri']
    for w in page['wids']:
        if w.get('link'):
            w['link']['href'] = to_en(w['link']['href'])
        if w.get('kind') == 'tabbar':
            w['props']['active'] = ENGLISH.get(w['props']['active'], w['props']['active'])
for g in GRID:
    g['uri'] = to_en(g['uri'])

data = {'title': mag['title'], 'tokens': TOKENS, 'music': MUSIC, 'desktopWidth': mag['desktopWidth'], 'phoneWidth': mag['phoneWidth'],
        'scaleWidth': mag['opts'].get('scalewidth', 3600), 'start': mag['pages'][0]['uri'], 'grid': GRID, 'videos': VIDEOS, 'redirects': {'def': 'define', **ENGLISH},
        'randomButton': '65a330911b4f35006bc74e77', 'customCss': mag.get('ci_css', ''), 'pages': pages}
with open(os.path.join(ROOT, 'data.js'), 'w', encoding='utf-8') as f:
    f.write('window.VOLUME = ' + json.dumps(data, ensure_ascii=False, separators=(',', ':')) + ';\n')
print('pages', len(pages), 'widgets', sum(len(p['wids']) for p in pages),
      'bytes', os.path.getsize(os.path.join(ROOT, 'data.js')))
