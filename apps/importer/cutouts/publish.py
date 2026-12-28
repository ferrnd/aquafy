"""Turns the approved cutouts into the files the site serves.

Usage: python publish.py <folder with the output of one or more segment.py runs>

Fishes are turned to face left, as in scientific plates, trimmed and saved as
WebP. Author and license come from the photo list of the snapshot, or from
editorial/artwork.json for drawings.
"""

import colorsys
import csv
import gzip
import json
import sys
from pathlib import Path

from PIL import Image

HERE = Path(__file__).parent
ROOT = HERE.parents[2]
TARGET = ROOT / "apps/web/public/fish"
SIZE = (1000, 640)


def read_table(name):
    with gzip.open(ROOT / f"packages/database/snapshot/{name}.csv.gz", "rt", encoding="utf-8", newline="") as file:
        yield from csv.DictReader(file)


def read_photos():
    """Photos by address, with the accepted name of the species, which can differ from the one on iNaturalist."""
    csv.field_size_limit(10**7)
    names = {row["id"]: row["scientificName"] for row in read_table("FishSpecies")}
    drawings = json.loads((HERE.parent / "editorial/artwork.json").read_text(encoding="utf-8"))
    return {
        row["url"]: {**row, "accepted": names[row["speciesId"]], "isDrawing": False}
        for row in read_table("SpeciesImage")
        if row["kind"] == "PHOTO"
    } | {
        work["url"]: {**work, "accepted": work["scientificName"], "sourceName": work.get("sourceName", "Wikimedia Commons"), "isDrawing": not work.get("isFossil")}
        for work in drawings
    }


def main_color(image):
    """Average of the most vivid hue of the fish, so that its card can take the same tint."""
    small = image.copy()
    small.thumbnail((96, 96))
    hues = {}
    for red, green, blue, alpha in small.getdata():
        if alpha < 200:
            continue
        hue, light, saturation = colorsys.rgb_to_hls(red / 255, green / 255, blue / 255)
        vivid = saturation * (1 - abs(2 * light - 1)) + 0.01
        group = hues.setdefault(int(hue * 24), [0.0, 0.0, 0.0, 0.0])
        for index, value in enumerate((red, green, blue)):
            group[index] += value * vivid
        group[3] += vivid
    red, green, blue, weight = max(hues.values(), key=lambda group: group[3])
    return "#%02x%02x%02x" % tuple(round(value / weight) for value in (red, green, blue))


def main(source: Path):
    photos = read_photos()
    images = {}
    for file in source.rglob("scores-*.json"):
        for key, score in json.loads(file.read_text(encoding="utf-8")).items():
            name, number = key.split("|")
            images[name, score["url"]] = file.parent / f"{name.lower().replace(' ', '-')}-{number}.webp"
    TARGET.mkdir(parents=True, exist_ok=True)
    published = []
    for line in (HERE / "picks.txt").read_text(encoding="utf-8").splitlines():
        if not line.strip() or line.startswith("#"):
            continue
        name, url, side, *rotation = line.split("|")
        photo = photos.get(url)
        if not photo:
            print("no attribution, skipped:", name)
            continue
        slug = photo["accepted"].lower().replace(" ", "-")
        image = Image.open(images[name, url]).convert("RGBA")
        if rotation:
            image = image.rotate(-int(rotation[0]), expand=True, resample=Image.Resampling.BICUBIC)
        if side == "R":
            image = image.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
        image = image.crop(image.getchannel("A").point(lambda alpha: 255 * (alpha > 12)).getbbox())
        image.thumbnail(SIZE, Image.Resampling.LANCZOS)
        image.save(TARGET / f"{slug}.webp", quality=82)
        published.append(
            {
                "scientificName": photo["accepted"],
                "file": f"{slug}.webp",
                "width": image.width,
                "height": image.height,
                "color": main_color(image),
                **{key: photo[key] or None for key in ("author", "sourceName", "sourceUrl", "license", "licenseUrl")},
                **({"isDrawing": True} if photo.get("isDrawing") else {}),
            }
        )
    text = ",\n".join(json.dumps(item, ensure_ascii=False) for item in published)
    (HERE.parent / "editorial/cutouts.json").write_text(f"[\n{text}\n]\n", encoding="utf-8", newline="\n")
    print(len(published), "cutouts published")


if __name__ == "__main__":
    main(Path(sys.argv[1]))
