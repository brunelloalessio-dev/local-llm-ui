import { Children, isValidElement, type CSSProperties, type ReactNode } from 'react'

/** One cell of a table in an answer: what it shows, its text, and how it is aligned. */
export type TableCell = { content: ReactNode; text: string; style?: CSSProperties }

/** One row of the body, with its place in the table as the model wrote it. */
export type TableRow = { index: number; cells: TableCell[] }

/** Props of the elements of a table, as react-markdown builds them. */
type Part = { children?: ReactNode; style?: CSSProperties }

/**
 * The text a piece of an answer shows, for sorting and filtering.
 *
 * @param node - React content
 * @returns its text, without markup
 */
export function nodeText(node: ReactNode): string {
  if (typeof node === 'string' || typeof node === 'number') return String(node)
  if (Array.isArray(node)) return node.map(nodeText).join('')
  if (isValidElement<Part>(node)) return nodeText(node.props.children)
  return ''
}

/**
 * The child elements of a part of the table, skipping the line breaks between them.
 *
 * @param node - a table, head, body or row
 * @returns its elements
 */
const elementsOf = (node: ReactNode) =>
  Children.toArray(isValidElement<Part>(node) ? node.props.children : node).filter(isValidElement<Part>)

/**
 * The cells of a row.
 *
 * @param row - a `tr` element
 * @returns its cells, with text and alignment
 */
const cellsOf = (row: ReactNode): TableCell[] =>
  elementsOf(row).map((cell) => ({
    content: cell.props.children,
    text: nodeText(cell.props.children).trim(),
    style: cell.props.style
  }))

/**
 * Splits a table written by the model into its heading and its rows, to sort and filter them.
 *
 * @param children - what react-markdown puts inside `table`: a head and a body
 * @returns the heading cells and the body rows, or null for a table without a heading
 */
export function tableParts(children: ReactNode): { head: TableCell[]; rows: TableRow[] } | null {
  const parts = Children.toArray(children).filter(isValidElement<Part>)
  const head = parts.find((part) => part.type === 'thead')
  const body = parts.find((part) => part.type === 'tbody')
  const headRow = head ? elementsOf(head)[0] : undefined
  if (!headRow) return null
  const rows = body ? elementsOf(body).map((row, index) => ({ index, cells: cellsOf(row) })) : []
  return { head: cellsOf(headRow), rows }
}
