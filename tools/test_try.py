import asyncio, sys
from playwright.async_api import async_playwright
BASE = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:8765/"
async def run(b, vp, shot, scale=1):
    ctx = await b.new_context(viewport=vp, device_scale_factor=scale, permissions=["clipboard-read","clipboard-write"])
    pg = await ctx.new_page(); errs = []; reqs = []
    pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.on("console", lambda m: m.type == "error" and errs.append(m.text))
    pg.on("request", lambda r: r.method != "GET" and reqs.append(r.method + " " + r.url))
    await pg.goto(BASE + "try.html"); await pg.wait_for_timeout(800)
    # keyboard: focus drop zone, Enter opens file chooser
    await pg.focus("#drop")
    async with pg.expect_file_chooser(timeout=3000) as fc:
        await pg.keyboard.press("Enter")
    await (await fc.value).set_files("tools/sample-sunset.jpg")
    await pg.wait_for_timeout(600)
    print(vp["width"], "scanning:", await pg.evaluate("document.getElementById('stage').classList.contains('scanning')"), "|", await pg.inner_text("#status"))
    await pg.wait_for_timeout(2200)
    names = await pg.locator(".match h3").all_inner_texts(); pcts = await pg.locator(".pct b").all_inner_texts()
    print("matches:", list(zip(names, pcts)))
    print("cues:", (await pg.inner_text(".cue-list")).replace("\n", " "))
    await pg.click(".vibe[data-id=mystical]"); await pg.click(".vibe[data-id=soft]"); await pg.wait_for_timeout(200)
    print("after mystical+soft:", list(zip(await pg.locator(".match h3").all_inner_texts(), await pg.locator(".pct b").all_inner_texts())))
    await pg.click(".pick[data-i='1']")
    await pg.click("#copy"); await pg.wait_for_timeout(200)
    clip = await pg.evaluate("navigator.clipboard.readText()")
    print("prompt:", clip[:160], "...")
    print("hscroll:", await pg.evaluate("document.documentElement.scrollWidth > innerWidth"))
    await pg.evaluate("window.scrollTo(0,0)")
    await pg.screenshot(path=shot, full_page=True)
    print("errors:", errs, "| non-GET requests:", reqs)
    await ctx.close()
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
        await run(b, {"width":1366,"height":900}, "screenshot-try.png")
        await b.close()  # fresh browser per viewport (clipboard read can leave the next page unfocused)
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
        await run(b, {"width":390,"height":844}, "screenshot-try-mobile.png", 2)
        pg = await b.new_page(viewport={"width":1366,"height":900}); errs=[]
        pg.on("pageerror", lambda e: errs.append(str(e)))
        for f in ["", "archetypes.html", "quiz.html", "gallery.html"]:
            await pg.goto(BASE + f); await pg.wait_for_timeout(600)
            print(f or "index", "nav has U&G:", await pg.locator("nav a[href='try.html']").count())
        await pg.goto(BASE); await pg.wait_for_timeout(800); await pg.screenshot(path="screenshot.png", full_page=True)
        print("other-page errors:", errs)
        await b.close()
asyncio.run(main())
