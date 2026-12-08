// Saves the icon that macOS shows for an app bundle, already shaped as the system draws it, as a
// 1024 × 1024 PNG with a transparent background. Run by `scripts/icona.mjs`.
//
// Usage: swift dock.swift <bundle.app> <out.png>
import AppKit

let bundle = CommandLine.arguments[1]
let out = CommandLine.arguments[2]
let image = NSWorkspace.shared.icon(forFile: bundle)
// A bitmap of our own fixes the size in pixels: drawing into an NSImage would follow the screen scale.
let rep = NSBitmapImageRep(
  bitmapDataPlanes: nil,
  pixelsWide: 1024,
  pixelsHigh: 1024,
  bitsPerSample: 8,
  samplesPerPixel: 4,
  hasAlpha: true,
  isPlanar: false,
  colorSpaceName: .deviceRGB,
  bytesPerRow: 0,
  bitsPerPixel: 0
)!
rep.size = NSSize(width: 1024, height: 1024)
NSGraphicsContext.saveGraphicsState()
let ctx = NSGraphicsContext(bitmapImageRep: rep)!
ctx.imageInterpolation = .high
NSGraphicsContext.current = ctx
NSColor.clear.setFill()
NSRect(x: 0, y: 0, width: 1024, height: 1024).fill()
image.draw(
  in: NSRect(x: 0, y: 0, width: 1024, height: 1024),
  from: .zero,
  operation: .sourceOver,
  fraction: 1
)
NSGraphicsContext.restoreGraphicsState()
let data = rep.representation(using: .png, properties: [:])!
try data.write(to: URL(fileURLWithPath: out))
