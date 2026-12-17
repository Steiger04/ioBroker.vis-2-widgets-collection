/**
 * What rooms are called, in every language of ioBroker: how a room finds its Platz by its name.
 *
 * @module widgets/families/house/shared/setup/roomWords
 * @remarks
 * A name is read in the language of the system and in English. It needs a word of the list as a whole word, in any
 * spelling („Küche“, „Kueche“, „KUCHE“), and may say more: „Küche EG“, „Schlafzimmer Anna“. It can say two things
 * („Waschküche Keller“); of two words one in the other the longer counts. Pure.
 */
import type { Interior } from '../drawing/places';

/** What a room is: what is to be seen behind its window, or where it lies. A balcony is the terrace of a flat. */
export type RoomSort = Interior | 'garage' | 'attic' | 'cellar' | 'terrace' | 'garden';

type Words = Readonly<Record<RoomSort, string>>;

/** The words, separated by commas. */
const WORDS: Readonly<Record<ioBroker.Languages, Words>> = {
    en: {
        kitchen: 'kitchen, kitchenette',
        bath: 'bathroom, bath room, bath, shower room',
        bedroom: 'bedroom, bed room',
        children: "children, children's room, child's room, kids, kids room, nursery",
        hall: 'hall, hallway, corridor, entrance, entrance hall, foyer',
        living: 'living room, livingroom, living, lounge, sitting room',
        study: 'study, office, home office',
        attic: 'attic, loft',
        laundry: 'laundry, laundry room, utility room',
        cellar: 'basement, cellar',
        garage: 'garage',
        terrace: 'terrace, patio, balcony, veranda',
        garden: 'garden, yard, backyard',
    },
    de: {
        kitchen: 'Küche',
        bath: 'Bad, Badezimmer, Duschbad',
        bedroom: 'Schlafzimmer, Elternschlafzimmer, Schlafraum',
        children: 'Kinderzimmer, Kind, Kinder',
        hall: 'Flur, Hausflur, Diele, Eingang, Eingangsbereich, Korridor, Windfang',
        living: 'Wohnzimmer, Wohnbereich, Wohnraum, Stube',
        study: 'Arbeitszimmer, Büro, Homeoffice',
        attic: 'Dachgeschoss, Dachboden, Dachzimmer',
        laundry: 'Waschküche, Waschkeller, Hauswirtschaftsraum, HWR',
        cellar: 'Keller',
        garage: 'Garage',
        terrace: 'Terrasse, Balkon, Dachterrasse, Loggia, Veranda, Freisitz',
        garden: 'Garten, Vorgarten, Gemüsegarten',
    },
    nl: {
        kitchen: 'keuken',
        bath: 'badkamer',
        bedroom: 'slaapkamer',
        children: 'kinderkamer',
        hall: 'hal, gang, entree',
        living: 'woonkamer, huiskamer, zitkamer',
        study: 'werkkamer, studeerkamer, kantoor',
        attic: 'zolder',
        laundry: 'washok, wasruimte, bijkeuken',
        cellar: 'kelder',
        garage: 'garage',
        terrace: 'terras, dakterras, balkon, veranda',
        garden: 'tuin, voortuin, achtertuin',
    },
    fr: {
        kitchen: 'cuisine',
        bath: "salle de bain, salle de bains, salle d'eau",
        bedroom: 'chambre, chambre à coucher, chambre parentale',
        children: "chambre enfant, chambre enfants, chambre d'enfant, chambre des enfants",
        hall: 'entrée, couloir, vestibule',
        living: 'salon, séjour, salle de séjour',
        study: 'bureau',
        attic: 'grenier, combles',
        laundry: 'buanderie',
        cellar: 'cave, sous-sol',
        garage: 'garage',
        terrace: 'terrasse, balcon, loggia',
        garden: 'jardin, potager',
    },
    it: {
        kitchen: 'cucina',
        bath: 'bagno, stanza da bagno',
        bedroom: 'camera, camera da letto, camera matrimoniale',
        children: 'cameretta, camera bambini, camera dei bambini, stanza dei bambini',
        hall: 'ingresso, corridoio',
        living: 'soggiorno, salotto',
        study: 'studio, ufficio',
        attic: 'soffitta, mansarda',
        laundry: 'lavanderia',
        cellar: 'cantina',
        garage: 'garage, autorimessa',
        terrace: 'terrazza, terrazzo, balcone, loggia, veranda',
        garden: 'giardino, cortile, orto',
    },
    es: {
        kitchen: 'cocina',
        bath: 'baño, cuarto de baño',
        bedroom: 'dormitorio',
        children: 'dormitorio infantil, habitación infantil, habitación de los niños, cuarto de los niños',
        hall: 'entrada, pasillo, recibidor, vestíbulo',
        living: 'salón, sala de estar',
        study: 'estudio, oficina, despacho',
        attic: 'ático, desván',
        laundry: 'lavadero, lavandería',
        cellar: 'sótano',
        garage: 'garaje, cochera',
        terrace: 'terraza, balcón, azotea',
        garden: 'jardín, huerto',
    },
    pt: {
        kitchen: 'cozinha',
        bath: 'banheiro, casa de banho',
        bedroom: 'quarto, dormitório',
        children: 'quarto infantil, quarto das crianças, quarto da criança',
        hall: 'corredor, entrada, vestíbulo',
        living: 'sala, sala de estar',
        study: 'escritório',
        attic: 'sótão, ático',
        laundry: 'lavanderia',
        cellar: 'cave, porão',
        garage: 'garagem',
        terrace: 'terraço, varanda, sacada',
        garden: 'jardim, quintal',
    },
    pl: {
        kitchen: 'kuchnia',
        bath: 'łazienka',
        bedroom: 'sypialnia',
        children: 'pokój dziecięcy, pokój dziecka, pokój dzieci',
        hall: 'przedpokój, korytarz, hol, wejście',
        living: 'salon, pokój dzienny',
        study: 'gabinet, biuro',
        attic: 'poddasze, strych',
        laundry: 'pralnia',
        cellar: 'piwnica',
        garage: 'garaż',
        terrace: 'taras, balkon, loggia',
        garden: 'ogród, ogródek',
    },
    ru: {
        kitchen: 'кухня',
        bath: 'ванная',
        bedroom: 'спальня',
        children: 'детская',
        hall: 'прихожая, коридор, холл',
        living: 'гостиная, зал',
        study: 'кабинет, офис',
        attic: 'чердак, мансарда',
        laundry: 'прачечная, постирочная',
        cellar: 'подвал',
        garage: 'гараж',
        terrace: 'терраса, балкон, лоджия, веранда',
        garden: 'сад, огород, двор',
    },
    uk: {
        kitchen: 'кухня',
        bath: 'ванна',
        bedroom: 'спальня',
        children: 'дитяча',
        hall: 'передпокій, коридор, хол',
        living: 'вітальня',
        study: 'кабінет, офіс',
        attic: 'горище, мансарда',
        laundry: 'пральня',
        cellar: 'підвал',
        garage: 'гараж',
        terrace: 'тераса, балкон, лоджія, веранда',
        garden: 'сад, город, подвір’я',
    },
    'zh-cn': {
        kitchen: '厨房',
        bath: '浴室, 卫生间',
        bedroom: '卧室',
        children: '儿童房',
        hall: '走廊, 玄关, 门厅',
        living: '客厅',
        study: '书房, 办公室',
        attic: '阁楼',
        laundry: '洗衣房',
        cellar: '地下室',
        garage: '车库',
        terrace: '露台, 阳台',
        garden: '花园, 院子, 庭院',
    },
};

