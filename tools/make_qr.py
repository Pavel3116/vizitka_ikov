"""Генерация QR-кода на адрес сайта в двух форматах: PNG и SVG.

Использование:
    pip install segno
    python tools/make_qr.py https://ваш-адрес.ru

Файлы появятся в папке qr/: site-qr.png и site-qr.svg.
Цвета совпадают с палитрой сайта, но контраст достаточный для любых сканеров.
"""
import sys
from pathlib import Path

import segno

if len(sys.argv) != 2 or not sys.argv[1].startswith(("http://", "https://")):
    sys.exit("Укажите полный адрес сайта, например: python tools/make_qr.py https://example.ru")

url = sys.argv[1]
out = Path(__file__).resolve().parent.parent / "qr"
out.mkdir(exist_ok=True)

qr = segno.make(url, error="m")
# PNG для отчёта и печати: тёмные модули на светлом фоне (так сканируется надёжнее всего)
qr.save(out / "site-qr.png", scale=12, border=4, dark="#12110F", light="#FFFFFF")
# SVG для сайта и вёрстки: векторный, масштабируется без потерь
qr.save(out / "site-qr.svg", scale=10, border=4, dark="#12110F", light="#FFFFFF",
        title="QR-код сайта", desc=url)
print("Готово:", out / "site-qr.png", out / "site-qr.svg")
