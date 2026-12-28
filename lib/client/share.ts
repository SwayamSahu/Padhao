type Card = { title?: string; stars: number; total: number; message: string };

function wrap(context: CanvasRenderingContext2D, text: string, width: number): string[] {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(/\s+/)) {
    const longer = line ? `${line} ${word}` : word;
    if (line && context.measureText(longer).width > width) { lines.push(line); line = word; }
    else line = longer;
  }
  return line ? [...lines, line] : lines;
}

function star(context: CanvasRenderingContext2D, x: number, y: number, r: number, on: boolean) {
  context.beginPath();
  for (let i = 0; i < 10; i++) {
    const angle = -Math.PI / 2 + (i * Math.PI) / 5;
    const radius = i % 2 ? r * 0.45 : r;
    context.lineTo(x + radius * Math.cos(angle), y + radius * Math.sin(angle));
  }
  context.closePath();
  context.lineWidth = 8;
  context.lineJoin = "round";
  context.strokeStyle = on ? "#e9a800" : "#a9b7d6";
  context.fillStyle = on ? "#ffd233" : "#fff";
  context.fill();
  context.stroke();
}

/** A square picture of tonight's result. It holds no name, photo, voice or answer. */
function draw({ title, stars, total, message }: Card): Promise<Blob | null> {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1080;
  const context = canvas.getContext("2d")!;
  const font = getComputedStyle(document.querySelector("main") ?? document.body).fontFamily;
  context.fillStyle = "#fff";
  context.fillRect(0, 0, 1080, 1080);
  context.fillStyle = "#d9e5f6";
  for (let y = 90; y < 1080; y += 90) context.fillRect(0, y, 1080, 3);
  context.fillStyle = "#ef9a9a";
  context.fillRect(84, 0, 5, 1080);

  context.textAlign = "center";
  const centre = 580;
  context.fillStyle = "#1d3f94";
  context.font = `800 130px ${font}`;
  context.fillText("Padhao", centre, 190);
  const size = Math.min(100, 380 / total);
  for (let i = 0; i < total; i++) star(context, centre + (i - (total - 1) / 2) * size * 2.3, 370, size, i < stars);

  context.fillStyle = "#16275c";
  context.font = `800 68px ${font}`;
  let y = 590;
  for (const line of wrap(context, message, 860).slice(0, 4)) { context.fillText(line, centre, y); y += 90; }
  if (title) {
    context.fillStyle = "#51608c";
    context.font = `600 46px ${font}`;
    for (const line of wrap(context, title, 860).slice(0, 2)) { context.fillText(line, centre, y + 15); y += 62; }
  }
  return new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
}

/** Opens the phone's own share menu, or saves the picture where there is none. */
export async function shareResult(card: Card): Promise<void> {
  const blob = await draw(card);
  if (!blob) return;
  const file = new File([blob], "padhao.png", { type: "image/png" });
  if (navigator.canShare?.({ files: [file] })) {
    // Closing the menu without sharing also rejects, and that is fine.
    await navigator.share({ files: [file] }).catch(() => {});
    return;
  }
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = file.name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
}
