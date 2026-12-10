"use strict";

/*
============================================================
Widget 1: Run-Length Encoding (RLE)
============================================================
*/

var rleInput = document.getElementById("rle-input");
var rleOriginal = document.getElementById("rle-original");
var rleEncoded = document.getElementById("rle-encoded");
var rleOriginalSize = document.getElementById("rle-original-size");
var rleEncodedSize = document.getElementById("rle-encoded-size");
var rleBarOriginal = document.getElementById("rle-bar-original");
var rleBarEncoded = document.getElementById("rle-bar-encoded");
var rleMessage = document.getElementById("rle-message");

// Show spaces visibly so runs containing spaces make sense on screen.
function showSpaces(text) {
  return text.replace(/ /g, "\u2423");
}

function runLengthEncode(text) {
  var encoded = "";
  var i = 0;
  while (i < text.length) {
    var ch = text[i];
    var count = 1;
    while (i + count < text.length && text[i + count] === ch) {
      count++;
    }
    encoded += count + ch;
    i += count;
  }
  return encoded;
}

function updateRle() {
  var text = rleInput.value;
  var encoded = runLengthEncode(text);

  rleOriginal.textContent = showSpaces(text) || "(empty)";
  rleEncoded.textContent = showSpaces(encoded) || "(empty)";

  // Simplified size estimate: one character = one byte (true for plain ASCII text).
  rleOriginalSize.textContent = text.length + " characters";
  rleEncodedSize.textContent = encoded.length + " characters";

  var max = Math.max(text.length, encoded.length, 1);
  rleBarOriginal.style.width = (text.length / max * 100) + "%";
  rleBarEncoded.style.width = (encoded.length / max * 100) + "%";

  if (text.length === 0) {
    rleMessage.textContent = "Type something above to compress it.";
  } else if (encoded.length < text.length) {
    var saved = Math.round((1 - encoded.length / text.length) * 100);
    rleMessage.textContent = "Compressed size is about " + saved + "% smaller.";
  } else if (encoded.length > text.length) {
    rleMessage.textContent = "No gain here: with few repeated characters in a row, " +
      "the counts cost more space than they save.";
  } else {
    rleMessage.textContent = "Same size: the savings and the counts cancel out.";
  }
}

rleInput.addEventListener("input", updateRle);

document.querySelectorAll("[data-rle-preset]").forEach(function (button) {
  button.addEventListener("click", function () {
    rleInput.value = button.getAttribute("data-rle-preset");
    updateRle();
    rleInput.focus();
  });
});

updateRle();

/*
============================================================
Widget 2: Huffman coding
============================================================
*/

var huffTextEl = document.getElementById("huff-text");
var huffSummary = document.getElementById("huff-summary");
var huffBarOriginal = document.getElementById("huff-bar-original");
var huffBarEncoded = document.getElementById("huff-bar-encoded");
var huffMessage = document.getElementById("huff-message");
var huffList = document.getElementById("huff-list");

// Repeatedly join the two least frequent symbols into a tree.
// Each left/right step in the tree adds a 0 or 1 to the code.
function buildHuffmanCodes(freqs) {
  var nodes = [];
  freqs.forEach(function (freq, ch) {
    nodes.push({ ch: ch, freq: freq, left: null, right: null });
  });

  if (nodes.length === 1) {
    var single = {};
    single[nodes[0].ch] = "0";
    return single;
  }

  while (nodes.length > 1) {
    nodes.sort(function (a, b) { return a.freq - b.freq; });
    var left = nodes.shift();
    var right = nodes.shift();
    nodes.push({ ch: null, freq: left.freq + right.freq, left: left, right: right });
  }

  var codes = {};
  (function walk(node, prefix) {
    if (node.ch !== null) {
      codes[node.ch] = prefix;
    } else {
      walk(node.left, prefix + "0");
      walk(node.right, prefix + "1");
    }
  })(nodes[0], "");

  return codes;
}

function symbolName(ch) {
  return ch === " " ? "\u2423 space" : ch;
}

