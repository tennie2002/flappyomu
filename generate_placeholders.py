#!/usr/bin/env python3
"""
generate_placeholders.py
Generates placeholder PNG images for testing before real idol images are added.
Run: python3 generate_placeholders.py
Requires: Pillow  (pip install Pillow)
"""

try:
    from PIL import Image, ImageDraw, ImageFont
    import os

    IDOLS = [
        ("idol1", "Idol 1", "#FFB3D9"),
        ("idol2", "Idol 2", "#B3D9FF"),
        ("idol3", "Idol 3", "#D9B3FF"),
        ("idol4", "Idol 4", "#FFD9B3"),
        ("idol5", "Idol 5", "#B3FFD9"),
        ("idol6", "Idol 6", "#FFB3B3"),
    ]

    os.makedirs("assets", exist_ok=True)

    for (name, label, color) in IDOLS:
        img  = Image.new("RGBA", (200, 200), (0, 0, 0, 0))
        draw = ImageDraw.Draw(img)

        # Circle background
        draw.ellipse([10, 10, 190, 190], fill=color, outline="#fff", width=4)

        # Text
        draw.text((100, 100), label, fill="#5a2080", anchor="mm")

        path = f"assets/{name}.png"
        img.save(path)
        print(f"  Created {path}")

    print("\nDone! Replace these placeholder images with your real idol photos.")

except ImportError:
    print("Pillow not installed. Run: pip install Pillow")
    print("Or just add your idol images directly to the /assets/ folder.")
