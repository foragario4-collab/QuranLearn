"""Erzeugt quran-v2.db (Deutsch + Serbisch) aus morph.txt, de.json, sr.json, gloss.json, gloss_sr.json, chapters.json."""
import json, re, sqlite3, os, unicodedata, collections

OUT = 'quran-v3.db'
rows = json.load(open('lemmas.json', encoding='utf8'))
lemma_id = {r[1]: r[0] for r in rows}
chapters = json.load(open('chapters.json', encoding='utf8'))
GLOSS = {
    'de': {int(k): v for k, v in json.load(open('gloss.json', encoding='utf8')).items()},
    'sr': {int(k): v for k, v in json.load(open('gloss_sr.json', encoding='utf8')).items()},
}
VERSES = {
    'de': {(v['chapter'], v['verse']): v['text'] for v in json.load(open('de.json', encoding='utf8'))['quran']},
    'sr': {(v['chapter'], v['verse']): v['text'] for v in json.load(open('sr.json', encoding='utf8'))['quran']},
}

NAMES = {
    'de': """Die Eröffnende|Die Kuh|Die Sippe Imrans|Die Frauen|Der Tisch|Das Vieh|Die Höhen|Die Beute|Die Reue|Jonas|Hud|Josef|Der Donner|Abraham|Al-Hidschr|Die Bienen|Die Nachtreise|Die Höhle|Maria|Ta-Ha|Die Propheten|Die Pilgerfahrt|Die Gläubigen|Das Licht|Die Unterscheidung|Die Dichter|Die Ameisen|Die Geschichte|Die Spinne|Die Römer|Luqman|Die Niederwerfung|Die Gruppierungen|Saba|Der Erschaffer|Ya-Sin|Die sich Reihenden|Sad|Die Scharen|Der Vergebende|Ausführlich dargelegt|Die Beratung|Der Prunk|Der Rauch|Die Kniende|Die Sanddünen|Muhammad|Der Sieg|Die Gemächer|Qaf|Die Aufwirbelnden|Der Berg|Der Stern|Der Mond|Der Allerbarmer|Das eintreffende Ereignis|Das Eisen|Die Streitende|Die Versammlung|Die Geprüfte|Die Reihe|Der Freitag|Die Heuchler|Die Übervorteilung|Die Scheidung|Das Verbot|Die Herrschaft|Das Schreibrohr|Die Unausweichliche|Die Aufstiegswege|Noah|Die Dschinn|Der Eingehüllte|Der Zugedeckte|Die Auferstehung|Der Mensch|Die Gesandten|Die Kunde|Die Entreißenden|Er runzelte die Stirn|Das Zusammenrollen|Das Zerbrechen|Die das Maß Kürzenden|Das Zerreißen|Die Türme|Der Nachtstern|Der Höchste|Die Überdeckende|Die Morgendämmerung|Die Ortschaft|Die Sonne|Die Nacht|Der Vormittag|Das Weiten|Die Feige|Der Blutklumpen|Die Bestimmung|Der klare Beweis|Das Beben|Die Rennenden|Die Pochende|Die Vermehrung|Das Zeitalter|Der Stichler|Der Elefant|Quraisch|Die Hilfeleistung|Die Fülle|Die Ungläubigen|Die Hilfe|Die Palmfaser|Die Aufrichtigkeit|Das Frühlicht|Die Menschen""".split('|'),
    'sr': """Pristup|Krava|Imranova porodica|Žene|Trpeza|Stoka|Bedemi|Plen|Pokajanje|Junus|Hud|Jusuf|Grom|Ibrahim|Hidžr|Pčele|Noćno putovanje|Pećina|Merjema|Ta-Ha|Verovesnici|Hadž|Vernici|Svetlo|Furkan|Pesnici|Mravi|Kazivanje|Pauk|Bizantinci|Lukman|Sedžda|Saveznici|Sebe'|Stvoritelj|Ja-Sin|Poređani u redove|Sad|Skupine|Onaj koji prašta|Potanko objašnjeni|Dogovaranje|Ukrasi|Dim|Klečanje|Peščani brežuljci|Muhammed|Pobeda|Sobe|Kaf|Vetrovi|Tur|Zvezda|Mesec|Milostivi|Događaj|Gvožđe|Rasprava|Progonstvo|Ispitivanje|Bojni red|Petak|Licemeri|Samoobmana|Razvod|Zabrana|Vlast|Pero|Neizbežni čas|Stepeni|Nuh|Džini|Umotani|Pokriveni|Sudnji dan|Čovek|Poslani|Vest|Oni koji čupaju|Namrštio se|Smotavanje|Rascepljenje|Oni koji zakidaju|Cepanje|Sazvežđa|Danica|Svevišnji|Sveobuhvatni|Zora|Grad|Sunce|Noć|Jutro|Otvaranje|Smokva|Ugrušak|Kadr|Jasan dokaz|Zemljotres|Trkački konji|Smak sveta|Nadmetanje u gomilanju|Vreme|Klevetnik|Slon|Kurejš|Sitna pomoć|Kevser|Nevernici|Pomoć|Palmino vlakno|Iskrenost|Svitanje|Ljudi""".split('|'),
}
assert all(len(v) == 114 for v in NAMES.values())

