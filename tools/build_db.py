import json, re, sqlite3, os, unicodedata, collections

rows = json.load(open('lemmas.json', encoding='utf8'))
gloss = {int(k): v for k, v in json.load(open('gloss.json', encoding='utf8')).items()}
lemma_id = {r[1]: r[0] for r in rows}
de = json.load(open('de.json', encoding='utf8'))['quran']
chapters = json.load(open('chapters.json', encoding='utf8'))

NAMES_DE = """Die Eröffnende|Die Kuh|Die Sippe Imrans|Die Frauen|Der Tisch|Das Vieh|Die Höhen|Die Beute|Die Reue|Jonas|Hud|Josef|Der Donner|Abraham|Al-Hidschr|Die Bienen|Die Nachtreise|Die Höhle|Maria|Ta-Ha|Die Propheten|Die Pilgerfahrt|Die Gläubigen|Das Licht|Die Unterscheidung|Die Dichter|Die Ameisen|Die Geschichte|Die Spinne|Die Römer|Luqman|Die Niederwerfung|Die Gruppierungen|Saba|Der Erschaffer|Ya-Sin|Die sich Reihenden|Sad|Die Scharen|Der Vergebende|Ausführlich dargelegt|Die Beratung|Der Prunk|Der Rauch|Die Kniende|Die Sanddünen|Muhammad|Der Sieg|Die Gemächer|Qaf|Die Aufwirbelnden|Der Berg|Der Stern|Der Mond|Der Allerbarmer|Das eintreffende Ereignis|Das Eisen|Die Streitende|Die Versammlung|Die Geprüfte|Die Reihe|Der Freitag|Die Heuchler|Die Übervorteilung|Die Scheidung|Das Verbot|Die Herrschaft|Das Schreibrohr|Die Unausweichliche|Die Aufstiegswege|Noah|Die Dschinn|Der Eingehüllte|Der Zugedeckte|Die Auferstehung|Der Mensch|Die Gesandten|Die Kunde|Die Entreißenden|Er runzelte die Stirn|Das Zusammenrollen|Das Zerbrechen|Die das Maß Kürzenden|Das Zerreißen|Die Türme|Der Nachtstern|Der Höchste|Die Überdeckende|Die Morgendämmerung|Die Ortschaft|Die Sonne|Die Nacht|Der Vormittag|Das Weiten|Die Feige|Der Blutklumpen|Die Bestimmung|Der klare Beweis|Das Beben|Die Rennenden|Die Pochende|Die Vermehrung|Das Zeitalter|Der Stichler|Der Elefant|Quraisch|Die Hilfeleistung|Die Fülle|Die Ungläubigen|Die Hilfe|Die Palmfaser|Die Aufrichtigkeit|Das Frühlicht|Die Menschen""".split('|')
assert len(NAMES_DE) == 114

MARKS = re.compile('[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]')
def norm_ar(s):
    s = MARKS.sub('', s)
    for a, b in (('ٱ', 'ا'), ('أ', 'ا'), ('إ', 'ا'), ('آ', 'ا'), ('ى', 'ي'), ('ئ', 'ي'), ('ؤ', 'و'), ('ة', 'ه')):
        s = s.replace(a, b)
    return s
def norm_de(s):
    s = unicodedata.normalize('NFD', s.lower())
    return ''.join(c for c in s if unicodedata.category(c) != 'Mn').replace('ß', 'ss')

