import { writeFile, mkdir } from "node:fs/promises";
import path from "node:path";

/**
 * Development only: saves a frame of the live scene as a pre-rendered still for the
 * low tier and reduced-motion hero (CLAUDE.md 6.9). Disabled in production builds.
 */
export async function POST(req: Request) {
  if (process.env.NODE_ENV !== "development") {
    return new Response("Not found", { status: 404 });
  }
  const { name, dataUrl } = (await req.json()) as { name: string; dataUrl: string };
  if (!/^[a-z0-9-]+$/.test(name) || !dataUrl.startsWith("data:image/webp;base64,")) {
    return new Response("Bad request", { status: 400 });
  }
  const dir = path.join(process.cwd(), "public", "stills");
  await mkdir(dir, { recursive: true });
  const file = path.join(dir, `${name}.webp`);
  await writeFile(file, Buffer.from(dataUrl.split(",")[1], "base64"));
  return Response.json({ saved: `/stills/${name}.webp` });
}