function updateHuffman(text) {
  var freqs = new Map();
  for (var i = 0; i < text.length; i++) {
    var ch = text[i];
    freqs.set(ch, (freqs.get(ch) || 0) + 1);
  }

  var codes = buildHuffmanCodes(freqs);

  var totalBits = 0;
  freqs.forEach(function (freq, ch) {
    totalBits += freq * codes[ch].length;
  });
  var naiveBits = text.length * 8; // storing every character in 8 bits

  huffTextEl.textContent = showSpaces(text);
  huffSummary.textContent =
    "Plain: " + naiveBits + " bits (" + (naiveBits / 8).toFixed(1) + " bytes). " +
    "Huffman: " + totalBits + " bits (" + (totalBits / 8).toFixed(1) + " bytes).";

  // Same size comparison as the RLE widget: bars + "% smaller" message.
  var maxBits = Math.max(naiveBits, totalBits, 1);
  huffBarOriginal.style.width = (naiveBits / maxBits * 100) + "%";
  huffBarEncoded.style.width = (totalBits / maxBits * 100) + "%";

  if (naiveBits === 0) {
    huffMessage.textContent = "Pick an example above.";
  } else if (totalBits < naiveBits) {
    var savedPct = Math.round((1 - totalBits / naiveBits) * 100);
    huffMessage.textContent = "Huffman size is about " + savedPct + "% smaller.";
  } else {
    huffMessage.textContent = "No saving here: every code is the same length.";
  }

  // One row per character, most frequent first.
  huffList.textContent = "";
  var rows = Array.from(freqs.entries()).sort(function (a, b) {
    return b[1] - a[1] || (a[0] < b[0] ? -1 : 1);
  });
  var maxFreq = rows.length ? rows[0][1] : 1;

  rows.forEach(function (entry) {
    var ch = entry[0];
    var freq = entry[1];

    var li = document.createElement("li");

    var name = document.createElement("span");
    name.textContent = '"' + symbolName(ch) + '" \u00D7 ' + freq;
    li.appendChild(name);

    var barBox = document.createElement("span");
    barBox.className = "freq-bar";
    var barFill = document.createElement("div");
    barFill.style.width = (freq / maxFreq * 100) + "%";
    barBox.appendChild(barFill);
    li.appendChild(barBox);

    var code = document.createElement("span");
    code.textContent = codes[ch] + " (" + codes[ch].length + " bits)";
    li.appendChild(code);

    huffList.appendChild(li);
  });
}

document.querySelectorAll("[data-huff-preset]").forEach(function (button) {
  button.addEventListener("click", function () {
    updateHuffman(button.getAttribute("data-huff-preset"));
  });
});

updateHuffman("THE CAT SAT ON THE MAT");

/*
============================================================
Widget 3: real JPEG encoding with a quality slider.
The picture is drawn on a canvas, then the browser encodes
it as a JPEG blob; we measure and display the actual size.
============================================================
*/

var jpegCanvas = document.getElementById("jpeg-source");
var jpegPreview = document.getElementById("jpeg-preview");
var jpegSlider = document.getElementById("jpeg-quality");
var jpegQualityOut = document.getElementById("jpeg-quality-out");
var jpegSizes = document.getElementById("jpeg-sizes");
var jpegBarPng = document.getElementById("jpeg-bar-png");
var jpegBarJpg = document.getElementById("jpeg-bar-jpg");

