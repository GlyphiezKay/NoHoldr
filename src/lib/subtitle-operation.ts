import type { TextOperation } from "./text-operations";

function stamp(input: string, webvtt: boolean, outputVtt: boolean) {
  const pattern = webvtt ? /^(?:(\d{2,}):)?([0-5]\d):([0-5]\d)\.(\d{3})$/ : /^(\d{2,}):([0-5]\d):([0-5]\d),(\d{3})$/;
  const match = input.match(pattern);
  if (!match) throw new Error("Invalid timestamp: " + input);
  const [, hours = "00", minutes, seconds, milliseconds] = match;
  return {
    text: hours + ":" + minutes + ":" + seconds + (outputVtt ? "." : ",") + milliseconds,
    time: ((Number(hours) * 60 + Number(minutes)) * 60 + Number(seconds)) * 1000 + Number(milliseconds),
  };
}

export const subtitleOperation: TextOperation = {
  slug: "subtitles", name: "Subtitle Converter", description: "Convert plain timed captions between SubRip and WebVTT. Cue text, line breaks, and timing are preserved.",
  sample: "1\n00:00:01,000 --> 00:00:03,500\nHalo dunia!",
  modes: ["SRT to WebVTT", "WebVTT to SRT"], extensions: ["vtt", "srt"],
  run(source, mode) {
    const blocks = source.replace(/^\uFEFF/, "").trim().replace(/\r\n?/g, "\n").split(/\n[ \t]*\n/);
    const vtt = mode === 1;
    if (vtt && !/^WEBVTT(?:[ \t][^\n]*)?$/.test(blocks.shift() ?? "")) throw new Error("Choose a WebVTT file with a WEBVTT header.");
    if (!blocks.length) throw new Error("The subtitle file has no cues.");
    const cues = blocks.map((block, index) => {
      const lines = block.split("\n");
      if (vtt && /^(NOTE(?:[ \t]|$)|STYLE$|REGION$)/.test(lines[0])) throw new Error("Only plain cues are supported. Remove styling, regions, or notes first.");
      if (!lines[0].includes("-->")) lines.shift();
      const timing = lines.shift()?.trim().match(/^(\S+)\s+-->\s+(\S+)$/);
      if (!timing || !lines.length) throw new Error("Check timing and text in cue " + (index + 1) + ". Position settings are unsupported.");
      const start = stamp(timing[1], vtt, !vtt), end = stamp(timing[2], vtt, !vtt);
      if (start.time >= end.time) throw new Error("End time must follow start time in cue " + (index + 1) + ".");
      return [String(index + 1), start.text + " --> " + end.text, ...lines].join("\n");
    });
    return (vtt ? "" : "WEBVTT\n\n") + cues.join("\n\n") + "\n";
  },
};
