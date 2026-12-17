/**
 * A text in as many words as there is room for: which wordings there are to choose from, and that whoever hears the text
 * or finds it on the page always gets all of it. Which one is drawn, the styles alone decide.
 */
import { afterEach, describe, expect, it } from 'vitest';

import { createTestRoot } from '@/testing/testRoots';
import { act } from 'react';

import FittingText, { narrowing } from './FittingText';
import { textEms } from './textLines';

afterEach(() => document.body.replaceChildren());

describe('the wordings of a text', () => {
    it('are those that need less room than the one before', () => {
        expect(narrowing(['running since 22:06', 'since 22:06', 'running']).map(({ text }) => text)).toEqual([
            'running since 22:06',
            'since 22:06',
            'running',
        ]);
        // In another language the word that is meant to be short may be the longer one.
        expect(narrowing(['off', 'switched off', 'no']).map(({ text }) => text)).toEqual(['off', 'no']);
        expect(narrowing(['stuck', 'stuck']).map(({ text }) => text)).toEqual(['stuck']);
    });

    it.each<[string, string, string]>([
        ['capitals need more than small letters', 'illi', 'MMMM'],
        ['Chinese needs a square for each character', 'ab', '水阀'],
        ['Cyrillic is no narrower than Latin', 'lily', 'щжюф'],
    ])('%s', (_what, narrow, wide) => {
        expect(textEms(narrow)).toBeLessThan(textEms(wide));
    });

    it('take no room for a mark that stands on a letter', () => {
        expect(textEms('é')).toBe(textEms('e'));
    });
});

describe('the text on the page', () => {
    it('is the full one, whichever is drawn', () => {
        const host = document.body.appendChild(document.createElement('div'));
        act(() =>
            createTestRoot(host).render(
                <FittingText
                    texts={['in its station · 91%', 'in its station', 'station']}
                    room="100cqw"
                />,
            ),
        );
        expect(host.textContent).toBe('in its station · 91%');
        expect([...host.querySelectorAll('[aria-hidden]')].map(one => one.getAttribute('data-text'))).toEqual([
            'in its station',
            'station',
        ]);
    });
});