/** The words of a text, spelled in one way. Chinese puts no spaces: there every sign is one. */
const wordsOf = (text: string): readonly string[] =>
    text
        .toLowerCase()
        .replace(/['’]/g, '')
        .replace(/ß/g, 'ss')
        .replace(/ł/g, 'l')
        .normalize('NFD')
        .replace(/\p{M}/gu, '')
        .replace(/([aou])e/g, '$1')
        .match(/\p{Script=Han}|(?:(?!\p{Script=Han})\p{L})+|\p{N}+/gu) ?? [];

/** A word of the list in a name. */
interface Found {
    readonly sort: RoomSort;
    readonly from: number;
    readonly to: number;
}

/** Where the words of a language stand in a name. */
const foundIn = (name: readonly string[], words: Words): readonly Found[] =>
    (Object.keys(words) as RoomSort[]).flatMap(sort =>
        words[sort].split(',').flatMap(word => {
            const parts = wordsOf(word);
            return name.flatMap((_word, from) =>
                parts.every((part, n) => name[from + n] === part) ? [{ sort, from, to: from + parts.length }] : [],
            );
        }),
    );

/**
 * What a room is by its name.
 *
 * @param name - The name.
 * @param language - The language of the system.
 * @returns All it is said to be, and whether a word of the list is the whole name.
 */
export function roomSortsOf(
    name: string,
    language: string,
): { readonly sorts: readonly RoomSort[]; readonly alone: boolean } {
    const words = wordsOf(name);
    const own = WORDS[language as ioBroker.Languages] as Words | undefined;
    const found = [WORDS.en, ...(own ? [own] : [])].flatMap(list => foundIn(words, list));
    const longest = found.filter(
        ({ from, to }) =>
            !found.some(other => other.from <= from && other.to >= to && other.to - other.from > to - from),
    );
    return {
        sorts: [...new Set(longest.map(({ sort }) => sort))],
        alone: longest.some(({ from, to }) => to - from === words.length),
    };
}
