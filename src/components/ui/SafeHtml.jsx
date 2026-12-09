import { createElement, Fragment } from 'react'
import { Link } from 'react-router-dom'

const allowedTags = new Set([
  'a', 'b', 'blockquote', 'br', 'div', 'em', 'h1', 'h2', 'h3', 'h4', 'hr',
  'i', 'li', 'ol', 'p', 's', 'span', 'strong', 'table', 'tbody', 'td', 'th',
  'thead', 'tr', 'u', 'ul',
])
const blockedTags = new Set(['script', 'style', 'iframe', 'object', 'embed', 'svg', 'math', 'template', 'noscript'])
const tableStructuralTags = new Set(['table', 'thead', 'tbody', 'tfoot', 'tr'])

function renderNode(node, key, parentTag = '') {
  if (node.nodeType === Node.TEXT_NODE) {
    // In HTML, whitespace text nodes cannot be a direct child of table, thead, tbody, tfoot, or tr
    if (tableStructuralTags.has(parentTag) && !node.nodeValue.trim()) {
      return null
    }
    return node.nodeValue
  }
  if (node.nodeType !== Node.ELEMENT_NODE) return null

  const tag = node.tagName.toLowerCase()
  if (blockedTags.has(tag)) return null

  const children = Array.from(node.childNodes)
    .map((child, index) => renderNode(child, `${key}-${index}`, tag))
    .filter((child) => child !== null && child !== undefined && child !== '')

  if (!allowedTags.has(tag)) return createElement(Fragment, { key }, ...children)

  const props = { key }
  if (tag === 'a') {
    const href = (node.getAttribute('href') || '').trim()
    if (/^https?:\/\//i.test(href)) {
      props.href = href
      props.target = '_blank'
      props.rel = 'noopener noreferrer'
      return createElement('a', props, ...children)
    }
    if (/^\/(?!\/)/.test(href)) {
      return createElement(Link, { key, to: href }, ...children)
    }
    return createElement(Fragment, { key }, ...children)
  } else if (tag === 'th' || tag === 'td') {
    const colSpan = node.getAttribute('colspan')
    const rowSpan = node.getAttribute('rowspan')
    if (colSpan) props.colSpan = Number(colSpan) || 1
    if (rowSpan) props.rowSpan = Number(rowSpan) || 1
  }
  return createElement(tag, props, ...children)
}

export default function SafeHtml({ html = '', className = '' }) {
  const raw = String(html || '')
  if (typeof DOMParser === 'undefined') {
    return <div className={className}>{raw.replace(/<[^>]*>/g, ' ')}</div>
  }
  const hasBlockTags = /<(?:p|div|h[1-6]|ul|ol|li|table|blockquote|pre|hr|br)\b/i.test(raw)
  const normalizedHtml = hasBlockTags
    ? raw
    : raw
        .split(/\n{2,}/)
        .map((block) => block.trim())
        .filter(Boolean)
        .map((block) => `<p>${block.replace(/\n/g, '<br />')}</p>`)
        .join('')

  const parsed = new DOMParser().parseFromString(normalizedHtml, 'text/html')
  const content = Array.from(parsed.body.childNodes)
    .map((node, index) => renderNode(node, `html-${index}`))
    .filter((node) => node !== null && node !== undefined && node !== '')
  return <div className={className}>{content}</div>
}
