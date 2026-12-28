"""Translates the English notes of the snapshot into Brazilian Portuguese.

python translate.py <output.jsonl> [shard] [shards] [limit]

Only notes that a Portuguese page would show in English are translated, once
each. A sentence whose numbers or scientific names do not survive is tried
again, and a note with a sentence that never passes stays in English.
"""

import csv
import gzip
import json
import re
import sys
from collections import Counter
from pathlib import Path

from checks import finish, key_of, problems, reword

HERE = Path(__file__).parent
ROOT = HERE.parents[2]
# MADLAD-400 3B, Apache 2.0, in 8 bits. It keeps numbers and names better than OPUS-MT and NLLB.
MODEL = "Nextcloud-AI/madlad400-3b-mt-ct2-int8"
RANK = ["EDITORIAL", "WIKIPEDIA", "FISHBASE", "SEALIFEBASE"]


def read_table(name):
    csv.field_size_limit(10**7)
    with gzip.open(ROOT / f"packages/database/snapshot/{name}.csv.gz", "rt", encoding="utf-8", newline="") as file:
        yield from csv.DictReader(file)


def notes():
    """Best English text of each section that has no Portuguese one."""
    best, translated = {}, set()
    for row in read_table("SpeciesText"):
        place = row["speciesId"], row["section"]
        if row["locale"] == "pt":
            if row["provenance"] != "MACHINE_TRANSLATION":
                translated.add(place)
        elif (place not in best or RANK.index(row["provenance"]) < RANK.index(best[place]["provenance"])):
            best[place] = row
    done = {line["key"] for line in read_done()}
    bodies = dict.fromkeys(row["body"] for place, row in best.items() if place not in translated)
    return [body for body in bodies if key_of(body) not in done]


def read_done():
    file = HERE / "pt.jsonl.gz"
    if file.exists():
        with gzip.open(file, "rt", encoding="utf-8") as lines:
            yield from map(json.loads, lines)


def main():
    import ctranslate2
    import pysbd
    import sentencepiece
    from huggingface_hub import snapshot_download

    target = sys.argv[1]
    shard, shards, limit = (int(value) for value in (*sys.argv[2:], *(0, 1, 0)[len(sys.argv) - 2 :]))
    model = snapshot_download(MODEL)
    genera = {row["genus"] for row in read_table("FishSpecies")}
    tokenizer = sentencepiece.SentencePieceProcessor(model_file=str(next(Path(model).glob("*.model"))))
    translator = ctranslate2.Translator(model, compute_type="int8", inter_threads=1, intra_threads=0)
    splitter = pysbd.Segmenter(language="en", clean=False)
    bodies = notes()[shard::shards]
    if limit:
        bodies = bodies[:: max(1, len(bodies) // limit)][:limit]
    pieces = [[[part.strip() for part in splitter.segment(line) if part.strip()] for line in body.split("\n")] for body in bodies]
    sentences = sorted({part for lines in pieces for parts in lines for part in parts}, key=len)
    print(len(bodies), "notes,", len(sentences), "sentences", flush=True)

    def run(group, beams):
        tokens = [tokenizer.encode("<2pt> " + reword(text), out_type=str) + ["</s>"] for text in group]
        results = translator.translate_batch(
            tokens, beam_size=beams, num_hypotheses=beams if beams > 2 else 1, max_batch_size=1024, batch_type="tokens", max_decoding_length=400
        )
        return [[tokenizer.decode(tokens) for tokens in result.hypotheses] for result in results]

    translated, reasons = {}, Counter()
    for start in range(0, len(sentences), 512):
        group = sentences[start : start + 512]
        failed = []
        for text, options in zip(group, run(group, 2)):
            translation = finish(text, options[0])
            if problems(text, translation, genera):
                failed.append(text)
            else:
                translated[text] = translation
        for text, options in zip(failed, run(failed, 6) if failed else []):
            options = [finish(text, option) for option in options]
            good = next((option for option in options if not problems(text, option, genera)), None)
            if good:
                translated[text] = good
            else:
                reasons[problems(text, options[0], genera)[0].split(":")[0]] += 1
        print(f"{start + len(group)}/{len(sentences)}, failed: {dict(reasons)}", flush=True)
    kept = 0
    with open(target, "w", encoding="utf-8", newline="\n") as file:
        for body, lines in zip(bodies, pieces):
            parts = [part for line in lines for part in line]
            if all(part in translated for part in parts):
                kept += 1
                text = "\n".join(" ".join(translated[part] for part in line) for line in lines)
                file.write(json.dumps({"key": key_of(body), "pt": text, **({"en": body} if limit else {})}, ensure_ascii=False) + "\n")
    print(f"{kept} of {len(bodies)} notes translated")


if __name__ == "__main__":
    main()
