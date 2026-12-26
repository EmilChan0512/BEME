// Combine the in-engine stereo mix with the corresponding captured frames.
import Foundation
import AVFoundation

let args = CommandLine.arguments
let footage = AVURLAsset(url: URL(fileURLWithPath: args[1]))
let sound = AVURLAsset(url: URL(fileURLWithPath: args[2]))
let result = URL(fileURLWithPath: args[3])
let movie = AVMutableComposition()
enum MixError: Error { case missingTrack, exportFailure, wrongLength }
for (source, kind) in [(footage, AVMediaType.video), (sound, AVMediaType.audio)] {
    guard let original = source.tracks(withMediaType: kind).first,
          let track = movie.addMutableTrack(withMediaType: kind, preferredTrackID: kCMPersistentTrackID_Invalid)
    else { throw MixError.missingTrack }
    try track.insertTimeRange(CMTimeRange(start: .zero, duration: original.timeRange.duration), of: original, at: .zero)
}
guard abs(footage.duration.seconds - sound.duration.seconds) < 0.04 else { throw MixError.wrongLength }
guard let export = AVAssetExportSession(asset: movie, presetName: AVAssetExportPresetHighestQuality)
else { throw MixError.exportFailure }
export.outputURL = result
export.outputFileType = .mp4
export.shouldOptimizeForNetworkUse = true
let done = DispatchSemaphore(value: 0)
export.exportAsynchronously { done.signal() }
done.wait()
guard export.status == .completed else { throw export.error ?? MixError.exportFailure }
let check = AVURLAsset(url: result)
guard let video = check.tracks(withMediaType: .video).first,
      let audio = check.tracks(withMediaType: .audio).first,
      abs(video.timeRange.duration.seconds - audio.timeRange.duration.seconds) < 0.06,
      abs(check.duration.seconds - footage.duration.seconds) < 0.06 else { throw MixError.wrongLength }
print(check.duration.seconds, video.naturalSize, video.nominalFrameRate, "fps, audio", audio.timeRange.duration.seconds)
