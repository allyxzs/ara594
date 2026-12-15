#!/usr/bin/env python3
"""Assets do ARA 594 desenhados com PIL: folha de papel envelhecido,
galhos à tinta, molduras ovais sépia com retratos fictícios desenhados
(silhuetas — nenhuma foto real). Gera print.png, demo.gif e logo.svg."""
import math
import os
import random

from PIL import Image, ImageDraw, ImageFont

RAIZ = os.path.join(os.path.dirname(__file__), "..")
ASSETS = os.path.join(RAIZ, "assets")

PAPEL = (243, 229, 195)
PAPEL_ESCURO = (217, 189, 133)
TINTA = (74, 52, 24)
TINTA_CLARA = (122, 90, 46)
GALHO = (107, 74, 38)
SEPIA = (168, 124, 68)
VERMELHO = (156, 74, 47)

# (nome, anos, geração, posição na geração, sem_fonte)
PESSOAS = [
    ("João Almeida", "1898–1971", 0, 0, False),
    ("Maria Prado", "1902–1988", 0, 1, False),
    ("Antônio", "1924–2001", 1, 0, False),
    ("Rosa", "1927–", 1, 1, False),
    ("Clara Nunes", "1929–2015", 1, 2, True),
    ("Pedro", "1952–", 2, 0, False),
    ("Lúcia Ferreira", "1954–", 2, 1, True),
    ("Helena", "1955–", 2, 2, False),
    ("Beatriz", "1980–", 3, 0, False),
    ("Tomás", "1984–", 3, 1, True),
    ("Alice", "2012–", 4, 0, False),
]
LIGACOES = [(0, 2), (1, 2), (0, 3), (1, 3), (2, 5), (4, 5), (2, 7), (4, 7),
            (5, 8), (6, 8), (5, 9), (6, 9), (8, 10)]
CASAIS = [(0, 1), (2, 4), (5, 6)]


def fonte(tamanho, negrito=False):
    caminhos = [
        "/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf" if negrito
        else "/usr/share/fonts/truetype/dejavu/DejaVuSerif.ttf",
        "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf" if negrito
        else "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
    ]
    for caminho in caminhos:
        if os.path.exists(caminho):
            return ImageFont.truetype(caminho, tamanho)
    return ImageFont.load_default()


def papel(largura, altura):
    img = Image.new("RGB", (largura, altura), PAPEL)
    d = ImageDraw.Draw(img, "RGBA")
    # vinheta envelhecida + manchas
    for i in range(60):
        t = i / 60
        cor = tuple(int(PAPEL[c] + (PAPEL_ESCURO[c] - PAPEL[c]) * t) for c in range(3))
        d.rectangle([i * largura / 120, i * altura / 120,
                     largura - i * largura / 120, altura - i * altura / 120],
                    outline=cor + (90,))
    rng = random.Random(594)
    for _ in range(260):
        x, y = rng.uniform(0, largura), rng.uniform(0, altura)
        r = rng.uniform(1, 5)
        d.ellipse([x - r, y - r, x + r, y + r], fill=(190, 155, 95, rng.randint(18, 55)))
    d.rectangle([16, 16, largura - 17, altura - 17], outline=TINTA_CLARA, width=2)
    d.rectangle([24, 24, largura - 25, altura - 25], outline=TINTA_CLARA, width=1)
    return img


def posicoes(largura, topo, altura_util):
    por_geracao = {}
    for i, p in enumerate(PESSOAS):
        por_geracao.setdefault(p[2], []).append(i)
    pos = {}
    for g, indices in por_geracao.items():
        y = topo + g * (altura_util / 4)
        for j, i in enumerate(indices):
            espalha = min(largura - 340, 600)
            x = largura / 2 if len(indices) == 1 else largura / 2 - espalha / 2 + j * espalha / (len(indices) - 1)
            pos[i] = (x, y)
    return pos


def retrato(d, x, y, raio_x, raio_y, sem_fonte, semente):
    tons = [(201, 168, 106), (185, 141, 82), (168, 124, 68), (150, 112, 60), (132, 98, 51)]
    tom = tons[semente % len(tons)]
    d.ellipse([x - raio_x, y - raio_y, x + raio_x, y + raio_y], fill=(247, 236, 210), outline=tom, width=5)
    d.ellipse([x - raio_x + 7, y - raio_y + 7, x + raio_x - 7, y + raio_y - 7],
              fill=(220, 192, 141), outline=TINTA_CLARA, width=1)
    # silhueta desenhada (retrato fictício)
    cabeca = raio_x * 0.42
    cy = y - raio_y * 0.22
    d.ellipse([x - cabeca, cy - cabeca, x + cabeca, cy + cabeca], fill=(122, 90, 52))
    d.pieslice([x - cabeca, cy - cabeca - 3, x + cabeca, cy + cabeca * 0.55], 180, 360, fill=(74, 52, 24))
    d.polygon([(x - raio_x * 0.68, y + raio_y - 8), (x, y + raio_y * 0.18),
               (x + raio_x * 0.68, y + raio_y - 8)], fill=(93, 66, 37))
    if sem_fonte:
        sx, sy = x + raio_x - 4, y - raio_y + 6
        d.ellipse([sx - 12, sy - 12, sx + 12, sy + 12], fill=VERMELHO)
        d.text((sx, sy), "?", font=fonte(17, True), fill=(247, 236, 210), anchor="mm")


