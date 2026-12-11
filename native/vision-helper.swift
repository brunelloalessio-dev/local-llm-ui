// Reads the text in pictures with Apple's Vision, on the Mac, without sending anything anywhere.
// Usage: vision-helper text <image file>...   (JPEG or PNG; one text per file, in the order given)
// Prints one JSON object on stdout: {"pages":["text of the first picture", …]} or {"error":"bad-args"}.
// ! A picture that cannot be opened or read gives an empty text: the caller decides what an empty page means.
import Foundation
import ImageIO
import Vision

/// Writes the JSON line and stops.
func finish(_ object: [String: Any]) -> Never {
    let data = (try? JSONSerialization.data(withJSONObject: object, options: [])) ?? Data("{\"error\":\"internal\"}".utf8)
    FileHandle.standardOutput.write(data)
    FileHandle.standardOutput.write(Data("\n".utf8))
    exit(0)
}

/// The text of one picture: its lines, top to bottom, in the order Vision found them.
func recognize(_ path: String) -> String {
    guard let source = CGImageSourceCreateWithURL(URL(fileURLWithPath: path) as CFURL, nil),
          let image = CGImageSourceCreateImageAtIndex(source, 0, nil) else { return "" }
    let request = VNRecognizeTextRequest()
    request.recognitionLevel = .accurate
    request.usesLanguageCorrection = true
    request.recognitionLanguages = ["it-IT", "en-US"]
    do { try VNImageRequestHandler(cgImage: image, options: [:]).perform([request]) } catch { return "" }
    let lines = (request.results ?? []).compactMap { $0.topCandidates(1).first?.string }
    return lines.joined(separator: "\n")
}

let arguments = Array(CommandLine.arguments.dropFirst())
guard arguments.first == "text", arguments.count > 1 else { finish(["error": "bad-args"]) }
finish(["pages": arguments.dropFirst().map(recognize)])
