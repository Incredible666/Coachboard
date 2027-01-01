"""Главная, переходы по исходным записям и меню на разных экранах."""
from test_backups import BrowserCase


class Home(BrowserCase):
    def test_schedule_scope_and_links(self):
        p = self.page
        p.evaluate("""() => {
            S.club.planTeams=[{id:'north',name:'Север'},{id:'south',name:'Юг'}];
            const base={age:'U14',teamId:'north'};
            S.annual=[{...base,id:'annual',year:+td().slice(0,4),periods:[],themeIds:[],
                months:MON.map(()=>({goals:'Работа с мячом',period:'',weeks:[]}))}];
            S.meso=[{...newMeso(),...base,from:td(),to:microDate(td(),27),goals:'Первый пас',id:'block'}];
            const doc={...S.docs[0],...base,date:td(),eventTitle:'Контроль мяча',eventStatus:'plan'};
            S.docs=[{...doc,id:'other',time:'09:00',teamId:'south'},
                {...doc,id:'cancel',time:'08:00',eventStatus:'cancel'},
                {...doc,id:'lesson',time:'17:00'},
                {...doc,id:'next',date:microDate(td(),1),time:'15:00'},
                {...doc,id:'past',date:microDate(td(),-1),eventStatus:'done',an:{}}];
            S.club.schedule=[{...base,type:'match',id:'game',date:microDate(td(),3),
                time:'12:00',eventTitle:'Факел',subject:'Официальный',eventNotes:'',place:'Поле',eventStatus:'plan'}];
            location.hash='home';
        }""")
        p.select_option('#homeScope', 'team:north')
        self.assertEqual(p.get_attribute('.next-session a', 'href'), '#doc/lesson')
        self.assertEqual(p.get_attribute('.following', 'href'), '#doc/next')
        p.click('.home-alerts')
        self.assertEqual(p.evaluate('document.activeElement.hash'), '#doc/past')
        self.assertEqual(p.get_attribute('.next-match', 'href'), '#matches/game')
        self.assertIn('Через 3 дня', p.inner_text('.next-match'))
        self.assertIn('Работа с мячом', p.inner_text('[data-widget=goals]'))
        self.assertIn('Первый пас', p.inner_text('[data-widget=goals]'))
        p.click('[data-home=event]')
        self.assertEqual(p.input_value('#calForm [name=teamId]'), 'north')
        self.assertEqual(p.input_value('#calForm [name=age]'), 'U14')
        p.click('#calForm [data-a=mclose]')
        p.click('[data-week-shift="1"]')
        self.assertEqual(p.locator('.week-day.current').count(), 0)
        p.click('[data-week-shift="0"]')
        p.click('.week-day.current')
        self.assertEqual(p.input_value('[data-calendar=period]'), 'day')
        self.assertEqual(p.input_value('[data-calendar=date]'), p.evaluate('td()'))
        self.assertEqual(p.input_value('[data-calendar=teamId]'), 'north')
        self.click_menu('[data-n=home]')
        p.click('.next-session a.btn')
        p.wait_for_selector('body[data-page=doc]')
        self.click_menu('[data-n=home]')
        p.wait_for_selector('.shortcuts a[href="#doc/lesson"]')

    def test_layout_persists_without_editing_records(self):
        p = self.page
        before = self.state()
        p.evaluate('location.hash=""')
        p.click('#homeSettings')
        p.uncheck('#widgetList [data-index="1"] input')
        p.click('#widgetList [data-index="2"] [data-option=wide]')
        p.click('#widgetList [data-index="2"] [data-option=pin]')
        p.click('#homeOptions [type=submit]')
        self.assertEqual(self.state(), before)
        self.reload()
        self.assertEqual(p.get_attribute('.widgets > :first-child', 'data-widget'), 'goals')
        self.assertTrue(p.locator('[data-widget=goals].full').is_visible())
        self.assertFalse(p.locator('.shortcuts').count())
        p.click('#homeSettings')
        p.click('[data-reset-layout]')
        p.click('#homeOptions [type=submit]')
        p.wait_for_selector('.shortcuts')

    def test_drawer_planned_links_and_navigation(self):
        p = self.page
        p.set_viewport_size(dict(width=360, height=740))
        p.click('#menuToggle')
        self.assertTrue(p.evaluate("document.querySelector('#app').inert"))
        p.keyboard.press('Escape')
        self.assertFalse(p.evaluate("document.querySelector('#app').inert"))
        p.click('#menuToggle')
        if not p.evaluate("document.querySelector('#future').open"):
            p.click('#future summary')
        for key in ['fitness', 'video', 'analytics', 'academy']:
            link = f'#future a[href="#planned/{key}"]'
            name = p.get_attribute(link, 'aria-label')
            self.click_menu(link)
            p.wait_for_function("s=>document.querySelector('.plan-preview h2')?.textContent===s", arg=name)
            self.assertEqual(p.get_attribute('#menuToggle', 'aria-expanded'), 'false')
            self.assertEqual(p.get_attribute(link, 'aria-current'), 'page')
            self.assertIn('ROADMAP.md#', p.get_attribute('.plan-preview a[target]', 'href'))
        for width in [360, 820, 1250]:
            p.set_viewport_size(dict(width=width, height=800))
            for route in ['home', 'docs', 'micro', 'meso', 'annual', 'archive', 'calendar',
                          'club', 'medical', 'matches', 'lib', 'set']:
                self.click_menu(f'#nav a[data-n={route}]')
                p.wait_for_selector(f'body[data-page="{route}"]')
                self.assertLessEqual(p.evaluate('document.documentElement.scrollWidth'), width, (width, route))
