/**
 * The word of a configurator that it opened on changes an earlier window was taken away with (`core/util/keptDraft`).
 *
 * @module core/ui/DraftRestoredNote
 */
import { Alert } from '@mui/material';
import { useState, type ReactElement } from 'react';

import { translate } from '@/core/util/translate';

/**
 * The note above the content of the window; it can be dismissed.
 *
 * @param props - Component props.
 * @param props.restored - Whether the window shows such changes.
 * @returns The note, or nothing.
 */
export default function DraftRestoredNote({ restored }: { readonly restored: boolean }): ReactElement | null {
    const [dismissed, setDismissed] = useState(false);

    return restored && !dismissed ? (
        <Alert
            severity="info"
            closeText={translate('echarts_editor_close')}
            onClose={() => setDismissed(true)}
            sx={{ borderRadius: 0, flexShrink: 0 }}
        >
            {translate('editor_draft_restored')}
        </Alert>
    ) : null;
}
