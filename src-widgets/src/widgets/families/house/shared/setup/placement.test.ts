import { describe, expect, it } from 'vitest';

import { NO_PLACE, type Building, type DeviceList } from '../deviceList';
import { BUILDING_PLANS } from '../drawing/places';
import { EMPTY_HOUSE } from './houseDraft';
import { placeOf, withPlacesByName, withRoomAt } from './placement';
import { PLACE_LABELS } from './placeNames';

/** Rooms by their name, each with its stored Platz in the Bauform, if any. */
const houseOf = (rooms: Readonly<Record<string, string | undefined>>, building: Building = 'house'): DeviceList => ({
    ...EMPTY_HOUSE,
    building,
    rooms: Object.entries(rooms).map(([name, place]) => ({
        id: name,
        name,
        places: place === undefined ? {} : { [building]: place },
    })),
});
const placesIn = (list: DeviceList): (string | undefined)[] => list.rooms.map(({ places }) => places[list.building]);
const placesFor = (names: readonly string[], language = 'de', building: Building = 'house'): (string | undefined)[] =>
    names.map(name => placesIn(withPlacesByName(houseOf({ [name]: undefined }, building), language))[0]);

describe('a room finds its Platz by its name', () => {
    it('in the language of the system and in English, and in no other', () => {
        expect(placesFor(['Wohnzimmer', 'Living room', 'Salon'])).toEqual(['lowerRight', 'lowerRight', undefined]);
        expect(placesFor(['Wohnzimmer', 'Living room', 'Salon'], 'fr')).toEqual([
            undefined,
            'lowerRight',
            'lowerRight',
        ]);
    });

    it.each([
        ['en', 'Kitchen, Bathroom, Bedroom, Nursery, Hallway, Lounge, Office, Utility room, Garage, Loft, Basement'],
        ['de', 'Küche, Bad, Schlafzimmer, Kinderzimmer, Flur, Wohnzimmer, Büro, Waschküche, Garage, Dachboden, Keller'],
        [
            'nl',
            'Keuken, Badkamer, Slaapkamer, Kinderkamer, Gang, Woonkamer, Kantoor, Bijkeuken, Garage, Zolder, Kelder',
        ],
        [
            'fr',
            'Cuisine, Salle de bains, Chambre, Chambre d’enfant, Entrée, Séjour, Bureau, Buanderie, Garage, Grenier, Cave',
        ],
        [
            'it',
            'Cucina, Bagno, Camera da letto, Cameretta, Ingresso, Soggiorno, Studio, Lavanderia, Garage, Soffitta, Cantina',
        ],
        [
            'es',
            'Cocina, Baño, Dormitorio, Dormitorio infantil, Pasillo, Salón, Despacho, Lavadero, Garaje, Desván, Sótano',
        ],
        [
            'pt',
            'Cozinha, Banheiro, Quarto, Quarto infantil, Corredor, Sala, Escritório, Lavanderia, Garagem, Sótão, Cave',
        ],
        [
            'pl',
            'Kuchnia, Łazienka, Sypialnia, Pokój dziecięcy, Korytarz, Salon, Gabinet, Pralnia, Garaż, Strych, Piwnica',
        ],
        ['ru', 'Кухня, Ванная, Спальня, Детская, Коридор, Гостиная, Кабинет, Прачечная, Гараж, Чердак, Подвал'],
        ['uk', 'Кухня, Ванна, Спальня, Дитяча, Коридор, Вітальня, Кабінет, Пральня, Гараж, Горище, Підвал'],
        ['zh-cn', '厨房, 浴室, 主卧室, 儿童房, 走廊, 客厅, 书房, 洗衣房, 车库, 阁楼, 地下室'],
    ])('in the words of %s', (language, names) => {
        expect(placesFor(names.split(', '), language)).toEqual([
            'lowerLeft',
            'upperLeft',
            'upperMiddle',
            'upperRight',
            'besideDoor',
            'lowerRight',
            'attic',
            'cellar',
            'garage',
            'attic',
            'cellar',
        ]);
    });

    it('whatever else the name says, and however it is spelled', () => {
        expect(
            placesFor([
                'Küche EG',
                'Schlafzimmer Anna',
                '2. Flur',
                'KUECHE',
                'Büro/Gäste',
                'Kuche',
                'Waschküche Keller',
            ]),
        ).toEqual(['lowerLeft', 'upperMiddle', 'besideDoor', 'lowerLeft', 'attic', 'lowerLeft', 'cellar']);
    });

    it('not where the word is only a part of another, or where the name says two things', () => {
        expect(placesFor(['Gästebad', 'Badminton', 'Kindergarten', 'Flur Keller', 'Küche Terrasse', ''])).toEqual(
            Array(6).fill(undefined),
        );
    });

    it.each([
        ['en', ['Terrace', 'Balcony', 'Patio']],
        ['de', ['Terrasse', 'Balkon', 'Dachterrasse']],
        ['nl', ['Terras', 'Balkon', 'Dakterras']],
        ['fr', ['Terrasse', 'Balcon', 'Terrasse sud']],
        ['it', ['Terrazza', 'Balcone', 'Terrazzo']],
        ['es', ['Terraza', 'Balcón', 'Azotea']],
        ['pt', ['Terraço', 'Varanda', 'Sacada']],
        ['pl', ['Taras', 'Balkon', 'Taras południowy']],
        ['ru', ['Терраса', 'Балкон', 'Лоджия']],
        ['uk', ['Тераса', 'Балкон', 'Лоджія']],
        ['zh-cn', ['露台', '阳台', '南阳台']],
    ])('outside, in the words of %s: a terrace and a balcony are the same Platz', (language, names) => {
        expect(placesFor(names, language)).toEqual(Array(3).fill('terrace'));
        expect(placesFor(names, language, 'bungalow')).toEqual(Array(3).fill('terrace'));
        expect(placesFor(names, language, 'flat')).toEqual(Array(3).fill('balcony'));
    });

    it.each([
        ['en', ['Garden', 'Front garden', 'Backyard']],
        ['de', ['Garten', 'Vorgarten', 'Garten hinten']],
        ['nl', ['Tuin', 'Voortuin', 'Achtertuin']],
        ['fr', ['Jardin', 'Jardin avant', 'Petit jardin']],
        ['it', ['Giardino', 'Giardino nord', 'Cortile']],
        ['es', ['Jardín', 'Jardín trasero', 'Huerto']],
        ['pt', ['Jardim', 'Jardim da frente', 'Quintal']],
        ['pl', ['Ogród', 'Ogródek', 'Ogród przedni']],
        ['ru', ['Сад', 'Огород', 'Двор']],
        ['uk', ['Сад', 'Город', 'Подвір’я']],
        ['zh-cn', ['花园', '院子', '前花园']],
    ])('outside, in the words of %s: a garden, which a flat does not have', (language, names) => {
        expect(placesFor(names, language)).toEqual(Array(3).fill('garden'));
        expect(placesFor(names, language, 'bungalow')).toEqual(Array(3).fill('garden'));
        expect(placesFor(names, language, 'flat')).toEqual(Array(3).fill(undefined));
    });

    it('outside, one of several rooms: the others have none', () => {
        expect(placesIn(withPlacesByName(houseOf({ 'Balkon Süd': undefined, Terrasse: undefined }), 'de'))).toEqual([
            undefined,
            'terrace',
        ]);
    });

    it('of the Bauform: without a cellar there is no Platz for one', () => {
        expect(placesFor(['Küche', 'Garage', 'Keller', 'Büro'], 'de', 'bungalow')).toEqual([
            'middle',
            'garage',
            undefined,
            undefined,
        ]);
        expect(placesFor(['Küche', 'Garage', 'Waschküche Keller'], 'de', 'flat')).toEqual([
            'farLeft',
            undefined,
            undefined,
        ]);
    });

    it('that is free, the one whose name says nothing else first', () => {
        const rooms = {
            'Küche Anbau': undefined,
            Küche: undefined,
            Kitchen: undefined,
            Werkstatt: 'attic',
            Büro: undefined,
        };

        expect(placesIn(withPlacesByName(houseOf(rooms), 'de'))).toEqual([
            undefined,
            'lowerLeft',
            undefined,
            'attic',
            undefined,
        ]);
    });

    it('only while nothing is chosen for it in this Bauform', () => {
        const chosen = houseOf({ Küche: NO_PLACE, Bad: 'cellar' });

        expect(withPlacesByName(chosen, 'de')).toBe(chosen);
        expect(placesIn(withPlacesByName({ ...chosen, building: 'flat' }, 'de'))).toEqual(['farLeft', 'left']);
    });
});

