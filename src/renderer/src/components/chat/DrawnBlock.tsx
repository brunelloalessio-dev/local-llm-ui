import { parseChart } from '../../../../shared/chart'
import { blockKind } from '../../../../shared/drawnBlocks'
import { parseExpenses } from '../../../../shared/expenses'
import { ChartBlock } from './ChartBlock'
import { CodeBlock } from './CodeBlock'
import { ContactBlock } from './ContactBlock'
import { ExpensesBlock } from './ExpensesBlock'
import { LetterBlock } from './LetterBlock'
import { MailBlock } from './MailBlock'
import { MenuBlock } from './MenuBlock'
import { MermaidBlock } from './MermaidBlock'
import { QrBlock } from './QrBlock'
import { QuotesBlock } from './QuotesBlock'
import { RecipeBlock } from './RecipeBlock'
import { SlidesBlock } from './SlidesBlock'

/**
 * A block of an answer: the ones whose data Fioca knows how to draw become a chart, a contact, a mail…; any other is
 * code. The model only writes the data: nothing of it is run.
 *
 * @param props.code what is in the block
 * @param props.lang the word after the three backticks
 * @returns the drawing, or the code
 */
export function DrawnBlock({ code, lang: written }: { code: string; lang?: string }) {
  const lang = blockKind(written, code)
  if (lang === 'mermaid') return <MermaidBlock code={code} />
  if (lang === 'qr') return <QrBlock code={code} />
  if (lang === 'ricetta') return <RecipeBlock code={code} />
  if (lang === 'diapositive') return <SlidesBlock code={code} />
  if (lang === 'mail') return <MailBlock code={code} />
  if (lang === 'lettera') return <LetterBlock code={code} />
  if (lang === 'menu') return <MenuBlock code={code} />
  if (lang === 'preventivi') return <QuotesBlock code={code} />
  if (lang === 'contatto') return <ContactBlock code={code} />
  if (lang === 'spese' && parseExpenses(code)) return <ExpensesBlock code={code} />
  // A model often writes the chart's data as «json»: it is drawn too when it reads as a chart.
  if (lang === 'grafico' || (lang === 'json' && parseChart(code))) return <ChartBlock code={code} />
  return <CodeBlock code={code} lang={lang} />
}
