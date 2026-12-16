import AVFoundation
import Foundation

let asset = AVURLAsset(url: URL(fileURLWithPath: CommandLine.arguments[1]))
let seconds = CMTimeGetSeconds(asset.duration)
guard seconds.isFinite, seconds >= 3, !asset.tracks(withMediaType: .video).isEmpty else {
    fatalError("Missing or incomplete simulator recording")
}
let decoder = AVAssetImageGenerator(asset: asset)
for position in [0.25, 0.75] {
    let time = CMTime(seconds: seconds * position, preferredTimescale: 600)
    _ = try decoder.copyCGImage(at: time, actualTime: nil)
}
print(seconds)
