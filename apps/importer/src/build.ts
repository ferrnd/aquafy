import { normalise, slugify } from '@aquafy/database';
import { createHash } from 'node:crypto';
import * as editorial from './editorial.js';
import { writeTable } from './snapshot.js';
import { fetchCommons } from './sources/commons.js';
import { FISHBASE_VERSION, readTable, SEA_LIFE_ID, type FishBaseTable, type Row } from './sources/fishbase.js';
import { fetchInatObservations, fetchInatTaxa } from './sources/inaturalist.js';
import { fetchForAll, readFishes, readRedList, readSeaLife } from './sources/wikidata.js';
import { fetchWikipedia } from './sources/wikipedia.js';
import { buildCountries, isoCode } from './transform/countries.js';
import { HABITATS, habitatsOf } from './transform/habitats.js';
import { photosOf } from './transform/images.js';
import { assess } from './transform/quality.js';
import { aquariumNote, capitalise, cleanExtract, cleanNote, truncateSentences } from './transform/text.js';
import * as vocabulary from './transform/vocabulary.js';

/** First id of the prehistoric species, and of the families, orders and classes only they have. */
const EXTINCT_ID = 9_000_000;
const EXTINCT_GROUP_ID = 100_000;
const EXTINCT_ADDED = '2026-12-28';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
/** Best source first, as in translate.py and in the API. */
const RANK_OF_TEXTS = ['EDITORIAL', 'WIKIPEDIA', 'FISHBASE', 'SEALIFEBASE'];
const FISHBASE_LICENSE = 'CC BY-NC 3.0';
const WIKIPEDIA_LICENSE = 'CC BY-SA 4.0';

const positive = (value: unknown) => (typeof value === 'number' && value > 0 ? value : null);
/** Drops the noise of 32-bit floats: 29.399999618 becomes 29.4. */
const round = (value: number | null, digits = 2) => (value === null ? null : Number(value.toFixed(digits)));
const depth = (value: unknown) => (typeof value === 'number' && value >= 0 ? value : null);
const text = (value: unknown) => String(value ?? '').trim();
const date = (value: unknown) => {
  const parsed = value instanceof Date ? value : new Date(text(value));
  return Number.isNaN(parsed.getTime()) ? null : parsed.toISOString().slice(0, 10);
};
function median(values: (number | null)[]) {
  const sorted = values.filter((value) => value !== null).sort((a, b) => a - b);
  return sorted.length ? sorted[Math.floor(sorted.length / 2)]! : null;
}
/** Both ends of a range, in order, or nothing when one of them is missing. */
function range(low: number | null, high: number | null): [number | null, number | null] {
  if (low === null || high === null) return [low, high];
  return low <= high ? [low, high] : [high, low];
}

/** Rows of a table grouped by species, whatever the spelling of the key column. */
async function bySpecies(table: FishBaseTable, columns?: string[]) {
  const groups = new Map<number, Row[]>();
  for (const row of await readTable(table, columns)) {
    const id = Number(row.SpecCode ?? row.Speccode);
    const group = groups.get(id);
    if (group) group.push(row);
    else groups.set(id, [row]);
  }
  return (id: number) => groups.get(id) ?? [];
}

/** "Acanturídeos. Peixes-cirurgião" opens with the Latin name in Portuguese. */
const familyNamePt = (name: string) => capitalise(name.split('. ').at(-1)!) || null;

function splitName(name: string | null) {
  const parts = /^(.+?) \((.+)\)$/.exec(name ?? '');
  return parts ? [parts[1]!, parts[2]!] : [name];
}

/** First non-empty mapped value over several rows of the same species. */
function first<T>(rows: Row[], pick: (row: Row) => T | null): T | null {
  for (const row of rows) {
    const value = pick(row);
    if (value !== null) return value;
  }
  return null;
}

