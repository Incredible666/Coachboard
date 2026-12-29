"""Совместная работа календаря, конспектов, микроцикла и планировщика."""
from test_backups import BrowserCase


class ScheduleDepth(BrowserCase):
    def go(self, route):
        self.page.evaluate("route=>location.hash=route", route)
        self.page.wait_for_selector("#schedule" if route == "calendar" else "#depth")

    def create(self, date, kind, title, time):
        p = self.page
        p.click('#schedule .vh [data-cal=new]')
        p.select_option('#calForm [name=type]', kind)
        p.fill('#calForm [name=eventTitle]', title)
        p.fill('#calForm [name=date]', date)
        p.fill('#calForm [name=time]', time)
        p.click('#calForm [type=submit]')
        p.wait_for_selector("#calForm", state="hidden")

    def test_calendar_and_microcycle(self):
        p = self.page
        self.go("calendar")
        date = self.state()["micro"][0]["days"][0]["date"]
        self.create(date, "training", "Утро", "09:00")
        self.create(date, "match", "Вечер", "19:00")
        self.assertEqual(p.locator(f'.cal-day[data-day="{date}"] .cal-event').count(), 2)
        p.click('[data-n=matches]')
        p.wait_for_selector('[data-n=matches].on')
        self.assertEqual(p.locator('.game-card').count(), 1)
        self.assertEqual(p.locator('[data-cal]').count(), 0)
        p.click('.game-card')
        p.click('[data-game=edit]')
        new_date = self.state()["micro"][0]["days"][1]["date"]
        p.fill('#calForm [name=date]', new_date)
        p.select_option('#calForm [name=eventStatus]', 'done')
        p.click('#calForm [type=submit]')
        p.wait_for_selector('#calForm', state='hidden')
        self.assertIn('Проведено', p.inner_text('.game-hero'))
        self.reload()
        p.wait_for_selector('[data-n=matches].on')
        p.evaluate('location.hash="miedit/"+S.micro[0].id')
        p.wait_for_selector(".mc-app")
        self.assertEqual(p.locator(".micro-events").count(), 0)
        self.assertIn("Утро", p.locator(".mc-app td").nth(1).inner_text())
        self.assertIn("Вечер", p.locator(".mc-app td").nth(2).inner_text())
        self.assertEqual(p.locator(".mc-app").inner_text().count("Вечер"), 1)
        p.click('.mc-app [data-event^=d-]')
        self.assertEqual(p.input_value('#calForm [name=type]'), 'training')
        p.click('#calForm a')
        p.wait_for_selector('.fp')
        self.assertEqual(p.evaluate("doc().time"), "09:00")
        self.assertEqual(p.evaluate("doc().date"), date)
        self.assertEqual(len(self.state()['club']['schedule']), 1)

    def test_calendar_filters_dates_and_delete(self):
        p = self.page
        self.go("calendar")
        self.create("2028-02-29", "game", "Кубок", "12:00")
        p.click('[data-cal=next]')
        self.assertEqual(p.input_value('[data-calendar=date]'), "2028-03-29")
        p.click('[data-cal=prev]')
        for period in ["week","day","year","month"]:
            p.select_option('[data-calendar=period]',period)
            self.assertTrue(p.locator('.cal-year' if period=="year" else '.cal-event.game').is_visible())
        p.click('[data-cal=filter][data-value=training]')
        self.assertEqual(p.locator('.cal-event').count(),0)
        p.click('[data-cal=filter][data-value=game]')
        p.click('.cal-event.game')
        p.click('[data-cal=delete]')
        p.click('[data-a=cfyes]')
        p.wait_for_function('!S.club.schedule.length')
        self.reload()
        self.assertEqual(self.state()["club"]["schedule"], [])

    def test_depth_ranking_availability_seasons_and_backup(self):
        p = self.page
        self.go("club/depth")
        p.click('[data-slot="1"]')
        p.click('[data-depth=add]')
        for i in [0,1]:
            p.locator('#depthSelect input[type=checkbox]').nth(i).check()
        p.click('#depthSelect .btn.p')
        self.assertTrue(p.locator('.green[data-slot="1"]').is_visible())
        p.click('[data-depth=down]')
        first = self.state()['players'][1]['id']
        self.assertEqual(p.locator("[data-player]").first.get_attribute("data-player"),first)
        p.click('[data-depth=edit]')
        p.select_option('#scoutForm [name=level]', '4')
        p.select_option('#scoutForm [name=available]', 'Недоступен')
        p.click('#scoutForm .btn.p')
        self.assertTrue(p.locator('.amber[data-slot="1"]').is_visible())
        p.click('[data-depth=copy]')
        p.click('[data-depth=remove]')
        self.assertEqual(len(self.state()['club']['depth']['plans']),2)
        year = self.state()['club']['depth']['year']
        p.select_option('[data-depth-field=year]',str(year-1))
        self.assertEqual(p.locator('[data-player]').count(),2)
        p.click('[data-slot="2"]')
        p.click('[data-depth=add]')
        p.locator('#depthSelect input[type=checkbox]').first.check()
        p.click('#depthSelect .btn.p')
        self.assertTrue(p.locator('.shared').is_visible())
        p.select_option('[data-depth-field=target]',"1")
        self.assertIn("Совмещение",p.inner_text(".depth-head"))
        p.select_option('[data-depth-field=shape]',"4-4-2")
        self.assertEqual(p.locator('[data-player]').count(),0)
        p.evaluate('location.hash="set"')
        data=self.download()
        p.evaluate('delete S.club.depth')
        self.upload(data)
        self.confirm()
        self.reload()
        self.assertEqual(self.state()['club']['depth'],data['club']['depth'])
        self.assertEqual(self.state()['players'][1]['scout']['level'],4)

    def test_import_lineup_and_overview(self):
        p = self.page
        p.click('[data-n=club]')
        for i in [3, 5, 20]:
            p.locator('[data-c=sel]').nth(i).check()
        p.click('[data-a=to-board]')
        p.wait_for_selector('#tField')
        p.click('[data-tactic=formation]')
        p.click('[data-preset="3-5-2"]')
        p.click('[href="#club/depth"]')
        p.click('[data-depth=board]')
        p.click('[data-a=cfyes]')
        self.assertEqual(p.input_value('[data-depth-field=shape]'), '3-5-2')
        p.click('[data-slot="1"]')
        self.assertEqual(p.locator('[data-player]').get_attribute('data-player'), self.state()['players'][3]['id'])
        p.click('[data-depth=overview]')
        self.assertEqual(p.locator('.depth-table tbody tr').count(), 11)

    def test_drag_training(self):
        p = self.page
        self.go("calendar")
        self.create("2028-03-16", "training", "Поле", "12:00")
        p.drag_and_drop('.cal-event.training', '.cal-day[data-day="2028-03-17"]')
        p.wait_for_selector('.cal-day[data-day="2028-03-17"] .cal-event.training')
        self.assertEqual(self.state()['docs'][0]['date'], '2028-03-17')
        self.assertEqual(p.locator('.cal-event.training').count(), 1)

    def test_mobile_and_invalid_data(self):
        p=self.page
        for route in ['calendar','club/depth']:
            self.go(route)
            for w in [360,445,650,820,1024,1081,1130,1221,1331,1366,1421,1500]:
                p.set_viewport_size({"width":w,"height":800})
                self.assertTrue(p.evaluate("document.body.scrollWidth <= innerWidth"),(route,w))
                self.assertTrue(p.evaluate("$('#nav').scrollWidth <= $('#nav').clientWidth"),(route,w))
            self.assertTrue(p.evaluate("normState({...S,club:{...S.club,schedule:[{}]}})===null"))
            self.assertTrue(p.evaluate("normState({...S,club:{...S.club,depth:{plans:[{}]}}})===null"))
