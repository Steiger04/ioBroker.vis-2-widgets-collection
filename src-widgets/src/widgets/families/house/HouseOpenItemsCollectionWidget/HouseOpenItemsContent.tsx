/**
 * The content of the widget „Noch offen“ by its size stage (ADR-0122): the Kartenkopf over the list of what is open,
 * on or not locked; in Einfach its first rows with a button that names the others and opens the whole list in the
 * Mini-Dialog; in the smallest the tile of the house family.
 *
 * @module widgets/families/house/HouseOpenItemsCollectionWidget/HouseOpenItemsContent
 * @remarks
 * Shows the house around it (`widgets/families/house/shared/House`), the stored one or a preview's. Guard rail „no
 * false reassurance“: „Ruhe“ stands there only when the Lage des Hauses is calm; an empty list for any other reason
 * says which.
 *
 * Nothing moves under the finger: what comes to rest keeps its row for a moment (`useLingering`), and for
 * {@link REPEAT_MS} after the rows have changed no tap in the list counts. A key always does: it meets what it is on.
 */
import MeetingRoomOutlined from '@mui/icons-material/MeetingRoomOutlined';
import OpenInFull from '@mui/icons-material/OpenInFull';
import { Box, ButtonBase, useTheme } from '@mui/material';
import { useContext, useLayoutEffect, useRef, type MouseEvent, type ReactElement } from 'react';

import { CollectionContext } from '@/core/state/CollectionContext';
import { translate } from '@/core/util/translate';
import { useHouse, type House } from '@/widgets/families/house/shared/House';
import { houseBrief, unreadableCount } from '@/widgets/families/house/shared/houseBrief';
import { useHouseOperation } from '@/widgets/families/house/shared/HouseOperation';
import { REPEAT_MS } from '@/widgets/families/house/shared/houseOperator';
import HouseSizeStages, { briefTile } from '@/widgets/families/house/shared/HouseSizeStages';
import { OPEN_KINDS } from '@/widgets/families/house/shared/houseSituation';
import { houseTexts, type HouseTexts } from '@/widgets/families/house/shared/houseTexts';
import { countedText } from '@/widgets/families/shared/countedText';
import Kartenkopf from '@/widgets/families/shared/Kartenkopf';
import { UNSEEN } from '@/widgets/families/shared/LiveRegion';
import { useReducedMotion } from '@/widgets/families/shared/motion';
import { useNeutralColors } from '@/widgets/families/shared/neutralSurface';
import { useNow } from '@/widgets/families/shared/now';
import { themeMeasures, type StageDialog } from '@/widgets/families/shared/SizeStages';
import type { HouseOpenItemsCollectionContextProps } from '@/types';

import { HOUSE_OPEN_ITEMS_TYPE_NAME } from './openItemsFields';
import {
    HOUSE_OPEN_ITEMS_START,
    houseOpenItemsDialogHeight,
    houseOpenItemsPlan,
    houseOpenItemsRoom,
    houseOpenItemsStage,
    rowsInEinfach,
    type HouseOpenItemsPartSizes,
} from './openItemsPlan';
import OpenItemRow from './OpenItemRow';
import { openRows, type OpenRow } from './openRows';
import { useLingering } from './useLingering';

const NONE: readonly string[] = [];

/** One line that ends with an ellipsis. */
const ONE_LINE = { minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } as const;

/** What an empty list says: a word and a line to it. */
interface EmptyText {
    readonly title: string;
    readonly text: string;
    /** Whether it is „Ruhe“. */
    readonly calm?: true;
}

/**
 * What stands there while the list has no row: „Ruhe“ only when the house is calm.
 *
 * @param house - The house.
 * @param texts - What every widget says of it.
 * @param texts.line - The line of the Kartenkopf.
 * @param texts.chip - Its chip.
 * @param texts.message - The message in place of the content.
 * @returns The words.
 */
function emptyText(house: House, { line, chip, message }: HouseTexts): EmptyText {
    if (message) {
        return message;
    }
    if (house.kind === 'list') {
        const { calm, current, counts } = house.situation;
        if (calm) {
            return { title: translate('house_ruhe'), text: translate('house_alles_zu'), calm: true };
        }
        if (current && OPEN_KINDS.every(kind => !counts[kind].total)) {
            return { title: translate('house_nichts_eingerichtet'), text: translate('house_einrichten_weg') };
        }
    }
    return { title: line || (chip?.text ?? ''), text: '' };
}