def desenhar_arvore(img, ate_geracao=4, titulo=True):
    largura, altura = img.size
    d = ImageDraw.Draw(img, "RGBA")
    if titulo:
        d.text((largura / 2, 58), "Família Almeida Prado (fictícia)", font=fonte(34, True), fill=TINTA, anchor="mm")
        d.text((largura / 2, 92), "ARA 594 · Genealogia — retratos fictícios desenhados",
               font=fonte(17), fill=TINTA_CLARA, anchor="mm")
    pos = posicoes(largura, 165, altura - 350)
    for a, b in LIGACOES:
        if PESSOAS[a][2] > ate_geracao or PESSOAS[b][2] > ate_geracao:
            continue
        (x1, y1), (x2, y2) = pos[a], pos[b]
        pontos = []
        for t in [i / 24 for i in range(25)]:
            # curva de Bézier cúbica vertical (galho)
            mt = 1 - t
            px = mt**3 * x1 + 3 * mt**2 * t * x1 + 3 * mt * t**2 * x2 + t**3 * x2
            py = mt**3 * (y1 + 46) + 3 * mt**2 * t * ((y1 + y2) / 2) + 3 * mt * t**2 * ((y1 + y2) / 2) + t**3 * (y2 - 50)
            pontos.append((px, py))
        d.line(pontos, fill=GALHO, width=3)
    for a, b in CASAIS:
        if PESSOAS[a][2] > ate_geracao:
            continue
        (x1, y1), (x2, y2) = pos[a], pos[b]
        for t in [i / 18 for i in range(19)]:
            px = x1 + 40 + t * (x2 - x1 - 80)
            py = y1 - 24 * math.sin(math.pi * t)
            d.ellipse([px - 2, py - 2, px + 2, py + 2], fill=VERMELHO)
    for i, (nome, anos, g, _j, sem_fonte) in enumerate(PESSOAS):
        if g > ate_geracao:
            continue
        x, y = pos[i]
        retrato(d, x, y, 37, 47, sem_fonte, g)
        d.rectangle([x - 78, y + 50, x + 78, y + 94], fill=(243, 229, 195, 235))
        d.text((x, y + 62), nome, font=fonte(17, True), fill=TINTA, anchor="mm")
        d.text((x, y + 82), anos, font=fonte(14), fill=TINTA_CLARA, anchor="mm")
    return img


def print_png():
    img = papel(1200, 920)
    desenhar_arvore(img)
    d = ImageDraw.Draw(img, "RGBA")
    d.text((600, 880), "selo “?” = pessoa ainda sem fonte citada · clique num retrato para abrir a ficha",
           font=fonte(16), fill=TINTA_CLARA, anchor="mm")
    img.save(os.path.join(ASSETS, "print.png"))


def demo_gif():
    quadros = []
    legendas = [
        (0, "1898 — começa a árvore: João e Maria"),
        (1, "geração 2: Antônio, Rosa e Clara (sem fonte: selo “?”)"),
        (2, "geração 3: Pedro, Lúcia e Helena"),
        (3, "geração 4: Beatriz e Tomás"),
        (4, "geração 5: Alice — 11 pessoas, 5 gerações"),
        (4, "14 lacunas de pesquisa viram a fila do que buscar"),
    ]
    for geracao, legenda in legendas:
        img = papel(880, 840)
        desenhar_arvore(img, ate_geracao=geracao)
        d = ImageDraw.Draw(img, "RGBA")
        d.rectangle([70, 776, 810, 816], fill=(247, 236, 210, 225), outline=TINTA_CLARA)
        d.text((440, 796), legenda, font=fonte(18, True), fill=TINTA, anchor="mm")
        quadros.append(img.convert("P", palette=Image.ADAPTIVE, colors=128))
    quadros[0].save(os.path.join(ASSETS, "demo.gif"), save_all=True,
                    append_images=quadros[1:], duration=1100, loop=0)


def logo_svg():
    svg = """<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240" viewBox="0 0 240 240" role="img" aria-label="ARA 594 Genealogia">
<rect width="240" height="240" rx="28" fill="#f3e5c3"/>
<rect x="12" y="12" width="216" height="216" rx="20" fill="none" stroke="#8a6a3b" stroke-width="2"/>
<path d="M120 196 C116 160 118 140 120 116 M120 150 C96 138 78 122 70 100 M120 150 C144 138 162 122 170 100 M120 116 C120 96 120 84 120 66" fill="none" stroke="#6b4a26" stroke-width="5" stroke-linecap="round"/>
<g><ellipse cx="70" cy="78" rx="26" ry="33" fill="#f7ecd2" stroke="#b98d52" stroke-width="4"/><circle cx="70" cy="70" r="10" fill="#7a5a34"/><path d="M52 104 Q70 82 88 104 Z" fill="#5d4225"/></g>
<g><ellipse cx="170" cy="78" rx="26" ry="33" fill="#f7ecd2" stroke="#b98d52" stroke-width="4"/><circle cx="170" cy="70" r="10" fill="#7a5a34"/><path d="M152 104 Q170 82 188 104 Z" fill="#5d4225"/></g>
<g><ellipse cx="120" cy="44" rx="24" ry="30" fill="#f7ecd2" stroke="#a87c44" stroke-width="4"/><circle cx="120" cy="37" r="9" fill="#7a5a34"/><path d="M104 68 Q120 48 136 68 Z" fill="#5d4225"/></g>
<text x="120" y="222" text-anchor="middle" font-family="Georgia, serif" font-size="17" fill="#4a3418">ARA 594 · Genealogia</text>
</svg>
"""
    with open(os.path.join(ASSETS, "logo.svg"), "w", encoding="utf-8") as f:
        f.write(svg)


if __name__ == "__main__":
    os.makedirs(ASSETS, exist_ok=True)
    print_png()
    demo_gif()
    logo_svg()
    print("assets gerados: print.png, demo.gif, logo.svg")
