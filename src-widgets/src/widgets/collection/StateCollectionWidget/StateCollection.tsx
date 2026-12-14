import { Box, Button } from '@mui/material';
import React, { useContext } from 'react';
import CollectionBase from '@/core/widget/CollectionBase';
import CollectionValueDisplay from '@/core/ui/CollectionValueDisplay';
import { CollectionContext } from '@/core/state/CollectionContext';
import { translate } from '@/core/util/translate';
import useData from '@/core/state/useData';
import useValueState from '@/core/state/useValueState';
import { ANY_VALUE_TYPES, isAllowedOidType } from '@/core/state/allowedOidTypes';
import { displayText } from '@/core/state/displayText';
import { useStateTrigger } from './useStateTrigger';
import StateChangeDialog from './StateChangeDialog';
import type { StateCollectionContextProps } from '@/types';

/**
 * State widget body — pure wiring over the Zustands-Auslöser.
 *
 * @remarks
 * The button takes the handlers of {@link module:widgets/StateCollectionWidget/useStateTrigger};
 * the decision (including the push-button click suppression, ADR-0089, and the slider gate) lives
 * in its pure core over the RESOLVED `states[]` from useData.
 * @returns Widget body element.
 */
function StateCollection(): React.ReactElement {
    const context = useContext(CollectionContext) as StateCollectionContextProps;
    const { widget } = context;
    const oidObject = widget.data.oidObject;
    const { data, states } = useData('oid');
    const { value: oidValue, updateValue: setOidValueState, locked, hasForeignChange } = useValueState('oid');

    const oidType = oidObject?.type;

    // Title fallback chain: `data.header` resolves the configured header, then the OID's name; then i18n.
    const dialogTitle = data.header || translate('state_change_dialog_title');

    const text = displayText({ value: oidValue, unit: oidObject?.unit, alias: data.alias, rowValue: data.value });
    const contentValue = text !== undefined ? String(text) : '';

    const { buttonProps, buttonSx, dialog } = useStateTrigger({
        states,
        onlyStates: widget.data.onlyStates,
        statePushButton: widget.data.statePushButton,
        locked,
        oidObject,
        write: setOidValueState,
    });

    const StateButton = (
        <Button
            disabled={locked}
            {...buttonProps}
            sx={{
                width: '100%',
                height: '100%',

                // Text color only — must NOT include iconColor (empty textColor used
                // to inherit iconColor here, see ADR 0004 / Bug 3). textColor now
                // resolves to a concrete terminal (theme text color) when unset.
                color: data.textColor || 'inherit',
                '&:hover': {
                    bgcolor: 'transparent',
                },
                ...buttonSx,
            }}
        >
            <Box
                sx={{
                    width: '100%',
                    height: '100%',

                    display: 'flex',
                    justifyContent: 'center',
                    alignItems: 'center',
                }}
            >
                <CollectionValueDisplay
                    data={data}
                    contentValue={contentValue}
                    noIcon={widget.data.noIcon}
                    noValue={widget.data.noValue}
                />
            </Box>
        </Button>
    );

    const isValidType = isAllowedOidType(ANY_VALUE_TYPES, oidType);

    return (
        <>
            {dialog.open && (
                <StateChangeDialog
                    states={states}
                    closeHandler={dialog.close}
                    closeLabel={translate('close')}
                    title={dialogTitle}
                    backgroundColor={data.backgroundColor || data.background}
                    textColor={data.textColor}
                    currentValue={oidValue}
                    hasForeignChange={hasForeignChange}
                    onCommit={setOidValueState}
                    locked={locked}
                    slider={dialog.slider}
                />
            )}
            <CollectionBase
                isValidType={isValidType}
                data={data}
                oidValue={oidValue}
            >
                <Box
                    sx={{
                        width: '100%',
                        height: '100%',
                        display: 'flex',
                        justifyContent: 'center',
                        alignItems: 'center',
                    }}
                >
                    {StateButton}
                </Box>
            </CollectionBase>
        </>
    );
}

export default StateCollection;
