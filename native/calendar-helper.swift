// Reads events from the Mac's Calendar through EventKit. Read only: it never creates or changes anything.
// Usage: calendar-helper events <first day> <last day>   (days counted from today: 0 today, 1 tomorrow, -1 yesterday)
// Prints one JSON object on stdout: {"events":[…],"total":N,"cut":bool} or {"error":"denied"|"restricted"|"timeout"|"bad-args"}.
// ! The permission belongs to Fioca.app, which launches this program. The usage text is in Fioca's Info.plist.
import EventKit
import Foundation

/// The most events handed back, and the longest title or place: the model reads all of it.
// ! Keep equal to CALENDAR_MAX_EVENTS in src/shared/limits.ts.
let maxEvents = 60
let maxText = 120

/// Writes the JSON line and stops.
func finish(_ object: [String: Any]) -> Never {
    let data = (try? JSONSerialization.data(withJSONObject: object, options: [])) ?? Data("{\"error\":\"internal\"}".utf8)
    FileHandle.standardOutput.write(data)
    FileHandle.standardOutput.write(Data("\n".utf8))
    exit(0)
}

/// Waits for a callback while the run loop keeps going, so the system permission dialog can answer.
func wait(seconds: Double, until done: () -> Bool) {
    let end = Date().addingTimeInterval(seconds)
    while !done() && Date() < end { RunLoop.current.run(until: Date().addingTimeInterval(0.05)) }
}

func clip(_ text: String?) -> String {
    let flat = (text ?? "").replacingOccurrences(of: "\n", with: " ").trimmingCharacters(in: .whitespaces)
    return flat.count > maxText ? String(flat.prefix(maxText)) + "…" : flat
}

let args = CommandLine.arguments
guard args.count == 4, args[1] == "events", let first = Int(args[2]), let last = Int(args[3]), first <= last,
      last - first <= 400 else {
    finish(["error": "bad-args"])
}

let store = EKEventStore()
switch EKEventStore.authorizationStatus(for: .event) {
case .fullAccess:
    break
case .notDetermined:
    var answered = false
    var granted = false
    store.requestFullAccessToEvents { ok, _ in granted = ok; answered = true }
    // The user has to reach the dialog: a minute and a half.
    wait(seconds: 90) { answered }
    if !answered { finish(["error": "timeout"]) }
    if !granted { finish(["error": "denied"]) }
case .restricted:
    finish(["error": "restricted"])
default:
    finish(["error": "denied"])
}

let calendar = Calendar.current
let today = calendar.startOfDay(for: Date())
guard let from = calendar.date(byAdding: .day, value: first, to: today),
      let to = calendar.date(byAdding: .day, value: last + 1, to: today) else { finish(["error": "bad-args"]) }

let found = store.events(matching: store.predicateForEvents(withStart: from, end: to, calendars: nil))
    .sorted { ($0.startDate ?? from) < ($1.startDate ?? from) }

let dayFormat = DateFormatter()
dayFormat.dateFormat = "yyyy-MM-dd"
let timeFormat = DateFormatter()
timeFormat.dateFormat = "yyyy-MM-dd HH:mm"

let events: [[String: Any]] = found.prefix(maxEvents).map { event in
    // An all-day event ends at 23:59 of its last day, so its end date is already the last day.
    let begin = event.startDate ?? from
    let end = event.endDate ?? begin
    var item: [String: Any] = [
        "title": clip(event.title),
        "start": event.isAllDay ? dayFormat.string(from: begin) : timeFormat.string(from: begin),
        "end": event.isAllDay ? dayFormat.string(from: end) : timeFormat.string(from: end),
        "allDay": event.isAllDay,
        "calendar": clip(event.calendar?.title)
    ]
    let place = clip(event.location)
    if !place.isEmpty { item["location"] = place }
    return item
}
finish(["events": events, "total": found.count, "cut": found.count > maxEvents])
