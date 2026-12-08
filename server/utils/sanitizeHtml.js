const DANGEROUS_PAIRED_TAGS = /<\s*(script|style|iframe|object|embed|svg|math|form)\b[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi
const DANGEROUS_SINGLE_TAGS = /<\s*\/?\s*(script|style|iframe|object|embed|svg|math|form|input|button|textarea|select|meta|link|base)\b[^>]*>/gi
const EVENT_HANDLER_ATTRS = /\s+on[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi
const UNSAFE_URI_ATTRS = /\s+(href|src|xlink:href)\s*=\s*(?:"\s*(?:javascript|vbscript|data):[^"]*"|'\s*(?:javascript|vbscript|data):[^']*'|(?:javascript|vbscript|data):[^\s>]+)/gi

/**
 * Strips dangerous executable tags, inline event handlers, and unsafe URI schemes from HTML.
 * @param {string} html
 * @returns {string}
 */
export const sanitizeHtml = (html = '') => {
    if (typeof html !== 'string') return ''
    return html
        .replace(DANGEROUS_PAIRED_TAGS, '')
        .replace(DANGEROUS_SINGLE_TAGS, '')
        .replace(EVENT_HANDLER_ATTRS, '')
        .replace(UNSAFE_URI_ATTRS, '')
        .trim()
}
