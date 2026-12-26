// Local H.264 encoder for capture.cjs. Frames on stdin are prefixed with
// their big-endian length. A zero-length frame commits the movie.
import Foundation
import AVFoundation
import ImageIO

let args = CommandLine.arguments
let output = URL(fileURLWithPath: args[1])
let width = Int(args[2])!, height = Int(args[3])!, fps = Int32(args[4])!
let writer = try AVAssetWriter(outputURL: output, fileType: .mp4)
writer.shouldOptimizeForNetworkUse = true
let track = AVAssetWriterInput(mediaType: .video, outputSettings: [
    AVVideoCodecKey: AVVideoCodecType.h264,
    AVVideoWidthKey: width, AVVideoHeightKey: height,
    AVVideoCompressionPropertiesKey: [
        AVVideoAverageBitRateKey: 6_000_000,
        AVVideoMaxKeyFrameIntervalKey: fps * 2,
        AVVideoProfileLevelKey: AVVideoProfileLevelH264HighAutoLevel
    ]
])
let frames = AVAssetWriterInputPixelBufferAdaptor(assetWriterInput: track, sourcePixelBufferAttributes: [
    kCVPixelBufferPixelFormatTypeKey as String: kCVPixelFormatType_32BGRA,
    kCVPixelBufferWidthKey as String: width, kCVPixelBufferHeightKey as String: height
])
writer.add(track)
guard writer.startWriting() else { throw writer.error! }
writer.startSession(atSourceTime: .zero)

enum FrameError: Error { case truncated, decoding, memory, encoding }
func read(_ count: Int) throws -> Data {
    var data = Data()
    while data.count < count {
        let bytes = FileHandle.standardInput.readData(ofLength: count - data.count)
        guard !bytes.isEmpty else { throw FrameError.truncated }
        data.append(bytes)
    }
    return data
}

let color = CGColorSpace(name: CGColorSpace.sRGB)!
let layout = CGBitmapInfo.byteOrder32Little.rawValue | CGImageAlphaInfo.noneSkipFirst.rawValue
var index: Int64 = 0
while true {
    let size = try read(4).reduce(0) { $0 * 256 + Int($1) }
    if size == 0 { break }
    try autoreleasepool {
        let data = try read(size)
        guard let source = CGImageSourceCreateWithData(data as CFData, nil),
              let image = CGImageSourceCreateImageAtIndex(source, 0, nil),
              image.width == width, image.height == height else { throw FrameError.decoding }
        while !track.isReadyForMoreMediaData {
            if writer.status != .writing { throw writer.error ?? FrameError.encoding }
            Thread.sleep(forTimeInterval: 0.002)
        }
        var buffer: CVPixelBuffer?
        guard let pool = frames.pixelBufferPool,
              CVPixelBufferPoolCreatePixelBuffer(nil, pool, &buffer) == kCVReturnSuccess,
              let pixel = buffer else { throw FrameError.memory }
        CVPixelBufferLockBaseAddress(pixel, [])
        do {
            defer { CVPixelBufferUnlockBaseAddress(pixel, []) }
            guard let ctx = CGContext(data: CVPixelBufferGetBaseAddress(pixel),
                 width: width, height: height, bitsPerComponent: 8,
                 bytesPerRow: CVPixelBufferGetBytesPerRow(pixel), space: color,
                 bitmapInfo: layout) else { throw FrameError.memory }
            ctx.draw(image, in: CGRect(x: 0, y: 0, width: width, height: height))
        }
        let time = CMTime(value: index, timescale: fps)
        guard frames.append(pixel, withPresentationTime: time) else { throw writer.error ?? FrameError.encoding }
        index += 1
    }
}
writer.endSession(atSourceTime: CMTime(value: index, timescale: fps))
track.markAsFinished()
let done = DispatchSemaphore(value: 0)
writer.finishWriting { done.signal() }
done.wait()
if writer.status != .completed { throw writer.error ?? FrameError.encoding }
print("\(index) frames, \(width) × \(height), \(fps) fps")
