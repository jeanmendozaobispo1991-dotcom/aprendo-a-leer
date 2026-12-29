"""Genera el arte 3D (Three.js) y lo guarda en www/img3d/.
Uso:  python3 scripts/arte3d/generar.py [1|2]   (Casa 1 o Casa 2; requiere playwright + Pillow)"""
import asyncio, base64, io, json, os, sys, threading, functools
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from PIL import Image
from playwright.async_api import async_playwright

AQUI = os.path.dirname(os.path.abspath(__file__))
SALIDA = os.path.join(AQUI, '..', '..', 'www', 'img3d')
TILE = 224
CASA = sys.argv[1] if len(sys.argv) > 1 else '1'
PAGINA = {'1': 'generar.html', '2': 'generar2.html'}[CASA]
JSON = {'1': 'pinguino.json', '2': 'casa2.json'}[CASA]


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *a): pass


def servir():
    srv = ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=AQUI))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv


def img(data):
    return Image.open(io.BytesIO(base64.b64decode(data.split(',')[1]))).convert('RGBA')


def caja_cuadrada(im, margen=4):
    x0, y0, x1, y1 = im.getbbox()
    cx, cy, lado = (x0 + x1) / 2, (y0 + y1) / 2, max(x1 - x0, y1 - y0) + 2 * margen
    return tuple(int(round(v)) for v in (cx - lado / 2, cy - lado / 2, cx + lado / 2, cy + lado / 2))


async def main():
    srv = servir()
    os.makedirs(SALIDA, exist_ok=True)
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--enable-unsafe-swiftshader'])
        pg = await b.new_page()
        errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(f'http://127.0.0.1:{srv.server_port}/' + PAGINA)
        await pg.wait_for_function('window.ready', timeout=600000)
        out, piv = await pg.evaluate('window.OUT'), await pg.evaluate('window.PIV')
        await b.close()
    if errs:
        raise SystemExit(errs)
    # pingüino: todas las partes del mismo tamaño y en el mismo lugar
    for k, v in out.items():
        if not k.startswith(('b3_', 'i3_')):
            img(v).save(os.path.join(SALIDA, k + '.png'), optimize=True)
    # fichas: mismo recorte para todas las de un tipo, así quedan parejas
    for pref in ('b3_', 'i3_'):
        ks = sorted((k for k in out if k.startswith(pref)), key=lambda k: int(k[3:]))
        if not ks:
            continue
        ims = {k: img(out[k]) for k in ks}
        boxes = [caja_cuadrada(im) for im in ims.values()]
        box = (min(b[0] for b in boxes), min(b[1] for b in boxes), max(b[2] for b in boxes), max(b[3] for b in boxes))
        lado = max(box[2] - box[0], box[3] - box[1])
        box = (box[0], box[1], box[0] + lado, box[1] + lado)
        for k, im in ims.items():
            im.crop(box).resize((TILE, TILE), Image.LANCZOS).save(os.path.join(SALIDA, k + '.png'), optimize=True)
    json.dump(piv, open(os.path.join(SALIDA, JSON), 'w'), indent=1)
    print('listo:', len(out), 'imágenes ·', piv)


asyncio.run(main())