MARKS = re.compile('[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]')
CYR = dict(zip('абвгдђежзијклљмнњопрстћуфхцчџшАБВГДЂЕЖЗИЈКЛЉМНЊОПРСТЋУФХЦЧЏШ',
               ['a','b','v','g','d','đ','e','ž','z','i','j','k','l','lj','m','n','nj','o','p','r','s','t','ć','u','f','h','c','č','dž','š',
                'A','B','V','G','D','Đ','E','Ž','Z','I','J','K','L','Lj','M','N','Nj','O','P','R','S','T','Ć','U','F','H','C','Č','Dž','Š']))
def cyr2lat(s):
    return ''.join(CYR.get(c, c) for c in s)
def norm_ar(s):
    s = MARKS.sub('', s)
    for a, b in (('ٱ', 'ا'), ('أ', 'ا'), ('إ', 'ا'), ('آ', 'ا'), ('ى', 'ي'), ('ئ', 'ي'), ('ؤ', 'و'), ('ة', 'ه')):
        s = s.replace(a, b)
    return s
def norm_txt(s):
    s = cyr2lat(s).lower().replace('đ', 'dj')
    s = unicodedata.normalize('NFD', s)
    return ''.join(c for c in s if unicodedata.category(c) != 'Mn').replace('ß', 'ss')

