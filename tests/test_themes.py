"""Browser tests for the shared training catalogue, planning forms and JSON."""
import unittest
from test_backups import BrowserCase


class TrainingThemes(BrowserCase):
    def edit(self, route="doc", collection="docs"):
        self.page.evaluate(f"location.hash='#{route}/'+S.{collection}[0].id")
        self.page.click(f'[data-list="{collection}"]')

    def apply(self):
        self.page.click('[data-cmd=apply]')
        self.page.wait_for_selector("#themePicker", state="hidden")

    def test_tactical_constraints_and_possession(self):
        p = self.page
        self.edit()
        self.assertIn("Продвижение атаки из зоны 1 в зону 2 по центру", p.inner_text("#topicResults"))
        p.check("#topicResults input")
        for group, action, zone, flag in (
                ("attack", "Завершение атаки", "в зоне 3", "М+"),
                ("defence", "Противодействие завершению", "в зоне 1", "М-")):
            p.select_option("#topicCategory", group)
            p.select_option("[data-filter=action]", action)
            self.assertTrue(p.is_disabled("[data-filter=zone]"))
            self.assertEqual(p.input_value("[data-filter=zone]"), zone)
            p.select_option("[data-filter=side]", "по флангу")
            self.assertEqual(p.inner_text(".topic-name"), f"{action} {zone} по флангу")
            self.assertEqual(p.inner_text("#topicResults .possession"), flag)
            p.check("#topicResults input")
            p.select_option("[data-filter=speed]", "Быстрая")
            self.assertIn("быстрая атака", p.inner_text(".topic-name"))
        self.apply()
        self.reload()
        topics = p.inner_text(".topic-summary")
        self.assertIn("Завершение атаки в зоне 3 по флангу", topics)
        self.assertNotIn("М+", topics)
        self.assertNotIn("М-", topics)
        self.assertEqual(len(self.state()["docs"][0]["themeIds"]), 3)
        p.click('[data-n="docs"]')
        for q in ["М+", "М−", "M-", "завершение атаки в зоне 3"]:
            p.fill("#q", q)
            self.assertEqual(p.locator("#dg article").count(), 1)

    def test_transition_search_and_set_pieces(self):
        p = self.page
        self.edit()
        for direction in ("ao", "oa"):
            p.select_option("#topicCategory", direction)
            p.select_option("[data-filter=zone]", "в зоне 2")
            p.select_option("[data-filter=action]", "Контратака")
            self.assertEqual(p.locator("#topicResults .possession").all_text_contents(), ["М+", "М-"])
        p.click('[data-cmd=ball][data-key="М-"]')
        p.fill("#topicSearch", "контрпрессинг зоне 3")
        self.assertEqual(p.locator("#topicResults .possession").all_text_contents(), ["М-", "М-"])
        p.click('[data-cmd=ball][data-key=""]')
        p.fill("#topicSearch", "")
        for group in ["set-attack", "set-defence"]:
            p.select_option("#topicCategory", group)
            rows = p.inner_text("#topicResults")
            for part in ["правый фланг", "левый фланг", "Штрафные вблизи с фланга",
                         "Штрафные далеко по центру", "1 нападающий", "2 нападающих",
                         "3 нападающих", "1х1", "Пенальти", "Начало с центра поля", "Ауты в зоне 2"]:
                self.assertIn(part, rows)

    def test_custom_branch_shared_by_all_plans_and_backup(self):
        p = self.page
        p.set_viewport_size({"width": 390, "height": 844})
        p.click("#newBtn")
        p.fill("#n1", "Игра в одно касание")
        p.click('[data-list="draft"]')
        p.click('[data-key="technical"]')
        p.click('[data-key="dribbling-feints"]')
        p.fill("#topicName", "  Финт   Зидана ")
        p.click("#topicCreate [type=submit]")
        self.assertIn("Финт Зидана", p.inner_text("#topicChosen"))
        self.assertTrue(p.evaluate("themePicker.scrollWidth <= themePicker.clientWidth"))
        self.apply()
        p.click("[data-a=dcreate]")
        p.wait_for_selector(".fp")
        p.fill('[data-b="s|prepTasks.technical"]', "Выполнить в обе стороны")
        p.wait_for_function("document.querySelector('#sv').textContent.startsWith('Сохранено ')")
        doc = self.state()["docs"][0]
        self.assertEqual(doc["tasks"][0], "Игра в одно касание")
        self.assertEqual(len(doc["themeIds"]), 1)
        custom_id = doc["themeIds"][0]
        p.set_viewport_size({"width": 1280, "height": 820})
        for route, group in [("miedit", "micro"), ("meedit", "meso")]:
            self.edit(route, group)
            p.fill("#topicSearch", "зидана")
            p.check("#topicResults input")
            self.apply()
        p.click("[data-n=annual]")
        p.click("[data-a=annualAdd]")
        p.fill("#planYear", "2027")
        p.click("#draftThemes [data-a=topics]")
        p.fill("#topicSearch", "зидана")
        p.check("#topicResults input")
        self.apply()
        p.click("#planForm [type=submit]")
        p.wait_for_selector(".annual-list")
        self.reload()
        self.assertIn("2027", p.inner_text("#app"))
        p.click("[data-n=set]")
        backup = self.download()
        p.evaluate("S=seed()")
        self.upload(backup)
        self.confirm()
        self.reload()
        state = self.state()
        for group in ["docs", "micro", "meso", "annual"]:
            self.assertEqual(state[group][0]["themeIds"], [custom_id], group)
        self.assertEqual(state["docs"][0]["prepTasks"]["technical"], "Выполнить в обе стороны")
        self.assertEqual(len([t for t in state["club"]["themes"] if t["name"] == "Финт Зидана"]), 1)

    def test_create_in_settings_duplicate_and_cancel(self):
        p = self.page
        p.click("[data-list=catalog]")
        p.click('[data-key=physical]')
        p.click("[data-cmd=new]")
        p.fill("#topicName", " сила ")
        p.click("#topicCreate [type=submit]")
        self.assertIn("уже есть", p.inner_text(".topic-error"))
        p.fill("#topicName", "Координация")
        p.click("#topicCreate [type=submit]")
        self.apply()
        self.edit()
        p.fill("#topicSearch", "координация")
        p.check("#topicResults input")
        p.keyboard.press("Escape")
        self.assertEqual(self.state()["docs"][0]["themeIds"], [])
        p.click("[data-list=docs]")
        p.fill("#topicSearch", "координация")
        p.check("#topicResults input")
        self.apply()
        p.click("[data-list=docs]")
        p.click("[data-cmd=remove]")
        self.apply()
        self.reload()
        self.assertEqual(self.state()["docs"][0]["themeIds"], [])
        self.assertIn("Координация", [t["name"] for t in self.state()["club"]["themes"]])

    def test_failed_save_keeps_selection_in_dialog(self):
        p = self.page
        self.edit()
        p.check("#topicResults input")
        p.evaluate("""() => {
            window.putBefore = dbPut;
            window.setBefore = Storage.prototype.setItem;
            dbPut=async () => {throw new Error("quota")};
            Storage.prototype.setItem=() => {throw new Error("quota")};
        }""")
        p.click("[data-cmd=apply]")
        p.get_by_text("Не удалось сохранить. Проверьте свободное место", exact=False).wait_for()
        self.assertTrue(p.is_checked("#topicResults input"))
        self.assertEqual(self.state()["docs"][0]["themeIds"], [])
        p.evaluate("() => { dbPut=putBefore; Storage.prototype.setItem=setBefore }")
        self.apply()
        self.reload()
        self.assertEqual(len(self.state()["docs"][0]["themeIds"]), 1)

    def test_partial_export_import_with_nested_topics(self):
        p = self.page
        self.edit()
        p.click("[data-key=theory]")
        p.click("[data-cmd=new]")
        p.fill("#topicName", "Анализ соперника")
        p.click("#topicCreate [type=submit]")
        p.click("#topicResults [data-cmd=child]")
        p.fill("#topicName", "Разбор матча")
        p.click("#topicCreate [type=submit]")
        self.apply()
        p.click("[data-n=set]")
        payload = self.download("expdocs")
        self.assertEqual(len(payload["themes"]), 2)
        p.evaluate("S=seed()")
        for count in (4, 6):
            self.upload(payload)
            p.wait_for_function(f"S.docs.length === {count}")
        self.reload()
        after = self.state()
        self.assertEqual(len([t for t in after["club"]["themes"] if t["name"]=="Разбор матча"]), 1)
        self.assertEqual(after["docs"][0]["themeIds"], payload["docs"][0]["themeIds"])

    def test_old_state_preserves_tasks_and_rejects_broken_references(self):
        p = self.page
        old = self.state()
        old.pop("annual")
        old["club"].pop("themes")
        for rec in old["docs"] + old["micro"] + old["meso"]:
            rec.pop("themeIds")
            rec.pop("prepTasks", None)
        p.evaluate('s=>dbPut(ST_MAIN,"S",s)', old)
        self.reload()
        before = self.state()
        self.assertEqual(before["docs"][0]["tasks"], old["docs"][0]["tasks"])
        self.assertEqual(before["docs"][0]["themeIds"], [])
        self.assertTrue(before["club"]["themes"])
        bad = self.state()
        bad["docs"][0]["themeIds"] = ["no-such-theme"]
        self.upload({**bad, "format":"cb.full"})
        p.wait_for_selector("#toasts .tt.err")
        self.assertEqual(self.state(), before)

    def test_five_kinds_and_print(self):
        p = self.page
        self.edit()
        for kind, topic in [("technical", "kicks-control-chest"), ("tactical","attack-move-12-center-any"),
                            ("physical","strength"), ("mental","leadership"), ("theory","principles")]:
            p.click(f'[data-key="{kind}"]')
            p.check(f'input[value="{topic}"]')
        self.apply()
        self.assertEqual(p.locator('[data-b^="s|prepTasks."]').count(), 5)
        with p.expect_popup() as popup:
            p.click("[data-a=pdf]")
        text = popup.value.inner_text(".fp")
        for topic in ["Остановка мяча грудью", "Продвижение атаки", "Сила", "Лидерство", "Принципы игры"]:
            self.assertIn(topic, text)
        self.assertNotIn("М+", text)
        popup.value.close()


if __name__ == "__main__":
    unittest.main(verbosity=2)
