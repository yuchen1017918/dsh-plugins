/** Quote insertion into the DSH composer.
 *  The composer is a React-controlled <textarea> inside [data-composer-seat];
 *  writing through the native value setter plus a bubbling `input` event is
 *  the standard way to make React's onChange observe the change. */
export type QuoteResult = 'inserted' | 'copied' | 'missing';
/**
 * Insert `text` as a quoted block into the composer draft.
 * @param text - raw message text.
 * @returns `inserted` when the draft was updated, `copied` when the composer
 *   is missing (fallback: clipboard), `missing` when neither worked.
 */
export declare function quoteIntoComposer(text: string): Promise<QuoteResult>;
