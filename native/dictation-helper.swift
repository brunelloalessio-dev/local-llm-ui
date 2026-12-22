// Dictation with Apple's speech recognition (macOS 26 and newer), on the Mac, nothing leaves the computer.
// Usage: dictation-helper check <locale>    -> {"available":true|false,"installed":true|false}
//        dictation-helper listen <locale>   -> {"ready":true} once the microphone is on, then one line per change:
//                                              {"text":"everything heard so far"}
//        dictation-helper transcribe <locale> <file> -> one line {"text":"the whole transcript"} then {"end":true}
// `listen` stops when its standard input closes (the app closes it) and then prints {"end":true}.
// Errors are one line {"error":"unsupported"|"model-missing"|"denied"|"failed"}; the app falls back to the browser's dictation.
// ! The speech model is never downloaded here: if it is not installed the app is told, and the person decides.
import AVFoundation
import Foundation
import Speech

/// Writes one JSON line on stdout and flushes it at once, so the app sees the words as they come.
func emit(_ object: [String: Any]) {
    guard let data = try? JSONSerialization.data(withJSONObject: object, options: []) else { return }
    FileHandle.standardOutput.write(data)
    FileHandle.standardOutput.write(Data("\n".utf8))
}

/// Writes an error line and stops.
func fail(_ code: String) -> Never {
    emit(["error": code])
    exit(0)
}

@available(macOS 26.0, *)
func isInstalled(_ locale: Locale) async -> Bool {
    let installed = await SpeechTranscriber.installedLocales
    return installed.contains { $0.identifier(.bcp47) == locale.identifier(.bcp47) }
}

@available(macOS 26.0, *)
func listen(_ locale: Locale) async {
    guard SpeechTranscriber.isAvailable else { fail("unsupported") }
    guard await isInstalled(locale) else { fail("model-missing") }
    guard await AVCaptureDevice.requestAccess(for: .audio) else { fail("denied") }
    let transcriber = SpeechTranscriber(locale: locale, transcriptionOptions: [], reportingOptions: [.volatileResults], attributeOptions: [])
    let analyzer = SpeechAnalyzer(modules: [transcriber])
    guard let format = await SpeechAnalyzer.bestAvailableAudioFormat(compatibleWith: [transcriber]) else { fail("failed") }
    let (stream, continuation) = AsyncStream<AnalyzerInput>.makeStream()
    let engine = AVAudioEngine()
    let input = engine.inputNode
    let micFormat = input.outputFormat(forBus: 0)
    guard let converter = AVAudioConverter(from: micFormat, to: format) else { fail("failed") }
    input.installTap(onBus: 0, bufferSize: 4096, format: micFormat) { buffer, _ in
        let ratio = format.sampleRate / micFormat.sampleRate
        let capacity = AVAudioFrameCount(Double(buffer.frameLength) * ratio) + 16
        guard let out = AVAudioPCMBuffer(pcmFormat: format, frameCapacity: capacity) else { return }
        var supplied = false
        var error: NSError?
        converter.convert(to: out, error: &error) { _, status in
            if supplied { status.pointee = .noDataNow; return nil }
            supplied = true
            status.pointee = .haveData
            return buffer
        }
        if error == nil, out.frameLength > 0 { continuation.yield(AnalyzerInput(buffer: out)) }
    }
    do {
        try engine.start()
        try await analyzer.start(inputSequence: stream)
    } catch { fail("failed") }
    emit(["ready": true])

    // Closing the standard input is the app's way to say «enough».
    Thread.detachNewThread {
        while FileHandle.standardInput.availableData.count > 0 {}
        engine.stop()
        input.removeTap(onBus: 0)
        continuation.finish()
        Task { try? await analyzer.finalizeAndFinishThroughEndOfInput() }
    }

    var committed = ""
    do {
        for try await result in transcriber.results {
            let piece = String(result.text.characters)
            if result.isFinal { committed += (committed.isEmpty ? "" : " ") + piece }
            let live = result.isFinal ? committed : committed + (committed.isEmpty ? "" : " ") + piece
            emit(["text": live])
        }
    } catch { fail("failed") }
    emit(["end": true])
    exit(0)
}

/// How far apart, in seconds, two marks may be when nobody ends a sentence.
let markEvery = 15.0

/// The words of a recording, and where each sentence starts: its place in the text, in UTF-16 units as JavaScript
/// counts them, and its second in the sound.
@available(macOS 26.0, *)
struct Transcript {
    var text = ""
    var times: [[Double]] = []

    /// Adds a final piece of the transcription, whose words carry their time.
    mutating func add(_ piece: AttributedString) {
        var fresh = true
        for run in piece.runs {
            let words = String(piece[run.range].characters)
            let bare = words.trimmingCharacters(in: .whitespacesAndNewlines)
            if bare.isEmpty { if !text.isEmpty && !text.hasSuffix(" ") { text += " " }; continue }
            if fresh && !text.isEmpty && !text.hasSuffix(" ") { text += " " }
            fresh = false
            if let start = run.audioTimeRange?.start.seconds, start.isFinite {
                let said = text.trimmingCharacters(in: .whitespacesAndNewlines).last
                let ended = said == nil || ".?!…".contains(said!)
                if ended || start - (times.last?[1] ?? 0) >= markEvery {
                    let lead = words.prefix { $0.isWhitespace }
                    times.append([Double((text + lead).utf16.count), (start * 10).rounded() / 10])
                }
            }
            text += words
        }
    }
}

/// Transcribes a whole audio file (a voice memo, a recording) and prints the transcript once, with its times.
@available(macOS 26.0, *)
func transcribe(_ locale: Locale, _ path: String) async {
    guard SpeechTranscriber.isAvailable else { fail("unsupported") }
    guard await isInstalled(locale) else { fail("model-missing") }
    guard let file = try? AVAudioFile(forReading: URL(fileURLWithPath: path)) else { fail("failed") }
    let transcriber = SpeechTranscriber(locale: locale, transcriptionOptions: [], reportingOptions: [], attributeOptions: [.audioTimeRange])
    let analyzer = SpeechAnalyzer(modules: [transcriber])
    let collector = Task { () -> Transcript in
        var transcript = Transcript()
        do {
            for try await result in transcriber.results where result.isFinal {
                transcript.add(result.text)
            }
        } catch {}
        return transcript
    }
    do {
        if let last = try await analyzer.analyzeSequence(from: file) {
            try await analyzer.finalizeAndFinish(through: last)
        } else {
            await analyzer.cancelAndFinishNow()
        }
    } catch { fail("failed") }
    let transcript = await collector.value
    emit(["text": transcript.text, "times": transcript.times])
    emit(["end": true])
    exit(0)
}

let arguments = Array(CommandLine.arguments.dropFirst())
guard arguments.count >= 2, ["check", "listen", "transcribe"].contains(arguments[0]) else { fail("failed") }
let locale = Locale(identifier: arguments[1])
if #available(macOS 26.0, *) {
    if arguments[0] == "transcribe" {
        guard arguments.count == 3 else { fail("failed") }
        Task { await transcribe(locale, arguments[2]) }
    } else if arguments[0] == "check" {
        Task {
            let installed = await isInstalled(locale)
            emit(["available": SpeechTranscriber.isAvailable, "installed": installed])
            exit(0)
        }
    } else {
        Task { await listen(locale) }
    }
    RunLoop.main.run()
} else {
    if arguments[0] == "check" { emit(["available": false, "installed": false]); exit(0) }
    fail("unsupported")
}