describe('a room is given a Platz', () => {
    /** As the user sees it. */
    const given = (list: DeviceList, name: string, place: string): DeviceList => {
        const room = list.rooms.find(({ id }) => id === name) ?? { id: name, name, places: {} };
        return withPlacesByName(withRoomAt(list, withPlacesByName(list, 'de'), room, place), 'de');
    };

    it('that is free', () => {
        expect(placesIn(given(houseOf({ Werkstatt: undefined }), 'Werkstatt', 'attic'))).toEqual(['attic']);
    });

    it('from another, also one it had by its name: the two change places', () => {
        expect(placesIn(given(houseOf({ Werkstatt: 'attic', Küche: undefined }), 'Werkstatt', 'lowerLeft'))).toEqual([
            'lowerLeft',
            'attic',
        ]);
        expect(placesIn(given(houseOf({ Werkstatt: 'attic', Küche: undefined }), 'Küche', 'attic'))).toEqual([
            'lowerLeft',
            'attic',
        ]);
    });

    it('while it has none: the other is out of the picture and stays so', () => {
        const list = given(houseOf({ Werkstatt: undefined, Küche: undefined }), 'Werkstatt', 'lowerLeft');
        expect(placesIn(list)).toEqual(['lowerLeft', NO_PLACE]);

        expect(placesIn(given(list, 'Werkstatt', NO_PLACE))).toEqual([NO_PLACE, NO_PLACE]);
    });

    it('and is in the list from then on', () => {
        const list = given(houseOf({}), 'Werkstatt', 'attic');

        expect(list.rooms.map(({ id }) => [id, placeOf(list, id)])).toEqual([['Werkstatt', 'attic']]);
    });

    it('in one Bauform, the others as they were', () => {
        const list = { ...houseOf({ Werkstatt: 'attic' }), building: 'bungalow' as const };

        expect(given(list, 'Werkstatt', 'farLeft').rooms[0].places).toEqual({ house: 'attic', bungalow: 'farLeft' });
    });
});

describe('the names of the Plätze', () => {
    it('are there for every Platz, and no two in one Bauform are alike', () => {
        for (const { places } of Object.values(BUILDING_PLANS)) {
            const labels = places.map(({ id }) => PLACE_LABELS[id]);
            expect(labels).not.toContain(undefined);
            expect(new Set(labels).size).toBe(places.length);
        }
    });
});
