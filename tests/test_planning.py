"""User-facing navigation, drafts and saved planning records."""
import unittest

from test_backups import BrowserCase


class Planning(BrowserCase):
    def setUp(self):
        super().setUp()
        self.page.set_viewport_size({"width": 1246, "height": 700})

    def apply_topics(self):
        self.page.click('[data-cmd=apply]')
        self.page.wait_for_selector("#themePicker", state="hidden")

    def add_strength(self):
        self.page.click('#draftThemes [data-a=topics]')
        self.page.click('#topicKinds [data-key=physical]')
        self.page.check('#topicResults input[value=strength]')
        self.apply_topics()
        self.assertIn("Сила", self.page.inner_text("#draftThemes"))

    def test_select_topics_in_task_rows(self):
        p = self.page
        p.click('[data-n=docs]')
        p.locator('#dg a[href^="#doc/"]').first.click()
        p.wait_for_selector('.fp')
        old_tasks = p.evaluate('doc().tasks')
        self.assertEqual(p.locator('.fp .prep-pick').count(), 5)
        for kind, title, topic in [
            ("physical", "Физическая", "strength"),
            ("technical", "Техническая", "kicks-control-chest")
        ]:
            p.click(f'.prep-pick[data-kind={kind}]')
            self.assertEqual(p.inner_text('#topicKinds [aria-pressed=true]'), title)
            if kind == "technical":
                p.click('.topic-folder[data-key=kicks]')
                p.click('.topic-folder[data-key=kicks-control]')
            p.check(f'#topicResults input[value="{topic}"]')
            self.apply_topics()
        self.reload()
        self.assertEqual(p.evaluate('doc().tasks'), old_tasks)
        self.assertEqual("Сила", p.input_value('[data-b="s|prepTasks.physical"]'))
        self.assertEqual("Остановка мяча грудью", p.input_value('[data-b="s|prepTasks.technical"]'))
        self.assertEqual(p.locator('.prep-line').count(), 5)
        self.assertNotIn("Общие задачи", p.inner_text(".fp"))
        self.assertNotIn("Сила", p.inner_text(".prep-line:has([data-kind=physical])"))
        p.click('.prep-pick[data-kind=physical]')
        self.assertTrue(p.is_checked('#topicResults input[value=strength]'))
        p.uncheck('#topicResults input[value=strength]')
        self.apply_topics()
        self.assertEqual(p.evaluate('doc().themeIds'), ["kicks-control-chest"])

    def test_edit_delete_and_create_a_clean_week(self):
        p = self.page
        p.click('[data-n=micro]')
        edit = p.locator('#app a.btn[href^="#miedit/"]')
        edit.click()
        p.wait_for_selector('.mc')
        old_id = self.state()["micro"][0]["id"]
        p.fill(f'[data-b="mi|{old_id}|name"]', "Старая неделя")
        p.fill(f'[data-b="mi|{old_id}|d|0|tasks"]', "Задача прошлого цикла")
        p.wait_for_function("document.querySelector('#sv').textContent.startsWith('Сохранено ')")
        self.reload()
        self.assertEqual(p.input_value(f'[data-b="mi|{old_id}|name"]'), "Старая неделя")
        p.click('[data-a=micdel]')
        p.click('[data-a=cfyes]')
        new = p.locator('[data-a=micnew]').first
        new.click()
        p.click('#planForm [data-a=mclose]')
        self.assertEqual(self.state()["micro"], [])
        new.click()
        p.fill('#planName', 'Сборы')
        p.fill('#planFrom', '2027-12-29')
        p.fill('#planWeek', '7')
        p.select_option('#planAge', 'U11')
        self.add_strength()
        self.assertEqual(p.input_value('#planTo'), '2028-01-04')
        self.assertEqual(self.state()["micro"], [])
        p.click('#planForm [type=submit]')
        p.wait_for_selector('.mc')
        self.reload()
        week, = self.state()["micro"]
        self.assertNotEqual(week['id'], old_id)
        self.assertEqual([week[k] for k in ('name', 'age', 'weekNo', 'themeIds')],
                         ['Сборы', 'U11', 7, ['strength']])
        self.assertEqual([d['wd'] for d in week['days']], ['Ср','Чт','Пт','Сб','Вс','Пн','Вт'])
        for day in week['days']:
            self.assertFalse(any(day[k] for k in ('md','docId','place','tasks','volume','time','pre','theory')))
            self.assertEqual((day['nature'], day['magnitude']), ('–','–'))
        p.click('[data-n=micro]')
        self.assertIn("Сила", p.inner_text("#app article"))
        edit.click()
        p.click('[data-a=mcshift][data-v="7"]')
        self.assertEqual(self.state()["micro"][0]["from"], "2028-01-05")
        p.fill('[data-b^="mf|"]', '2028-01-09')
        self.assertEqual(self.state()["micro"][0]["days"][0]["wd"], "Вс")
        self.assertEqual(self.state()["micro"][0]["to"], "2028-01-15")

    def test_week_number_and_quick_return_to_list(self):
        p = self.page
        p.click('[data-n=micro]')
        p.click('#app a.btn[href^="#miedit/"]')
        p.fill('.mc-wk', '9')
        self.assertEqual(p.input_value('.pn [data-b$="|weekNo"]'), "9")
        self.assertIn("№9", p.inner_text("#microTitle"))
        p.click('[data-a=mcshift][data-v="7"]')
        self.assertEqual(p.input_value('.mc-wk'), "10")
        p.fill('.mc-gi', 'Начало атаки')
        p.click('.dt a[href="#micro"]')
        p.wait_for_selector('#app article')
        self.reload()
        self.assertIn("Начало атаки", p.inner_text('#app article'))
        self.assertEqual(self.state()["micro"][0]["weekNo"], 10)

    def test_retry_after_failed_plan_save(self):
        p = self.page
        p.click('[data-n=annual]')
        p.click('[data-a=annualAdd]')
        p.fill('#planName', 'Сезон')
        self.add_strength()
        p.evaluate("""() => {
            const persist = persistNow;
            persistNow = async () => {persistNow = persist; return false};
        }""")
        p.click('#planForm [type=submit]')
        p.wait_for_selector('#planError')
        self.assertEqual(self.state()["annual"], [])
        self.assertEqual(p.input_value('#planName'), "Сезон")
        self.assertIn("Сила", p.inner_text('#draftThemes'))
        p.click('#planForm [type=submit]')
        p.wait_for_selector('.annual-list')
        self.reload()
        plan, = self.state()["annual"]
        self.assertEqual(plan["themeIds"], ["strength"])

    def test_annual_create_edit_cancel_duplicate_and_undo(self):
        p = self.page
        p.click('[data-n=micro]')
        p.wait_for_selector('#app [data-a=micnew]')
        self.assertEqual(p.locator('#app .section-links').count(), 0)
        p.set_viewport_size({"width": 390, "height": 844})
        self.click_menu('#nav [data-n=annual]')
        p.click('[data-a=annualAdd]')
        p.fill('#planName', 'Сезон')
        p.fill('#planGoals', 'Перехват мяча')
        p.fill('#planYear', '2027')
        p.select_option('#planAge', 'U13')
        self.add_strength()
        self.assertTrue(p.evaluate("planForm.scrollWidth <= planForm.clientWidth"))
        submit = '#planForm [type=submit]'
        p.click(submit)
        p.wait_for_selector('.annual-list')
        self.reload()
        plan, = self.state()["annual"]
        self.assertIn("Перехват мяча", p.inner_text('.annual-list'))
        self.assertIn("Сила", p.inner_text('.annual-list'))
        p.click('[data-a=annualAdd]')
        p.fill('#planYear', '2027')
        p.select_option('#planAge', 'U13')
        p.click(submit)
        self.assertIn('уже есть', p.inner_text('#planError'))
        p.click('#planForm [data-a=mclose]')
        p.click('[data-a=annualEdit]')
        p.fill('#planName', 'Черновик')
        p.click('#draftThemes [data-a=topics]')
        p.uncheck('#topicResults input[value=strength]')
        self.apply_topics()
        p.click('#planForm [data-a=mclose]')
        self.assertEqual(self.state()["annual"], [plan])
        p.click('[data-a=annualEdit]')
        p.fill('#planYear', '2028')
        p.fill('#planGoals', 'Контрпрессинг')
        p.click(submit)
        p.wait_for_selector('#planForm', state='hidden')
        self.reload()
        updated, = self.state()["annual"]
        self.assertEqual(updated["id"], plan["id"])
        self.assertEqual(updated["year"], 2028)
        self.assertEqual(updated["goals"], "Контрпрессинг")
        self.assertEqual(updated["themeIds"], ["strength"])
        p.click('[data-a=annualDel]')
        p.click('[data-a=cfyes]')
        self.assertEqual(self.state()["annual"], [])
        p.click('[data-a=undo]')
        self.assertEqual(self.state()["annual"], [updated])


if __name__ == "__main__":
    unittest.main(verbosity=2)