PERS = ['1S', '1P', '2MS', '2FS', '2MP', '2FP', '2D', '2MD', '2FD', '3MS', '3FS', '3MP', '3FP', '3D', '3MD', '3FD']
L = {
    'de': dict(
        PREF={('CONJ', 'و'): 'und', ('REM', 'و'): 'und', ('CIRC', 'و'): 'während', ('SUP', 'و'): 'und',
              ('COM', 'و'): 'mit', ('P', 'و'): 'bei', ('REM', 'ف'): 'dann', ('CONJ', 'ف'): 'und',
              ('RSLT', 'ف'): 'dann', ('SUP', 'ف'): 'so', ('CAUS', 'ف'): 'denn', ('P', 'ب'): 'mit',
              ('P', 'ل'): 'für', ('EMPH', 'ل'): 'wahrlich', ('PRP', 'ل'): 'damit', ('IMPV', 'ل'): 'soll',
              ('P', 'ك'): 'wie', ('P', 'ت'): 'bei', ('INTG', 'أ'): 'etwa', ('EQ', 'أ'): 'ob',
              ('VOC', 'ي'): 'o', ('FUT', 'س'): 'wird'},
        NOM='ich wir du du ihr ihr ihr ihr ihr er sie sie sie sie sie sie',
        OBL='mir uns dir dir euch euch euch euch euch ihm ihr ihnen ihnen ihnen ihnen ihnen',
        ACC='mich uns dich dich euch euch euch euch euch ihn sie sie sie sie sie sie',
        INS='mir uns dir dir euch euch euch euch euch ihm ihr ihnen ihnen ihnen ihnen ihnen',
        POSS='mein unser dein dein euer euer euer euer euer sein ihr ihr ihr ihr ihr ihr',
        ACC_AFTER='für', INS_AFTER='mit',
        PLABEL={'1S': 'ich', '1P': 'wir', '2MS': 'du (m.)', '2FS': 'du (w.)', '2MP': 'ihr', '2FP': 'ihr (w.)',
                '2D': 'ihr beide', '2MD': 'ihr beide', '2FD': 'ihr beide', '3MS': 'er', '3FS': 'sie (Sg.)',
                '3MP': 'sie (Pl.)', '3FP': 'sie (w. Pl.)', '3D': 'sie beide', '3MD': 'sie beide', '3FD': 'sie beide'},
        POSNAME={'PN': 'Eigenname', 'REL': 'Relativpronomen', 'PRON': 'Pronomen', 'DEM': 'Demonstrativ',
                 'ACT_PCPL': 'Partizip aktiv', 'PASS_PCPL': 'Partizip passiv', 'VN': 'Verbalnomen',
                 'T': 'Zeitangabe', 'LOC': 'Ortsangabe', 'NEG': 'Verneinung', 'ACC': 'Partikel',
                 'COND': 'Bedingung', 'CONJ': 'Konjunktion', 'SUB': 'Konjunktion', 'RES': 'Ausnahme',
                 'CERT': 'Bekräftigung', 'INTG': 'Fragewort', 'VOC': 'Anrede', 'NV': 'Ausrufwort',
                 'INL': 'Einzelbuchstaben', 'P': 'Präposition'},
        ADJ='Adjektiv', NOUN='Nomen', PART='Partikel', VERB='Verb', PASS='Passiv', PL='Plural', DU='Dual',
        PRON='Pronomen', ALONE='(allein)', LETTERS='(Buchstaben)',
        LETTERS_INFO='Einzelbuchstaben – Bedeutung nur Allah bekannt',
        CASES={'NOM': 'Nominativ', 'GEN': 'Genitiv', 'ACC': 'Akkusativ'},
        TENSE={'PERF': 'Vergangenheit', 'IMPF': 'Gegenwart/Zukunft', 'IMPV': 'Befehl'},
    ),
    'sr': dict(
        PREF={('CONJ', 'و'): 'i', ('REM', 'و'): 'i', ('CIRC', 'و'): 'dok', ('SUP', 'و'): 'i',
              ('COM', 'و'): 'sa', ('P', 'و'): 'tako mi', ('REM', 'ف'): 'pa', ('CONJ', 'ف'): 'i',
              ('RSLT', 'ف'): 'onda', ('SUP', 'ف'): 'pa', ('CAUS', 'ف'): 'jer', ('P', 'ب'): 'sa',
              ('P', 'ل'): 'za', ('EMPH', 'ل'): 'zaista', ('PRP', 'ل'): 'da bi', ('IMPV', 'ل'): 'neka',
              ('P', 'ك'): 'kao', ('P', 'ت'): 'tako mi', ('INTG', 'أ'): 'zar', ('EQ', 'أ'): 'da li',
              ('VOC', 'ي'): 'o', ('FUT', 'س'): 'će'},
        NOM='ja mi ti ti vi vi vi vi vi on ona oni one oni oni one',
        OBL='mene nas tebe tebe vas vas vas vas vas njega nje njih njih njih njih njih',
        ACC='mene nas tebe tebe vas vas vas vas vas njega nju njih njih njih njih njih',
        INS='mnom nama tobom tobom vama vama vama vama vama njim njom njima njima njima njima njima',
        POSS='moj naš tvoj tvoj vaš vaš vaš vaš vaš njegov njen njihov njihov njihov njihov njihov',
        ACC_AFTER='za', INS_AFTER='sa',
        PLABEL={'1S': 'ja', '1P': 'mi', '2MS': 'ti (m.)', '2FS': 'ti (ž.)', '2MP': 'vi', '2FP': 'vi (ž.)',
                '2D': 'vi dvoje', '2MD': 'vi dvojica', '2FD': 'vi dve', '3MS': 'on', '3FS': 'ona',
                '3MP': 'oni', '3FP': 'one', '3D': 'njih dvoje', '3MD': 'njih dvojica', '3FD': 'njih dve'},
        POSNAME={'PN': 'Vlastito ime', 'REL': 'Odnosna zamenica', 'PRON': 'Zamenica', 'DEM': 'Pokazna zamenica',
                 'ACT_PCPL': 'Aktivni particip', 'PASS_PCPL': 'Pasivni particip', 'VN': 'Glagolska imenica',
                 'T': 'Vremenski prilog', 'LOC': 'Mesni prilog', 'NEG': 'Negacija', 'ACC': 'Rečca',
                 'COND': 'Uslov', 'CONJ': 'Veznik', 'SUB': 'Veznik', 'RES': 'Izuzetak',
                 'CERT': 'Potvrda', 'INTG': 'Upitna reč', 'VOC': 'Dozivanje', 'NV': 'Uzvik',
                 'INL': 'Odvojena slova', 'P': 'Predlog'},
        ADJ='Pridev', NOUN='Imenica', PART='Rečca', VERB='Glagol', PASS='pasiv', PL='množina', DU='dvojina',
        PRON='Zamenica', ALONE='(samo)', LETTERS='(slova)',
        LETTERS_INFO='Odvojena slova – značenje zna samo Allah',
        CASES={'NOM': 'nominativ', 'GEN': 'genitiv', 'ACC': 'akuzativ'},
        TENSE={'PERF': 'prošlo vreme', 'IMPF': 'sadašnje/buduće vreme', 'IMPV': 'zapovedni način'},
    ),
}
for lang in L.values():
    for k in ('NOM', 'OBL', 'ACC', 'INS', 'POSS'):
        lang[k] = dict(zip(PERS, lang[k].split()))

