// Reads the text in pictures with Apple's Vision, on the Mac, without sending anything anywhere.
// Usage:
//   vision-helper text <image file>...          JPEG or PNG; one text per file, in the order given
//   vision-helper pdf <file.pdf> <max pages>    a PDF with no text layer; one text per page
// Prints one JSON object on stdout: {"pages":["text of the first", …]} or, for a PDF,
// {"pages":[…],"total":N}. A bad request prints {"error":"bad-args"}.
// ! A picture or a page that cannot be opened or read gives an empty text: the caller decides what that means.
import AppKit
import Foundation
import ImageIO
import PDFKit
import Vision

/// Writes the JSON line and stops.
func finish(_ object: [String: Any]) -> Never {
    let data = (try? JSONSerialization.data(withJSONObject: object, options: [])) ?? Data("{\"error\":\"internal\"}".utf8)
    FileHandle.standardOutput.write(data)
    FileHandle.standardOutput.write(Data("\n".utf8))
    exit(0)
}

/// The text of one picture: its lines, top to bottom, in the order Vision found them.
func recognizeImage(_ image: CGImage) -> String {
    let request = VNRecognizeTextRequest()
    request.recognitionLevel = .accurate
    request.usesLanguageCorrection = true
    request.recognitionLanguages = ["it-IT", "en-US"]
    do { try VNImageRequestHandler(cgImage: image, options: [:]).perform([request]) } catch { return "" }
    let lines = (request.results ?? []).compactMap { $0.topCandidates(1).first?.string }
    return lines.joined(separator: "\n")
}

/// The text of a picture on disk.
func recognize(_ path: String) -> String {
    guard let source = CGImageSourceCreateWithURL(URL(fileURLWithPath: path) as CFURL, nil),
          let image = CGImageSourceCreateImageAtIndex(source, 0, nil) else { return "" }
    return recognizeImage(image)
}

/// One page drawn large enough that small print stays readable, on a white page. Same longest
/// side as the window (`OCR_SIDE` in `src/renderer/src/scannedPdf.ts`): a transparent scan would
/// otherwise be read against black and come back empty.
func pageImage(_ page: PDFPage) -> CGImage? {
    let bounds = page.bounds(for: .mediaBox)
    let longest = max(bounds.width, bounds.height)
    guard longest > 1 else { return nil }
    let scale = 2000 / longest
    let size = NSSize(width: max(1, bounds.width * scale), height: max(1, bounds.height * scale))
    let image = page.thumbnail(of: size, for: .mediaBox)
    let width = Int(image.size.width.rounded(.up))
    let height = Int(image.size.height.rounded(.up))
    guard width > 0, height > 0,
          let context = CGContext(
            data: nil, width: width, height: height, bitsPerComponent: 8, bytesPerRow: 0,
            space: CGColorSpaceCreateDeviceRGB(),
            bitmapInfo: CGImageAlphaInfo.noneSkipLast.rawValue
          ) else { return nil }
    context.setFillColor(CGColor(red: 1, green: 1, blue: 1, alpha: 1))
    context.fill(CGRect(x: 0, y: 0, width: width, height: height))
    var proposed = NSRect(origin: .zero, size: image.size)
    guard let drawn = image.cgImage(forProposedRect: &proposed, context: nil, hints: nil) else { return nil }
    context.draw(drawn, in: CGRect(x: 0, y: 0, width: width, height: height))
    return context.makeImage()
}

/// The text of a PDF's pages. `maxPages` is `OCR_PAGES_MAX`, sent by the caller; a request above
/// the longest PDF Fioca reads (`PDF_PAGES_MAX`) is refused.
func readPdf(_ path: String, maxPages: Int) -> [String: Any] {
    guard let document = PDFDocument(url: URL(fileURLWithPath: path)), !document.isLocked else {
        return ["error": "unreadable"]
    }
    let total = document.pageCount
    let count = min(total, maxPages)
    var pages: [String] = []
    for index in 0..<count {
        guard let page = document.page(at: index), let image = pageImage(page) else {
            pages.append("")
            continue
        }
        pages.append(recognizeImage(image))
    }
    return ["pages": pages, "total": total]
}

let arguments = Array(CommandLine.arguments.dropFirst())
guard let command = arguments.first else { finish(["error": "bad-args"]) }
if command == "text" {
    guard arguments.count > 1 else { finish(["error": "bad-args"]) }
    finish(["pages": arguments.dropFirst().map(recognize)])
}
if command == "pdf" {
    guard arguments.count == 3, let maxPages = Int(arguments[2]), (1...120).contains(maxPages) else {
        finish(["error": "bad-args"])
    }
    finish(readPdf(arguments[1], maxPages: maxPages))
}
finish(["error": "bad-args"])
