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

# Wrong choices of the model, corrected only where the English shows what was meant.
CORRECTIONS = [
    (r"shel(?:f|ves)", r"prateleira", "plataforma"),
    (r"slope", r"inclinação superior", "encosta superior"),
    (r"clutch", r"embreagens", "posturas"),
    (r"clutch", r"embreagem", "postura"),
    (r"litter", r"lixo foliar|lixo de folhas?|folhas? de lixo", "folhiço"),
    (r"\blitter\b", r"\blixo\b", "folhiço"),
    (r"cobble", r"paralelepípedo", "calhau"),
    (r"rubble", r"escombros de cora", "fragmentos de cora"),
    (r"^(?=.*rubble)(?=.*(?:coral|reef))", r"escombros", "fragmentos de coral"),
    (r"rubble", r"\b([nd]?)os escombros", r"\1o cascalho"),
    (r"rubble", r"escombros", "cascalho"),
    (r"patch reef", r"recifes de (?:remendos?|retalhos?)", "recifes isolados"),
    (r"\bfan(?:s|ned|ning)?\b", r"abafad", "ventilad"),
    (r"fork length|\bFL\b", r"comprimento d[eo] garfo", "comprimento furcal"),
    (r"tendril", r"varões", "filamentos"),
    (r"\bruns\b", r"pistas", "corredeiras"),
    (r"\bruns\b", r"corredores", "trechos"),
    (r"overhang", r"sobressalente", "pendente"),
    (r"\bbeds?\b", r"cama(s?)(?= (?:\w+ )?de (?:ervas|algas|grama|capim))", r"pradaria\1"),
    (r"\bbeds?\b", r"cama(s?)\b", r"camada\1"),
    (r"surf", r"zona de surfe?\b", "zona de arrebentação"),
    (r"skate", r"\bum patinador", "uma raia"),
    (r"skate", r"\bo(s?) patinador(?:es)?", r"a\1 raia\1"),
    (r"skate", r"patinadores", "raias"),
    (r"school", r"(espécies?|peixes?) de escola\b", r"\1 de cardume"),
    (r"school", r"escola(?:rização|mento) de espécies", "espécie de cardume"),
    (r"school", r"escola(?:rização|mento)", "formação de cardumes"),
    (r"school", r"não[- ]escolar(?:es)?\b", "que não formam cardumes"),
    (r"school", r"escolar(?:es)?\b", "de cardume"),
    (r"(?:eggs|or|and) fry\b", r"\bou fritar", "ou alevinos"),
    (r"game fish", r"pescadores de jogo", "pescadores esportivos"),
    (r"spinner dolphin", r"golfinhos?-girantes?", "golfinhos-rotadores"),
    (r"^(?!.*(?:Netherland|Dutch)).*Antilles", r"Antilhas Holandesas", "Antilhas"),
    (r"mouthbrooder", r"(?:ovophilic|ovophile) mouthbrooder", "incubador bucal ovofílico"),
    (r"mouthbrooder", r"(?:larvophilic|larvophile) mouthbrooder", "incubador bucal larvófilo"),
    (r"mouthbrooder", r"maternal mouthbrooder|mouthbrooder maternal", "incubador bucal materno"),
    (r"mouthbrooder", r"mouthbrooders", "incubadores bucais"),
    (r"mouthbrooder", r"mouthbrooder", "incubador bucal"),
    (r"", r"(vi|ovo|o)viparo", r"\1víparo"),
    (r"", r" \(em inglês\)", ""),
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


def like(old, new):
    return new[:1].upper() + new[1:] if old[:1].isupper() else new


def finish(source, translation):
    known = {re.sub(r"\D", "", number): localise(number) for number in NUMBER.findall(source)}
    text = NUMBER.sub(lambda match: known.get(re.sub(r"\D", "", match[0]), match[0]), translation).strip()
    for meant, wrong, right in CORRECTIONS:
        if re.search(meant, source, re.I | re.S):
            text = re.sub(wrong, lambda match: like(match[0], match.expand(right)), text, flags=re.I)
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
    assert finish("Clutch size is 30.", "O tamanho da embreagem é 30.") == "O tamanho da postura é 30."
    assert finish("Schooling species.", "Escolarização de espécies.") == "Espécie de cardume."
    assert finish("Over rubble near reefs.", "Sobre escombros perto de recifes.") == "Sobre fragmentos de coral perto de recifes."
    assert finish("Found in seagrass beds.", "Em camas rasas de ervas marinhas.") == "Em pradarias rasas de ervas marinhas."
    assert finish("From the Netherlands Antilles.", "Das Antilhas Holandesas.") == "Das Antilhas Holandesas."
    assert finish("Viviparous. Larvophile mouthbrooder.", "Viviparo. Larvophile mouthbrooder (em inglês).") == "Vivíparo. Incubador bucal larvófilo."
    assert finish("Baleen plates are black.", "As barbatanas são pretas.") == "As barbatanas são pretas."
    assert brazilian("Facto endémico; a espécie é endémica") == "Fato endêmico; a espécie é endêmica"
    assert problems("Eats 3 crabs.", "Come 4 caranguejos.", set()) == ["numbers"]
    assert problems("Lives with Astyanax.", "Vive com lambaris.", {"Astyanax"}) == ["name: Astyanax"]
    print("checks pass")
