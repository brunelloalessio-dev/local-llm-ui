// Reads events from the Mac's Calendar, reads the reminders still to do, or adds an event or a reminder, through EventKit. It never changes or deletes anything that exists.
// Usage: calendar-helper events <first day> <last day>   (days counted from today: 0 today, 1 tomorrow, -1 yesterday)
//        calendar-helper reminders <today|late|week>   (reminders not done yet: today = due today or late, late = due before today, week = due in the next 7 days or late)
//        calendar-helper remind <title> <due> <dateOnly 0|1> <notes> <repeat> [<list id>]   (due: "yyyy-MM-dd HH:mm", or "yyyy-MM-dd" when dateOnly)
//        calendar-helper calendars <event|reminder>   (the calendars or lists one can add to; empty without the permission, which it never asks)
//        calendar-helper status   (prints the Calendar and Reminders permission, and does not ask for it)
//        calendar-helper create <title> <start> <end> <allDay 0|1> <place> <notes> <repeat> [<alert minutes before, 0 for none> [<calendar id>]]   (start, end: "yyyy-MM-dd HH:mm", or "yyyy-MM-dd" when all day)
// Prints one JSON object on stdout: {"events":[…],"total":N,"cut":bool}, {"items":[…],"total":N,"cut":bool}, {"ok":true,"calendar":"…"} or {"error":"denied"|"restricted"|"timeout"|"bad-args"|"no-calendar"}.
// ! `reminders` only reads: it never ticks off or changes a reminder. `create` and `remind` are started only after the user pressed «Add» on a card: the model never writes by itself.
// ! The permission belongs to Fioca.app, which launches this program. The usage text is in Fioca's Info.plist.
import EventKit
import Foundation

/// The most events handed back, and the longest title or place: the model reads all of it.
// ! Keep equal to CALENDAR_MAX_EVENTS in src/shared/limits.ts. A proposed event may have 160 (EVENT_TITLE_MAX) and 1000 (EVENT_NOTES_MAX).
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

func clip(_ text: String?, _ limit: Int = maxText) -> String {
    let flat = (text ?? "").replacingOccurrences(of: "\n", with: " ").trimmingCharacters(in: .whitespaces)
    return flat.count > limit ? String(flat.prefix(limit)) + "…" : flat
}

let args = CommandLine.arguments
let store = EKEventStore()

