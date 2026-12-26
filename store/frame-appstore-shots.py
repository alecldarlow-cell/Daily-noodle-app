"""Frame the iPhone simulator's App Store screenshots (#217): 1320 x 2868 (6.9-inch), brand
green, a two-line caption in Archivo ExtraBold, the screen below as a rounded card. The status
bar is cropped off, as in the Play set.

    python3 store/frame-appstore-shots.py <folder of raw shots> <out folder>

Raw shots are store-<set>-<n>-<scene>.png from .maestro/review/store-shots.yaml (the iOS
simulator checks workflow, only: store-light,store-dark). Run by hand; needs Pillow. Not part
of the app.
"""
import glob
import os
import sys

from PIL import Image, ImageDraw, ImageFilter, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
FONT = os.path.join(HERE, '..', 'assets', 'fonts', 'Archivo-ExtraBold.ttf')
GREEN, SHADE = (14, 122, 75), (8, 70, 43)
W, H = 1320, 2868
CARD_TOP, CARD_W, RADIUS = 560, 1060, 84
TOP_CROP = 180  # the status bar and Dynamic Island on a 1320 x 2868 capture

CAPTIONS = {
    'today': ('Words, logic, numbers', 'and trivia, every day'),
    'mini': ('A mini crossword', 'for a coffee break'),
    'tumbler': ('Spin the wheels,', 'find the word'),
    'tally': ('Sudoku with', 'a maths twist'),
    'finish': ('Beat your time.', 'Keep your streak.'),
    'leagues': ('Race your friends', 'in a private league'),
    'archive': ('Missed a day?', "It's in the archive"),
}


def frame(src, scene):
    shot = Image.open(src).convert('RGB')
    if shot.size != (W, H):
        raise SystemExit(f'{src}: {shot.size}, not a 6.9-inch capture')
    shot = shot.crop((0, TOP_CROP, W, H))
    card_h = round(shot.height * CARD_W / W)
    shot = shot.resize((CARD_W, card_h), Image.LANCZOS)
    x = (W - CARD_W) // 2

    out = Image.new('RGB', (W, H), GREEN)
    shadow = Image.new('L', (W, H), 0)
    ImageDraw.Draw(shadow).rounded_rectangle(
        (x - 4, CARD_TOP + 8, x + CARD_W + 4, CARD_TOP + card_h + 8), RADIUS, fill=90)
    out.paste(Image.new('RGB', (W, H), SHADE), (0, 0), shadow.filter(ImageFilter.GaussianBlur(34)))
    mask = Image.new('L', shot.size, 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, CARD_W - 1, card_h - 1), RADIUS, fill=255)
    out.paste(shot, (x, CARD_TOP), mask)

    draw, font = ImageDraw.Draw(out), ImageFont.truetype(FONT, 100)
    for i, line in enumerate(CAPTIONS[scene]):
        w = draw.textlength(line, font=font)
        draw.text(((W - w) / 2, 190 + i * 114), line, font=font, fill='white')
    return out


def main(src_dir, out_dir):
    os.makedirs(out_dir, exist_ok=True)
    for src in sorted(glob.glob(os.path.join(src_dir, '**', 'store-*.png'), recursive=True)):
        _, theme, n, scene = os.path.basename(src)[:-4].split('-')
        frame(src, scene).save(os.path.join(out_dir, f'appstore-{n}-{scene}-{theme}.png'))
        print(n, scene, theme)


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