PREF = {
    ('CONJ', 'و'): 'und', ('REM', 'و'): 'und', ('CIRC', 'و'): 'während', ('SUP', 'و'): 'und',
    ('COM', 'و'): 'mit', ('P', 'و'): 'bei', ('REM', 'ف'): 'dann', ('CONJ', 'ف'): 'und',
    ('RSLT', 'ف'): 'dann', ('SUP', 'ف'): 'so', ('CAUS', 'ف'): 'denn', ('P', 'ب'): 'mit',
    ('P', 'ل'): 'für', ('EMPH', 'ل'): 'wahrlich', ('PRP', 'ل'): 'damit', ('IMPV', 'ل'): 'soll',
    ('P', 'ك'): 'wie', ('P', 'ت'): 'bei', ('INTG', 'أ'): 'etwa', ('EQ', 'أ'): 'ob',
    ('VOC', 'ي'): 'o', ('FUT', 'س'): 'wird',
}
PERS = ['1S', '1P', '2MS', '2FS', '2MP', '2FP', '2D', '2MD', '2FD', '3MS', '3FS', '3MP', '3FP', '3D', '3MD', '3FD']
NOM = dict(zip(PERS, 'ich wir du du ihr ihr ihr ihr ihr er sie sie sie sie sie sie'.split()))
DAT = dict(zip(PERS, 'mir uns dir dir euch euch euch euch euch ihm ihr ihnen ihnen ihnen ihnen ihnen'.split()))
ACC = dict(zip(PERS, 'mich uns dich dich euch euch euch euch euch ihn sie sie sie sie sie sie'.split()))
POSS = dict(zip(PERS, 'mein unser dein dein euer euer euer euer euer sein ihr ihr ihr ihr ihr ihr'.split()))
PLABEL = {'1S': 'ich', '1P': 'wir', '2MS': 'du (m.)', '2FS': 'du (w.)', '2MP': 'ihr', '2FP': 'ihr (w.)',
          '2D': 'ihr beide', '2MD': 'ihr beide', '2FD': 'ihr beide', '3MS': 'er', '3FS': 'sie (Sg.)',
          '3MP': 'sie (Pl.)', '3FP': 'sie (w. Pl.)', '3D': 'sie beide', '3MD': 'sie beide', '3FD': 'sie beide'}
POSNAME = {'PN': 'Eigenname', 'REL': 'Relativpronomen', 'PRON': 'Pronomen', 'DEM': 'Demonstrativ',
           'ACT_PCPL': 'Partizip aktiv', 'PASS_PCPL': 'Partizip passiv', 'VN': 'Verbalnomen',
           'T': 'Zeitangabe', 'LOC': 'Ortsangabe', 'NEG': 'Verneinung', 'ACC': 'Partikel',
           'COND': 'Bedingung', 'CONJ': 'Konjunktion', 'SUB': 'Konjunktion', 'RES': 'Ausnahme',
           'CERT': 'Bekräftigung', 'INTG': 'Fragewort', 'VOC': 'Anrede', 'NV': 'Ausrufwort',
           'INL': 'Einzelbuchstaben', 'P': 'Präposition'}
CASES = {'NOM': 'Nominativ', 'GEN': 'Genitiv', 'ACC': 'Akkusativ'}
TENSE = {'PERF': 'Vergangenheit', 'IMPF': 'Gegenwart/Zukunft', 'IMPV': 'Befehl'}

PREPN = {'قَبْل','بَعْد','عِند','بَيْن','خَلْف','تَحْت','فَوْق','دُون','مَع','لَدَى','لَدُن','أَمام','وَراء','حَوْل','عَن','عَلَى','مِن','إِلَى','فِي','حَتَّى','قِبَل','تِلْقاء'}
def first(g):
    return re.sub(r'\s*\(.*?\)', '', re.split(r'[,;]', g)[0]).strip() or g

words = collections.defaultdict(list)
for line in open('morph.txt', encoding='utf8'):
    loc, form, p, tags = line.rstrip('\n').split('\t')
    s, a, w, seg = map(int, loc.split(':'))
    words[(s, a, w)].append((form, p, tags.split('|')))

