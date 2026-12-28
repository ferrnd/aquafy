"""Separates fishes from the background of openly licensed photos.

python segment.py <candidates.json or picks.txt> <model.onnx> <output folder> [shard] [shards]

Writes one transparent WebP per usable photo, contact sheets with the best three
of each species and scores.json. Nothing is published from here: the approved
cutouts are recorded in picks.txt. Passing picks.txt redoes the approved ones.
"""

import json
import sys
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from io import BytesIO
from pathlib import Path

import numpy as np
import onnxruntime
from PIL import Image, ImageDraw, ImageFilter, ImageOps

SIDE = 1024
MEAN = np.array([0.485, 0.456, 0.406], np.float32)
DEVIATION = np.array([0.229, 0.224, 0.225], np.float32)
WIDTH = 1000
CELL = (190, 120)


def read_list(source):
    if source.suffix == ".json":
        return json.loads(source.read_text("utf8"))
    lines = [line.split("|") for line in source.read_text("utf8").splitlines() if line.strip() and not line.startswith("#")]
    return [{"scientificName": name, "photos": [url]} for name, url, *_ in lines]


def download(url):
    # iNaturalist keeps a larger file next to the one the site shows.
    address = url.replace("/large.", "/original.") if "inaturalist" in url else url
    request = urllib.request.Request(address, headers={"User-Agent": "species-data-importer/0.1"})
    for _ in range(3):
        try:
            with urllib.request.urlopen(request, timeout=60) as response:
                photo = Image.open(BytesIO(response.read()))
                photo = ImageOps.exif_transpose(photo).convert("RGB")
                photo.thumbnail((2048, 2048), Image.LANCZOS)
                return photo
        except Exception as error:
            failure = error
    print(f"skipped {url}: {failure}", flush=True)
    return None


def mask_of(session, photo):
    pixels = np.asarray(photo.resize((SIDE, SIDE), Image.BILINEAR), np.float32) / 255
    pixels = (pixels - MEAN) / DEVIATION
    output = session.run(None, {session.get_inputs()[0].name: pixels.transpose(2, 0, 1)[None]})[-1][0, 0]
    output = 1 / (1 + np.exp(-output))
    return np.asarray(Image.fromarray((output * 255).astype(np.uint8)).resize(photo.size, Image.LANCZOS), np.float32) / 255


def largest_part(solid):
    """Keeps the biggest connected region, found on a small copy by flood fill."""
    small = Image.fromarray((solid * 255).astype(np.uint8))
    small.thumbnail((256, 256), Image.NEAREST)
    grid = np.asarray(small) > 127
    labels, best, best_size = np.zeros(grid.shape, int), 0, 0
    for seed in zip(*np.nonzero(grid)):
        if labels[seed]:
            continue
        label, size, stack = labels.max() + 1, 0, [seed]
        labels[seed] = label
        while stack:
            y, x = stack.pop()
            size += 1
            for ny, nx in ((y - 1, x), (y + 1, x), (y, x - 1), (y, x + 1)):
                if 0 <= ny < grid.shape[0] and 0 <= nx < grid.shape[1] and grid[ny, nx] and not labels[ny, nx]:
                    labels[ny, nx] = label
                    stack.append((ny, nx))
        if size > best_size:
            best, best_size = label, size
    region = Image.fromarray(((labels == best) * 255).astype(np.uint8)).resize(solid.shape[::-1], Image.BILINEAR)
    region = region.filter(ImageFilter.MaxFilter(9))
    return np.asarray(region, np.float32) / 255, best_size / max(grid.sum(), 1)