PREPN = {'قَبْل','بَعْد','عِند','بَيْن','خَلْف','تَحْت','فَوْق','دُون','مَع','لَدَى','لَدُن','أَمام','وَراء','حَوْل','عَن','عَلَى','مِن','إِلَى','فِي','حَتَّى','قِبَل','تِلْقاء'}

# --- Serbisch: Fall nach Präposition und Geschlecht für Possessivpronomen ---
SR_CASE = {}
for w in 'od iz do kod bez posle pre iza ispred oko osim umesto pored blizu iznad ispod protiv radi zbog sem van duž'.split(): SR_CASE[w] = 'GEN'
for w in 'u na o po pri'.split(): SR_CASE[w] = 'LOC'
for w in 'ka prema'.split(): SR_CASE[w] = 'LOC'
for w in 'sa među nad pod pred između'.split(): SR_CASE[w] = 'INS'
for w in 'za kroz'.split(): SR_CASE[w] = 'ACC'
SR_LOC = dict(zip(PERS, 'meni nama tebi tebi vama vama vama vama vama njemu njoj njima njima njima njima njima'.split()))
SR_FEM_CONS = {'stvar', 'reč', 'smrt', 'krv', 'ljubav', 'pomoć', 'moć', 'noć', 'vlast', 'vest', 'kći', 'so', 'glad', 'laž',
               'čast', 'misao', 'pamet', 'blagodat', 'obest', 'svetlost', 'mladost', 'zapovest', 'korist', 'cvast', 'zver', 'ćud', 'kost', 'obuća', 'jesen', 'ravan', 'raskoš'}
SR_MASC_A = {'sudija', 'sluga', 'vođa', 'starešina', 'kalif', 'Allah'}
SR_FEM_PL_E = {'žene', 'glavešine', 'kože', 'pristalice', 'materice', 'tvrđave', 'postelje', 'granice', 'pastorke',
               'košulje', 'riznice', 'ovce', 'puste', 'ptice', 'kuće', 'ruke', 'noge', 'grane', 'zvezde', 'devojke', 'sestre',
               'kćeri', 'majke', 'tetke', 'ploče', 'lađe', 'bašte', 'reke', 'staze'}
SR_FEM_PL = {'strasti', 'vesti', 'grudi', 'stvari', 'reči', 'noći', 'kosti', 'misli', 'zveri', 'smrti'}
SR_MASC_PL = {'ljudi', 'očevi', 'sinovi', 'roditelji', 'prsti', 'dlanovi', 'štapovi', 'ključevi', 'mladići', 'konji',
              'srebrnjaci', 'plodovi', 'spasioci', 'čuvari', 'krastavci', 'drugovi', 'neprijatelji', 'bogovi'}
SR_POSS = {
    'm': 'moj naš tvoj tvoj vaš vaš vaš vaš vaš njegov njen njihov njihov njihov njihov njihov',
    'f': 'moja naša tvoja tvoja vaša vaša vaša vaša vaša njegova njena njihova njihova njihova njihova njihova',
    'n': 'moje naše tvoje tvoje vaše vaše vaše vaše vaše njegovo njeno njihovo njihovo njihovo njihovo njihovo',
    'mp': 'moji naši tvoji tvoji vaši vaši vaši vaši vaši njegovi njeni njihovi njihovi njihovi njihovi njihovi',
    'fp': 'moje naše tvoje tvoje vaše vaše vaše vaše vaše njegove njene njihove njihove njihove njihove njihove',
}
SR_POSS = {g: dict(zip(PERS, v.split())) for g, v in SR_POSS.items()}

