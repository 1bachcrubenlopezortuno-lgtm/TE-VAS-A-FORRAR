"""Recorta las hojas de expresiones de imagenes/ en sprites cuadrados WebP para personajes/.
Uso: python herramientas/recortar_personajes.py
"""
from PIL import Image, ImageDraw, ImageChops
import os

LADO = 384
HOJAS = {
    # nombre: (archivo, [(caja x0,y0,x1,y1), expresión], ...)
    'omar': ('imagenes/omar.png', [((0, 0, 420, 625), 'neutral'), ((420, 0, 836, 625), 'burlon'), ((836, 0, 1254, 625), 'sorprendido'),
                                   ((30, 630, 610, 1254), 'contento'), ((610, 630, 1220, 1254), 'nomelocreo')]),
    'ivan': ('imagenes/ivan.png', [((0, 0, 512, 514), 'seguro'), ((512, 0, 1024, 514), 'dudando'), ((1024, 0, 1536, 514), 'sinidea'),
                                   ((170, 516, 697, 1024), 'contento'), ((697, 516, 1350, 1024), 'sorprendido')]),
    'ruben': ('imagenes/ruben.png', [((0, 0, 512, 509), 'seguro'), ((512, 0, 1024, 509), 'dudando'), ((1024, 0, 1536, 509), 'sinidea'),
                                     ((170, 512, 697, 1024), 'contento'), ((697, 512, 1340, 1024), 'sorprendido')]),
    'alberto': ('imagenes/alberto.png', [((0, 0, 372, 593), 'seguro'), ((418, 0, 836, 593), 'dudando'), ((836, 0, 1254, 593), 'sinidea'),
                                         ((60, 615, 612, 1254), 'contento'), ((600, 615, 1254, 1254), 'sorprendido')]),
    'sidi': ('imagenes/sidi.png', [((0, 0, 418, 615), 'seguro'), ((418, 0, 836, 615), 'dudando'), ((836, 0, 1254, 615), 'sinidea'),
                                   ((20, 618, 600, 1254), 'contento'), ((600, 618, 1254, 1254), 'sorprendido')]),
    'isaac': ('imagenes/isaac.webp', [((0, 0, 388, 612), 'seguro'), ((388, 0, 780, 612), 'dudando'), ((780, 0, 1254, 612), 'sinidea'),
                                      ((20, 614, 585, 1254), 'contento'), ((585, 614, 1254, 1254), 'sorprendido')]),
}


def solo_figura_principal(trozo):
    """Borra los trozos de figuras vecinas: se queda con la mancha conectada al centro de abajo."""
    mascara = trozo.getchannel('A').point(lambda v: 255 if v > 10 else 0)
    w, h = mascara.size
    semilla = None
    for y in range(h - 5, h // 3, -3):
        for dx in range(0, w // 2, 3):
            for x in (w // 2 - dx, w // 2 + dx):
                if mascara.getpixel((x, y)) == 255:
                    semilla = (x, y)
                    break
            if semilla: break
        if semilla: break
    ImageDraw.floodfill(mascara, semilla, 128)
    principal = mascara.point(lambda v: 255 if v == 128 else 0)
    r, g, b, a = trozo.split()
    return Image.merge('RGBA', (r, g, b, ImageChops.multiply(a, principal)))


os.makedirs('personajes', exist_ok=True)
for nombre, (archivo, celdas) in HOJAS.items():
    hoja = Image.open(archivo).convert('RGBA')
    for caja, expr in celdas:
        trozo = solo_figura_principal(hoja.crop(caja))
        bbox = trozo.getchannel('A').point(lambda v: 255 if v > 40 else 0).getbbox()
        trozo = trozo.crop(bbox)
        lado = max(trozo.size)
        lienzo = Image.new('RGBA', (lado, lado), (0, 0, 0, 0))
        lienzo.paste(trozo, ((lado - trozo.width) // 2, lado - trozo.height))  # pegado abajo: busto
        lienzo = lienzo.resize((LADO, LADO), Image.LANCZOS)
        destino = f'personajes/{nombre}-{expr}.webp'
        lienzo.save(destino, 'WEBP', quality=82, method=6)
        print(destino, os.path.getsize(destino) // 1024, 'KB')
