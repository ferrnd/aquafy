"""What a translated sentence must keep, and the words the model gets wrong."""

import hashlib
import re
from collections import Counter

NUMBER = re.compile(r"\d+(?:[.,]\d+)*")


# Words with another common meaning, reworded before the translation: schools of
# fish became classrooms, and fry became chips.
REWORD = [
    (r"\b[Ss]chools\b", "shoals"),
    (r"\b[Ss]chool\b", "shoal"),
    (r"\bschooling(?! (?:species|fish|behaviou?r|habits?))\b", "swimming in shoals"),
    (r"^Fry\b", "The fry"),
    (r"\briffles?\b", "shallow rapids"),
    (r"\bgame fish\b", "sport fish"),
    (r"\b[Dd]istinct pairing\b", "forms distinct pairs"),
    (r"\bca\.\s*(?=\d)", "about "),
    (r"(\d\s?(?:cm|mm|m)) TL\b", r"\1 in total length"),
    (r"(\d\s?(?:cm|mm|m)) SL\b", r"\1 in standard length"),
    (r"(\d\s?(?:cm|mm|m)) FL\b", r"\1 in fork length"),
    (r"(\d\s?(?:cm|mm|m)) (?:DW|WD)\b", r"\1 in disc width"),
]
# Brazilian usage, and terms of the trade. Each pair has one gender, so the words around it still agree.
BRAZILIAN = [
    ("piscina", "poça"), ("barbatana", "nadadeira"), ("género", "gênero"), ("géner", "gêner"), ("endémic", "endêmic"),
    ("insecto", "inseto"), ("insectívor", "insetívor"), ("omnívor", "onívor"), ("bentónic", "bentônic"), ("planctónic", "planctônic"),
    ("colónia", "colônia"), ("fémea", "fêmea"), ("quilómetro", "quilômetro"),
    ("abdómen", "abdômen"), ("antárctic", "antártic"), ("antárctid", "antártid"), ("árctic", "ártic"), ("actual", "atual"),
    ("actividade", "atividade"), ("activo", "ativo"), ("activa", "ativa"), ("directa", "direta"), ("objecto", "objeto"), ("projecto", "projeto"),
    ("facto ", "fato "), ("contacto", "contato"), ("económic", "econômic"), ("húmid", "úmid"), ("quénia", "quênia"), ("vietname", "vietnã"),
    ("roménia", "romênia"), ("polónia", "polônia"), ("eslovénia", "eslovênia"), ("arménia", "armênia"), ("amazónia", "amazônia"),
    ("amazónic", "amazônic"), ("irão ", "irã "), ("madagáscar", "madagascar"), ("macedónia", "macedônia"), ("estónia", "estônia"),
    ("letónia", "letônia"), ("palangre", "espinhel"), ("apareamento", "acasalamento"), ("emparelhamento", "acasalamento"), ("pareamento", "acasalamento"),
    ("camas de ervas", "pradarias de ervas"), ("camas de algas", "pradarias de algas"), ("água-mãe", "água-viva"),
    ("tónic", "tônic"), ("fenómeno", "fenômeno"),
]


def reword(source):
    for pattern, replacement in REWORD:
        source = re.sub(pattern, replacement, source)
    return source


def brazilian(text):
    for old, new in BRAZILIAN:
        text = re.sub(rf"(?<![^\W\d_]){old}", new, text)
        text = re.sub(rf"(?<![^\W\d_]){old.capitalize()}", new.capitalize(), text)
    return text


def key_of(body):
    return hashlib.sha1(body.encode("utf-8")).hexdigest()[:16]


def digits(text):
    return Counter(re.sub(r"\D", "", number) for number in NUMBER.findall(text))


def localise(number):
    """1.5 becomes 1,5 and 2,000 becomes 2.000."""
    if re.fullmatch(r"\d{1,3}(,\d{3})+(\.\d+)?", number) or re.fullmatch(r"\d+\.\d+", number):
        return number.translate(str.maketrans(".,", ",."))
    return number


def finish(source, translation):
    known = {re.sub(r"\D", "", number): localise(number) for number in NUMBER.findall(source)}
    text = NUMBER.sub(lambda match: known.get(re.sub(r"\D", "", match[0]), match[0]), translation).strip()
    # The horny plates of whales share the word of the fins.
    return text if "baleen" in source.lower() else brazilian(text)


def problems(source, translation, genera):
    """Reasons not to publish a sentence. Empty when it passes."""
    found = []
    if digits(source) != digits(translation):
        found.append("numbers")
    names = [name for name in re.findall(r"\b[A-Z][a-z]+(?: [a-z]{3,})?", source) if name.split(" ")[0] in genera]
    for name in names:
        # The second word is part of the name unless it is a word the translation may change.
        if name.split(" ")[0] not in translation:
            found.append(f"name: {name}")
    if not translation or not 0.45 < len(translation) / len(source) < 2.6 and len(source) > 25:
        found.append("length")
    if len(source) > 40 and translation == source:
        found.append("untranslated")
    words = translation.lower().split()
    if any(words[i : i + 4] == words[i + 4 : i + 8] for i in range(len(words) - 7)):
        found.append("repetition")
    return found


if __name__ == "__main__":
    assert finish("1.5 to 2,000 m", "1.5 a 2,000 m") == "1,5 a 2.000 m"
    assert reword("Fry form large schools. Reaches 96 cm TL.") == "The fry form large shoals. Reaches 96 cm in total length."
    assert finish("Found in tide pools.", "Encontrado em piscinas de maré.") == "Encontrado em poças de maré."
    assert finish("Baleen plates are black.", "As barbatanas são pretas.") == "As barbatanas são pretas."
    assert brazilian("Facto endémico; a espécie é endémica") == "Fato endêmico; a espécie é endêmica"
    assert problems("Eats 3 crabs.", "Come 4 caranguejos.", set()) == ["numbers"]
    assert problems("Lives with Astyanax.", "Vive com lambaris.", {"Astyanax"}) == ["name: Astyanax"]
    print("checks pass")