/**
 * The words of an empty list.
 *
 * @param props - Component props.
 * @param props.empty - The words.
 * @param props.parts - The sizes.
 * @returns The words in the middle of the list's place.
 */
function Empty({ empty, parts }: { empty: EmptyText; parts: HouseOpenItemsPartSizes }): ReactElement {
    const { label } = useNeutralColors();
    const { title, text, calm } = empty;
    return (
        <Box
            data-house-empty={calm ? 'calm' : ''}
            sx={{
                m: 'auto',
                maxWidth: '100%',
                display: 'flex',
                flexDirection: 'column',
                gap: parts.calmGapUnits,
                textAlign: 'center',
                overflowWrap: 'anywhere',
            }}
        >
            <Box
                component="span"
                sx={
                    calm
                        ? { fontSize: parts.calm, fontWeight: 300, letterSpacing: '-0.03em', lineHeight: 1.2 }
                        : { fontSize: parts.title, fontWeight: 600 }
                }
            >
                {title}
            </Box>
            {text ? (
                <Box
                    component="span"
                    sx={{ fontSize: parts.calmText, color: label }}
                >
                    {text}
                </Box>
            ) : null}
        </Box>
    );
}

/**
 * What stands below the rows of Einfach: what it leaves out, as the button that opens the whole list.
 *
 * @param props - Component props.
 * @param props.text - What is left out.
 * @param props.dialog - The widget's Mini-Dialog; without one only the text stands there.
 * @param props.parts - The sizes.
 * @returns The button or the text.
 */
function More({
    text,
    dialog,
    parts,
}: {
    text: string;
    dialog: StageDialog | undefined;
    parts: HouseOpenItemsPartSizes;
}): ReactElement {
    const { label } = useNeutralColors();
    const reducedMotion = useReducedMotion();
    const sx = {
        flex: 'none',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 1,
        width: '100%',
        height: parts.more,
        mt: 'auto',
        fontSize: parts.moreText,
        color: label,
    } as const;
    const said = (
        <Box
            component="span"
            sx={ONE_LINE}
        >
            {text}
        </Box>
    );
    return dialog ? (
        <ButtonBase
            data-house-more=""
            aria-haspopup="dialog"
            aria-expanded={dialog.open}
            onClick={({ currentTarget }) => dialog.onOpen(currentTarget)}
            disableRipple={reducedMotion}
            sx={{
                ...sx,
                borderRadius: `${parts.actionRadius}px`,
                '&.Mui-focusVisible': { outline: '2px solid', outlineColor: 'primary.main', outlineOffset: -2 },
            }}
        >
            {said}
            <OpenInFull
                aria-hidden
                sx={{ flex: 'none', fontSize: '1.15em' }}
            />
        </ButtonBase>
    ) : (
        <Box
            data-house-more=""
            sx={sx}
        >
            {said}
        </Box>
    );
}

/**
 * Takes no tap for a moment after the rows have changed: the finger was on its way to another one.
 *
 * @param rows - The rows.
 * @returns What ends such a tap, for the list to capture.
 */
function useSteadyRows(rows: readonly OpenRow[]): (event: MouseEvent) => void {
    const order = rows.map(({ id }) => id).join('\n');
    const shown = useRef<string>(undefined);
    const movedAt = useRef(-Infinity);
    useLayoutEffect(() => {
        if (shown.current !== undefined && shown.current !== order) {
            movedAt.current = performance.now();
        }
        shown.current = order;
    }, [order]);
    return event => {
        // A key clicks without `detail`: it meets what has the focus, wherever that has moved.
        if (event.detail > 0 && performance.now() - movedAt.current < REPEAT_MS) {
            event.preventDefault();
            event.stopPropagation();
        }
    };
}

/**
 * The content of the widget „Noch offen“.
 *
 * @returns The content (empty before the first measurement).
 */