def sr_gender(word, plural):
    w = word.strip(".,;:!?()").lower()
    if not w: return 'm'
    if word in SR_MASC_A or w in SR_MASC_A: return 'm'
    if w in SR_MASC_PL: return 'mp'
    if w in SR_FEM_PL: return 'fp'
    if w in SR_FEM_CONS: return 'f'
    if w.endswith('a'): return 'f'           # auch sächliche Mehrzahl (leđa, usta) hat njegova
    if w.endswith(('ost', 'est')) and w not in ('gost', 'most', 'post', 'rast', 'test'): return 'f'
    if w.endswith('ć') : return 'f'
    if w in SR_FEM_PL_E: return 'fp'
    if w.endswith(('eo', 'ao')): return 'm'   # deo, udeo, posao, pakao (misao steht oben als weiblich)
    if w.endswith(('o', 'e')): return 'n'
    if w.endswith('i') and plural:
        return 'fp' if w[:-1] in SR_FEM_CONS or w[:-1].endswith(('ost', 'est')) else 'mp'
    return 'm'

def sr_after_prep(per, prep):
    case = SR_CASE.get(prep, 'GEN')
    return {'GEN': L['sr']['OBL'], 'LOC': SR_LOC, 'INS': L['sr']['INS'], 'ACC': L['sr']['ACC']}[case][per]

IYA = lemma_id.get('إِيّا')

def first(g):
    return re.sub(r'\s*\(.*?\)', '', re.split(r'[,;]', g)[0]).strip() or g

def compose(segs, lang):
    T, G = L[lang], GLOSS[lang]
    parts, info, lid, prev, main, vper, subj_done, mtags = [], [], -1, None, None, None, False, []
    stems = [x for x in segs if 'PREF' not in x[2] and 'SUFF' not in x[2]]
    for form, p, t in segs:
        lem = next((x[4:] for x in t if x.startswith('LEM:')), None)
        if 'PREF' in t:
            g = T['PREF'].get((t[0], lem))
            if g: parts.append(g)
        elif 'SUFF' in t:
            if t[0] == 'PRON':
                per = next((x for x in t if x in T['NOM']), None)
                if per and prev == 'V' and not subj_done and per == vper and per not in ('3MS', '3FS'):
                    subj_done = True
                elif per:
                    subj_done = True
                    if prev == 'V' and main is not None: parts.insert(main, T['ACC'][per])
                    elif prev == 'P': parts.append(sr_after_prep(per, parts[-1] if parts else '') if lang == 'sr' else T['OBL'][per])
                    elif main is not None and prev == 'N': parts.insert(main, (SR_POSS[sr_gender(parts[main], any(x in ('MP','FP') for x in mtags))][per] if lang == 'sr' else T['POSS'][per]))
                    elif prev == 'X': parts.append(T['NOM'][per])
                    else: parts.append(T['ACC'][per])
        elif t[0] == 'PRON' and not lem:
            per = next((x for x in t if x in T['NOM']), None)
            if per:
                if prev == 'P':
                    last = parts[-1] if parts else ''
                    parts.append(sr_after_prep(per, last) if lang == 'sr' else T['ACC'][per] if last == T['ACC_AFTER'] else T['INS'][per] if last == T['INS_AFTER'] else T['OBL'][per])
                elif prev == 'V': parts.append(T['ACC'][per])
                elif prev == 'N': parts.append(T['POSS'][per] if lang != 'sr' or main is None else (SR_POSS[sr_gender(parts[main], any(x in ('MP','FP') for x in mtags))][per] if lang == 'sr' else T['POSS'][per]))
                else: parts.append(T['NOM'][per])
                if len(stems) == 1: info.append(T['PRON'] + ' · ' + T['PLABEL'][per])
        elif t[0] == 'INL':
            parts.append(T['LETTERS'])
            info.append(T['LETTERS_INFO'])
        else:
            if lem in lemma_id and lid < 0:
                lid = lemma_id[lem]
                main = len(parts)
                mtags = t
                if lid != IYA: parts.append(first(G[lid]))
                else: parts.append(T['ACC'].get(next((x for x in t if x in T['NOM']), ''), '') + ' ' + T['ALONE'])
                if p == 'V':
                    vper = next((x for x in t if x in T['NOM']), None)
                    d = [T['VERB'], next((T['TENSE'][x] for x in t if x in T['TENSE']), '')]
                    if 'PASS' in t: d.append(T['PASS'])
                    per = next((x for x in t if x in T['PLABEL']), None)
                    if per: d.append(T['PLABEL'][per])
                else:
                    d = [T['POSNAME'].get(t[0], T['ADJ'] if 'ADJ' in t else (T['NOUN'] if p == 'N' else T['PART']))]
                    c = next((T['CASES'][x] for x in t if x in T['CASES']), None)
                    if c: d.append(c)
                    if any(x in ('MP', 'FP') for x in t): d.append(T['PL'])
                    elif any(x in ('MD', 'FD', 'D') for x in t): d.append(T['DU'])
                info.append(' · '.join(x for x in d if x))
            elif lem in lemma_id:
                parts.append(first(G[lemma_id[lem]]))
        if 'PREF' in t:
            if t[0] == 'P': prev = 'P'
        elif 'SUFF' not in t:
            prev = 'V' if p == 'V' else 'P' if ((p == 'P' and t[0] == 'P') or t[0] in ('LOC', 'T') or lem in PREPN) else 'N' if p == 'N' else 'X'
    return lid, ' '.join(parts), ' / '.join(info)