verse_words = collections.defaultdict(list)
occ = []
best = {}
for (s, a, w), segs in sorted(words.items()):
    ar = ''.join(f for f, _, _ in segs)
    parts, info, lid, prev, main, vper, subj_done = [], [], -1, None, None, None, False
    stems = [x for x in segs if 'PREF' not in x[2] and 'SUFF' not in x[2]]
    for form, p, t in segs:
        lem = next((x[4:] for x in t if x.startswith('LEM:')), None)
        if 'PREF' in t:
            g = PREF.get((t[0], lem))
            if g: parts.append(g)
        elif 'SUFF' in t:
            if t[0] == 'PRON':
                per = next((x for x in t if x in NOM), None)
                if per and prev == 'V' and not subj_done and per == vper and per not in ('3MS', '3FS'):
                    subj_done = True
                elif per:
                    subj_done = True
                    if prev == 'V' and main is not None: parts.insert(main, ACC[per])
                    elif prev == 'P': parts.append(DAT[per])
                    elif main is not None and prev == 'N': parts.insert(main, POSS[per])
                    elif prev == 'X': parts.append(NOM[per])
                    else: parts.append(ACC[per])
        elif t[0] == 'PRON' and not lem:
            per = next((x for x in t if x in NOM), None)
            if per:
                if prev == 'P': parts.append(ACC[per] if parts and parts[-1] == 'für' else DAT[per])
                elif prev == 'V': parts.append(ACC[per])
                elif prev == 'N': parts.append(POSS[per])
                else: parts.append(NOM[per])
                if len(stems) == 1: info.append('Pronomen · ' + PLABEL[per])
        elif t[0] == 'INL':
            parts.append('(Buchstaben)')
            info.append('Einzelbuchstaben – Bedeutung nur Allah bekannt')
        else:
            if lem in lemma_id and lid < 0:
                lid = lemma_id[lem]
                main = len(parts)
                if lid != lemma_id.get('إِيّا'): parts.append(first(gloss[lid]))
                else: parts.append(ACC.get(next((x for x in t if x in NOM), ''), '') + ' (allein)')
                if p == 'V': vper = next((x for x in t if x in NOM), None)
                if p == 'V':
                    d = ['Verb', next((TENSE[x] for x in t if x in TENSE), '')]
                    if 'PASS' in t: d.append('Passiv')
                    per = next((x for x in t if x in PLABEL), None)
                    if per: d.append(PLABEL[per])
                else:
                    kind = POSNAME.get(t[0], 'Adjektiv' if 'ADJ' in t else ('Nomen' if p == 'N' else 'Partikel'))
                    d = [kind]
                    c = next((CASES[x] for x in t if x in CASES), None)
                    if c: d.append(c)
                    if any(x in ('MP', 'FP') for x in t): d.append('Plural')
                    elif any(x in ('MD', 'FD', 'D') for x in t): d.append('Dual')
                info.append(' · '.join(x for x in d if x))
            elif lem in lemma_id:
                parts.append(first(gloss[lemma_id[lem]]))
        if 'PREF' in t:
            if t[0] == 'P': prev = 'P'
        elif 'SUFF' not in t:
            prev = 'V' if p == 'V' else 'P' if ((p == 'P' and t[0] == 'P') or t[0] in ('LOC', 'T') or lem in PREPN) else 'N' if p == 'N' else 'X'
    short = ' '.join(parts)
    verse_words[(s, a)].append([ar, lid, short, ' / '.join(info)])
    if lid >= 0:
        occ.append((lid, s, a, w))
        score = (len(segs) == 1, -s * 1000 - a)
        if lid not in best or score > best[lid][0]:
            best[lid] = (score, s, a, w, ar)

if os.path.exists('quran-v1.db'): os.remove('quran-v1.db')
db = sqlite3.connect('quran-v1.db')
db.executescript('''
CREATE TABLE surahs(id INTEGER PRIMARY KEY, ar TEXT, translit TEXT, de TEXT, verses INTEGER, place TEXT);
CREATE TABLE verses(s INTEGER, a INTEGER, ar TEXT, de TEXT, words TEXT, norm TEXT, PRIMARY KEY(s,a));
CREATE TABLE lemmas(id INTEGER PRIMARY KEY, ar TEXT, de TEXT, freq INTEGER, root TEXT, pos TEXT, s INTEGER, a INTEGER, w INTEGER, form TEXT, norm TEXT);
CREATE TABLE occ(lemma INTEGER, s INTEGER, a INTEGER, w INTEGER);
''')
for c in chapters:
    db.execute('INSERT INTO surahs VALUES (?,?,?,?,?,?)', (c['id'], c['name'], c['transliteration'], NAMES_DE[c['id'] - 1], c['total_verses'], 'mekkanisch' if c['type'] == 'meccan' else 'medinensisch'))
deu = {(v['chapter'], v['verse']): v['text'] for v in de}
assert len(deu) == 6236 and len(verse_words) == 6236
for (s, a), ws in sorted(verse_words.items()):
    ar = ' '.join(x[0] for x in ws)
    db.execute('INSERT INTO verses VALUES (?,?,?,?,?,?)', (s, a, ar, deu[(s, a)], json.dumps(ws, ensure_ascii=False, separators=(',', ':')), norm_ar(ar) + ' | ' + norm_de(deu[(s, a)])))
for r in rows:
    b = best.get(r[0])
    db.execute('INSERT INTO lemmas VALUES (?,?,?,?,?,?,?,?,?,?,?)', (r[0], r[1], gloss[r[0]], r[4], r[2], r[3], b[1], b[2], b[3], b[4], norm_ar(r[1]) + ' | ' + norm_de(gloss[r[0]])))
db.executemany('INSERT INTO occ VALUES (?,?,?,?)', occ)
db.execute('CREATE INDEX occ_lemma ON occ(lemma)')
db.commit()
db.execute('VACUUM')
db.close()
print('ok', os.path.getsize('quran-v1.db'))
