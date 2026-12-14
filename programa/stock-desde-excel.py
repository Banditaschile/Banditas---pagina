#!/usr/bin/env python3
"""Actualiza el stock por talla de catalogo.csv (y stock_tu de accesorios.csv) desde el Excel de control de ventas.

Fuente: hoja "Inventario" (columna "Stock actual", que la planilla calcula con las ventas Confirmadas de "Detalle").
Si una prenda no está en Inventario, usa la hoja "Catalogo" (columna "Tallas / stock original") menos las ventas
Confirmadas de Detalle. Los negativos (sobreventa) quedan en 0 y se avisan.
Las filas con códigos unidos (p. ej. RB017+RB018) suman el stock de cada código.

Uso: python3 stock-desde-excel.py RUTA_AL_EXCEL.xlsx
Imprime los cambios y deja los CSV listos para `python3 construir.py`.
"""
import csv, re, sys, pathlib, collections, openpyxl

AQUI = pathlib.Path(__file__).parent
CAT, ACC = AQUI / 'catalogo.csv', AQUI / 'accesorios.csv'


def codigo(p):
    m = re.match(r'\s*([A-Z]+\d+[A-Z]?)\s*·', str(p or ''))
    return m.group(1) if m else None


def tallas_catalogo(txt):
    """'2S-2M-1L' → {S:2,M:2,L:1}; '3 TU' / '8TU' / 1.0 → {TU:n}. Texto raro → None."""
    if isinstance(txt, (int, float)):
        return {'TU': int(txt)}
    t = str(txt or '').upper().replace(' ', '')
    m = re.fullmatch(r'(\d+)TU.*', t)
    if m:
        return {'TU': int(m.group(1))}
    partes = re.findall(r'(\d+)(XS|S|M|L|XL)', t)
    if partes and ''.join(n + s for n, s in partes) == re.sub(r'[^0-9A-Z]', '', t):
        return collections.OrderedDict((s, int(n)) for n, s in partes)
    return None


def leer_excel(ruta):
    wb = openpyxl.load_workbook(ruta, data_only=True)
    inv = collections.OrderedDict()
    for r in wb['Inventario'].iter_rows(min_row=8, values_only=True):
        c = codigo(r[0])
        if not c:
            continue
        ini, actual = r[2] or 0, r[4]
        inv.setdefault(c, collections.OrderedDict())[str(r[1] or '').strip().upper()] = (int(ini), None if actual is None else int(actual))
    vendido = collections.Counter()
    for r in wb['Detalle'].iter_rows(min_row=7, values_only=True):
        c = codigo(r[2])
        if c and str(r[9] or '').strip().lower() == 'confirmada':
            vendido[(c, str(r[3] or '').strip().upper())] += int(r[6] or 1)
    stock, avisos = {}, []
    for c, ts in inv.items():
        stock[c] = collections.OrderedDict()
        for t, (ini, actual) in ts.items():
            n = actual if actual is not None else ini - vendido[(c, t)]
            if n < 0:
                avisos.append(f'{c} talla {t}: la planilla dice {n} (se vendió más de lo que había); se publica 0')
            stock[c][t] = max(n, 0)
    catalogo = {}
    for r in wb['Catalogo'].iter_rows(min_row=7, values_only=True):
        c = codigo(r[0])
        if c and r[3]:
            catalogo[c] = {'nombre': r[0], 'precio': int(r[3]), 'tallas': r[4], 'descripcion': r[2]}
            if c not in stock:
                base = tallas_catalogo(r[4])
                if base:
                    stock[c] = collections.OrderedDict((t, max(n - vendido[(c, t)], 0)) for t, n in base.items())
    return stock, catalogo, avisos


def fmt(d):
    return '|'.join(f'{t}:{n}' for t, n in d.items())


def main(ruta):
    stock, catalogo, avisos = leer_excel(ruta)
    filas = list(csv.DictReader(open(CAT, encoding='utf-8', newline='')))
    campos = list(filas[0].keys())
    cambios = []
    for f in filas:
        codigos = f['sku'].split('+')
        if not all(c in stock for c in codigos):
            continue
        nuevo = collections.OrderedDict()
        for c in codigos:
            for t, n in stock[c].items():
                nuevo[t] = nuevo.get(t, 0) + n
        viejo = f['stock']
        # conserva el orden de tallas publicado y agrega las nuevas al final
        orden = [x.split(':')[0] for x in viejo.split('|') if ':' in x]
        orden += [t for t in nuevo if t not in orden]
        txt = fmt(collections.OrderedDict((t, nuevo.get(t, 0)) for t in orden))
        if txt != viejo:
            cambios.append(f"{f['sku']:12} {f['nombre_web'][:34]:34} {viejo} → {txt}")
            f['stock'] = txt
            f['stock_total'] = str(sum(nuevo.values()))
    with open(CAT, 'w', encoding='utf-8', newline='') as fh:
        w = csv.DictWriter(fh, fieldnames=campos, lineterminator='\r\n')
        w.writeheader(); w.writerows(filas)
    # accesorios.csv (lista maestra de accesorios) queda igual que catalogo.csv
    acc = list(csv.DictReader(open(ACC, encoding='utf-8', newline='')))
    for a in acc:
        if a['codigo'] in stock and 'TU' in stock[a['codigo']]:
            a['stock_tu'] = str(stock[a['codigo']]['TU'])
    with open(ACC, 'w', encoding='utf-8', newline='') as fh:
        w = csv.DictWriter(fh, fieldnames=list(acc[0].keys()), lineterminator='\r\n')
        w.writeheader(); w.writerows(acc)
    publicados = {c for f in filas for c in f['sku'].split('+')}
    faltan = [f"{c} {v['nombre'].split('·',1)[-1].strip()}" for c, v in catalogo.items()
              if c not in publicados and sum((stock.get(c) or {}).values()) > 0]
    print(f'{len(cambios)} cambios de stock:'); print('\n'.join(cambios) or '  (ninguno)')
    print('\nAvisos:'); print('\n'.join(avisos) or '  (ninguno)')
    print('\nEn la planilla con stock pero sin publicar:'); print('\n'.join(faltan) or '  (ninguna)')


if __name__ == '__main__':
    main(sys.argv[1])
