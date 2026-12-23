// A chart the model wrote by hand from a spreadsheet is drawn again by Fioca, from the rows of the sheet.
import { CARD_REPAIR_TIMEOUT_MS, SHEET_CHARTS_MAX } from '../../shared/limits'
import {
  sameBars,
  sheetAskArgs,
  sheetAskPrompt,
  sheetAskSchema,
  withoutWritten,
  writtenChart
} from '../../shared/sheetChartAsk'
import { computerTexts } from '../language'
import { askOnce } from '../ollama'
import type { Live } from './live'
import { keepSheetAnswer, sheetAnswer, sheetsToRead } from './sheetCall'

/**
 * Puts the chart of the sheet in place of the one the model added up by itself, which says neither the column nor the
 * rows. The model only names the columns, in a short request with a schema. When the bars are of something else, the
 * answer stays as written.
 *
 * ! The answer in the model's context stays as written: changing it would make Ollama read the chat again.
 *
 * @param live - the reply, with the text already as it will be shown
 */
export async function chartFromSheet(live: Live): Promise<void> {
  const { draft, conversation, emit, settings, controller } = live
  if (live.coding || !settings) return
  const files = sheetsToRead(live, settings)
  if (!files.all.length) return
  for (let turn = 0; turn < SHEET_CHARTS_MAX; turn++) {
    const written = writtenChart(draft.content)
    if (!written) return
    // * After the tool the model may write the same chart again: once is enough.
    if (draft.sheetCharts?.some((chart) => sameBars(written.chart, chart))) {
      draft.content = withoutWritten(written)
      continue
    }
    emit({ type: 'activity', conversationId: conversation.id, text: computerTexts().activity.maths })
    const raw = await askOnce(
      settings,
      live.request.model,
      sheetAskPrompt(files.all),
      `Richiesta: ${live.shortRequest}\n\n${written.block}`,
      AbortSignal.any([controller.signal, AbortSignal.timeout(CARD_REPAIR_TIMEOUT_MS)]),
      sheetAskSchema(files.all)
    ).catch(() => '')
    const args = sheetAskArgs(raw)
    if (controller.signal.aborted || !args) return
    const found = sheetAnswer(args, files.all, files.attached)
    const charts = found.charts?.filter((chart) => sameBars(written.chart, chart))
    if (!charts?.length) return
    keepSheetAnswer(live, { ...found, charts })
    draft.content = withoutWritten(written)
  }
}
