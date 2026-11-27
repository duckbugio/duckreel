// On-device OCR of one rectangle of an image (macOS Vision, no network).
// Usage: swift scripts/ocr.swift <image.png> <x> <y> <w> <h> [languages]   -> one recognised line per row, top to bottom
// languages: comma-separated, e.g. "ru-RU,en-US" (default "en-US"; values.mjs passes `ocrLanguages` of the brand)
import AppKit
import Vision

let a = CommandLine.arguments
guard a.count == 6 || a.count == 7, let img = NSImage(contentsOfFile: a[1]),
      let cg = img.cgImage(forProposedRect: nil, context: nil, hints: nil),
      let x = Int(a[2]), let y = Int(a[3]), let w = Int(a[4]), let h = Int(a[5]),
      let crop = cg.cropping(to: CGRect(x: x, y: y, width: w, height: h))
else {
    FileHandle.standardError.write("usage: ocr.swift <image> <x> <y> <w> <h> [languages]\n".data(using: .utf8)!)
    exit(2)
}
let req = VNRecognizeTextRequest()
req.recognitionLevel = .accurate
req.recognitionLanguages = a.count == 7 ? a[6].split(separator: ",").map(String.init) : ["en-US"]
req.usesLanguageCorrection = false
// small UI text reads much more reliably enlarged ("2ч" came out as "24" at 1x)
let k = 3
let ctx = CGContext(data: nil, width: w * k, height: h * k, bitsPerComponent: 8, bytesPerRow: 0,
                    space: CGColorSpaceCreateDeviceRGB(), bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)!
ctx.interpolationQuality = .high
ctx.draw(crop, in: CGRect(x: 0, y: 0, width: w * k, height: h * k))
try VNImageRequestHandler(cgImage: ctx.makeImage()!, options: [:]).perform([req])
let lines = (req.results ?? []).sorted { $0.boundingBox.maxY > $1.boundingBox.maxY }
// one row per line of text; alternative readings of the same line are separated by a tab, best first
for l in lines { print(l.topCandidates(5).map { $0.string }.joined(separator: "\t")) }