export default function HouseOpenItemsContent(): ReactElement {
    const {
        widget: { data },
        lang,
    } = useContext(CollectionContext) as HouseOpenItemsCollectionContextProps;
    const measures = themeMeasures(useTheme());
    const house = useHouse();
    const { silent } = useHouseOperation();
    const now = useNow('minute')?.at ?? NaN;
    const situation = house.kind === 'list' ? house.situation : undefined;
    const lingering = useLingering(situation?.open.map(({ device }) => device.id) ?? NONE);
    const rows =
        house.kind === 'list'
            ? openRows(house, { now, lang, silent: new Set(silent.map(({ device }) => device.id)), lingering })
            : [];
    const endStrayTap = useSteadyRows(rows);
    const { label } = useNeutralColors();
    const texts = houseTexts(house, lang);
    const smoke = rows.filter(({ because }) => because === 'smoke');
    const brief = houseBrief(house, lang);
    const typeName = translate(HOUSE_OPEN_ITEMS_TYPE_NAME);
    const name = data.bezeichnung || undefined;

    return (
        <HouseSizeStages
            rule={(box, input) => houseOpenItemsStage(box, input)}
            data={{ measures }}
            ansicht={data.ansicht}
            inset={data.inhaltsabstand}
            name={name}
            typeName={typeName}
            dialogSize={HOUSE_OPEN_ITEMS_START.dialogSize}
            dialogContentHeight={area => houseOpenItemsDialogHeight(area, { measures })}
            tile={briefTile(brief, {
                smoke: translate('house_rauch'),
                open: String(brief.open),
                calm: translate('house_ruhe'),
            })}
            renderStage={(stage, box, dialog) => {
                const plan = houseOpenItemsPlan(stage, box, { measures });
                const { sizes, symbol } = plan;
                const { head, parts } = sizes;
                const voll = stage === 'voll';
                const room = houseOpenItemsRoom(stage, plan, box, { measures });
                const incomplete = texts.notes.length > 0;
                const shown = rows.slice(0, voll ? rows.length : rowsInEinfach(parts, room, rows.length, incomplete));
                const left = rows.slice(shown.length);
                const silentLeft = left.filter(({ because }) => because === 'unreadable').length;
                const more = [
                    ...(silentLeft ? [unreadableCount(silentLeft)] : []),
                    ...(incomplete ? [translate('house_unvollstaendig')] : []),
                    ...(left.length ? [countedText('house_weitere', left.length, lang)] : []),
                ].join(' · ');
                return (
                    <Box
                        sx={{
                            display: 'flex',
                            flexDirection: 'column',
                            gap: parts.gapUnits,
                            width: '100%',
                            height: '100%',
                            minWidth: 0,
                            minHeight: 0,
                        }}
                    >
                        <Kartenkopf
                            name={name ?? typeName}
                            secondLine={
                                voll ? (situation?.calm ? translate('house_nichts_zu_tun') : texts.line) : undefined
                            }
                            chips={texts.chip ? [texts.chip] : []}
                            form="zeile"
                            symbol={voll && symbol ? <MeetingRoomOutlined sx={{ fontSize: head.icon }} /> : undefined}
                            sizes={head}
                        />
                        {smoke.length ? (
                            <span
                                role="alert"
                                style={UNSEEN}
                            >
                                {smoke.map(({ title, detail }) => `${title}. ${detail}`).join(' ')}
                            </span>
                        ) : null}
                        <Box
                            data-house-list=""
                            role="group"
                            aria-label={name ?? typeName}
                            tabIndex={voll && rows.length * parts.row > room ? 0 : -1}
                            onClickCapture={endStrayTap}
                            sx={{
                                display: 'flex',
                                flexDirection: 'column',
                                flex: 1,
                                minHeight: 0,
                                overflowY: voll ? 'auto' : 'hidden',
                                '&:focus': { outline: 'none' },
                                '&:focus-visible': {
                                    outline: '2px solid',
                                    outlineColor: 'primary.main',
                                    outlineOffset: 2,
                                },
                            }}
                        >
                            {shown.length ? (
                                <Box
                                    component="ul"
                                    sx={{ flex: 'none', m: 0, p: 0, listStyle: 'none' }}
                                >
                                    {shown.map(row => (
                                        <OpenItemRow
                                            key={row.id}
                                            row={row}
                                            parts={parts}
                                            symbol={symbol}
                                        />
                                    ))}
                                </Box>
                            ) : (
                                <Empty
                                    empty={emptyText(house, texts)}
                                    parts={parts}
                                />
                            )}
                            {voll
                                ? texts.notes.map(note => (
                                      <Box
                                          key={note}
                                          data-house-note=""
                                          sx={{ flex: 'none', py: 0.75, fontSize: parts.moreText, color: label }}
                                      >
                                          {note}
                                      </Box>
                                  ))
                                : null}
                            {!voll && more ? (
                                <More
                                    text={more}
                                    dialog={dialog}
                                    parts={parts}
                                />
                            ) : null}
                        </Box>
                    </Box>
                );
            }}
        />
    );
}
