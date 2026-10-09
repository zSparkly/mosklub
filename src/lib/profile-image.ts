/** Convert locally to a bounded raster, preserving the profile aspect ratio. */
export async function prepareProfileImage(file: File, kind: "avatar" | "banner"): Promise<string> {
  if (file.size > 25 * 1024 * 1024) throw new Error("large");
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    if (!image.naturalWidth || !image.naturalHeight || image.naturalWidth * image.naturalHeight > 40_000_000) throw new Error("dimensions");
    const canvas = document.createElement("canvas");
    canvas.width = kind === "avatar" ? 400 : 1400;
    canvas.height = 400;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("decode");
    const scale = Math.max(canvas.width / image.naturalWidth, canvas.height / image.naturalHeight);
    const width = image.naturalWidth * scale, height = image.naturalHeight * scale;
    context.drawImage(image, (canvas.width-width)/2, (canvas.height-height)/2, width, height);
    const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob(value => value ? resolve(value) : reject(new Error("decode")), "image/webp", 0.85));
    if (blob.size > 2 * 1024 * 1024) throw new Error("large");
    return await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(new Error("decode"));
      reader.readAsDataURL(blob);
    });
  } finally { URL.revokeObjectURL(url); }
}
