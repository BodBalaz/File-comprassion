# How File Compression Works

A small interactive web page that explains file compression for
school / CS students. No build step and no dependencies — just open
`index.html` in a browser.

## Files

- `index.html` — page content
- `style.css` — simple styling
- `script.js` — widget logic (vanilla JavaScript)

## What's on the page

1. **How lossless works** — three hands-on demos:
   - Run-Length Encoding: type text, see it compressed live
   - Huffman coding: frequent symbols get short codes, with size bars
   - Dictionary (LZ) idea: step through replacing a repeated phrase
2. **Lossy: size vs. quality** — JPEG quality slider over a drawn
   picture (PNG reference size 10 MB; JPEG sizes scaled to match,
   bar turns red when JPEG exceeds PNG)
3. **Audio compression** — looping demo melody through a filter;
   bitrate slider (16–320 kbps) changes the sound and the file size
   for a 3-minute song vs. uncompressed WAV
4. **Formats table** — lossless vs. lossy formats by file type:
   pictures, documents, audio, video, and programs
