/**
 * The Quick Action «Chiedi a Fioca» for the Services menu of macOS: select text anywhere, right click,
 * Services, and Fioca opens with the text in its box. Pure logic: the files it describes are written by `main/macService.ts`.
 *
 * ! Electron cannot receive Services, so the action is an Automator workflow whose only job is to open `fioca://chiedi`.
 */
import { ASK_SCHEME } from './askLink'
import { ASK_TEXT_MAX } from './limits'

/** Name of the bundle in `~/Library/Services`, and of the entry in the Services menu. */
export const SERVICE_NAME = 'Chiedi a Fioca'

/**
 * The shell script the workflow runs: the selected text arrives on stdin and goes in the address, every byte as `%xx`, after cutting it to the longest question.
 * Perl ships with macOS (unlike Python), and working on bytes keeps accents right.
 *
 * @returns the script, one line
 */
export function serviceScript(): string {
  const encode = `perl -pe 's/([^A-Za-z0-9])/sprintf("%%%02X", ord($1))/seg'`
  // ! Cut to the longest question before encoding: a longer address would be refused with no sign at all.
  // `iconv -c` drops an accent cut in half by the cut.
  return `open "${ASK_SCHEME}://chiedi?testo=$(head -c ${ASK_TEXT_MAX} | iconv -f UTF-8 -t UTF-8 -c | ${encode})"`
}

/** Escapes text for an XML property list. */
function xml(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

const HEADER = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">`

/**
 * `Contents/Info.plist` of the workflow: declares the Services entry, for any app that has selected text.
 *
 * @returns the property list
 */
export function serviceInfoPlist(): string {
  return `${HEADER}
<dict>
  <key>NSServices</key>
  <array>
    <dict>
      <key>NSMenuItem</key>
      <dict><key>default</key><string>${xml(SERVICE_NAME)}</string></dict>
      <key>NSMessage</key>
      <string>runWorkflowAsService</string>
      <key>NSSendTypes</key>
      <array><string>NSStringPboardType</string></array>
    </dict>
  </array>
</dict>
</plist>
`
}

/**
 * `Contents/document.wflow`: one «Run Shell Script» action that takes the selected text as input.
 *
 * @returns the property list
 */
export function serviceWorkflowPlist(): string {
  return `${HEADER}
<dict>
  <key>AMApplicationBuild</key><string>523</string>
  <key>AMApplicationVersion</key><string>2.10</string>
  <key>AMDocumentVersion</key><string>2</string>
  <key>actions</key>
  <array>
    <dict>
      <key>action</key>
      <dict>
        <key>AMAccepts</key>
        <dict>
          <key>Container</key><string>List</string>
          <key>Optional</key><true/>
          <key>Types</key><array><string>com.apple.cocoa.string</string></array>
        </dict>
        <key>AMActionVersion</key><string>2.0.3</string>
        <key>AMApplication</key><array><string>Automator</string></array>
        <key>AMParameterProperties</key>
        <dict>
          <key>COMMAND_STRING</key><dict/>
          <key>CheckedForUserDefaultShell</key><dict/>
          <key>inputMethod</key><dict/>
          <key>shell</key><dict/>
          <key>source</key><dict/>
        </dict>
        <key>AMProvides</key>
        <dict>
          <key>Container</key><string>List</string>
          <key>Types</key><array><string>com.apple.cocoa.string</string></array>
        </dict>
        <key>ActionBundlePath</key><string>/System/Library/Automator/Run Shell Script.action</string>
        <key>ActionName</key><string>Run Shell Script</string>
        <key>ActionParameters</key>
        <dict>
          <key>COMMAND_STRING</key><string>${xml(serviceScript())}</string>
          <key>CheckedForUserDefaultShell</key><true/>
          <key>inputMethod</key><integer>0</integer>
          <key>shell</key><string>/bin/zsh</string>
          <key>source</key><string></string>
        </dict>
        <key>BundleIdentifier</key><string>com.apple.RunShellScript</string>
        <key>CFBundleVersion</key><string>2.0.3</string>
        <key>CanShowSelectedItemsWhenRun</key><false/>
        <key>CanShowWhenRun</key><true/>
        <key>Category</key><array><string>AMCategoryUtilities</string></array>
        <key>Class Name</key><string>RunShellScriptAction</string>
        <key>UnlocalizedApplications</key><array><string>Automator</string></array>
        <key>arguments</key><dict/>
      </dict>
      <key>isViewVisible</key><true/>
    </dict>
  </array>
  <key>connectors</key><dict/>
  <key>workflowMetaData</key>
  <dict>
    <key>serviceInputTypeIdentifier</key><string>com.apple.Automator.text</string>
    <key>serviceOutputTypeIdentifier</key><string>com.apple.Automator.nothing</string>
    <key>serviceProcessesInput</key><integer>0</integer>
    <key>workflowTypeIdentifier</key><string>com.apple.Automator.servicesMenu</string>
  </dict>
</dict>
</plist>
`
}