function drawScene(ctx, width, height) {
  // Sky gradient: at very low JPEG quality this shows banding artefacts.
  var sky = ctx.createLinearGradient(0, 0, 0, height * 0.7);
  sky.addColorStop(0, "#5da9e9");
  sky.addColorStop(1, "#cfe8f7");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, height * 0.7);

  // Sun
  ctx.fillStyle = "#ffd94d";
  ctx.beginPath();
  ctx.arc(width * 0.82, height * 0.18, 34, 0, Math.PI * 2);
  ctx.fill();

  // Clouds
  ctx.fillStyle = "#ffffff";
  [[0.18, 0.16], [0.42, 0.24], [0.65, 0.12]].forEach(function (pos) {
    var x = pos[0] * width, y = pos[1] * height;
    ctx.beginPath();
    ctx.ellipse(x, y, 55, 18, 0, 0, Math.PI * 2);
    ctx.ellipse(x + 35, y + 4, 40, 14, 0, 0, Math.PI * 2);
    ctx.ellipse(x - 38, y + 5, 36, 12, 0, 0, Math.PI * 2);
    ctx.fill();
  });

  // Mountains
  ctx.fillStyle = "#7d8aa0";
  ctx.beginPath();
  ctx.moveTo(0, height * 0.7);
  ctx.lineTo(width * 0.22, height * 0.34);
  ctx.lineTo(width * 0.45, height * 0.7);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(width * 0.35, height * 0.7);
  ctx.lineTo(width * 0.62, height * 0.28);
  ctx.lineTo(width * 0.88, height * 0.7);
  ctx.closePath();
  ctx.fill();
  // Snow caps
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.moveTo(width * 0.585, height * 0.35);
  ctx.lineTo(width * 0.62, height * 0.28);
  ctx.lineTo(width * 0.655, height * 0.35);
  ctx.lineTo(width * 0.635, height * 0.33);
  ctx.lineTo(width * 0.62, height * 0.36);
  ctx.lineTo(width * 0.605, height * 0.33);
  ctx.closePath();
  ctx.fill();

  // Ground
  ctx.fillStyle = "#6db35a";
  ctx.fillRect(0, height * 0.7, width, height * 0.3);

  // House
  ctx.fillStyle = "#b8573f";
  ctx.fillRect(width * 0.12, height * 0.62, width * 0.16, height * 0.14);
  ctx.fillStyle = "#7a3b2a";
  ctx.beginPath();
  ctx.moveTo(width * 0.10, height * 0.62);
  ctx.lineTo(width * 0.20, height * 0.52);
  ctx.lineTo(width * 0.30, height * 0.62);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#f7e8b0";
  ctx.fillRect(width * 0.17, height * 0.66, width * 0.045, height * 0.08);

  // Fine detail (small flowers / dots): this is what low quality JPEG destroys first.
  var colours = ["#e74c3c", "#f1c40f", "#ffffff", "#9b59b6"];
  for (var i = 0; i < 900; i++) {
    var x = (i * 37) % width;
    var y = height * 0.72 + ((i * 53) % (height * 0.26));
    ctx.fillStyle = colours[i % colours.length];
    ctx.fillRect(x, y, 3, 3);
  }

  // Tree
  ctx.fillStyle = "#6b4a2b";
  ctx.fillRect(width * 0.52, height * 0.62, 8, height * 0.14);
  ctx.fillStyle = "#3e7d32";
  ctx.beginPath();
  ctx.arc(width * 0.52 + 4, height * 0.55, 30, 0, Math.PI * 2);
  ctx.fill();
}

drawScene(jpegCanvas.getContext("2d"), jpegCanvas.width, jpegCanvas.height);

// The PNG size shown is fixed at 10 MB. The canvas picture is much
// smaller in reality, so JPEG sizes are scaled by the same factor:
// displayed JPEG = real JPEG size / real PNG size x 10 MB.
var PNG_REFERENCE_BYTES = 10 * 1024 * 1024;
var measuredPngSize = null;   // real canvas PNG size, used as the scale factor
var measuredJpegSize = null;  // real canvas JPEG size, updated on slider change
var jpegObjectUrl = null;

function formatMb(bytes) {
  return (bytes / (1024 * 1024)).toFixed(2) + " MB";
}

function showJpegSizes() {
  if (measuredJpegSize === null) return;
  var quality = Number(jpegSlider.value);

  if (measuredPngSize !== null) {
    var pngSize = PNG_REFERENCE_BYTES;
    var jpegSize = measuredJpegSize * PNG_REFERENCE_BYTES / measuredPngSize;
    var percent = Math.max(1, Math.round(jpegSize / pngSize * 100));
    jpegSizes.textContent =
      "Lossless PNG: " + formatMb(pngSize) + " \u00B7 JPEG at quality " + quality +
      ": " + formatMb(jpegSize) + " (" + percent + "% of the PNG size).";
    jpegBarPng.style.width = "100%";
    // Blue normally; red and full-width once JPEG is bigger than the PNG.
    var overflowsPng = jpegSize > pngSize;
    jpegBarJpg.classList.toggle("is-too-big", overflowsPng);
    jpegBarJpg.style.width = Math.min(100, jpegSize / pngSize * 100) + "%";
  } else {
    jpegSizes.textContent = "Measuring the 10 MB PNG reference\u2026";
    jpegBarJpg.classList.remove("is-too-big");
    jpegBarJpg.style.width = "100%";
  }
}

