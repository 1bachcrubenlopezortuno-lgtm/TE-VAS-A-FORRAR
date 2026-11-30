import json, random, sys, io, os
PREF = {'historia':'his','geografia':'geo','ciencia':'cie','matematicas':'mat','lengua':'len','arte':'art','musica':'mus','cine':'cin','videojuegos':'vid','futbol':'fut','deportes':'dep','internet':'int','comida':'com','tele':'tel','bar':'bar'}
src, dest, seed = sys.argv[1], sys.argv[2], int(sys.argv[3])
existentes = json.load(io.open(dest, encoding='utf-8')) if os.path.exists(dest) else []
cont = {}
for q in existentes:
    p, n = q['id'][:3], int(q['id'][3:])
    cont[p] = max(cont.get(p, 0), n)
filas = [l.rstrip('\n') for l in io.open(src, encoding='utf-8') if l.strip() and not l.startswith('#')]
rng = random.Random(seed)
pos = [i % 4 for i in range(len(filas))]; rng.shuffle(pos)
nuevas = []
for i, l in enumerate(filas):
    c = l.split('|')
    assert len(c) == 8, l
    nivel, tema, preg, ok, m1, m2, m3, cur = c
    malas = [m1, m2, m3]; rng.shuffle(malas)
    resp = malas[:]; resp.insert(pos[i], ok)
    p = PREF[tema]; cont[p] = cont.get(p, 0) + 1
    q = {'id': f'{p}{cont[p]:03d}', 'tema': tema, 'nivel': int(nivel), 'pregunta': preg, 'respuestas': resp, 'correcta': pos[i]}
    if cur.strip(): q['curiosidad'] = cur.strip()
    nuevas.append(q)
todas = existentes + nuevas
with io.open(dest, 'w', encoding='utf-8', newline='\n') as f:
    f.write('[\n' + ',\n'.join('  ' + json.dumps(q, ensure_ascii=False) for q in todas) + '\n]\n')
print(len(existentes), '+', len(nuevas), '=', len(todas))
