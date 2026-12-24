import { CollectionOverlay } from './CollectionOverlay'
import { FaceOverlay } from './FaceOverlay'
import { ListsOverlay } from './ListsOverlay'
import { CloseSheetContext } from '../components/common/closeSheet'
import { FirstChoices } from '../components/onboarding/FirstChoices'
import { ExampleChat } from '../components/onboarding/ExampleChat'
import { SetupSheet } from '../components/onboarding/SetupSheet'
import { WhatsNew } from '../components/onboarding/WhatsNew'
import { NewsStory } from '../components/onboarding/NewsStory'
import { NEWS_EDITION, NEWS_STORY } from '../../../shared/whatsNew'
import { SheetScreen } from '../components/sheet/SheetScreen'
import { DeletedChatBar } from '../components/sidebar/DeletedChatBar'
import { ExpiringChats } from '../components/sidebar/ExpiringChats'
import { AutomationsOverlay } from './AutomationsOverlay'
import { PromptsSheet } from '../components/prompts/PromptsSheet'
import { ProjectOverlay } from './ProjectOverlay'
import { DossierOverlay } from './DossierOverlay'
import { LedgerOverlay } from './LedgerOverlay'
import { ProjectDocumentsOverlay } from './ProjectDocumentsOverlay'
import { SettingsOverlay } from './SettingsOverlay'
import { useChanges, useOpenOverlays, useSheetActions, useSheetData } from './sheetState'
import { TagNamesOverlay } from './TagNamesOverlay'
import { TidyOverlay } from './TidyOverlay'
import { TriesOverlay } from './TriesOverlay'
import { ReviewOverlay } from './ReviewOverlay'
import { StudyOverlay } from './StudyOverlay'
import { WeekOverlay } from './WeekOverlay'
import { DiaryOverlay } from './DiaryOverlay'
import { MorningOverlay } from './MorningOverlay'
import { MeetingsOverlay } from './MeetingsOverlay'
import { YearAuto } from './YearAuto'

/**
 * Everything that opens over the chat: sheets, settings and the «deleted» notice.
 * With no props: it reads the slices of `sheetState`, and `useExpiry` through the expiring chats.
 */
export function AppSheets() {
  const { sheet, setSheet, finishChoices, closeSetup } = useOpenOverlays()
  const { settings } = useSheetData()
  const { applySettings } = useSheetActions()
  const { deleted, setDeleted, undoDelete } = useChanges()
  return (
    <>
      {deleted && (
        <DeletedChatBar key={deleted.id} onUndo={() => void undoDelete()} onExpire={() => setDeleted(null)} />
      )}
      <SettingsOverlay />
      <YearAuto />
      <ProjectOverlay />
      <ProjectDocumentsOverlay />
      <DossierOverlay />
      <ReviewOverlay />
      <LedgerOverlay />
      <TidyOverlay />
      <MorningOverlay />
      <DiaryOverlay />
      <WeekOverlay />
      <TagNamesOverlay />
      <StudyOverlay />
      <ListsOverlay />
      <CollectionOverlay />
      <MeetingsOverlay />
      {sheet === 'scadenze' && <ExpiringChats />}
      {sheet === 'automazioni' && <AutomationsOverlay />}
      {sheet === 'prompt' && (
        <CloseSheetContext.Provider value={() => setSheet(null)}>
          <PromptsSheet />
        </CloseSheetContext.Provider>
      )}
      {sheet === 'scelte' && <FirstChoices settings={settings} onSettings={applySettings} onDone={finishChoices} />}
      {sheet === 'preparazione' && (
        <CloseSheetContext.Provider value={closeSetup}>
          <SetupSheet settings={settings} onSettings={applySettings} />
        </CloseSheetContext.Provider>
      )}
      {(sheet === 'esempio' || sheet === 'esempioPreparazione') && (
        <CloseSheetContext.Provider value={() => setSheet(sheet === 'esempio' ? null : 'preparazione')}>
          <ExampleChat />
        </CloseSheetContext.Provider>
      )}
      {sheet === 'prove' && <TriesOverlay />}
      {sheet === 'novita' && (
        <CloseSheetContext.Provider value={() => setSheet(null)}>
          {NEWS_EDITION === NEWS_STORY ? <NewsStory /> : <WhatsNew />}
        </CloseSheetContext.Provider>
      )}
      <FaceOverlay />
      {/* ! Last: a table opens as a sheet from the example chat too, and must be above it. */}
      <SheetScreen />
    </>
  )
}
