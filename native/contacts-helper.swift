// Reads the birthdays of the Mac's Contacts, and nothing else of them, through the Contacts framework. It never changes anything.
// Usage: contacts-helper birthdays
//        contacts-helper status   (prints the permission, and does not ask for it)
// Prints one JSON object on stdout: {"people":[{"name":"…","month":12,"day":26,"year":1986}],"cut":bool} (no "year" when the card has none) or {"error":"denied"|"restricted"|"timeout"|"bad-args"|"internal"}.
// ! Only the name and the birthday are asked of the system: no number, address, note or photo is ever fetched.
// ! The permission belongs to Fioca.app, which launches this program. The usage text is in Fioca's Info.plist.
import Contacts
import Foundation

/// The most people handed back, and the longest name. ! Keep equal to BIRTHDAYS_MAX and BIRTHDAY_NAME_MAX in src/shared.
let maxPeople = 2000
let maxName = 80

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

let args = CommandLine.arguments
let store = CNContactStore()

if args.count == 2, args[1] == "status" {
    switch CNContactStore.authorizationStatus(for: .contacts) {
    case .authorized: finish(["contacts": "ok"])
    case .notDetermined: finish(["contacts": "unknown"])
    default: finish(["contacts": "denied"])
    }
}

guard args.count == 2, args[1] == "birthdays" else { finish(["error": "bad-args"]) }

switch CNContactStore.authorizationStatus(for: .contacts) {
case .authorized:
    break
case .notDetermined:
    var answered = false
    var granted = false
    store.requestAccess(for: .contacts) { ok, _ in granted = ok; answered = true }
    // The user has to reach the dialog: a minute and a half.
    wait(seconds: 90) { answered }
    if !answered { finish(["error": "timeout"]) }
    if !granted { finish(["error": "denied"]) }
case .restricted:
    finish(["error": "restricted"])
default:
    finish(["error": "denied"])
}

let keys = [CNContactGivenNameKey, CNContactFamilyNameKey, CNContactNicknameKey, CNContactBirthdayKey] as [CNKeyDescriptor]
let request = CNContactFetchRequest(keysToFetch: keys)
// The cards of one person in more accounts are one.
request.unifyResults = true
var people: [[String: Any]] = []
var cut = false
do {
    try store.enumerateContacts(with: request) { contact, stop in
        guard let birthday = contact.birthday, let month = birthday.month, let day = birthday.day else { return }
        let full = [contact.givenName, contact.familyName].filter { !$0.isEmpty }.joined(separator: " ")
        let name = String((full.isEmpty ? contact.nickname : full).prefix(maxName))
        guard !name.isEmpty else { return }
        if people.count >= maxPeople { cut = true; stop.pointee = true; return }
        var person: [String: Any] = ["name": name, "month": month, "day": day]
        // ! A card without a year may carry 1604, which Apple uses for «no year».
        if let year = birthday.year, year > 1604 { person["year"] = year }
        people.append(person)
    }
} catch {
    finish(["error": "internal"])
}
finish(["people": people, "cut": cut])
