"""Приоритеты занятия, локальные изменения и перенос тем упражнения."""
from test_backups import BrowserCase


class Priorities(BrowserCase):
    def new(self):
        self.click_menu("#newBtn")
        self.page.select_option("#draftStage", "Начальная подготовка")

    def apply(self):
        self.page.click('#priorities [data-rank-action=apply]')
        self.page.wait_for_selector("#priorities", state="hidden")

    def topics(self):
        self.page.click('#themePicker [data-cmd=apply]')
        self.page.wait_for_selector("#themePicker", state="hidden")

    def test_ranking_and_inheritance(self):
        p = self.page
        self.new()
        self.assertEqual(p.evaluate('Themes.taskOrder({stage:"НП-1",prepTasks:{}})[0]'), "technical")
        self.assertEqual(p.locator('.prep-line').evaluate_all("els=>els.map(e=>e.dataset.task)")[:3],
                         ['technical', 'physical', 'tactical'])
        for key in ["tactical", "physical", "technical"]:
            p.fill(f'[data-b="draft|{key}"]', key)
            self.assertEqual(p.locator(".primary-task").get_attribute("data-task"), key)
        p.click("[data-a=rankTasks]")
        p.click('[data-rank=physical] [data-move="-1"]')
        self.apply()
        p.click("[data-a=dcreate]")
        p.fill('[data-b="s|stage"]', 'Тренировочный')
        self.assertEqual(p.locator(".primary-task").get_attribute("data-task"), "physical")
        p.click("[data-a=rankCard]")
        p.click('[data-rank=technical] [data-move="-1"]')
        self.apply()
        p.click("[data-a=rankTasks]")
        p.click('[data-rank-action=reset]')
        self.apply()
        self.reload()
        self.assertEqual(p.locator(".primary-task").get_attribute("data-task"), "tactical")
        self.assertTrue(p.evaluate('Themes.taskLines(doc())[0]').endswith('tactical'))
        p.locator("[data-a=rankCard]").nth(1).click()
        self.assertEqual(p.locator("#priorities li").first.get_attribute("data-rank"), "tactical")
        p.keyboard.press("Escape")
        p.click("[data-a=rankCard]")
        self.assertEqual(p.locator("#priorities li").first.get_attribute("data-rank"), "technical")
        p.click('[data-rank-action=reset]')
        self.apply()
        self.assertIsNone(p.evaluate("doc().cards[0].taskOrder"))
        self.assertTrue(p.evaluate("""() => {
            PR=true;
            const html=form(doc());
            PR=false;
            return html.includes("Главная · Тактическая") && !html.includes("rankCard");
        }"""))

    def test_card_picker_cancel_library_and_reuse(self):
        p = self.page
        self.new()
        p.click('[data-kind=physical]')
        p.check('input[value=speed]')
        self.topics()
        p.click('[data-a=dcreate]')
        p.set_viewport_size({"width": 375, "height": 740})
        p.click('[data-a=rankCard]')
        p.click('[data-rank-action=tags]')
        p.check('input[value=speed]')
        self.topics()
        p.click('[data-rank-action=cancel]')
        self.assertEqual(p.evaluate("doc().cards[0].themeIds"), [])
        p.click('[data-a=rankCard]')
        p.click('[data-rank-action=tags]')
        self.assertEqual(p.inner_text('#topicKinds [aria-pressed=true]'), "Из ТЗ")
        p.check('input[value=speed]')
        p.click('[data-cmd=favorite][data-key=speed]')
        p.click('[data-cmd=kind][data-key=technical]')
        p.click('[data-cmd=folder][data-key=dribbling]')
        p.click('[data-cmd=child][data-key=dribbling-feints]')
        p.fill("#topicName", "Ложный замах")
        p.click("#topicCreate [type=submit]")
        self.topics()
        self.assertTrue(p.eval_on_selector('#priorities','el=>el.scrollWidth<=el.clientWidth'))
        self.apply()
        p.click('[data-a=csave]')
        p.wait_for_function('S.ex.at(-1).themeIds.length===2')
        p.evaluate('location.hash="lib"')
        p.select_option('[data-library-filter=theme]', 'dribbling')
        self.assertEqual(p.locator('[data-ex]:visible').count(), 1)
        p.click('[data-ex]:visible [data-a=ledit]')
        p.click('#libraryTopics [data-a=topics]')
        p.click('[data-cmd=kind][data-key=favorite]')
        self.assertTrue(p.is_checked('input[value=speed]'))
        p.click('[data-cmd=kind][data-key=recent]')
        self.assertIn("Ложный замах", p.inner_text("#topicResults"))
        p.click('[data-cmd=kind][data-key=physical]')
        p.check('input[value=strength]')
        self.topics()
        p.locator('.mb').click(position={"x": 2, "y": 2})
        self.assertTrue(p.is_visible("#libraryTopics"))
        p.click(".mo [data-a=mclose]")
        self.assertTrue(p.locator('[data-library-filter=theme] option[value=strength]').count())
        self.new()
        p.fill('[data-b="draft|technical"]', "Передача")
        p.click('[data-a=dcreate]')
        p.click('[data-a=cpick]')
        p.fill('[data-library-filter=q]', 'ложный замах')
        p.click('[data-a=pkuse]:visible')
        self.reload()
        state = self.state()
        self.assertEqual(state["ex"][-1]["themeIds"], state["docs"][0]["cards"][0]["themeIds"])
        self.assertEqual(len(state["docs"][0]["cards"][0]["themeIds"]), 3)
        self.assertEqual(len(state["docs"][1]["cards"][0]["themeIds"]), 2)
        self.assertEqual(state["docs"][0]["themeIds"], [])
        self.assertEqual(state["docs"][1]["themeIds"], ["speed"])

    def test_order_within_one_task_and_card_copy(self):
        p = self.page
        self.new()
        p.click('[data-kind=physical]')
        p.check('input[value=speed]')
        p.check('input[value=strength]')
        p.click('[data-cmd=earlier][data-key=strength]')
        self.topics()
        self.assertEqual(p.input_value('[data-b="draft|physical"]'), "Сила; Быстрота")
        p.click("[data-a=dcreate]")
        p.click('[data-a=rankCard]')
        p.click('[data-rank-action=tags]')
        p.check('input[value=strength]')
        p.check('input[value=speed]')
        p.click('[data-cmd=earlier][data-key=speed]')
        self.topics()
        self.apply()
        p.click('[data-a=cdup]')
        self.assertEqual(p.evaluate("doc().cards[1].themeIds"), ["speed", "strength"])
        self.assertEqual(p.evaluate("doc().themeIds"), ["strength", "speed"])

    def test_import_card_topics_and_validate_order(self):
        p = self.page
        p.evaluate("""() => {
          S.club.themes.push({id:"test-1",kind:"technical",parentId:"dribbling-feints",name:"Замах",ball:""});
          S.docs[0].cards[0].themeIds=["test-1","speed"];
          S.docs[0].cards[0].taskOrder=Themes.taskOrder(S.docs[0]).reverse();
          S.ex[0].themeIds=["test-1"];
        }""")
        docs = self.download("expdocs")
        library = self.download("explib")
        backup = self.download()
        for data in [docs, library]:
            self.assertEqual([x["id"] for x in data["themes"]], ["test-1"])
        p.evaluate("""() => {
          S.club.themes.at(-1).id="local-1";
          S.docs[0].cards[0].themeIds=[];
          S.ex[0].themeIds=[];
        }""")
        self.upload(docs)
        p.wait_for_function("S.docs[0].cards[0].themeIds[0]==='local-1'")
        self.assertEqual(self.state()["docs"][0]["cards"][0]["taskOrder"],
                         docs["docs"][0]["cards"][0]["taskOrder"])
        count = len(self.state()["ex"])
        self.upload(library)
        p.wait_for_function(f"S.ex.length>{count}")
        self.assertEqual(self.state()["ex"][count]["themeIds"], ["local-1"])
        self.upload(backup)
        self.confirm()
        self.reload()
        self.assertEqual(self.state()["docs"], backup["docs"])
        self.assertEqual(self.state()["ex"], backup["ex"])
        self.assertTrue(p.evaluate("""() => {
          const s=structuredClone(S);
          s.docs[0].cards[0].taskOrder=["technical","technical"];
          if(normState(s))return false;
          delete s.docs[0].cards[0].taskOrder;
          s.ex[0].themeIds=["invalid"];
          if(normState(s))return false;
          delete s.ex[0].themeIds;
          delete s.docs[0].cards[0].themeIds;
          return !!normState(s) && !s.ex[0].themeIds.length && !s.docs[0].cards[0].themeIds.length;
        }"""))
