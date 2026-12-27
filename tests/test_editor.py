"""Regression tests for the scheme editor and its session card."""
import unittest

from test_backups import BrowserCase


class SchemeEditor(BrowserCase):
    def open_session(self):
        p = self.page
        p.click('[data-n=docs]')
        p.locator('#dg a[href^="#doc/"]').first.click()
        p.locator(".fdr").first.wait_for()
        return p

    def test_rotate_from_card_and_editor(self):
        p = self.open_session()
        field = p.locator(".fdr").first
        initial = field.locator("svg").get_attribute("viewBox")
        p.locator('[data-a=cflip]').first.click()
        self.assertEqual(field.locator("svg").get_attribute("viewBox"), "0 0 1050 680")
        field.click()
        goals = p.evaluate('E.dr.shapes.filter(s=>s.k==="goalL")')
        self.assertEqual([(g["y"], g["r"]) for g in goals], [(340, 270), (340, 90)])
        self.assertAlmostEqual(goals[0]["x"] + goals[0]["s"] * 27 / 2, 28)
        self.assertAlmostEqual(goals[1]["x"] - goals[1]["s"] * 27 / 2, 1022)
        self.assertTrue(p.evaluate("""E.dr.shapes.every(s=>{
            const c=ctr0(s); return c.x>=0 && c.x<=1050 && c.y>=0 && c.y<=680;
        })"""))
        p.click("#flipBtn")
        self.assertEqual(p.evaluate("DIM(E.dr)"), [680, 1050])
        p.click("#undoBtn")
        self.assertEqual(p.evaluate("DIM(E.dr)"), [1050, 680])
        p.click("#redoBtn")
        p.click("#okBtn")
        self.assertEqual(field.locator("svg").get_attribute("viewBox"), initial)

    def test_old_card_with_only_background_rotated(self):
        shapes = self.page.evaluate("""() => norm({or:'h',pitch:true,dg:1,shapes:[
            I('goalL',340,16,{s:.68,c:GY}),I('goalL',340,1034,{s:.68,c:GY,r:180}),
            I('goalL',240,150,{s:.68,c:GY}),I('ball',250,920)
        ]}).shapes""")
        self.assertEqual([s["y"] for s in shapes[:2]], [340, 340])
        self.assertEqual([(s["x"], s["y"]) for s in shapes[2:]], [(150, 440), (920, 430)])

    def test_fields_fit_and_persist_without_shrinking_on_reselection(self):
        p = self.open_session()
        field = p.locator(".fdr").first
        field.click()
        original = p.evaluate("E.dr.shapes")
        for kind, count in [("half", 1), ("quarter", 1), ("twoThirds", 1),
                            ("futsal", 2), ("blank", 0), ("full", 2)]:
            p.select_option("#pitchBtn", kind)
            w, h = p.evaluate("DIM(E.dr)")
            self.assertLessEqual(w, h)
            goals = p.evaluate('E.dr.shapes.filter(s=>["goalL","goalF"].includes(s.k))')
            self.assertEqual(len(goals), count)
            if kind == "futsal":
                self.assertEqual(goals[0]["k"], "goalF")
            self.assertTrue(p.evaluate("""() => {
                const d=cl(E.dr), [w,h]=DIM(d);
                Pitch.rotate(d);
                const [x,y]=DIM(d);
                return x===h && y===w && d.shapes.every(s=>{
                    const c=ctr0(s); return c.x>=0 && c.x<=x && c.y>=0 && c.y<=y;
                });
            }"""))
        self.assertEqual(p.evaluate("E.dr.shapes"), original)
        p.select_option("#pitchBtn", "futsal")
        p.click("#okBtn")
        p.wait_for_function("!history.state?.drawing")
        self.reload()
        field.click()
        self.assertEqual(p.input_value("#pitchBtn"), "futsal")
        self.assertEqual(p.evaluate('E.dr.shapes.filter(s=>s.k==="goalF").length'), 2)

    def test_player_size_number_and_rotation(self):
        p = self.open_session()
        card = p.locator(".fdr").first
        card.click()
        p.select_option("#pitchBtn", "twoThirds")
        p.click('[data-t="player"]')
        box = p.locator("#cv").bounding_box()

        def place(x, y):
            p.mouse.click(box["x"] + x*box["width"], box["y"] + y*box["height"])

        standard = p.evaluate("Pitch.playerSize(E.dr)")
        place(.45, .6)
        self.assertEqual(p.evaluate("E.sel.s"), standard)
        p.fill("#num", "14")
        p.click("#rlBtn")
        self.assertEqual(p.evaluate("E.sel.r"), 345)
        p.click("#rrBtn")
        self.assertEqual(p.evaluate("E.sel.r"), 0)
        p.click("#rrBtn")
        p.locator("#size").evaluate("""slider=>{
            slider.value=2;
            slider.dispatchEvent(new Event('input',{bubbles:true}));
            slider.dispatchEvent(new Event('change'));
        }""")
        self.assertEqual(p.evaluate("E.sel.s"), 2)
        p.click('[data-t="player"]')
        place(.75, .6)
        self.assertEqual(p.evaluate("E.sel.s"), standard)
        self.assertNotEqual(p.evaluate("E.sel.n"), "14")
        # Drag the size handle on the second player, then use the keyboard shortcut.
        hx, hy = p.evaluate("""() => {
            const h=hnd(E.sel).sc, [w,l]=DIM(E.dr);
            return [h.x/w,h.y/l];
        }""")
        p.mouse.move(box["x"]+hx*box["width"], box["y"]+hy*box["height"])
        p.mouse.down()
        p.mouse.move(box["x"]+(hx+.05)*box["width"], box["y"]+(hy+.04)*box["height"], steps=4)
        p.mouse.up()
        self.assertGreater(p.evaluate("E.sel.s"), standard)
        p.keyboard.press("f")
        place(.3, .7)
        self.assertEqual(p.evaluate("E.sel.s"), standard)
        saved = p.evaluate("E.dr.shapes.slice(-3)")
        p.click("#okBtn")
        p.wait_for_function("!history.state?.drawing")
        self.reload()
        label = card.locator('svg text:text-is("14")')
        self.assertEqual(label.get_attribute("text-anchor"), "middle")
        self.assertEqual(label.get_attribute("transform"), "rotate(-15)")
        self.assertAlmostEqual(label.evaluate("e=>e.getCTM().b"), 0, places=5)
        card.click()
        self.assertEqual(p.evaluate("E.dr.shapes.slice(-3)"), saved)

    def test_one_tap_turns_player_once_on_tablet(self):
        p = self.browser.new_page(viewport={"width":1246, "height":692},
                                  is_mobile=True, has_touch=True)
        self.addCleanup(p.close)
        p.on("pageerror", lambda error: self.errors.append(str(error)))
        p.set_default_timeout(6000)
        p.goto(self.page.url.replace("#set", "#docs"))
        p.locator('#dg a[href^="#doc/"]').first.click()
        p.locator(".fdr").first.click()
        p.tap('[data-t="player"]')
        p.tap("#cv")
        p.wait_for_function("E.sel?.k==='player'")
        initial = p.evaluate("E.un.length")
        for step, (button, angle) in enumerate(
                [("#rrBtn", 15), ("#rrBtn", 30), ("#rlBtn", 15), ("#rlBtn", 0)], 1):
            p.tap(button)
            self.assertEqual(p.evaluate("E.sel.r"), angle)
            self.assertEqual(p.evaluate("E.un.length"), initial+step)
        p.tap("#okBtn")
        p.wait_for_function("!E.on && !history.state?.drawing")
        self.assertIn("#doc/", p.url)

    def test_player_defaults_follow_field_not_zoom(self):
        p = self.open_session()
        p.locator(".fdr").first.click()
        p.click('[data-t="player"]')
        scales = {}
        for kind in ("full", "half", "quarter", "twoThirds", "futsal", "blank"):
            p.select_option("#pitchBtn", kind)
            scale = p.evaluate("E.size")
            scales[kind] = scale
            self.assertTrue(p.evaluate("""E.dr.shapes.filter(s=>s.k==='player')
                .every(s=>Math.abs(s.s-E.size)<1e-6)"""))
            p.click("#zoomIn")
            p.click("#flipBtn")
            self.assertEqual(p.evaluate("E.size"), scale)
            p.click("#zoomFit")
            p.click("#flipBtn")
        self.assertLess(scales["full"], scales["futsal"])
        self.assertEqual(scales["blank"], scales["futsal"])

    def test_both_handles_after_rotation_and_undo(self):
        p = self.open_session()
        p.locator(".fdr").first.click()
        b = p.locator("#cv").bounding_box()
        w, h = p.evaluate("DIM(E.dr)")

        def move(point):
            p.mouse.move(b["x"] + point["x"] * b["width"] / w,
                         b["y"] + point["y"] * b["height"] / h, steps=4)

        for kind in ("l", "d", "a"):
            with self.subTest(kind=kind):
                p.evaluate("""kind=>{
                    const s=sg(kind,160,450,460,450,BL,3);
                    s.r=30; E.dr.shapes=[s]; E.sel=s; eui(); paint();
                }""", kind)
                for key, other in [("a", "b"), ("b", "a")]:
                    before = p.evaluate("endpoints(E.sel)")
                    target = {"x": before[key]["x"]+50, "y": before[key]["y"]-90}
                    move(before[key])
                    p.mouse.down()
                    move(target)
                    p.mouse.up()
                    after = p.evaluate("endpoints(E.sel)")
                    for axis in ("x", "y"):
                        self.assertAlmostEqual(after[other][axis], before[other][axis])
                        self.assertAlmostEqual(after[key][axis], target[axis], delta=2)
                p.click("#undoBtn")
                self.assertEqual(p.evaluate("endpoints(E.dr.shapes[0])"), before)

    def test_pinch_in_embedded_preview(self):
        p = self.browser.new_page(viewport={"width":1246, "height":750},
                                  is_mobile=True, has_touch=True)
        self.addCleanup(p.close)
        p.on("pageerror", lambda error: self.errors.append(str(error)))
        p.set_default_timeout(7000)
        base = self.page.url.split("#")[0]
        p.goto(base + "style.css")
        p.set_content('<meta name="viewport" content="width=device-width, initial-scale=1">'
                      '<body style="margin:0"><iframe style="border:0;margin:58px 25px;'
                      'width:1196px;height:675px" src="' + base + '#docs"></iframe>')
        f = p.frames[-1]
        f.locator('#dg a[href^="#doc/"]').first.click()
        card = f.locator(".fdr").first
        card.scroll_into_view_if_needed()
        cdp = p.context.new_cdp_session(p)

        def pinch(x, y, start, end, dy=0):
            for i in range(7):
                d = start + (end-start)*i/6
                points = [{"id":k, "x":x, "y":y + (1-2*k)*d + dy*i/6}
                          for k in range(2)]
                cdp.send("Input.dispatchTouchEvent", {
                    "type":"touchMove" if i else "touchStart", "touchPoints":points})
            cdp.send("Input.dispatchTouchEvent", {"type":"touchEnd", "touchPoints":[]})
            p.evaluate("new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))")
            self.assertEqual(p.evaluate("visualViewport.scale"), 1)

        # A pinch on the document should keep the selected card in view.
        box = card.bounding_box()
        x, y = box["x"]+box["width"]/2, box["y"]+box["height"]/2
        pinch(x, y, 35, 70)
        self.assertAlmostEqual(card.bounding_box()["width"]/box["width"], 2, delta=.04)
        self.assertFalse(f.evaluate("E.on"))
        position = f.evaluate('[scrollY,document.querySelector(".pw").scrollLeft]')
        p.mouse.click(x, y)
        f.wait_for_selector("#ed.on")
        original = f.evaluate("E.dr")
        toolbar = f.locator("#okBtn").bounding_box()
        f.locator('[data-t="p"]').click()
        canvas = f.locator("#cv")
        width = canvas.bounding_box()["width"]
        # Begin in the dark margin as in the video, then pan over the drawing.
        pinch(1030, 420, 40, 100)
        self.assertAlmostEqual(canvas.bounding_box()["width"]/width, 2.5, delta=.01)
        top = canvas.bounding_box()["y"]
        pinch(650, 400, 50, 50, -60)
        self.assertAlmostEqual(canvas.bounding_box()["y"], top-60, delta=2)
        self.assertEqual(f.evaluate("E.dr"), original)
        self.assertEqual(f.evaluate("E.un.length"), 0)
        self.assertEqual(f.locator("#okBtn").bounding_box(), toolbar)
        f.locator('[data-t="a"]').click()
        field = canvas.bounding_box()
        for event,x,y in [("touchStart",510,305), ("touchMove",610,359), ("touchMove",680,440), ("touchEnd",0,0)]:
            cdp.send("Input.dispatchTouchEvent", {"type":event, "touchPoints":[{"x":x, "y":y}] if x else []})
        arrow=f.evaluate('E.dr.shapes.at(-1)')
        self.assertEqual(arrow['t'],'a')
        for side,x,y in [('a',510,305), ('b',680,440)]:
            self.assertAlmostEqual(arrow[side][0]*field['width']/680+field['x'],x,delta=2)
            self.assertAlmostEqual(arrow[side][1]*field['height']/1050+field['y'],y,delta=2)
        f.click('#undoBtn')
        self.assertEqual(f.evaluate("E.dr"), original)
        f.click("#zoomFit")
        self.assertEqual(canvas.bounding_box()["width"], width)
        f.click("#okBtn")
        f.wait_for_function("!E.on && !history.state?.drawing")
        self.assertEqual(f.evaluate('[scrollY,document.querySelector(".pw").scrollLeft]'), position)
        f.click("#sheetZoom")
        self.assertAlmostEqual(card.bounding_box()["width"], box["width"], delta=1)

    def test_zoomed_touch_exit_stays_in_session(self):
        p = self.browser.new_page(viewport={"width":1246, "height":692},
                                  is_mobile=True, has_touch=True)
        self.addCleanup(p.close)
        p.on("pageerror", lambda error: self.errors.append(str(error)))
        p.set_default_timeout(5000)
        p.goto(self.page.url.replace("#set", "#docs"))
        p.locator('#dg a[href^="#doc/"]').first.click()
        card = p.locator(".fdr").first
        card.scroll_into_view_if_needed()
        url = p.url
        cdp = p.context.new_cdp_session(p)
        cdp.send("Emulation.setPageScaleFactor", {"pageScaleFactor":2})
        for action in ("okBtn", "cancelBtn", "back"):
            card.tap()
            p.wait_for_selector("#ed.on")
            scroll = p.evaluate("scrollY")
            if action == "okBtn":
                # Dispatch touch coordinates relative to the zoomed visual viewport.
                def touch(event, x=None, y=None):
                    points = [] if x is None else [{"x":x, "y":y}]
                    cdp.send("Input.dispatchTouchEvent", {"type":event, "touchPoints":points})

                p.evaluate("""() => document.querySelector('[data-t="a"]').click()""")
                x, y = p.evaluate("""() => {
                    const r=cv.getBoundingClientRect();
                    return [r.x+r.width/2-visualViewport.offsetLeft,
                            r.y+r.height/2-visualViewport.offsetTop];
                }""")
                touch("touchStart", x-35, y)
                touch("touchMove", x+35, y)
                touch("touchEnd")
                p.wait_for_function('E.sel?.t==="a" && E.tool==="cur"')
                original = p.evaluate("endpoints(E.sel)")
                p.evaluate("E.sel=null; eui(); paint()")
                touch("touchStart", x+35, y+5)
                touch("touchMove", x+25, y+40)
                touch("touchEnd")
                changed = p.evaluate("endpoints(E.sel)")
                self.assertEqual(changed["a"], original["a"])
                self.assertGreater(changed["b"]["y"], original["b"]["y"]+50)
                # Allow time to move the finger from the canvas to the toolbar.
                # Chromium suppresses clicks immediately after a synthetic flick.
                p.wait_for_timeout(250)
            if action == "back":
                p.go_back()
            else:
                point = p.evaluate("""id=>{
                    const r=document.getElementById(id).getBoundingClientRect();
                    const v=visualViewport;
                    return {x:r.x+r.width/2-v.offsetLeft,y:r.y+r.height/2-v.offsetTop};
                }""", action)
                self.assertTrue(0 < point["x"] < 623 and 0 < point["y"] < 346)
                cdp.send("Input.dispatchTouchEvent", {"type":"touchStart","touchPoints":[point]})
                cdp.send("Input.dispatchTouchEvent", {"type":"touchEnd","touchPoints":[]})
            p.wait_for_function("!E.on && !history.state?.drawing")
            self.assertEqual(p.url, url)
            self.assertTrue(card.is_visible())
            self.assertAlmostEqual(p.evaluate("scrollY"), scroll, delta=1)


if __name__ == "__main__":
    unittest.main()
