import { Archive, ArchiveRestore, ArrowLeftRight, AudioLines, Binary, Braces, Captions, Clapperboard, Clock, Code, Copy, Eye, FileAudio, FileJson, FilePenLine, FileSpreadsheet, FileText, FolderArchive, Gauge, Hash, Image, KeyRound, LetterText, MessageSquare, Music, Palette, Pipette, QrCode, Ruler, Scissors, ScrollText, Split, Video, Wand2 } from "lucide-react";
import type { DirectoryGroup } from "./tool-directory";
import { workflowGroups } from "./ai-workflows";
import { transformGroups } from "./transform-directory";

export const dataGroups: DirectoryGroup[] = [
  { title: "Format and encode", icon: Braces, tone: "teal", tools: [
    { name: "JSON Format", href: "/data/json", icon: FileJson, description: "Validate, format, and minify JSON." },
    { name: "CSV Viewer", href: "/data/csv", icon: FileSpreadsheet, description: "Open a CSV, inspect rows, and export as JSON." },
    { name: "Base64", href: "/data/base64", icon: Binary, description: "Encode or decode UTF-8 text and binary files." },
    { name: "URL Encode", href: "/data/url-encode", icon: Code, description: "Encode and decode URL components." },
    { name: "Text Hash", href: "/data/hash", icon: Hash, description: "Calculate and verify a digest for text or files." },
  ] },
  { title: "Write and inspect", icon: FileText, tone: "blue", tools: [
    { name: "Text Diff", href: "/data/diff", icon: FileText, description: "Compare two versions and inspect added or removed text." },
    { name: "Markdown Preview", href: "/data/markdown", icon: Eye, description: "Review formatted Markdown beside the source." },
    { name: "Regex Tester", href: "/data/regex", icon: Braces, description: "Test patterns, flags, and match groups." },
    { name: "Word Counter", href: "/data/word-counter", icon: LetterText, description: "Count words, characters, and lines." },
    { name: "Lorem Ipsum", href: "/data/lorem-ipsum", icon: ScrollText, description: "Generate placeholder text by word, sentence, or paragraph." },
  ] },
  { title: "Generate and convert", icon: QrCode, tone: "purple", tools: [
    { name: "QR Code", href: "/data/qr-code", icon: QrCode, description: "Create and download a QR code." },
    { name: "Color Picker", href: "/data/color-picker", icon: Palette, description: "Pick a color and copy its HEX, RGB, or HSL value." },
    { name: "Color Extractor", href: "/data/color-extractor", icon: Pipette, description: "Build a palette from the colors in an image." },
    { name: "Password Generator", href: "/data/password", icon: KeyRound, description: "Generate passwords, passphrases, and PINs locally." },
    { name: "Timestamp Converter", href: "/data/timestamp", icon: Clock, description: "Convert Unix timestamps and calendar times." },
    { name: "Unit Converter", href: "/data/unit-converter", icon: Ruler, description: "Convert length, mass, temperature, and more." },
  ] },
  ...transformGroups,
];

export const filesGroups: DirectoryGroup[] = [
  { title: "Archives", icon: FolderArchive, tone: "amber", tools: [
    { name: "Split and Join Files", href: "/files/parts", icon: Split, description: "Split large files into numbered parts or reassemble the original bytes." },
    { name: "Create ZIP", href: "/files/zip", icon: Archive, description: "Bundle files and download them as one ZIP." },
    { name: "Extract ZIP", href: "/files/unzip", icon: ArchiveRestore, description: "Open an archive and download the entries you need." },
  ] },
  { title: "Organize and verify", icon: FilePenLine, tone: "green", tools: [
    { name: "Batch Rename", href: "/files/rename", icon: FilePenLine, description: "Preview new names and save all the renamed files." },
    { name: "Find Duplicates", href: "/files/duplicates", icon: Copy, description: "Compare file contents to find identical copies." },
    { name: "File Hash", href: "/files/hash", icon: Hash, description: "Calculate the SHA-256 checksum for each file." },
  ] },
];

export const mediaGroups: DirectoryGroup[] = [
  { title: "Video", icon: Clapperboard, tone: "blue", tools: [
    { name: "Compress video", href: "/media/video-compress", icon: Gauge, description: "Adjust resolution and bitrate, then compare the file sizes." },
    { name: "Trim video", href: "/media/video-trim", icon: Scissors, description: "Pick exact start and end times for a clip." },
    { name: "Convert video", href: "/media/video-convert", icon: Video, description: "Export WebM with a choice of VP8 or VP9." },
    { name: "Extract frame", href: "/media/frame", icon: Image, description: "Save a frame as PNG or JPEG." },
  ] },
  { title: "Audio", icon: AudioLines, tone: "green", tools: [
    { name: "Trim audio", href: "/media/audio-trim", icon: Scissors, description: "Preview an exact range and save a WAV clip." },
    { name: "Convert audio", href: "/media/audio-convert", icon: FileAudio, description: "Export WAV and choose the bit depth and channels." },
    { name: "Extract audio", href: "/media/extract-audio", icon: Music, description: "Save the sound from a video as WAV." },
  ] },
  { title: "Subtitles", icon: Captions, tone: "purple", tools: [
    { name: "Subtitle Converter", href: "/media/subtitles", icon: Captions, description: "Convert timed captions between SubRip and WebVTT." },
  ] },
];

export const aiGroups: DirectoryGroup[] = [
  ...workflowGroups.map(group => ({
    title: group.title, icon: group.image ? Image : Wand2, tone: "purple" as const,
    tools: group.tools.map(tool => ({ name: tool.name, description: tool.description, href: "/ai/" + tool.slug, icon: group.image ? Image : Wand2 })),
  })),
  { title: "Text", icon: MessageSquare, tone: "purple", tools: [
    { name: "Chat", description: "Ask questions and continue a conversation.", href: "/ai/chat", icon: MessageSquare },
    { name: "Summarize", description: "Turn a longer passage into an overview.", href: "/ai/summarize", icon: FileText },
  ] },
  { title: "Images", icon: Image, tone: "blue", tools: [
    { name: "Describe Image", description: "Ask Gemini what it sees in an image.", href: "/ai/describe-image", icon: Image },
    { name: "Generate Metadata", description: "Write titles, descriptions, and keywords for images.", href: "/ai/generate-metadata", icon: Wand2 },
  ] },
];
export const converters = [
  { name: "Smart Convert", href: "/convert", icon: ArrowLeftRight, description: "Detect files and choose a compatible format." },
  { name: "Document Converter", href: "/convert/document", icon: FileText, description: "Convert text documents and structured data." },
  { name: "Image Converter", href: "/convert/image", icon: Image, description: "Change image formats." },
  { name: "Video Converter", href: "/convert/video", icon: Video, description: "Choose video resolution and codec." },
  { name: "Audio Converter", href: "/convert/audio", icon: Music, description: "Choose sample rate, bit depth, and channels." },
];