function updateJpeg() {
  var quality = Number(jpegSlider.value) / 100;
  jpegQualityOut.textContent = jpegSlider.value;

  jpegCanvas.toBlob(function (blob) {
    if (!blob) return;
    measuredJpegSize = blob.size;
    if (jpegObjectUrl) URL.revokeObjectURL(jpegObjectUrl);
    jpegObjectUrl = URL.createObjectURL(blob);
    jpegPreview.src = jpegObjectUrl;
    showJpegSizes();
  }, "image/jpeg", quality);
}

jpegSlider.addEventListener("input", updateJpeg);

// Measure the real canvas PNG size once; it becomes the scale
// factor that maps JPEG sizes onto the fixed 10 MB PNG reference.
jpegCanvas.toBlob(function (blob) {
  if (!blob) return;
  measuredPngSize = blob.size;
  showJpegSizes();
}, "image/png");

updateJpeg();

/* ============================================================
   Widget 4: audio compression.
   A short melody is played through a low-pass filter. Lower
   bitrate = lower filter cutoff (duller sound) and smaller file.
   Sizes are the standard formula: bitrate x duration / 8.
   ============================================================ */

var audioButton = document.getElementById("audio-button");
var audioSlider = document.getElementById("audio-bitrate");
var audioBitrateOut = document.getElementById("audio-bitrate-out");
var audioSizes = document.getElementById("audio-sizes");
var audioBarMp3 = document.getElementById("audio-bar-mp3");

var SONGS_SECONDS = 180;                              // 3-minute song
var WAV_BYTES = 44100 * 2 * 2 * SONGS_SECONDS;        // CD quality: 44.1 kHz, 16-bit, stereo

var audioCtx = null;
var audioFilter = null;
var audioMaster = null;
var audioNodes = [];
var audioStopTimer = null;
var audioPlaying = false;
var audioPlayToken = 0;   // bumped on stop, so a pending loop pass does not restart

// Melody as [frequency, beats] pairs (0 = rest). Two 16-beat phrases
// with held notes produce the rhythm variation; 32 beats per loop.
var BEAT_SECONDS = 0.3;
var MELODY = [
  // Phrase 1: rising arpeggio, then a held low C
  [262, 1], [330, 1], [392, 1], [523, 1],
  [494, 1], [392, 1], [440, 1], [392, 1],
  [330, 1], [349, 1], [440, 1], [392, 1],
  [330, 1], [294, 1], [262, 2],
  // Phrase 2: higher answer phrase, ends with a rest before the loop repeats
  [659, 1], [587, 1], [523, 1], [440, 1],
  [392, 1], [440, 1], [494, 1], [587, 1],
  [523, 1], [494, 1], [440, 2],
  [392, 1], [330, 1], [262, 1], [0, 1]
];
// Bass root per bar (32 beats = 8 bars of 4 beats): C, C, F, G, C, A, F, G
var BASS_ROOTS = [131, 131, 175, 196, 131, 110, 175, 196];

function bitrateToCutoff(kbps) {
  // 16 kbps sounds very muffled (~1 kHz); 320 kbps keeps almost everything (~16 kHz).
  return 1000 + (kbps - 16) / (320 - 16) * 15000;
}

function formatSongMb(bytes) {
  return (bytes / 1000000).toFixed(1) + " MB";
}

function updateAudioSizes() {
  var kbps = Number(audioSlider.value);
  audioBitrateOut.textContent = audioSlider.value;

  var mp3Bytes = kbps * 1000 * SONGS_SECONDS / 8;
  audioSizes.textContent =
    "3-minute song: WAV " + formatSongMb(WAV_BYTES) + " \u00B7 MP3 at " + kbps +
    " kbps " + formatSongMb(mp3Bytes) + ".";
  audioBarMp3.style.width = (mp3Bytes / WAV_BYTES * 100) + "%";

  if (audioFilter && audioCtx) {
    audioFilter.frequency.setTargetAtTime(bitrateToCutoff(kbps), audioCtx.currentTime, 0.05);
  }
}

function stopAudio() {
  audioPlayToken++;   // cancel any pending loop pass
  if (audioStopTimer) {
    clearTimeout(audioStopTimer);
    audioStopTimer = null;
  }
  audioNodes.forEach(function (node) {
    try { node.stop(); } catch (e) { /* already stopped */ }
    node.disconnect();
  });
  audioNodes = [];
  audioPlaying = false;
  audioButton.textContent = "Play melody";
}