export async function build() {
  // -------------------------------------------------------------- taxonomy
  const [classRows, orderRows, familyRows] = [
    await readTable('classes'),
    await readTable('orders'),
    await readTable('families'),
  ];
  const orderIds = new Map(orderRows.map((row) => [text(row.Order), Number(row.Ordnum)]));
  const classIds = new Set(classRows.map((row) => Number(row.ClassNum)));
  const families = familyRows.filter((row) => orderIds.has(text(row.Order)));
  const familyById = new Map(families.map((row) => [Number(row.FamCode), row]));
  const orders = orderRows.filter((row) => classIds.has(Number(row.ClassNum)));

  // ------------------------------------------------------------- geography
  const countries = buildCountries(await readTable('countref'));
  const regions = new Map(
    (await readTable('countrysubref'))
      .map((row) => ({ id: text(row.CSub_Code), countryId: isoCode(row.C_Code), name: text(row.CountrySub) }))
      .filter((region) => region.id && region.countryId && countries.has(region.countryId) && region.name)
      .map((region) => [region.id, region]),
  );
  const waterBodies = new Map(
    (await readTable('ecosystemref')).flatMap((row) => {
      const name = text(row.EcosystemName);
      const type = text(row.EcosystemType).toLowerCase();
      const kind = /reef/i.test(name)
        ? 'REEF'
        : /^(\w+ )?ocean$/i.test(name)
          ? 'OCEAN'
          : { 'river (basin)': 'RIVER', lake: 'LAKE', lagoon: 'LAGOON', seamount: 'SEAMOUNT', 'sea/bay/gulf': 'SEA' }[
              type
            ];
      const id = Number(row.E_CODE);
      return kind ? [[id, { id, name, namePt: text(row.EcosystemName_Portuguese) || null, kind }] as const] : [];
    }),
  );

  // --------------------------------------------------------------- sources
  const wikidata = new Map([...(await readFishes()), ...(await readSeaLife())].map((item) => [item.fishbaseId, item]));
  const redList = await readRedList();
  const [english, portuguese, commons, taxa, observations] = [
    new Map((await fetchForAll((species) => fetchWikipedia('en', species))).map((item) => [item.fishbaseId, item])),
    new Map((await fetchForAll((species) => fetchWikipedia('pt', species))).map((item) => [item.fishbaseId, item])),
    new Map((await fetchForAll(fetchCommons)).map((item) => [item.fishbaseId, item])),
    new Map((await fetchForAll(fetchInatTaxa)).map((item) => [item.id, item])),
    new Map((await fetchForAll(fetchInatObservations)).map((item) => [item.taxonId, item.photos])),
  ];

  const stocks = await bySpecies('stocks');
  const synonyms = await bySpecies('synonyms', ['SpecCode', 'SynGenus', 'SynSpecies', 'Author', 'Status']);
  const commonNames = await bySpecies('comnames', ['SpecCode', 'ComName', 'Language', 'C_Code', 'Rank']);
  const countryRows = await bySpecies('country', ['SpecCode', 'C_Code', 'Status', 'CurrentPresence']);
  const regionRows = await bySpecies('countrysub', ['SpecCode', 'CSub_Code', 'Status', 'CurrentPresence']);
  const ecology = await bySpecies('ecology');
  const waterRows = await bySpecies('ecosystem', ['Speccode', 'E_CODE', 'Status']);
  const predators = await bySpecies('predats');
  const foods = await bySpecies('fooditems');
  const spawning = await bySpecies('spawning');
  const reproduction = await bySpecies('reproduc');
  const maturity = await bySpecies('maturity');
  const morphology = await bySpecies('morphdat', ['Speccode', 'MorphDatRefNo', 'SexMorphology', 'SexColors', 'RemarkSex']);
  const invasive = new Set(
    (await readTable('alieninvasive', ['Speccode', 'NameofDatabase']))
      .filter((row) => row.NameofDatabase === 'GISD')
      .map((row) => Number(row.Speccode)),
  );
  const works = new Map((await readTable('refrens', ['RefNo', 'ShortCitation', 'Author', 'Title', 'Year', 'DOI'])).map((row) => [Number(row.RefNo), row]));

  // Prehistoric species go through the same steps, as rows of their own.
  const extinct = new Map(editorial.extinctSpecies().map((species) => [species.scientificName, species]));
  const extinctRows = [...extinct.values()].map((species, index): Row => {
    const [Genus, Species] = species.scientificName.split(' ');
    const { lengthType = 'TL' } = species.size;
    if (!orderIds.has(species.order)) {
      let classRow = classRows.find((row) => row.Class === species.class);
      if (!classRow) classRows.push((classRow = { ClassNum: EXTINCT_GROUP_ID + classRows.length, Class: species.class }));
      const orderRow = { Ordnum: EXTINCT_GROUP_ID + orders.length, Order: species.order, ClassNum: classRow.ClassNum };
      orders.push(orderRow);
      orderIds.set(species.order, orderRow.Ordnum);
    }
    let family = families.find((row) => text(row.Family) === species.family);
    if (!family) {
      families.push((family = { FamCode: EXTINCT_GROUP_ID + families.length, Family: species.family, Order: species.order }));
      familyById.set(Number(family.FamCode), family);
    }
    return {
      SpecCode: EXTINCT_ID + index,
      Genus,
      Species,
      Author: species.authorship,
      FamCode: family.FamCode,
      LTypeMaxM: lengthType,
      Fresh: species.waters.includes('FRESH'),
      Brack: species.waters.includes('BRACKISH'),
      Saltwater: species.waters.includes('SALT'),
      DateEntered: EXTINCT_ADDED,
    };
  });
  const speciesRows = [...(await readTable('species')).filter((row) => familyById.has(Number(row.FamCode))), ...extinctRows];
  const scientificNames = new Map(speciesRows.map((row) => [Number(row.SpecCode), `${text(row.Genus)} ${text(row.Species)}`]));
  const idByName = new Map([...scientificNames].map(([id, name]) => [name, id]));

  const portugueseNames = editorial.portugueseNames();
  // Some people upload drawings to iNaturalist, which lists them among the photos.
  const drawings = new Set(editorial.artwork().map((work) => work.url));
  const familyNames = editorial.familyNames();
  const profiles = new Map([...editorial.editorialSpecies(), ...extinct.values()].map((profile) => [profile.scientificName, profile]));
  const translations = editorial.translations();
  const cutouts = Map.groupBy(editorial.cutouts(), (cutout) => cutout.scientificName);
  const prices = editorial.prices();
  const wrongLengths = new Set(editorial.wrongLengths());
  const groupOf = new Map(Object.entries(editorial.seaLife()).flatMap(([group, names]) => names.map((name) => [name, group])));
  for (const name of [
    ...Object.keys(portugueseNames),
    ...profiles.keys(),
    ...cutouts.keys(),
    ...prices.map((price) => price.scientificName),
    ...wrongLengths,
  ]) {
    if (!idByName.has(name)) throw new Error(`Editorial data names an unknown species: ${name}`);
  }

  const out = {
    FishSpecies: [] as Row[],
    CommonName: [] as Row[],
    Synonym: [] as Row[],
    SpeciesText: [] as Row[],
    SpeciesHabitat: [] as Row[],
    SpeciesCountry: [] as Row[],
    SpeciesRegion: [] as Row[],
    SpeciesWaterBody: [] as Row[],
    Diet: [] as Row[],
    FoodItem: [] as Row[],
    FeedingInteraction: [] as Row[],
    Reproduction: [] as Row[],
    Conservation: [] as Row[],
    Threat: [] as Row[],
    AquariumProfile: [] as Row[],
    PriceEstimate: [] as Row[],
    SpeciesImage: [] as Row[],
    SpeciesReference: [] as Row[],
  };
  const usedWorks = new Set<number>();
  const interactions = new Map<string, Row>();
  const interact = (row: Row) => {
    const key = `${row.predatorId ?? row.predatorName}>${row.preyId ?? row.preyName}`;
    if (!interactions.has(key)) interactions.set(key, row);
  };
  const workId = (value: unknown) => (works.has(Number(value)) ? Number(value) : null);

  for (const row of speciesRows) {
    const id = Number(row.SpecCode);
    const scientificName = scientificNames.get(id)!;
    const profile = profiles.get(scientificName);
    const prehistoric = extinct.get(scientificName);
    const item = wikidata.get(id);
    const family = familyById.get(Number(row.FamCode))!;
    const stockRows = stocks(id).toSorted(
      (a, b) =>
        Number(/species/i.test(text(b.Level))) - Number(/species/i.test(text(a.Level))) ||
        Number(a.StockCode) - Number(b.StockCode),
    );
    const stock = stockRows[0] ?? {};
    const ecologyRows = ecology(id);

    const references = new Map<string, Set<number>>();
    const cite = (topic: string, ...values: unknown[]) => {
      for (const value of values) {
        const work = workId(value);
        if (work) references.set(topic, (references.get(topic) ?? new Set()).add(work));
      }
    };

    // ---------------------------------------------------------------- names
    const accepted = new Set([scientificName]);
    for (const synonym of synonyms(id)) {
      const name = `${text(synonym.SynGenus)} ${text(synonym.SynSpecies)}`;
      if (synonym.Status !== 'synonym' || accepted.has(name)) continue;
      accepted.add(name);
      out.Synonym.push({ speciesId: id, name, authorship: text(synonym.Author) || null });
    }
    // Wikidata links the iNaturalist taxon; the name must agree as well, so a
    // wrong link can never put the photo of another species on the page.
    const linkedTaxon = item?.inaturalistId ? taxa.get(item.inaturalistId) : undefined;
    const taxon = linkedTaxon && accepted.has(linkedTaxon.name) ? linkedTaxon : undefined;

    const names = commonNames(id).toSorted((a, b) => Number(a.Rank ?? 9) - Number(b.Rank ?? 9));
    const nameKeys = new Set<string>();
    const allNames: string[] = [];
    const addName = (locale: editorial.Locale, value: unknown, countryId: number | null) => {
      const name = capitalise(text(value));
      const key = `${locale}:${normalise(name)}`;
      if (!name || nameKeys.has(key)) return;
      nameKeys.add(key);
      allNames.push(name);
      out.CommonName.push({ speciesId: id, locale, name, countryId });
    };
    const brazilian = names.find((name) => name.Language === 'Portuguese' && isoCode(name.C_Code) === 76);
    const anyPortuguese = names.find((name) => name.Language === 'Portuguese');
    const nameEn = profile?.names?.en ?? (text(row.FBname).replace(/;$/, '') || taxon?.nameEn || null);
    const pickedPt =
      profile?.names?.pt ??
      portugueseNames[scientificName] ??
      taxon?.namePt ??
      (text(brazilian?.ComName ?? anyPortuguese?.ComName) || null);
    // "Lebiste (Guppy)" is a main name and an alternative.
    const [namePt, otherPt] = splitName(pickedPt);
    if (nameEn) addName('en', nameEn, null);
    if (namePt) addName('pt', namePt, null);
    if (otherPt) addName('pt', otherPt, null);
    if (taxon?.namePt) addName('pt', taxon.namePt, null);
    for (const alias of prehistoric?.aliases ?? []) allNames.push(alias);
    for (const name of names) {
      const locale = { English: 'en', Portuguese: 'pt' }[text(name.Language)] as editorial.Locale | undefined;
      const country = isoCode(name.C_Code);
      if (locale) addName(locale, name.ComName, country && countries.has(country) ? country : null);
    }

    // ----------------------------------------------------------- body, water
    const wrongLength = wrongLengths.has(scientificName);
    const lengths = [
      [wrongLength ? null : positive(row.Length), text(row.LTypeMaxM)],
      [wrongLength ? null : positive(row.LengthFemale), text(row.LTypeMaxF)],
    ] as const;
    const [longest, longestType] = (lengths[1][0] ?? 0) > (lengths[0][0] ?? 0) ? lengths[1] : lengths[0];
    const maxLengthCm = profile?.size?.maxLengthCm ?? longest;
    const lengthType = profile?.size?.lengthType ?? longestType;
    // SeaLifeBase gives the leatherback turtle a usual length of 9 km.
    const common = wrongLength ? null : positive(row.CommonLength);
    const commonLengthCm = common && maxLengthCm && common > maxLengthCm ? null : common;
    const saltwater = Boolean(row.Saltwater);
    const zone = vocabulary.waterZone(row.DemersPelag);
    const climate = vocabulary.climate(stock.EnvTemp);
    const [depthMinM, depthMaxM] = range(depth(row.DepthRangeShallow), depth(row.DepthRangeDeep));
    const [commonMin, commonMax] = range(depth(row.DepthRangeComShallow), depth(row.DepthRangeComDeep));
    const [tempMinC, tempMaxC] =
      stock.TempMin || stock.TempMax
        ? range((stock.TempMin as number | null) ?? null, (stock.TempMax as number | null) ?? null)
        : [null, null];
    const [phMin, phMax] = range(positive(stock.pHMin), positive(stock.pHMax));
    const [hardnessMinDh, hardnessMaxDh] = range(positive(stock.dHMin), positive(stock.dHMax));
    cite('taxonomy', row.SpeciesRefNo);
    cite('size', row.MaxLengthRef, row.CommonLengthRef, row.MaxWeightRef);
    cite('longevity', row.LongevityWildRef, row.LongevityCapRef);
    cite('depth', row.DepthRangeRef, row.DepthComRef);
    cite('distribution', stock.StocksRefNo);
    cite('water', stock.TempRef, stock.pHRef, stock.dHRef);
    cite('danger', row.DangerousRef);
    cite('aquarium', row.AquariumRef);

    // ---------------------------------------------------------- distribution
    const RANK = ['ENDEMIC', 'NATIVE', 'INTRODUCED', 'EXTIRPATED', 'NOT_ESTABLISHED', 'STRAY', 'QUESTIONABLE'];
    const strongest = (current: string | undefined, next: string) =>
      current && RANK.indexOf(current) <= RANK.indexOf(next) ? current : next;
    const inCountries = new Map<number, string>();
    for (const entry of countryRows(id)) {
      const country = isoCode(entry.C_Code);
      const status = vocabulary.occurrenceStatus(entry.Status);
      if (!country || !countries.has(country) || !status || entry.CurrentPresence === 'absent') continue;
      inCountries.set(country, strongest(inCountries.get(country), status));
    }
    // FishBase seldom marks endemism. A species that never enters the sea and
    // has a single country outside its introductions is endemic to that country.
    const original = [...inCountries].filter(([, status]) => status !== 'INTRODUCED');
    if (!saltwater && original.length === 1 && original[0]![1] === 'NATIVE') inCountries.set(original[0]![0], 'ENDEMIC');
    for (const [countryId, status] of inCountries) out.SpeciesCountry.push({ speciesId: id, countryId, status });
    const inRegions = new Map<string, string>();
    for (const entry of regionRows(id)) {
      const region = text(entry.CSub_Code);
      const status = vocabulary.occurrenceStatus(entry.Status);
      if (!regions.has(region) || !status || entry.CurrentPresence === 'absent') continue;
      inRegions.set(region, strongest(inRegions.get(region), status));
    }
    for (const [regionId, status] of inRegions) out.SpeciesRegion.push({ speciesId: id, regionId, status });
    const inWaters = new Set<number>();
    for (const entry of waterRows(id)) {
      const code = Number(entry.E_CODE);
      const status = vocabulary.occurrenceStatus(entry.Status);
      if (waterBodies.has(code) && (status === 'NATIVE' || status === 'ENDEMIC')) inWaters.add(code);
    }
    for (const waterBodyId of inWaters) out.SpeciesWaterBody.push({ speciesId: id, waterBodyId });
    const habitats = habitatsOf({
      ecology: ecologyRows,
      saltwater,
      zone,
      climate,
      depthMaxM,
      waterBodyKinds: new Set([...inWaters].map((code) => waterBodies.get(code)!.kind)),
    });
    for (const habitat of habitats) {
      out.SpeciesHabitat.push({ speciesId: id, habitatId: HABITATS.indexOf(habitat) + 1 });
    }

    // ------------------------------------------------------ diet and food web
    const foodRows = foods(id);
    const groups = new Map<string, number>();
    for (const food of foodRows) {
      const group = vocabulary.foodGroup(food.FoodII);
      if (group) groups.set(group, (groups.get(group) ?? 0) + 1);
      const prey = Number(food.PreySpecCode);
      if (scientificNames.has(prey) && prey !== id) {
        interact({
          predatorId: id,
          predatorName: scientificName,
          predatorGroup: null,
          preyId: prey,
          preyName: scientificNames.get(prey),
          referenceId: workId(food.FoodsRefNo),
        });
      }
    }
    for (const [group, records] of groups) out.FoodItem.push({ speciesId: id, group, records });
    for (const entry of predators(id)) {
      const predatorId = scientificNames.has(Number(entry.Predatcode)) ? Number(entry.Predatcode) : null;
      const predatorName = predatorId ? scientificNames.get(predatorId) : text(entry.PredatorName);
      if (!predatorName || predatorId === id) continue;
      interact({
        predatorId,
        predatorName,
        predatorGroup: vocabulary.predatorGroup(entry.PredatorII),
        preyId: id,
        preyName: scientificName,
        referenceId: workId(entry.PredatsRefNo),
      });
    }
    const detritusShare = (groups.get('detritus') ?? 0) / Math.max(1, foodRows.length);
    const diet = {
      speciesId: id,
      category: prehistoric?.diet ?? first(ecologyRows, (e) => vocabulary.dietCategory(e.FeedingType, e.Herbivory2, detritusShare)),
      strategy: first(ecologyRows, (e) => vocabulary.feedingStrategy(e.FeedingType)),
      trophicLevel: round(first(ecologyRows, (e) => positive(e.DietTroph) ?? positive(e.FoodTroph))),
    };
    if (diet.category || diet.strategy || diet.trophicLevel) out.Diet.push(diet);
    for (const entry of ecologyRows) cite('diet', entry.FeedingTypeRef, entry.DietRef, entry.FoodRef);
    cite('diet', ...foodRows.slice(0, 5).map((food) => food.FoodsRefNo));

    // ---------------------------------------------------------- reproduction
    const reproductionRows = reproduction(id);
    const spawningRows = spawning(id);
    const maturityRows = maturity(id);
    const fecundity = spawningRows
      .flatMap((entry) => [positive(entry.FecundityMin), positive(entry.FecundityMax)])
      .filter((value) => value !== null && value < 2 ** 31) as number[];
    const breeding = {
      speciesId: id,
      mode: first(reproductionRows, (r) => vocabulary.reproductiveMode(r.ReproMode)),
      fertilization: first(reproductionRows, (r) => vocabulary.fertilization(r.Fertilization)),
      matingSystem: first(reproductionRows, (r) => vocabulary.matingSystem(r.MatingSystem)),
      guild: first(reproductionRows, (r) => vocabulary.reproductiveGuild(r.RepGuild2, r.RepGuild1)),
      parentalCare: first(reproductionRows, (r) => vocabulary.parentalCare(r.ParentalCare)),
      spawningMonths: MONTHS.flatMap((month, index) =>
        spawningRows.some((entry) => positive(entry[month])) ? [index + 1] : [],
      ),
      fecundityMin: fecundity.length ? Math.round(Math.min(...fecundity)) : null,
      fecundityMax: fecundity.length ? Math.round(Math.max(...fecundity)) : null,
      maturityLengthCm: round(median(maturityRows.map((m) => positive(m.Lm) ?? positive(m.LengthMatMin))), 1),
      maturityAgeY: round(median(maturityRows.map((m) => positive(m.tm) ?? positive(m.AgeMatMin))), 1),
    };
    const hasBreeding = Object.entries(breeding).some(
      ([key, value]) => key !== 'speciesId' && value !== null && !(Array.isArray(value) && !value.length),
    );
    if (hasBreeding) out.Reproduction.push(breeding);
    cite('reproduction', ...reproductionRows.map((r) => r.ReproducRefNo), ...spawningRows.slice(0, 5).map((s) => s.SpawningRefNo));
    cite('maturity', ...maturityRows.slice(0, 5).map((m) => m.MaturityRefNo));

    // ---------------------------------------------------------- conservation
    const known = vocabulary.iucnCategory(stock.IUCN_Code);
    const category = redList.get(wikidata.get(id)?.wikidataId ?? '') ?? known;
    out.Conservation.push({
      speciesId: id,
      category,
      assessedAt: category === 'NE' || category !== known ? null : date(stock.IUCN_DateAssessed),
      iucnTaxonId: positive(stock.IUCN_ID),
      iucnAssessmentId: positive(stock.IUCN_IDAssess),
      trend: profile?.trend ?? null,
      citesAppendix: vocabulary.citesAppendix(stock.CITES_Code),
      cmsAppendix: vocabulary.cmsAppendix(stock.CMS),
      resilience: vocabulary.resilience(stock.Resilience),
      fishingVulnerability: round(positive(row.Vulnerability), 0),
    });
    for (const kind of profile?.threats?.kinds ?? []) {
      out.Threat.push({ speciesId: id, kind, sourceUrl: profile!.threats!.sourceUrl });
    }

    // -------------------------------------------------------------- aquarium
    const trade = vocabulary.aquariumTrade(row.Aquarium);
    const note = aquariumNote(row.Comments);
    if (trade || note.minTankLengthCm || profile?.aquarium) {
      out.AquariumProfile.push({
        speciesId: id,
        provenance: profile?.aquarium ? 'EDITORIAL' : 'FISHBASE',
        trade,
        suitability: trade === 'PUBLIC_AQUARIUM' ? 'PUBLIC_AQUARIUM' : null,
        difficulty: null,
        ...note,
        minVolumeL: null,
        temperament: null,
        territorial: null,
        finNipper: null,
        shrimpSafe: null,
        tempMinC: null,
        tempMaxC: null,
        phMin: null,
        phMax: null,
        hardnessMinDh: null,
        hardnessMaxDh: null,
        salinityMinSg: null,
        salinityMaxSg: null,
        filtration: null,
        waterFlow: null,
        lighting: null,
        plantSafe: null,
        substrate: null,
        waterChangeDays: null,
        breedingDifficulty: null,
        ...profile?.aquarium,
      });
    }

    // ----------------------------------------------------------------- texts
    const firstText = out.SpeciesText.length;
    const isFish = id < SEA_LIFE_ID;
    const database = isFish ? 'FISHBASE' : 'SEALIFEBASE';
    const pageUrl = isFish ? `https://www.fishbase.org/summary/${id}` : `https://www.sealifebase.org/summary/${id - SEA_LIFE_ID}`;
    const addText = (locale: string, section: string, provenance: string, body: string | null, sourceUrl: string | null, license: string | null) => {
      if (body) out.SpeciesText.push({ speciesId: id, locale, section, provenance, body, sourceUrl, license });
    };
    const note2 = (section: string, value: unknown) =>
      addText('en', section, database, cleanNote(value), pageUrl, FISHBASE_LICENSE);
    note2('BIOLOGY', row.Comments);
    note2('DISTRIBUTION', stock.StockDefs);
    note2('REPRODUCTION', first(reproductionRows, (r) => cleanNote(r.AddInfos)));
    note2('SEXUAL_DIMORPHISM', first(morphology(id), (m) => cleanNote(m.RemarkSex)));
    note2('ECOLOGY', first(ecologyRows, (e) => cleanNote(e.AddRems)));
    let summary = false;
    for (const [locale, articles] of [['en', english], ['pt', portuguese]] as const) {
      const article = articles.get(id);
      const body = article && cleanExtract(article.extract);
      // Shorter leads only repeat the name and the family.
      if (!body || body.length < 160) continue;
      summary = true;
      const url = `https://${locale}.wikipedia.org/wiki/${encodeURIComponent(article.title.replaceAll(' ', '_'))}`;
      addText(locale, 'SUMMARY', 'WIKIPEDIA', truncateSentences(body, 1500), url, WIKIPEDIA_LICENSE);
    }
    for (const [section, bodies] of Object.entries(profile?.texts ?? {})) {
      for (const locale of ['en', 'pt'] as const) {
        addText(locale, section, 'EDITORIAL', bodies![locale], profile!.sources?.[0] ?? null, null);
      }
    }

    // The page of a language without a text of its own shows a translation.
    const own = out.SpeciesText.slice(firstText);
    for (const [section, texts] of Map.groupBy(own, (entry) => entry.section)) {
      if (texts.some((entry) => entry.locale === 'pt')) continue;
      const best = texts.toSorted((a, b) => RANK_OF_TEXTS.indexOf(text(a.provenance)) - RANK_OF_TEXTS.indexOf(text(b.provenance)))[0]!;
      const translation = translations.get(createHash('sha1').update(text(best.body)).digest('hex').slice(0, 16));
      if (translation) addText('pt', text(section), 'MACHINE_TRANSLATION', translation, best.sourceUrl as string | null, best.license as string | null);
    }

    // ---------------------------------------------------------------- images
    const photos = photosOf({
      taxon,
      observations: taxon && observations.get(taxon.id),
      commons: commons.get(id),
    }).filter((photo) => !drawings.has(photo.url));
    photos.forEach((photo, position) => out.SpeciesImage.push({ speciesId: id, kind: 'PHOTO', position, ...photo, color: null, isDrawing: false }));
    for (const [position, { scientificName: _, file, ...cutout }] of (cutouts.get(scientificName) ?? []).entries()) {
      out.SpeciesImage.push({
        speciesId: id,
        kind: 'CUTOUT',
        position,
        ...cutout,
        isDrawing: cutout.isDrawing ?? false,
        url: `/fish/${file}`,
        place: null,
        latitude: null,
        longitude: null,
        takenAt: null,
        lifeStage: null,
      });
    }

    // -------------------------------------------------------------- quality
    for (const entry of morphology(id)) cite('morphology', entry.MorphDatRefNo);
    const cited = new Set<number>();
    for (const [topic, ids] of references) {
      for (const referenceId of ids) {
        cited.add(referenceId);
        usedWorks.add(referenceId);
        out.SpeciesReference.push({ speciesId: id, referenceId, topic });
      }
    }
    const longevityWildY = positive(row.LongevityWild);
    const longevityCaptiveY = positive(row.LongevityCaptive);
    const quality = assess(
      {
        description: summary || Boolean(row.Comments) || Boolean(profile?.texts),
        size: maxLengthCm !== null,
        weight: positive(row.Weight) !== null,
        longevity: longevityWildY !== null || longevityCaptiveY !== null,
        temperature: tempMinC !== null,
        depth: !saltwater || depthMaxM !== null,
        distribution: inCountries.size > 0,
        habitat: habitats.length > 0,
        diet: Boolean(diet.category) || groups.size > 0,
        predators: predators(id).length > 0,
        reproduction: hasBreeding,
        conservation: category !== 'NE',
        photos: photos.length > 0,
      },
      cited.size,
    );

    out.FishSpecies.push({
      id,
      slug: slugify(scientificName),
      scientificName,
      genus: text(row.Genus),
      epithet: text(row.Species),
      authorship: text(row.Author) || null,
      subfamily: text(row.Subfamily) || null,
      familyId: Number(row.FamCode),
      group: prehistoric?.group ?? groupOf.get(scientificName) ?? 'FISH',
      livedFromMa: prehistoric?.lived[0] ?? null,
      livedToMa: prehistoric?.lived[1] ?? null,
      nameEn: nameEn && capitalise(nameEn),
      namePt: namePt && capitalise(namePt),
      bodyShape: vocabulary.bodyShape(row.BodyShapeI),
      maxLengthCm: round(maxLengthCm, 1),
      lengthType: maxLengthCm && /^(TL|SL|FL|WD|DL|CL|CW|ML|SHL|SHD|SVL)$/i.test(lengthType) ? lengthType.toUpperCase() : null,
      commonLengthCm: round(profile?.size?.commonLengthCm ?? commonLengthCm, 1),
      maxWeightG: round(profile?.size?.maxWeightG ?? positive(row.Weight), 1),
      longevityWildY: round(longevityWildY, 1),
      longevityCaptiveY: round(longevityCaptiveY, 1),
      shapeDimorphism: first(morphology(id), (m) => vocabulary.dimorphism(m.SexMorphology)),
      colourDimorphism: first(morphology(id), (m) => vocabulary.dimorphism(m.SexColors)),
      freshwater: Boolean(row.Fresh),
      brackish: Boolean(row.Brack),
      saltwater,
      zone,
      climate,
      migration: vocabulary.migration(row.AnaCat),
      depthMinM,
      depthMaxM,
      depthCommonMinM: commonMin,
      depthCommonMaxM: commonMax,
      tempMinC: round(tempMinC, 1),
      tempMaxC: round(tempMaxC, 1),
      phMin: round(phMin, 1),
      phMax: round(phMax, 1),
      hardnessMinDh: round(hardnessMinDh, 0),
      hardnessMaxDh: round(hardnessMaxDh, 0),
      humanDanger: vocabulary.humanDanger(row.Dangerous),
      electrogenic: vocabulary.electrogenic(row.Electrogenic),
      fisheries: vocabulary.fisheries(row.Importance),
      gameFish: Boolean(row.GameFish),
      invasive: invasive.has(id),
      gbifId: item?.gbifId ?? null,
      inaturalistId: taxon?.id ?? null,
      wormsId: item?.wormsId ?? null,
      wikidataId: item?.wikidataId ?? null,
      popularity: prehistoric?.wikipedias ?? item?.sitelinks ?? 0,
      featured: profile?.featured ?? false,
      ...quality,
      confidence: profile?.texts ? 'HIGH' : quality.confidence,
      searchText: [
        ...new Set(
          [
            scientificName,
            nameEn,
            namePt,
            ...allNames,
            ...accepted,
            text(family.Family),
            text(family.CommonName),
          ].map((name) => normalise(name ?? '')),
        ),
      ]
        .filter(Boolean)
        .join(' | '),
      sourceUpdatedAt: date(row.DateModified) ?? date(row.DateEntered),
      createdAt: date(row.DateEntered) ?? '1990-01-01',
    });
  }
  out.FeedingInteraction = [...interactions.values()];
  for (const row of out.FeedingInteraction) if (row.referenceId) usedWorks.add(Number(row.referenceId));
  out.PriceEstimate = prices.map(({ scientificName, ...price }) => ({
    speciesId: idByName.get(scientificName),
    ...price,
  }));

  // --------------------------------------------------------------- write out
  const usedFamilies = new Set(out.FishSpecies.map((row) => row.familyId));
  const today = new Date().toISOString().slice(0, 10);
  const habitatTexts = editorial.habitatTexts();
  const terms = editorial.glossary();
  await writeTable('TaxonClass', classRows.map((row) => ({ id: Number(row.ClassNum), name: text(row.Class), nameEn: text(row.CommonName) || null })));
  await writeTable('TaxonOrder', orders.map((row) => ({ id: Number(row.Ordnum), name: text(row.Order), nameEn: text(row.CommonName) || null, classId: Number(row.ClassNum) })));
  await writeTable(
    'Family',
    families
      .filter((row) => usedFamilies.has(Number(row.FamCode)))
      .map((row) => ({
        id: Number(row.FamCode),
        name: text(row.Family),
        nameEn: text(row.CommonName) || null,
        namePt: familyNames[text(row.Family)] ?? familyNamePt(text(row.CommonName_Portuguese)),
        orderId: orderIds.get(text(row.Order)),
      })),
  );
  await writeTable('Country', [...countries.values()]);
  await writeTable('Region', [...regions.values()]);
  await writeTable('WaterBody', [...waterBodies.values()]);
  await writeTable('Habitat', HABITATS.map((slug, index) => ({ id: index + 1, slug })));
  await writeTable(
    'HabitatTranslation',
    HABITATS.flatMap((slug, index) =>
      (['en', 'pt'] as const).map((locale) => ({ habitatId: index + 1, locale, ...habitatTexts[slug]![locale] })),
    ),
  );
  await writeTable('GlossaryTerm', terms.map(({ slug, topic }, index) => ({ id: index + 1, slug, topic })));
  await writeTable(
    'GlossaryTranslation',
    terms.flatMap((term, index) =>
      (['en', 'pt'] as const).map((locale) => ({ termId: index + 1, locale, ...term[locale] })),
    ),
  );
  await writeTable('DataSource', [
    { id: 'fishbase', name: 'FishBase', url: 'https://www.fishbase.org', license: FISHBASE_LICENSE, licenseUrl: 'https://creativecommons.org/licenses/by-nc/3.0/', version: FISHBASE_VERSION },
    { id: 'sealifebase', name: 'SeaLifeBase', url: 'https://www.sealifebase.org', license: FISHBASE_LICENSE, licenseUrl: 'https://creativecommons.org/licenses/by-nc/3.0/', version: FISHBASE_VERSION },
    { id: 'wikidata', name: 'Wikidata', url: 'https://www.wikidata.org', license: 'CC0 1.0', licenseUrl: 'https://creativecommons.org/publicdomain/zero/1.0/', version: today },
    { id: 'wikipedia', name: 'Wikipedia', url: 'https://www.wikipedia.org', license: WIKIPEDIA_LICENSE, licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/', version: today },
    { id: 'inaturalist', name: 'iNaturalist', url: 'https://www.inaturalist.org', license: 'Per photo', licenseUrl: null, version: today },
    { id: 'wikimedia-commons', name: 'Wikimedia Commons', url: 'https://commons.wikimedia.org', license: 'Per photo', licenseUrl: null, version: today },
  ].map((source) => ({ ...source, retrievedAt: today })));
  await writeTable(
    'Reference',
    [...usedWorks].sort((a, b) => a - b).map((id) => {
      const work = works.get(id)!;
      return {
        id,
        citation: text(work.ShortCitation) || text(work.Author) || `${id < 1_000_000 ? 'FishBase' : 'SeaLifeBase'} reference ${id % 1_000_000}`,
        title: text(work.Title) || null,
        year: positive(work.Year),
        doi: /^10\.\d{4,}\//.test(text(work.DOI)) ? text(work.DOI) : null,
      };
    }),
  );
  for (const [table, rows] of Object.entries(out)) await writeTable(table, rows);

  const legends = editorial.legends();
  await writeTable(
    'Legend',
    legends.map(({ slug, aliases, continent, name, place, lead, story, origin, sources, image }, index) => ({
      id: index + 1,
      slug,
      nameEn: name.en,
      namePt: name.pt,
      aliases,
      placeEn: place.en,
      placePt: place.pt,
      continent,
      leadEn: lead.en,
      leadPt: lead.pt,
      storyEn: story.en,
      storyPt: story.pt,
      originEn: origin.en,
      originPt: origin.pt,
      sources,
      imageUrl: image?.url ?? null,
      imageWidth: image?.width ?? null,
      imageHeight: image?.height ?? null,
      imageTitleEn: image?.title.en ?? null,
      imageTitlePt: image?.title.pt ?? null,
      imageAuthor: image?.author ?? null,
      imageLicense: image?.license ?? null,
      imageLicenseUrl: image?.licenseUrl ?? null,
      imageSourceUrl: image?.sourceUrl ?? null,
    })),
  );
  await writeTable(
    'LegendSpecies',
    legends.flatMap(({ slug, animals }, index) =>
      animals.map((name) => {
        const speciesId = idByName.get(name);
        if (!speciesId) throw new Error(`${slug}: unknown animal ${name}`);
        return { legendId: index + 1, speciesId };
      }),
    ),
  );
}
