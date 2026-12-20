type VideoOptions = {
    mimeType?: string;
    fps?: number;
    bitrate?: number;
    automaticBitrate?: boolean;
    scale?: number;
    maxHeight?: number;
    start?: number;
    end?: number;
    cancelled?: () => boolean;
    onProgress?: (percent: number) => void;
};

function waitFor(video: HTMLMediaElement, event: string): Promise<void> {
    return new Promise((resolve, reject) => {
        const cleanup = () => {
            clearTimeout(timer);
            video.removeEventListener(event, success);
            video.removeEventListener("error", failure);
        };
        const success = () => { cleanup(); resolve(); };
        const failure = () => { cleanup(); reject(new Error("Unable to decode or seek in this video")); };
        const timer = setTimeout(failure, 30000);
        video.addEventListener(event, success, { once: true });
        video.addEventListener("error", failure, { once: true });
    });
}

// Some local WebM recordings omit duration metadata. Seeking to their end
// lets the media element discover the last timestamp before editing.
export async function readMediaDuration(media: HTMLMediaElement) {
    if (Number.isFinite(media.duration) && media.duration > 0) return media.duration;
    const position = media.currentTime;
    const endSeek = waitFor(media, "seeked");
    media.currentTime = Number.MAX_SAFE_INTEGER;
    await endSeek;
    const length = Number.isFinite(media.duration) ? media.duration : media.currentTime;
    const restore = waitFor(media, "seeked");
    media.currentTime = position;
    await restore;
    if (!Number.isFinite(length) || length <= 0 || length >= Number.MAX_SAFE_INTEGER) throw new Error("The media duration could not be read.");
    return length;
}

export async function extractVideoFrame(file: File, time: number, mimeType: string): Promise<Blob> {
    const video = document.createElement("video");
    const url = URL.createObjectURL(file);
    try {
        const loaded = waitFor(video, "loadeddata");
        video.src = url;
        await loaded;
        const target = Math.max(0, Math.min(time, video.duration - 0.001));
        if (target !== video.currentTime) {
            const seeked = waitFor(video, "seeked");
            video.currentTime = target;
            await seeked;
        }
        const canvas = document.createElement("canvas");
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        const ctx = canvas.getContext("2d");
        if (!ctx || !canvas.width || !canvas.height) throw new Error("Invalid video frame.");
        ctx.drawImage(video, 0, 0);
        return await new Promise<Blob>((resolve, reject) => {
            canvas.toBlob(blob => blob && blob.type === mimeType ? resolve(blob) : reject(new Error("Frame format is unavailable.")), mimeType, 0.92);
        });
    } finally {
        video.removeAttribute("src");
        video.load();
        URL.revokeObjectURL(url);
    }
}

export async function recordVideo(file: File, options: VideoOptions = {}): Promise<Blob> {
    const mimeType = options.mimeType ?? "video/webm";
    if (typeof MediaRecorder === "undefined" || !MediaRecorder.isTypeSupported(mimeType)) {
        throw new Error("Your browser does not support this video output format.");
    }
    const video = document.createElement("video");
    const url = URL.createObjectURL(file);
    let audio: AudioContext | undefined;
    let stream: MediaStream | undefined;
    let recorder: MediaRecorder | undefined;
    let frame = 0;
    try {
        const loaded = waitFor(video, "loadeddata");
        video.playsInline = true;
        video.src = url;
        await loaded;
        const start = Math.max(0, options.start ?? 0);
        const duration = await readMediaDuration(video);
        const end = Math.min(duration, options.end ?? duration);
        if (!Number.isFinite(end) || end <= start || !video.videoWidth) throw new Error("Invalid video duration or dimensions.");
        if (start !== video.currentTime) {
            const seeked = waitFor(video, "seeked");
            video.currentTime = start;
            await seeked;
        }
        const scale = Math.min(options.scale ?? 1, (options.maxHeight ?? video.videoHeight) / video.videoHeight);
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(2, Math.round(video.videoWidth * scale / 2) * 2);
        canvas.height = Math.max(2, Math.round(video.videoHeight * scale / 2) * 2);
        const ctx = canvas.getContext("2d");
        if (!ctx) throw new Error("Canvas is unavailable.");
        audio = new AudioContext({ latencyHint: "interactive" });
        const source = audio.createMediaElementSource(video);
        const destination = audio.createMediaStreamDestination();
        source.connect(destination);
        await audio.resume();
        await video.play();
        // Start the canvas clock after the source is playing to avoid an
        // opening still frame while the audio device is warming up.
        stream = canvas.captureStream(options.fps ?? 30);
        destination.stream.getAudioTracks().forEach(track => stream!.addTrack(track));
        const budget = Math.min(4_000_000, Math.max(64_000, file.size * 8 / duration * 0.68));
        const audioBitrate = Math.min(96_000, Math.round(budget * 0.18));
        recorder = new MediaRecorder(stream, options.automaticBitrate
            ? { mimeType, videoBitsPerSecond: Math.round(budget - audioBitrate), audioBitsPerSecond: audioBitrate }
            : { mimeType, videoBitsPerSecond: options.bitrate });
        const activeRecorder = recorder;
        const chunks: Blob[] = [];
        const stop = () => { if (activeRecorder.state !== "inactive") activeRecorder.stop(); };
        const result = new Promise<Blob>((resolve, reject) => {
            activeRecorder.ondataavailable = event => { if (event.data.size) chunks.push(event.data); };
            activeRecorder.onerror = () => reject(new Error("Video recording failed."));
            activeRecorder.onstop = () => {
                const blob = new Blob(chunks, { type: activeRecorder.mimeType });
                if (blob.size) resolve(blob);
                else reject(new Error("Video recording produced no data."));
            };
            video.onerror = () => reject(new Error("Video playback failed."));
            video.onended = stop;
        });
        activeRecorder.start();
        const draw = () => {
            if (options.cancelled?.() || video.ended || video.currentTime >= end) { video.pause(); stop(); return; }
            ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
            options.onProgress?.(Math.min(100, Math.round((video.currentTime - start) / (end - start) * 100)));
            frame = requestAnimationFrame(draw);
        };
        draw();
        const recorded = await result;
        if (options.cancelled?.()) return recorded;
        const { default: fixWebmDuration } = await import("fix-webm-duration");
        return await fixWebmDuration(recorded, Math.round((end - start) * 1000), { logger: false });
    } finally {
        cancelAnimationFrame(frame);
        video.pause();
        if (recorder && recorder.state !== "inactive") recorder.stop();
        stream?.getTracks().forEach(track => track.stop());
        if (audio) await audio.close();
        video.removeAttribute("src");
        video.load();
        URL.revokeObjectURL(url);
    }
}