/// Asks for the permission if it is not given yet, and stops with the reason if it is refused.
/// Full access covers reading and writing: one dialog for both.
func requireAccess() {
    switch EKEventStore.authorizationStatus(for: .event) {
    case .fullAccess, .writeOnly:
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
}

/// Asks for the Reminders permission, with the same answers as `requireAccess`. It is a separate permission in macOS.
func requireReminderAccess() {
    switch EKEventStore.authorizationStatus(for: .reminder) {
    case .fullAccess:
        break
    case .notDetermined:
        var answered = false
        var granted = false
        store.requestFullAccessToReminders { ok, _ in granted = ok; answered = true }
        wait(seconds: 90) { answered }
        if !answered { finish(["error": "timeout"]) }
        if !granted { finish(["error": "denied"]) }
    case .restricted:
        finish(["error": "restricted"])
    default:
        finish(["error": "denied"])
    }
}

/// The rule for «daily», «weekly», «monthly» or «yearly», without an end; nil for anything else.
func recurrence(_ word: String) -> EKRecurrenceRule? {
    let frequencies: [String: EKRecurrenceFrequency] = [
        "daily": .daily, "weekly": .weekly, "monthly": .monthly, "yearly": .yearly
    ]
    guard let frequency = frequencies[word] else { return nil }
    return EKRecurrenceRule(recurrenceWith: frequency, interval: 1, end: nil)
}

/// The calendar to write in: the one with this id, when given and writable; otherwise the default one.
/// ! A chosen calendar that is gone or read-only stops with `no-calendar`: the event must not land somewhere else.
func target(_ id: String?, kind: EKEntityType, fallback: EKCalendar?) -> EKCalendar {
    if let id, !id.isEmpty {
        guard let chosen = store.calendar(withIdentifier: id), chosen.allowsContentModifications,
              chosen.allowedEntityTypes.contains(kind == .event ? .event : .reminder) else { finish(["error": "no-calendar"]) }
        return chosen
    }
    guard let fallback, fallback.allowsContentModifications else { finish(["error": "no-calendar"]) }
    return fallback
}

/// A colour as `#rrggbb`, for the dot next to a calendar's name.
func hex(_ color: CGColor?) -> String {
    guard let rgb = color?.converted(to: CGColorSpace(name: CGColorSpace.sRGB)!, intent: .defaultIntent, options: nil),
          let parts = rgb.components, parts.count >= 3 else { return "" }
    return String(format: "#%02x%02x%02x", Int(parts[0] * 255), Int(parts[1] * 255), Int(parts[2] * 255))
}

/// Prints the calendars (or the reminder lists) one can add to, the default first, and stops.
/// ! Only looks: without the permission it prints an empty list instead of asking.
func listCalendars(_ kind: EKEntityType) -> Never {
    guard EKEventStore.authorizationStatus(for: kind) == .fullAccess else { finish(["calendars": []]) }
    let fallback = kind == .event ? store.defaultCalendarForNewEvents : store.defaultCalendarForNewReminders()
    let writable = store.calendars(for: kind).filter { $0.allowsContentModifications }
    let isDefault = { (calendar: EKCalendar) in calendar.calendarIdentifier == fallback?.calendarIdentifier }
    let sorted = writable.filter(isDefault) + writable.filter { !isDefault($0) }
    let items: [[String: Any]] = sorted.prefix(maxEvents).map { calendar in
        [
            "id": calendar.calendarIdentifier,
            "title": clip(calendar.title, 80),
            "color": hex(calendar.cgColor),
            "default": isDefault(calendar)
        ]
    }
    finish(["calendars": items])
}

if args.count == 3, args[1] == "calendars", ["event", "reminder"].contains(args[2]) {
    listCalendars(args[2] == "event" ? .event : .reminder)
}

/// Adds one reminder to the chosen list, or the default list, of the Reminders app and stops.
/// A reminder with a time also gets an alert at that time; one with only a day is due that day.
func createReminder() -> Never {
    // The last argument says how often it comes back; empty for once.
    let rule = recurrence(args[6])
    let dateOnly = args[4] == "1"
    let parser = DateFormatter()
    parser.locale = Locale(identifier: "en_US_POSIX")
    parser.dateFormat = dateOnly ? "yyyy-MM-dd" : "yyyy-MM-dd HH:mm"
    guard let due = parser.date(from: args[3]), !clip(args[2], 160).isEmpty else { finish(["error": "bad-args"]) }
    requireReminderAccess()
    let list = target(args.count == 8 ? args[7] : nil, kind: .reminder, fallback: store.defaultCalendarForNewReminders())
    let reminder = EKReminder(eventStore: store)
    reminder.calendar = list
    reminder.title = clip(args[2], 160)
    let parts: Set<Calendar.Component> = dateOnly ? [.year, .month, .day] : [.year, .month, .day, .hour, .minute]
    reminder.dueDateComponents = Calendar.current.dateComponents(parts, from: due)
    if !dateOnly { reminder.addAlarm(EKAlarm(absoluteDate: due)) }
    let notes = String(args[5].prefix(1000))
    if !notes.isEmpty { reminder.notes = notes }
    if let rule { reminder.addRecurrenceRule(rule) }
    do { try store.save(reminder, commit: true) } catch { finish(["error": "internal"]) }
    finish(["ok": true, "calendar": clip(list.title)])
}

if args.count == 7 || args.count == 8, args[1] == "remind" { createReminder() }

/// Prints the reminders not done yet, oldest first, and stops. Reads only.
/// ! Keep maxEvents equal to REMINDERS_MAX_ITEMS in src/shared/limits.ts.
func readReminders(_ filter: String) -> Never {
    requireReminderAccess()
    let calendar = Calendar.current
    let today = calendar.startOfDay(for: Date())
    let days = filter == "late" ? 0 : filter == "week" ? 7 : 1
    guard let end = calendar.date(byAdding: .day, value: days, to: today) else { finish(["error": "bad-args"]) }
    let predicate = store.predicateForIncompleteReminders(withDueDateStarting: nil, ending: end, calendars: nil)
    var found: [EKReminder]? = nil
    store.fetchReminders(matching: predicate) { found = $0 ?? [] }
    wait(seconds: 30) { found != nil }
    guard let all = found else { finish(["error": "timeout"]) }
    func dueDate(_ reminder: EKReminder) -> Date? {
        guard let parts = reminder.dueDateComponents else { return nil }
        return calendar.date(from: parts)
    }
    let sorted = all.sorted { (dueDate($0) ?? today) < (dueDate($1) ?? today) }
    let dayFormat = DateFormatter()
    dayFormat.dateFormat = "yyyy-MM-dd"
    let timeFormat = DateFormatter()
    timeFormat.dateFormat = "yyyy-MM-dd HH:mm"
    // ! Over the cap the week drops the oldest late ones, or its own days would be the ones left out.
    let kept = filter == "week" ? Array(sorted.suffix(maxEvents)) : Array(sorted.prefix(maxEvents))
    let items: [[String: Any]] = kept.map { reminder in
        // No due date: an empty `due`, and never late.
        let due = dueDate(reminder)
        let hasTime = reminder.dueDateComponents?.hour != nil
        return [
            "title": clip(reminder.title),
            "due": due.map { hasTime ? timeFormat.string(from: $0) : dayFormat.string(from: $0) } ?? "",
            "list": clip(reminder.calendar?.title),
            "late": (due ?? today) < today
        ]
    }
    finish(["items": items, "total": sorted.count, "cut": sorted.count > maxEvents])
}

if args.count == 3, args[1] == "reminders", ["today", "late", "week"].contains(args[2]) { readReminders(args[2]) }

/// Adds one event to the chosen calendar, or the default calendar of the Mac, and stops.
func createEvent() -> Never {
    let allDay = args[5] == "1"
    let parser = DateFormatter()
    parser.locale = Locale(identifier: "en_US_POSIX")
    parser.dateFormat = allDay ? "yyyy-MM-dd" : "yyyy-MM-dd HH:mm"
    guard let begin = parser.date(from: args[3]), let end = parser.date(from: args[4]), end >= begin,
          !clip(args[2], 160).isEmpty else { finish(["error": "bad-args"]) }
    requireAccess()
    let chosen = target(args.count == 11 ? args[10] : nil, kind: .event, fallback: store.defaultCalendarForNewEvents)
    let event = EKEvent(eventStore: store)
    event.calendar = chosen
    event.title = clip(args[2], 160)
    event.isAllDay = allDay
    event.startDate = begin
    event.endDate = end
    let place = clip(args[6], 160)
    if !place.isEmpty { event.location = place }
    let notes = String(args[7].prefix(1000))
    if !notes.isEmpty { event.notes = notes }
    if let rule = recurrence(args[8]) { event.addRecurrenceRule(rule) }
    // The alert is the tenth argument, only when there is one: minutes before the start.
    if args.count >= 10, let minutes = Int(args[9]), minutes > 0, minutes <= 10_080 {
        event.addAlarm(EKAlarm(relativeOffset: TimeInterval(-minutes * 60)))
    }
    do { try store.save(event, span: .thisEvent, commit: true) } catch { finish(["error": "internal"]) }
    finish(["ok": true, "calendar": clip(chosen.title)])
}

/// The permission as Fioca shows it. Asking is a different command: this one only looks.
func accessLevel(_ status: EKAuthorizationStatus) -> String {
    switch status {
    case .fullAccess: return "ok"
    case .notDetermined: return "unknown"
    default: return "denied"
    }
}

if args.count == 2, args[1] == "status" {
    finish([
        "calendar": accessLevel(EKEventStore.authorizationStatus(for: .event)),
        "reminders": accessLevel(EKEventStore.authorizationStatus(for: .reminder))
    ])
}

if (9...11).contains(args.count), args[1] == "create" { createEvent() }

guard args.count == 4, args[1] == "events", let first = Int(args[2]), let last = Int(args[3]), first <= last,
      last - first <= 400 else {
    finish(["error": "bad-args"])
}
requireAccess()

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
