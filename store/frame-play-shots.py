"""Frame the emulator's Play screenshots (#201) like the 8 Nov Play set: 1080 x 1920, brand
green, a two-line caption in Archivo ExtraBold, the phone's whole screen (tab bar included) as
a card with rounded top corners, flush with the bottom edge. The status bar and the gesture
bar are cropped off, as in the 8 Nov set.

    python3 store/frame-play-shots.py <folder of raw shots> <out folder>

Raw shots are play-<set>-<n>-<scene>.png from .maestro/review/play-shots.yaml (the Emulator
checks workflow, only: play-light,play-dark). A tool for making the listing images only, run
by hand; needs Pillow. Not part of the app.
"""
import glob
import os
import sys

from PIL import Image, ImageDraw, ImageFilter, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
FONT = os.path.join(HERE, '..', 'assets', 'fonts', 'Archivo-ExtraBold.ttf')
GREEN = (14, 122, 75)
W, H = 1080, 1920
CARD_TOP, RADIUS = 440, 48
# The emulator's Pixel 6 (1080 x 2400): status bar above y 100, gesture bar below 60 from the end.
TOP_CROP, BOTTOM_CROP = 100, 60

CAPTIONS = {
    'welcome': ('Nine new puzzles,', 'every morning'),
    'today': ('Words, logic, numbers', 'and trivia, every day'),
    'mini': ('A mini crossword', 'for a coffee break'),
    'finish': ('Beat your time.', 'Keep your streak.'),
    'leagues': ('Race your friends', 'in a private league'),
    'archive': ('Missed a day?', "It's in the archive"),
}


def frame(src, scene):
    shot = Image.open(src).convert('RGB')
    shot = shot.crop((0, TOP_CROP, shot.width, shot.height - BOTTOM_CROP))
    card_h = H - CARD_TOP
    card_w = round(shot.width * card_h / shot.height)
    card_x = (W - card_w) // 2
    shot = shot.resize((card_w, card_h), Image.LANCZOS)

    out = Image.new('RGB', (W, H), GREEN)
    # A soft shadow under the card.
    shadow = Image.new('L', (W, H), 0)
    ImageDraw.Draw(shadow).rounded_rectangle(
        (card_x - 4, CARD_TOP + 6, card_x + card_w + 4, H + RADIUS), RADIUS, fill=90)
    shadow = shadow.filter(ImageFilter.GaussianBlur(28))
    out.paste(Image.new('RGB', (W, H), (8, 70, 43)), (0, 0), shadow)

    mask = Image.new('L', shot.size, 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, card_w, card_h + RADIUS), RADIUS, fill=255)
    out.paste(shot, (card_x, CARD_TOP), mask)

    draw = ImageDraw.Draw(out)
    lines = CAPTIONS[scene]
    size = 82  # smaller only if a line would run wider than 940 px
    while max(draw.textlength(l, font=ImageFont.truetype(FONT, size)) for l in lines) > 940:
        size -= 2
    font = ImageFont.truetype(FONT, size)
    for i, line in enumerate(lines):
        w = draw.textlength(line, font=font)
        draw.text(((W - w) / 2, 128 + i * size), line, font=font, fill='white')
    return out


def main(src_dir, out_dir):
    os.makedirs(out_dir, exist_ok=True)
    for src in sorted(glob.glob(os.path.join(src_dir, '**', 'play-*.png'), recursive=True)):
        name = os.path.basename(src)[: -len('.png')]  # play-light-3-mini
        parts = name.split('-')
        if len(parts) != 4 or parts[3] not in CAPTIONS:
            continue
        frame(src, parts[3]).save(os.path.join(out_dir, name + '.png'), optimize=True)
        print(name)


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
