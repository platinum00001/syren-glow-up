import asyncio, sys
from playwright.async_api import async_playwright
BASE = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:8765/"
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
        errs = []
        pg = await b.new_page(viewport={"width":1200,"height":630})
        pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto(BASE + "tools/og.html"); await pg.wait_for_timeout(600)
        await pg.screenshot(path="og-image.png")
        pg = await b.new_page(viewport={"width":1366,"height":900})
        pg.on("pageerror", lambda e: errs.append(str(e)))
        pg.on("console", lambda m: m.type == "error" and errs.append(m.text))
        await pg.goto(BASE); await pg.wait_for_timeout(1200)
        await pg.screenshot(path="screenshot.png", full_page=True)
        print("chips:", await pg.locator(".chip").count())
        await pg.goto(BASE + "archetypes.html"); await pg.wait_for_timeout(800)
        print("patterns:", await pg.locator("article.pattern").count())
        await pg.click("button[data-id=leadership]"); print("leadership:", await pg.locator("article.pattern").count())
        await pg.fill("#search", "velvet"); print("velvet:", await pg.locator("article.pattern").count())
        await pg.goto(BASE + "gallery.html"); await pg.wait_for_timeout(800)
        print("tiles:", await pg.locator(".tile").count())
        m = await b.new_page(viewport={"width":390,"height":844}, device_scale_factor=2)
        m.on("pageerror", lambda e: errs.append(str(e)))
        await m.goto(BASE + "quiz.html"); await m.wait_for_timeout(800)
        for i, q in enumerate(["q1","q2","q3","q4","q5","q6","q7","q8","q9","q10","q11"]):
            await m.click(f"input[name={q}][value='{[5,5,1,4,2,3,2,4,2,2,4][i]}']", force=True)
        await m.click("input[name=s1][value=leadership]", force=True); await m.click("input[name=s2][value=leadership]", force=True)
        await m.click("button[type=submit]"); await m.wait_for_timeout(600)
        print("result:", (await m.locator("#result h2").inner_text()))
        print("stored:", await m.evaluate("localStorage.getItem('syrenGlowUp.lastResult')!==null"))
        await m.screenshot(path="tools/quiz-mobile.png")
        await m.goto(BASE + "index.html"); await m.wait_for_timeout(800)
        await m.screenshot(path="tools/home-mobile.png", full_page=True)
        print("hscroll:", await m.evaluate("document.documentElement.scrollWidth > innerWidth"))
        print("errors:", errs)
        await b.close()
asyncio.run(main())
