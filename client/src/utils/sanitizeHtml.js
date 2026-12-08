const BLOCKED_TAGS = new Set([
    'script',
    'style',
    'iframe',
    'object',
    'embed',
    'svg',
    'math',
    'form',
    'input',
    'button',
    'textarea',
    'select',
    'meta',
    'link',
    'base'
])

const UNSAFE_URI_RE = /^\s*(javascript|vbscript|data):/i

/**
 * Sanitizes rich-text HTML (e.g. from Quill) before rendering with dangerouslySetInnerHTML.
 * @param {string} html
 * @returns {string}
 */
export const sanitizeHtml = (html = '') => {
    if (typeof html !== 'string' || !html) return ''

    const doc = new DOMParser().parseFromString(html, 'text/html')

    const cleanNode = (node) => {
        const children = Array.from(node.children)
        for (const child of children) {
            if (BLOCKED_TAGS.has(child.tagName.toLowerCase())) {
                child.remove()
                continue
            }

            for (const attr of Array.from(child.attributes)) {
                const name = attr.name.toLowerCase()
                if (name.startsWith('on')) {
                    child.removeAttribute(attr.name)
                } else if ((name === 'href' || name === 'src' || name === 'xlink:href') && UNSAFE_URI_RE.test(attr.value)) {
                    child.removeAttribute(attr.name)
                }
            }

            cleanNode(child)
        }
    }

    cleanNode(doc.body)
    return doc.body.innerHTML
}

/**
 * Extracts plain text from an HTML string for safe card previews.
 * @param {string} html
 * @returns {string}
 */
export const stripHtml = (html = '') => {
    if (typeof html !== 'string' || !html) return ''
    const doc = new DOMParser().parseFromString(html, 'text/html')
    return (doc.body.textContent || '').replace(/\s+/g, ' ').trim()
}
