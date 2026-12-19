#!/usr/bin/env python3
"""
Duel Arena Legends — Generador de miniaturas 192x256 WebP para fichas del tablero.

Lee todas las ilustraciones `av/img/cartas/*.webp` y genera su miniatura
192x256 WebP en `av/img/cartas/min/<nombre>.webp` usando Pillow (sin red ni
servicios de pago).

Uso:
  python3 scripts/miniaturas.py          # genera las faltantes o desactualizadas
  python3 scripts/miniaturas.py --force  # regenera todas
  python3 scripts/miniaturas.py --check  # verifica existencia y dimensiones (exit 1 si falta alguna)
"""
from __future__ import annotations

import argparse
import sys
from pathlib import Path
from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parent.parent
SRC_DIR = ROOT / "av" / "img" / "cartas"
OUT_DIR = SRC_DIR / "min"
TARGET_SIZE = (192, 256)
WEBP_QUALITY = 82
WEBP_METHOD = 6


def list_sources() -> list[Path]:
    if not SRC_DIR.is_dir():
        return []
    return sorted(p for p in SRC_DIR.iterdir() if p.is_file() and p.suffix.lower() == ".webp")


def check_thumbnails(sources: list[Path]) -> int:
    errors: list[str] = []
    for src in sources:
        dst = OUT_DIR / src.name
        if not dst.is_file():
            errors.append(f"falta miniatura: {dst.relative_to(ROOT)}")
            continue
        with Image.open(dst) as im:
            if im.size != TARGET_SIZE:
                errors.append(
                    f"tamaño inválido en {dst.relative_to(ROOT)}: {im.size[0]}x{im.size[1]} "
                    f"(esperado {TARGET_SIZE[0]}x{TARGET_SIZE[1]})"
                )
    if errors:
        for err in errors:
            print(f"ERROR: {err}", file=sys.stderr)
        return 1
    print(f"OK: {len(sources)} miniaturas verificadas ({TARGET_SIZE[0]}x{TARGET_SIZE[1]} WebP).")
    return 0


def generate_thumbnails(sources: list[Path], force: bool = False) -> int:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    generated = 0
    skipped = 0
    total_src = 0
    total_dst = 0

    for src in sources:
        dst = OUT_DIR / src.name
        total_src += src.stat().st_size

        needs_build = force or not dst.is_file() or dst.stat().st_mtime < src.stat().st_mtime
        if not needs_build:
            with Image.open(dst) as existing:
                if existing.size != TARGET_SIZE:
                    needs_build = True

        if needs_build:
            with Image.open(src) as im:
                rgb = im.convert("RGB")
                thumb = ImageOps.fit(
                    rgb,
                    TARGET_SIZE,
                    method=Image.Resampling.LANCZOS,
                    centering=(0.5, 0.25),
                )
                thumb.save(dst, format="WEBP", quality=WEBP_QUALITY, method=WEBP_METHOD)
            generated += 1
        else:
            skipped += 1

        total_dst += dst.stat().st_size

    saving = (1 - (total_dst / total_src)) * 100 if total_src else 0.0
    print(
        f"Miniaturas 192x256 WebP: {generated} generadas, {skipped} sin cambios "
        f"({total_src / 1024:.1f} KB -> {total_dst / 1024:.1f} KB, -{saving:.1f}%)."
    )
    return 0


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Genera miniaturas 192x256 WebP de cartas.")
    parser.add_argument("--force", action="store_true", help="Regenera todas las miniaturas.")
    parser.add_argument("--check", action="store_true", help="Solo valida que existan y midan 192x256.")
    args = parser.parse_args(argv)

    sources = list_sources()
    if not sources:
        print(f"No se encontraron archivos .webp en {SRC_DIR.relative_to(ROOT)}", file=sys.stderr)
        return 1

    if args.check:
        return check_thumbnails(sources)
    return generate_thumbnails(sources, force=args.force)


if __name__ == "__main__":
    raise SystemExit(main())