// One oscillator note with a short fade in/out envelope.
function scheduleNote(freq, type, startAt, durationSec, peak) {
  var osc = audioCtx.createOscillator();
  osc.type = type;
  osc.frequency.value = freq;

  var gain = audioCtx.createGain();
  gain.gain.setValueAtTime(0.0001, startAt);
  gain.gain.exponentialRampToValueAtTime(peak, startAt + 0.03);
  gain.gain.exponentialRampToValueAtTime(0.0001, startAt + Math.max(0.05, durationSec - 0.05));

  osc.connect(gain);
  gain.connect(audioMaster);
  osc.start(startAt);
  osc.stop(startAt + durationSec + 0.02);
  audioNodes.push(osc);
}

// Schedule one full pass of the melody + bass, then schedule the next
// pass when it finishes, so playback loops until Stop is pressed.
function schedulePass(token) {
  if (!audioPlaying || token !== audioPlayToken) return;

  var startAt = audioCtx.currentTime + 0.06;
  var beat = 0;

  MELODY.forEach(function (pair) {
    var freq = pair[0];
    var beats = pair[1];
    if (freq > 0) {
      scheduleNote(freq, "triangle", startAt + beat * BEAT_SECONDS, beats * BEAT_SECONDS, 0.9);
    }
    beat += beats;
  });

  // Bass line: root note on beats 1 and 3 of every bar (beat 2 = fifth above root).
  for (var b = 0; b < beat; b++) {
    if (b % 4 === 0 || b % 4 === 2) {
      var rootFreq = BASS_ROOTS[Math.floor(b / 4) % BASS_ROOTS.length];
      var freq2 = b % 4 === 2 ? rootFreq * 1.5 : rootFreq;
      scheduleNote(freq2, "sine", startAt + b * BEAT_SECONDS, BEAT_SECONDS * 1.8, 0.4);
    }
  }

  var passSeconds = beat * BEAT_SECONDS + 0.1;
  audioStopTimer = setTimeout(function () {
    schedulePass(token);
  }, passSeconds * 1000);
}

function playAudio() {
  if (!audioCtx) {
    var AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) {
      audioSizes.textContent = "Web Audio is not available in this browser.";
      return;
    }
    audioCtx = new AudioContextClass();
  }
  audioCtx.resume();

  if (!audioFilter) {
    audioFilter = audioCtx.createBiquadFilter();
    audioFilter.type = "lowpass";
    audioFilter.connect(audioCtx.destination);
  }
  audioFilter.frequency.value = bitrateToCutoff(Number(audioSlider.value));

  audioMaster = audioCtx.createGain();
  audioMaster.gain.value = 0.15;
  audioMaster.connect(audioFilter);
  audioNodes.push(audioMaster);

  audioPlaying = true;
  audioPlayToken++;
  audioButton.textContent = "Stop";
  schedulePass(audioPlayToken);
}

audioButton.addEventListener("click", function () {
  if (audioPlaying) {
    stopAudio();
  } else {
    playAudio();
  }
});

audioSlider.addEventListener("input", updateAudioSizes);
updateAudioSizes();

/*
============================================================
Small interactive window: LZ step-through.
============================================================
*/

// Dictionary (LZ) step-through: find repeat, then replace it.
var lzButton = document.getElementById("lz-button");
var lzText = document.getElementById("lz-text");
var lzRepeat = document.getElementById("lz-repeat");
var lzEncoded = document.getElementById("lz-encoded");
var lzMessage = document.getElementById("lz-message");
var lzStep = 0;

lzButton.addEventListener("click", function () {
  if (lzStep === 0) {
    lzRepeat.classList.add("is-highlighted");
    lzMessage.textContent = '"THE CAT" already appeared. Store it again? Wasteful!';
    lzButton.textContent = "2. Replace it with a reference";
    lzStep = 1;
  } else if (lzStep === 1) {
    lzText.hidden = true;
    lzEncoded.hidden = false;
    lzMessage.textContent = "Same text, stored shorter: one reference replaces the repeat.";
    lzButton.textContent = "Start over";
    lzStep = 2;
  } else {
    lzText.hidden = false;
    lzEncoded.hidden = true;
    lzRepeat.classList.remove("is-highlighted");
    lzMessage.textContent = "Step through it.";
    lzButton.textContent = "1. Find the repeat";
    lzStep = 0;
  }
});

