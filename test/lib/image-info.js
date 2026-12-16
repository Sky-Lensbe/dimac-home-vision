/** Leest formaat, afmetingen en alfakanaal uit de bestandskop, zonder externe bibliotheek. */
export function imageInfo(bytes) {
  const b = Buffer.from(bytes);
  if (b.length > 24 && b.readUInt32BE(0) === 0x89504e47) return png(b);
  if (b[0] === 0xff && b[1] === 0xd8) return jpeg(b);
  if (b.toString("latin1", 0, 4) === "RIFF" && b.toString("latin1", 8, 12) === "WEBP") return webp(b);
  if (b.toString("latin1", 4, 8) === "ftyp" && /avif|avis/.test(b.toString("latin1", 8, 32))) return avif(b);
  throw new Error("Onbekend afbeeldingsformaat");
}

function png(b) {
  const colorType = b[25];
  let alpha = colorType === 4 || colorType === 6;
  for (let offset = 8; offset + 8 <= b.length;) {
    const length = b.readUInt32BE(offset), type = b.toString("latin1", offset + 4, offset + 8);
    if (type === "tRNS") alpha = true;
    if (type === "IDAT" || type === "IEND") break;
    offset += 12 + length;
  }
  return { format: "png", width: b.readUInt32BE(16), height: b.readUInt32BE(20), alpha };
}

function jpeg(b) {
  for (let offset = 2; offset + 9 < b.length;) {
    if (b[offset] !== 0xff) { offset += 1; continue; }
    const marker = b[offset + 1];
    if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
      return { format: "jpeg", width: b.readUInt16BE(offset + 7), height: b.readUInt16BE(offset + 5), alpha: false };
    }
    if (marker === 0xd8 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) { offset += 2; continue; }
    offset += 2 + b.readUInt16BE(offset + 2);
  }
  throw new Error("JPEG zonder afmetingen");
}

function webp(b) {
  const chunk = b.toString("latin1", 12, 16);
  if (chunk === "VP8X") {
    return { format: "webp", width: 1 + b.readUIntLE(24, 3), height: 1 + b.readUIntLE(27, 3), alpha: Boolean(b[20] & 0x10) };
  }
  if (chunk === "VP8 ") {
    return { format: "webp", width: b.readUInt16LE(26) & 0x3fff, height: b.readUInt16LE(28) & 0x3fff, alpha: false };
  }
  if (chunk === "VP8L") {
    const bits = b.readUInt32LE(21);
    return { format: "webp", width: 1 + (bits & 0x3fff), height: 1 + ((bits >>> 14) & 0x3fff), alpha: Boolean((bits >>> 28) & 1) };
  }
  throw new Error("WebP zonder afmetingen");
}

function avif(b) {
  const at = b.indexOf("ispe", 0, "latin1");
  if (at < 0) throw new Error("AVIF zonder afmetingen");
  // Een alfakanaal staat als hulpbeeld met dit URN in het bestand.
  const alpha = b.includes("urn:mpeg:mpegB:cicp:systems:auxiliary:alpha", 0, "latin1");
  return { format: "avif", width: b.readUInt32BE(at + 8), height: b.readUInt32BE(at + 12), alpha };
}