words = collections.defaultdict(list)
for line in open('morph.txt', encoding='utf8'):
    loc, form, p, tags = line.rstrip('\n').split('\t')
    s, a, w, seg = map(int, loc.split(':'))
    words[(s, a, w)].append((form, p, tags.split('|')))

verse_words = collections.defaultdict(list)
occ, best = [], {}
for (s, a, w), segs in sorted(words.items()):
    ar = ''.join(f for f, _, _ in segs)
    lid, de_short, de_info = compose(segs, 'de')
    _, sr_short, sr_info = compose(segs, 'sr')
    verse_words[(s, a)].append([ar, lid, de_short, de_info, sr_short, sr_info])
    if lid >= 0:
        occ.append((lid, s, a, w))
        score = (len(segs) == 1, -s * 1000 - a)
        if lid not in best or score > best[lid][0]:
            best[lid] = (score, s, a, w, ar)

if os.path.exists(OUT): os.remove(OUT)
db = sqlite3.connect(OUT)
db.executescript('''
CREATE TABLE surahs(id INTEGER PRIMARY KEY, ar TEXT, translit TEXT, de TEXT, sr TEXT, verses INTEGER, place TEXT);
CREATE TABLE verses(s INTEGER, a INTEGER, ar TEXT, de TEXT, sr TEXT, words TEXT, norm TEXT, PRIMARY KEY(s,a));
CREATE TABLE lemmas(id INTEGER PRIMARY KEY, ar TEXT, de TEXT, sr TEXT, freq INTEGER, root TEXT, pos TEXT, s INTEGER, a INTEGER, w INTEGER, form TEXT, norm TEXT);
CREATE TABLE occ(lemma INTEGER, s INTEGER, a INTEGER, w INTEGER);
''')
for c in chapters:
    i = c['id'] - 1
    db.execute('INSERT INTO surahs VALUES (?,?,?,?,?,?,?)', (c['id'], c['name'], c['transliteration'], NAMES['de'][i], NAMES['sr'][i], c['total_verses'], 'mecca' if c['type'] == 'meccan' else 'medina'))
assert len(VERSES['de']) == len(VERSES['sr']) == len(verse_words) == 6236
for (s, a), ws in sorted(verse_words.items()):
    ar = ' '.join(x[0] for x in ws)
    de, sr = VERSES['de'][(s, a)], VERSES['sr'][(s, a)]
    db.execute('INSERT INTO verses VALUES (?,?,?,?,?,?,?)', (s, a, ar, de, sr, json.dumps(ws, ensure_ascii=False, separators=(',', ':')),
               norm_ar(ar) + ' | ' + norm_txt(de) + ' | ' + norm_txt(sr)))
for r in rows:
    b = best[r[0]]
    de, sr = GLOSS['de'][r[0]], GLOSS['sr'][r[0]]
    db.execute('INSERT INTO lemmas VALUES (?,?,?,?,?,?,?,?,?,?,?,?)', (r[0], r[1], de, sr, r[4], r[2], r[3], b[1], b[2], b[3], b[4],
               norm_ar(r[1]) + ' | ' + norm_txt(de) + ' | ' + norm_txt(sr)))
db.executemany('INSERT INTO occ VALUES (?,?,?,?)', occ)
db.execute('CREATE INDEX occ_lemma ON occ(lemma)')
db.commit()
db.execute('VACUUM')
db.close()
print('ok', os.path.getsize(OUT))
