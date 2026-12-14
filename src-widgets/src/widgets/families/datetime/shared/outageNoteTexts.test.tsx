/**
 * The words of the Ausfallhinweise on the zone and the server of the types that show a time of day: the
 * Tagesblick says them as it did before Lieferstufe 2, in every language, and the Tagesring says the same.
 *
 * @module widgets/families/datetime/shared/outageNoteTexts.test
 */
import { act } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { setDeviceClock } from '@/testing/deviceClock';
import { panelNote } from '@/testing/panelNote';
import { setWebServer } from '@/testing/webServer';

import type { mountDateTimeWidget as mountDateTimeWidgetOf } from '@/testing/dateTimeScene';
import type { speak as speakOf } from '@/testing/hostLanguage';

let mountDateTimeWidget: typeof mountDateTimeWidgetOf;
let speak: typeof speakOf;

beforeEach(async () => {
    // A page just opened: nothing is known of the server yet.
    vi.resetModules();
    ({ mountDateTimeWidget } = await import('@/testing/dateTimeScene'));
    ({ speak } = await import('@/testing/hostLanguage'));
    setDeviceClock();
});

const pass = (ms: number): Promise<void> => act(async () => void (await vi.advanceTimersByTimeAsync(ms)));

/** The notes as the Tagesblick wrote them before Lieferstufe 2: an unknown zone, a server without an answer. */
const WORDS: readonly [lang: string, zone: string, server: string][] = [
    [
        'en',
        'This browser does not know the time zone “Europe/Berln”. The widget shows no time.',
        'The ioBroker server reports no time. The widget shows none.',
    ],
    [
        'de',
        'Die Zeitzone „Europe/Berln“ kennt dieser Browser nicht. Das Widget zeigt keine Uhrzeit.',
        'Der ioBroker-Server nennt keine Uhrzeit. Das Widget zeigt keine.',
    ],
    [
        'ru',
        'Этот браузер не знает часовой пояс «Europe/Berln». Виджет не показывает время.',
        'Сервер ioBroker не сообщает время. Виджет его не показывает.',
    ],
    [
        'pt',
        'Este navegador não reconhece o fuso horário “Europe/Berln”. O widget não mostra a hora.',
        'O servidor ioBroker não informa a hora. O widget não mostra nenhuma.',
    ],
    [
        'nl',
        'Deze browser kent de tijdzone “Europe/Berln” niet. De widget toont geen tijd.',
        'De ioBroker-server geeft geen tijd door. De widget toont er geen.',
    ],
    [
        'fr',
        "Ce navigateur ne connaît pas le fuseau horaire « Europe/Berln ». Le widget n'affiche pas l'heure.",
        "Le serveur ioBroker ne fournit pas l'heure. Le widget n'en affiche aucune.",
    ],
    [
        'it',
        "Questo browser non conosce il fuso orario “Europe/Berln”. Il widget non mostra l'ora.",
        "Il server ioBroker non fornisce l'ora. Il widget non mostra l'ora.",
    ],
    [
        'es',
        'Este navegador no reconoce la zona horaria «Europe/Berln». El widget no muestra la hora.',
        'El servidor ioBroker no indica la hora. El widget no muestra ninguna.',
    ],
    [
        'pl',
        'Ta przeglądarka nie zna strefy czasowej „Europe/Berln”. Widżet nie pokazuje godziny.',
        'Serwer ioBroker nie podaje czasu. Widżet nie pokazuje żadnego.',
    ],
    [
        'uk',
        'Цей браузер не знає часового поясу «Europe/Berln». Віджет не показує час.',
        'Сервер ioBroker не повідомляє час. Віджет його не показує.',
    ],
    ['zh-cn', '此浏览器不识别时区“Europe/Berln”。小部件不显示时间。', 'ioBroker 服务器未提供时间。小部件不显示时间。'],
];

/** The types that show a time of day. */
const TYPES = {
    Tagesblick: () =>
        import('@/widgets/families/datetime/DateTimeDayViewCollectionWidget/DateTimeDayViewCollectionWidget'),
    Tagesring: () =>
        import('@/widgets/families/datetime/DateTimeDayRingCollectionWidget/DateTimeDayRingCollectionWidget'),
};

describe.each(Object.entries(TYPES))('the %s', (_type, load) => {
    it.each(WORDS)('says in %s what it said of an unknown zone', async (lang, zone) => {
        const { default: type } = await load();
        speak(lang);
        const note = panelNote(type, 'zeitzone');
        await mountDateTimeWidget(type, { data: { zeitzone: 'Europe/Berln' }, editMode: true, lang });
        await pass(5000);

        expect(note()).toBe(zone);
    });

    it.each(WORDS)('says in %s what it said of a server without an answer', async (lang, _zone, server) => {
        setWebServer({ reachable: false });
        const { default: type } = await load();
        speak(lang);
        const note = panelNote(type, 'zeitquelle');
        await mountDateTimeWidget(type, { data: { zeitquelle: 'server' }, editMode: true, lang });
        await pass(5000);

        expect(note()).toBe(server);
    });
});
