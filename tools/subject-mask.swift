// Finds the things standing in front of the background, with the cutout built into macOS 14+.
// Usage: subject-mask <photo.png> <mask.png>     (white = keep). Started by cut-toys.py.
import CoreImage
import Foundation
import Vision

let args = CommandLine.arguments
let handler = VNImageRequestHandler(url: URL(fileURLWithPath: args[1]))
let request = VNGenerateForegroundInstanceMaskRequest()
try handler.perform([request])
guard let found = request.results?.first else {
  print("nothing found in", args[1])
  exit(1)
}
let mask = try found.generateScaledMaskForImage(forInstances: found.allInstances, from: handler)
try CIContext().writePNGRepresentation(
  of: CIImage(cvPixelBuffer: mask), to: URL(fileURLWithPath: args[2]),
  format: .L8, colorSpace: CGColorSpace(name: CGColorSpace.linearGray)!)
