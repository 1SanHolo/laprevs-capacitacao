#!/usr/bin/env python3
"""Gera favicon, ícones PWA e imagem Open Graph a partir de assets/img/laprevs-logo-novo.png."""

from __future__ import annotations

from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT_DIR = Path(__file__).resolve().parent.parent
LOGO_PATH = ROOT_DIR / "assets" / "img" / "laprevs-logo-novo.png"
ICONS_DIR = ROOT_DIR / "assets" / "img" / "icons"
OG_PATH = ROOT_DIR / "assets" / "img" / "og.png"

BG_COLOR = (228, 240, 254)  # #E4F0FE
TITLE_COLOR = (27, 63, 107)  # #1B3F6B
ACCENT_COLOR = (137, 156, 102)  # #899C66


def fit_on_square(logo: Image.Image, canvas_size: int, fill_ratio: float) -> Image.Image:
    canvas = Image.new("RGB", (canvas_size, canvas_size), BG_COLOR)
    max_dim = int(round(canvas_size * fill_ratio))
    src_w, src_h = logo.size
    scale = min(max_dim / src_w, max_dim / src_h)
    target_w = max(1, int(round(src_w * scale)))
    target_h = max(1, int(round(src_h * scale)))
    resized = logo.resize((target_w, target_h), Image.Resampling.LANCZOS)
    x = (canvas_size - target_w) // 2
    y = (canvas_size - target_h) // 2
    canvas.paste(resized, (x, y), resized)
    return canvas


def load_font(candidates: list[str], size: int) -> ImageFont.ImageFont:
    for candidate in candidates:
        path = Path(candidate)
        if path.is_file():
            return ImageFont.truetype(str(path), size=size)
    return ImageFont.load_default()


def generate_og_image(logo: Image.Image) -> None:
    width, height = 1200, 630
    og = Image.new("RGB", (width, height), BG_COLOR)
    draw = ImageDraw.Draw(og)

    # Faixa decorativa na cor de apoio (#899C66)
    draw.rectangle([0, height - 18, width, height], fill=ACCENT_COLOR)

    # Logo em tamanho moderado (altura 210px)
    target_h = 210
    target_w = int(round(logo.width * (target_h / logo.height)))
    logo_resized = logo.resize((target_w, target_h), Image.Resampling.LANCZOS)

    font_title = load_font(
        [
            r"C:\Windows\Fonts\arialbd.ttf",
            r"C:\Windows\Fonts\calibrib.ttf",
            "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
        ],
        84,
    )
    font_sub = load_font(
        [
            r"C:\Windows\Fonts\arial.ttf",
            r"C:\Windows\Fonts\calibri.ttf",
            "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
        ],
        44,
    )

    title_text = "LAPREVS"
    sub_text = "Capacitação para Itinerantes"

    title_bbox = draw.textbbox((0, 0), title_text, font=font_title)
    sub_bbox = draw.textbbox((0, 0), sub_text, font=font_sub)
    text_block_w = max(title_bbox[2] - title_bbox[0], sub_bbox[2] - sub_bbox[0])

    gap = 48
    total_w = target_w + gap + text_block_w
    start_x = (width - total_w) // 2
    logo_y = (height - 18 - target_h) // 2

    og.paste(logo_resized, (start_x, logo_y), logo_resized)

    text_x = start_x + target_w + gap
    title_h = title_bbox[3] - title_bbox[1]
    sub_h = sub_bbox[3] - sub_bbox[1]
    text_gap = 20
    text_block_h = title_h + text_gap + sub_h
    text_y = (height - 18 - text_block_h) // 2 - title_bbox[1]

    draw.text((text_x, text_y), title_text, fill=TITLE_COLOR, font=font_title)
    draw.text(
        (text_x, text_y + title_bbox[1] + title_h + text_gap - sub_bbox[1]),
        sub_text,
        fill=TITLE_COLOR,
        font=font_sub,
    )

    og.save(OG_PATH, format="PNG")


def main() -> int:
    ICONS_DIR.mkdir(parents=True, exist_ok=True)
    logo = Image.open(LOGO_PATH).convert("RGBA")

    targets = [
        ("favicon.png", 64, 0.92),
        ("icon-192.png", 192, 0.90),
        ("icon-512.png", 512, 0.90),
        ("icon-512-maskable.png", 512, 0.76),  # dentro de 80% da área segura
        ("apple-touch-icon.png", 180, 0.84),
    ]

    for filename, size, ratio in targets:
        img = fit_on_square(logo, size, ratio)
        out_path = ICONS_DIR / filename
        img.save(out_path, format="PNG")
        print(f"Gerado: {out_path.relative_to(ROOT_DIR).as_posix()} ({size}x{size})")

    generate_og_image(logo)
    print(f"Gerado: {OG_PATH.relative_to(ROOT_DIR).as_posix()} (1200x630)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
