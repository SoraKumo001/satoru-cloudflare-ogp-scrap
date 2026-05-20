/** @jsx h */
// eslint-disable-next-line @typescript-eslint/no-unused-vars
import { h, toHtml } from "satoru-render/preact";
import { render, RenderOptions } from "satoru-render";
import { createCSS } from "satoru-render/tailwind";

interface Env {
  ASSETS: Fetcher;
}

let cachedFont: Uint8Array | null = null;

const fetch = async (
  request: Request,
  env: Env,
  ctx: ExecutionContext,
): Promise<Response> => {
  const url = new URL(request.url);
  if (url.pathname !== "/") {
    return new Response(null, { status: 404 });
  }
  const subtitle = url.searchParams.get("subtitle") ?? "subtitle";
  const title = url.searchParams.get("title") ?? "Title";
  const image =
    url.searchParams.get("image") ??
    "https://raw.githubusercontent.com/SoraKumo001/cloudflare-ogp/refs/heads/master/sample/image.jpg";
  const cache = await caches.open("satoru-cloudflare-ogp");
  const cacheKey = new Request(url.toString());
  const isDev =
    url.hostname === "localhost" ||
    url.hostname === "127.0.0.1" ||
    url.searchParams.has("nocache");
  const cachedResponse = isDev ? null : await cache.match(cacheKey);
  if (cachedResponse) {
    return cachedResponse;
  }

  if (!cachedFont) {
    try {
      const fontUrl = new URL("/font/kaibunsyo/Kaibunsyo.ttf", request.url);
      const fontResponse = await env.ASSETS.fetch(fontUrl.toString());
      if (!fontResponse.ok) {
        throw new Error(`Failed to fetch font: ${fontResponse.status} ${fontResponse.statusText}`);
      }
      cachedFont = new Uint8Array(await fontResponse.arrayBuffer());
    } catch (e) {
      console.error("Font loading error:", e);
    }
  }

  // Define OGP layout using JSX
  // We include @font-face in a style tag inside the HTML
  const html = toHtml(
    <html className="m-0 p-0">
      <head>
        <link
          href="https://fonts.googleapis.com/css2?family=Noto+Sans+JP:wght@100..900&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="m-0 p-0 font-sans">
        <style>
          {`
          body {
            font-family: 'Kaibunsyo', 'Noto Sans JP', 'emoji';
          }
          `}
        </style>
        <div className="relative flex h-157.5 w-300 overflow-hidden bg-[#121212]">
          {/* Background splatters / dark glow */}
          <div className="absolute -left-20 -top-20 flex size-140 rounded-full bg-red-950/10 blur-[120px]" />
          <div className="absolute -bottom-20 right-10 flex size-160 rounded-full bg-zinc-900/40 blur-[80px]" />

          {/* Main Content Area */}
          <div className="z-10 flex size-full flex-row items-center justify-between p-15">
            {/* Left Content Card (Dark Board) */}
            <div className="relative flex w-[62%] flex-col rounded-lg border border-zinc-800 bg-[#1c1c1e] p-12 shadow-2xl">
              <div className="mb-8 flex items-center">
                <div className="mr-5 h-2.5 w-28 bg-red-700/80 shadow-[0_0_10px_rgba(185,28,28,0.4)]" />
                <div className="flex text-lg font-bold uppercase tracking-[0.2em] text-zinc-400">
                  CLASSIFIED FILE
                </div>
              </div>

              {/* Title with slight rotation for ransom note look */}
              <div className="mb-8 flex wrap-break-word text-[76px] font-black leading-[1.1] text-white -rotate-1">
                {title}
              </div>

              {/* Subtitle with slight rotation and red underline */}
              <div className="flex -rotate-2 text-[28px] font-medium leading-relaxed text-zinc-300 decoration-red-700/50 underline underline-offset-8">
                {subtitle}
              </div>

              {/* Bottom Tags */}
              <div className="mt-12 flex items-center gap-4">
                <div className="flex border border-zinc-700 bg-zinc-800 px-5 py-2 text-xs font-bold uppercase tracking-widest text-zinc-300 rotate-1">
                  CLOUDFLARE
                </div>
                <div className="flex border border-zinc-700 bg-zinc-800 px-5 py-2 text-xs font-bold uppercase tracking-widest text-zinc-300 -rotate-1">
                  OGP GENERATOR
                </div>
              </div>
            </div>

            {/* Right Image Container (Polaroid style) */}
            <div className="relative flex w-[33%] items-center justify-center">
              {/* Polaroid Card */}
              <div className="relative flex flex-col bg-[#e4dfd5] p-5 pb-14 shadow-2xl rotate-6 border border-[#d3cbbe]">
                {/* Cellotape style tape */}
                <div className="absolute -top-7 left-1/2 -translate-x-1/2 z-20 w-24 h-7 bg-white/20 rotate-[-4deg] border border-white/20" />

                {/* Photo frame */}
                <div className="flex size-80 overflow-hidden border border-zinc-400 bg-zinc-900">
                  <img
                    className="size-full object-cover"
                    src={image}
                    alt=""
                  />
                </div>
              </div>

              {/* Pushpin / Pin indicator */}
              <div className="absolute -top-4 -right-2 z-30 size-6 rounded-full bg-red-600/90 shadow-[2px_4px_6px_rgba(0,0,0,0.4)]" />
            </div>
          </div>

          {/* Bottom Credit (Black tape style) */}
          <div className="absolute bottom-10 left-21.25 z-20 flex items-center rotate-[-1.5deg]">
            <div className="flex border border-zinc-800 bg-[#161618] px-6 py-2.5 text-base font-bold text-zinc-400 shadow-md">
              <span className="mr-1.5 flex text-red-600">★</span>
              SATORU-OGP-PROJECT
            </div>
          </div>
        </div>
      </body>
    </html>,
  );

  // Render to PNG with automatic font resolution
  const renderOptions: RenderOptions = {
    value: html,
    css: await createCSS(html),
    width: 1200,
    height: 630,
    format: "png",
  };

  if (cachedFont) {
    renderOptions.fonts = [
      {
        name: "Kaibunsyo",
        data: cachedFont,
      },
    ];
  }

  const png = await render(renderOptions);
  const response = new Response(png as BodyInit, {
    headers: {
      "Content-Type": "image/png",
      "Cache-Control": isDev
        ? "no-cache, no-store, must-revalidate"
        : "public, max-age=31536000, immutable",
      date: new Date().toUTCString(),
    },
    cf: isDev
      ? { cacheEverything: false, cacheTtl: 0 }
      : {
          cacheEverything: true,
          cacheTtl: 31536000,
        },
  });
  if (!isDev) {
    ctx.waitUntil(cache.put(cacheKey, response.clone()));
  }
  return response;
};

export default {
  fetch,
};
