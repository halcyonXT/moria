import { useLayoutEffect, useRef } from 'react';

/** a card is allowed to leave the board if one of these happened to it */
const getReason = (id, history) => history.find((event) => event.gone?.includes(id));

/**
 * Watches the board while you develop, and shouts in the console if a card leaves it for no reason.
 * Undo and restart are fine, so call the returned function right before those
 */
export const useVanishCheck = ({ board, history }) => {
    const before = useRef(board);
    const isAllowed = useRef(false);

    useLayoutEffect(() => { // not useEffect, that one can run after the next undo already started
        const ids = new Set(Object.values(board).map((card) => card.id));
        for (const card of Object.values(before.current)) {
            if (isAllowed.current || ids.has(card.id) || getReason(card.id, history)) continue;
            console.error("A card vanished for no reason, send this to Claude:", JSON.stringify({ card, last: history.slice(-8) }));
        }
        before.current = board;
        isAllowed.current = false;
    }, [board, history]);

    return () => { isAllowed.current = true; };
};