def cut(photo, mask):
    alpha = np.clip((mask - 0.15) / 0.7, 0, 1)
    solid = alpha > 0.5
    coverage = float(solid.mean())
    if not 0.04 < coverage < 0.85:
        return None
    region, share = largest_part(solid)
    alpha = alpha * (region > 0.5)
    solid = alpha > 0.5
    edge = np.concatenate([solid[:3].any(0), solid[-3:].any(0), solid[:, :3].any(1), solid[:, -3:].any(1)])
    doubt = float(((mask > 0.1) & (mask < 0.9)).sum() / max(solid.sum(), 1))

    # Edge pixels mix fish and background, so they take the colour of the fish next to them.
    rgb = np.asarray(photo, np.float32)
    core = Image.fromarray(((alpha > 0.97) * 255).astype(np.uint8))
    weight = np.asarray(core.filter(ImageFilter.GaussianBlur(4)), np.float32)[..., None] / 255
    inside = Image.fromarray((rgb * (alpha > 0.97)[..., None]).astype(np.uint8)).filter(ImageFilter.GaussianBlur(4))
    filled = np.asarray(inside, np.float32) / np.maximum(weight, 1e-3)
    mix = np.where((alpha > 0.97)[..., None] | (weight < 0.02), rgb, filled)
    image = Image.fromarray(np.dstack([np.clip(mix, 0, 255), alpha * 255]).astype(np.uint8), "RGBA")

    # A level body makes every card share the same framing.
    ys, xs = np.nonzero(solid)
    covariance = np.cov(xs - xs.mean(), ys - ys.mean())
    values, vectors = np.linalg.eigh(covariance)
    axis = vectors[:, 1] * np.sign(vectors[0, 1] or 1)
    angle = float(np.degrees(np.arctan2(axis[1], axis[0])))
    elongation = float(np.sqrt(values[1] / max(values[0], 1e-6)))
    if elongation > 1.4 and 2 < abs(angle) < 40:
        image = image.rotate(angle, Image.BICUBIC, expand=True)
    image = image.crop(image.getchannel("A").point(lambda a: 255 if a > 20 else 0).getbbox())
    native = image.width
    image.thumbnail((WIDTH, WIDTH), Image.LANCZOS)
    clipped = float(edge.mean())
    score = share - 6 * clipped - 0.6 * min(doubt, 1) - (0.4 if native < 420 else 0) - (0.3 if image.height > image.width else 0)
    return image, {"score": round(score, 3), "clipped": round(clipped, 3), "doubt": round(doubt, 3), "native": native}


def sheet(rows, path):
    """Three species per line, up to three cutouts each, on a neutral ground."""
    lines = -(-len(rows) // 3)
    page = Image.new("RGB", (9 * CELL[0], lines * (CELL[1] + 16)), "#dfe9ea")
    draw = ImageDraw.Draw(page)
    for index, (name, options) in enumerate(rows):
        x, y = index % 3 * 3 * CELL[0], index // 3 * (CELL[1] + 16)
        draw.rectangle((x, y, x + 3 * CELL[0] - 2, y + CELL[1] + 14), outline="#8aa")
        draw.text((x + 4, y + 2), name, fill="#012")
        for slot, (photo, image) in enumerate(options):
            thumb = image.copy()
            thumb.thumbnail((CELL[0] - 10, CELL[1] - 8), Image.LANCZOS)
            left = x + slot * CELL[0] + (CELL[0] - thumb.width) // 2
            page.paste(thumb, (left, y + 16 + (CELL[1] - thumb.height) // 2), thumb)
            draw.text((x + slot * CELL[0] + 4, y + CELL[1]), str(photo), fill="#a30")
    page.save(path, quality=88)


def main():
    source, model, target = Path(sys.argv[1]), sys.argv[2], Path(sys.argv[3])
    shard, shards = (int(value) for value in (sys.argv[4:6] or (0, 1)))
    target.mkdir(parents=True, exist_ok=True)
    session = onnxruntime.InferenceSession(model, providers=["CPUExecutionProvider"])
    species = read_list(source)[shard::shards]
    scores, rows = {}, []
    with ThreadPoolExecutor(8) as pool:
        downloads = pool.map(lambda item: [download(url) for url in item["photos"]], species, buffersize=6) \
            if sys.version_info >= (3, 14) else (list(pool.map(download, item["photos"])) for item in species)
        for item, photos in zip(species, downloads):
            name, options = item["scientificName"], []
            for number, photo in enumerate(photos):
                result = photo and cut(photo, mask_of(session, photo))
                if not result:
                    continue
                image, quality = result
                image.save(target / f"{name.lower().replace(' ', '-')}-{number}.webp", quality=92)
                scores[f"{name}|{number}"] = {**quality, "url": item["photos"][number]}
                options.append((quality["score"], number, image))
            options.sort(key=lambda option: -option[0])
            rows.append((name, [(number, image) for _, number, image in options[:3]]))
            print(f"{len(rows)}/{len(species)} {name}: {len(options)}", flush=True)
    for start in range(0, len(rows), 24):
        sheet(rows[start : start + 24], target / f"sheet-{shard}-{start // 24:02}.jpg")
    (target / f"scores-{shard}.json").write_text(json.dumps(scores, indent=1), "utf8")


if __name__ == "__main__":
    main()
