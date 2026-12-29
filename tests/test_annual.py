"""Сетка подготовки и календарь соревнований в годовом плане."""
from test_backups import BrowserCase


class Season(BrowserCase):
    def preview(self):
        self.page.evaluate('location.hash="annual/template"')
        self.page.wait_for_selector('#season')

    def test_preview_and_creation(self):
        p = self.page
        old = self.state()
        self.preview()
        p.click('[data-mode=year]')
        self.assertEqual(p.locator('.season-scroll td').count(), 240)
        self.assertIn('Принципы игры · Позиция', p.inner_text('.season-scroll'))
        p.click('[data-mode=calendar]')
        self.assertEqual(p.locator('.season-calendar .match').count(), 30)
        self.assertEqual(p.locator('.season-calendar .friendly').count(), 15)
        p.click('[data-season=use]')
        self.assertFalse(p.is_checked('#addFixtures'))
        p.click('#planForm [data-a=mclose]')
        self.assertEqual(self.state()['club'], old['club'])
        self.assertEqual(self.state()['annual'], [])
        p.click('[data-season=use]')
        p.fill('#planYear', '2028')
        self.assertFalse(p.is_visible('#addFixtures'))
        p.click('#planForm [type=submit]')
        p.wait_for_selector('[data-week]')
        self.reload()
        plan, = self.state()['annual']
        self.assertEqual(plan['year'], 2028)
        self.assertEqual(self.state()['club'].get('schedule'), old['club'].get('schedule'))
        self.assertEqual(12, len(plan['months']))
        self.assertTrue(p.evaluate("""Season.weeks(S.annual[0]).every((w,i)=>
            Math.floor(i/4)===6 ? !w.themeIds.length :
            Object.values(Themes.grouped(w)).every(Boolean))"""))
        p.click('[data-mode=calendar]')
        self.assertEqual(p.locator('.season-calendar article:nth-child(2) span').count(), 29)
        p.click('[data-month="6"]')
        p.set_viewport_size(dict(width=390, height=844))
        p.click('[data-focus-week="2"]')
        self.assertTrue(p.evaluate("""document.documentElement.scrollWidth <= innerWidth &&
            document.querySelector('.season-scroll').scrollWidth <= innerWidth"""))
        p.click('[data-week="2"][data-kind=physical]')
        p.check('[value=strength]')
        p.click('[data-cmd=apply]')
        p.wait_for_selector('#themePicker', state='hidden')
        p.click('[data-season=goals]')
        p.fill('#monthForm textarea', 'Сила и координация')
        p.select_option('#monthForm select', 'Подготовительный')
        p.click('#monthForm [type=submit]')
        p.wait_for_selector('.season-goals')
        self.reload()
        july = self.state()['annual'][0]['months'][6]
        self.assertEqual(july['period'], 'Подготовительный')
        self.assertEqual(july['goals'], 'Сила и координация')
        self.assertEqual([w['themeIds'] for w in july['weeks']], [[], [], ['strength'], []])
        self.assertTrue(p.evaluate('!!normState(cl(fullBackup()))'))
        self.assertFalse(p.evaluate("""() => {
            const b=cl(S);
            b.annual[0].months[1].weeks[0].themeIds=['unknown'];
            return !!normState(b)
        }"""))

    def test_existing_plan_and_fixtures(self):
        p = self.page
        p.evaluate("""() => {
            S.annual=[{id:'prior',year:2026,age:'U12',goals:'Стандарты',themeIds:['speed']}];
            S.club.schedule=['U12','U13'].map((age,i)=>({
                id:uid(),date:i?'2026-01-24':'2026-01-17',age,type:'game',eventTitle:'Контроль',
                subject:'Учебная',eventStatus:'plan',time:'',eventNotes:'',place:''}));
            S.club.themes.push({id:'mine',kind:'theory',parentId:'principles',name:'Позиция',ball:''});
            location.hash='annual'
        }""")
        p.click('.open-season')
        p.click('[data-a=annualEdit]')
        p.check('#useSeason')
        self.assertIn('44', p.inner_text('#seasonGames'))
        p.check('#addFixtures')
        p.evaluate("""() => {
            const orig=persistNow;
            persistNow=async()=>{persistNow=orig;return false};
        }""")
        p.click('#planForm [type=submit]')
        p.wait_for_selector('#planError')
        self.assertEqual(len(self.state()['club']['schedule']), 2)
        self.assertNotIn('months', self.state()['annual'][0])
        p.click('#planForm [type=submit]')
        p.wait_for_selector('#planForm', state='hidden')
        self.reload()
        plan, = self.state()['annual']
        self.assertEqual(plan['goals'], 'Стандарты')
        self.assertEqual(plan['themeIds'], ['speed'])
        self.assertIn('mine', plan['months'][1]['weeks'][2]['themeIds'])
        self.assertEqual(len(self.state()['club']['schedule']), 46)
        self.assertEqual(p.locator('.season-events .friendly').count(), 1)
        self.assertEqual(p.locator('.season-events .match').count(), 2)
        p.locator('.season-events .match').first.click()
        self.assertEqual(p.input_value('#calForm [name=date]'), '2026-01-24')
        p.keyboard.press('Escape')
        p.click('[data-mode=year]')
        p.click('[data-slot="0"][data-week="1"][data-kind=physical]')
        p.click('#topicKinds [data-key=physical]')
        p.check('[value=strength]')
        p.click('[data-cmd=apply]')
        p.wait_for_selector('#themePicker', state='hidden')
        self.reload()
        weeks = self.state()['annual'][0]['months'][0]['weeks']
        self.assertEqual(weeks[1]['themeIds'], weeks[0]['themeIds'] + ['strength'])

    def test_two_teams_across_years(self):
        p = self.page
        p.evaluate("location.hash='annual'")
        for team in ('Север', 'Юг'):
            p.click('[data-a=annualAdd]')
            p.fill('#planYear', '2026')
            p.fill('#planTeam', team)
            p.fill('#seasonFrom', '2026-12-15')
            p.fill('#seasonTo', '2026-12-14')
            p.click('#planForm [type=submit]')
            self.assertIn('не раньше', p.inner_text('#planError'))
            p.fill('#seasonTo', '2027-01-20')
            p.click('#planForm [type=submit]')
            p.wait_for_selector('#planForm', state='hidden')
        south, north = self.state()['annual']
        self.assertNotEqual(south['teamId'], north['teamId'])
        p.locator('.annual-list article').filter(has_text='Север').locator('.open-season').click()
        self.assertEqual(p.locator('.season-months button').count(), 2)
        p.click('[data-season=add]')
        self.assertEqual(p.input_value('#calForm [name=date]'), '2026-12-15')
        p.fill('#calForm [name=date]', '2027-01-20')
        p.fill('#calForm [name=eventTitle]', 'Кубок')
        p.click('#calForm [type=submit]')
        p.wait_for_selector('#calForm', state='hidden')
        p.evaluate('''() => {
            const event=S.club.schedule.at(-1);
            for (const date of ['2026-12-14','2027-01-21'])
                S.club.schedule.push({...event,id:uid(),date,eventTitle:'Вне сезона'});
        }''')
        p.click('[data-mode=calendar]')
        self.assertEqual(p.locator('.season-calendar .match').count(), 1)
        p.click('[data-month="0"]')
        self.assertNotIn('Вне сезона', p.inner_text('.season-events'))
        self.assertIn('Кубок', p.inner_text('.season-events'))
        p.click('[data-a=annualEdit]')
        p.fill('#planName', 'Зима')
        p.click('#planForm [type=submit]')
        p.wait_for_selector('#planForm', state='hidden')
        self.reload()
        saved = self.state()['annual'][1]
        for key in ('teamId', 'seasonId'):
            self.assertTrue(saved[key])
            self.assertEqual(saved[key], north[key])
        self.assertTrue(p.evaluate('!!normState(cl(fullBackup()))'))
        p.evaluate("location.hash='annual'")
        p.locator('.annual-list article').filter(has_text='Юг').locator('.open-season').click()
        p.click('[data-month="0"]')
        self.assertNotIn('Кубок', p.inner_text('.season-events'))
