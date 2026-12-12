// Lets the iPhone next to the Mac take a photo or scan a document (Continuity Camera) and hands the result back.
// Usage: scan-helper <folder for the files>
// Opens a small window with a text box: right click in it, «Import from iPhone or iPad». The first picture or
// scan that arrives is written to the folder and the program prints {"files":["/path/scan.png", …]}; closing the
// window prints {"files":[]}. Nothing leaves the computer.
// ! Continuity Camera shows its menu only in a view that accepts pictures: that is why this is a text view.
import AppKit

/// Writes the JSON line and stops.
func finish(_ files: [String]) -> Never {
    let data = (try? JSONSerialization.data(withJSONObject: ["files": files], options: [])) ?? Data("{\"files\":[]}".utf8)
    FileHandle.standardOutput.write(data)
    FileHandle.standardOutput.write(Data("\n".utf8))
    exit(0)
}

final class ScanDelegate: NSObject, NSApplicationDelegate, NSWindowDelegate, NSTextStorageDelegate {
    let folder: URL
    var window: NSWindow!
    var saved: [String] = []

    init(folder: URL) { self.folder = folder }

    func applicationDidFinishLaunching(_ notification: Notification) {
        let text = NSTextView(frame: NSRect(x: 0, y: 0, width: 380, height: 200))
        text.isRichText = true
        text.importsGraphics = true
        text.allowsImageEditing = false
        text.font = NSFont.systemFont(ofSize: 14)
        text.string = "Tasto destro qui, poi «Importa da iPhone o iPad» › «Scansiona documenti» o «Scatta foto».\n\nRight click here, then “Import from iPhone or iPad”."
        text.isEditable = true
        text.textStorage?.delegate = self
        window = NSWindow(contentRect: NSRect(x: 0, y: 0, width: 380, height: 200), styleMask: [.titled, .closable], backing: .buffered, defer: false)
        window.title = "Fioca · iPhone"
        window.contentView = text
        window.delegate = self
        window.center()
        window.level = .floating
        window.makeKeyAndOrderFront(nil)
        NSApp.activate(ignoringOtherApps: true)
    }

    func windowWillClose(_ notification: Notification) { finish(saved) }

    /// A picture or a scanned PDF dropped into the text by Continuity Camera is saved and the window closes.
    func textStorage(_ textStorage: NSTextStorage, didProcessEditing editedMask: NSTextStorageEditActions, range editedRange: NSRange, changeInLength delta: Int) {
        // One scan is enough: later edits would only write the same attachments again.
        guard saved.isEmpty, editedMask.contains(.editedAttributes) || delta > 0 else { return }
        textStorage.enumerateAttribute(.attachment, in: NSRange(location: 0, length: textStorage.length)) { value, _, _ in
            guard let attachment = value as? NSTextAttachment, let wrapper = attachment.fileWrapper,
                  let bytes = wrapper.regularFileContents else { return }
            var name = (wrapper.preferredFilename ?? "scan").replacingOccurrences(of: "/", with: "-")
            // Without an extension the caller could not tell a scan from a picture: a PDF starts with "%PDF".
            if (name as NSString).pathExtension.isEmpty { name += bytes.starts(with: Data("%PDF".utf8)) ? ".pdf" : ".png" }
            let target = folder.appendingPathComponent("\(saved.count)-\(name)")
            if (try? bytes.write(to: target)) != nil { saved.append(target.path) }
        }
        if !saved.isEmpty { DispatchQueue.main.async { self.window.close() } }
    }
}

let arguments = Array(CommandLine.arguments.dropFirst())
guard let folder = arguments.first else { finish([]) }
let app = NSApplication.shared
app.setActivationPolicy(.accessory)
let delegate = ScanDelegate(folder: URL(fileURLWithPath: folder))
app.delegate = delegate
app.run()
