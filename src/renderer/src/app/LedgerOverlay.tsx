import { CloseSheetContext } from '../components/common/closeSheet'
import { LedgerSheet } from '../components/ledger/LedgerSheet'
import { showLedger, useLedgerOpen } from '../components/ledger/ledgerStore'

/**
 * What was spent and bought, over the chat, when it is open. With no props.
 *
 * @returns the sheet, or nothing
 */
export function LedgerOverlay() {
  if (!useLedgerOpen()) return null
  return (
    <CloseSheetContext.Provider value={() => showLedger(false)}>
      <LedgerSheet />
    </CloseSheetContext.Provider>
  )
}
