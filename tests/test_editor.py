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
