"""Профили и история номеров на границах сезонов."""
from test_backups import BrowserCase


class Players(BrowserCase):
    def setUp(self):
        super().setUp()
        p = self.page
        p.set_default_timeout(9000)
        p.evaluate("""() => {
            S.club.planTeams=[{id:'north',name:'Север'},{id:'south',name:'Юг'}];
            const base={age:'U14',teamId:'north',year:2026,from:'2026-08-01',to:'2027-06-30',themeIds:[]};
            S.annual=[{...base,id:'a',seasonId:'season-a',name:'Осень — весна'},
                {...base,id:'b',seasonId:'season-b',teamId:'south',name:'Зимний сезон'},
                {...base,id:'c',seasonId:'season-c',year:2027,from:'2027-08-01',to:'2028-06-30',name:'Следующий сезон'}];
            S.players=[{id:'one',name:'Игрок А',year:'2014',gk:false},{id:'two',name:'Игрок Б',year:'2013',gk:true}];
            S.docs[0].roster=[{pid:'one',name:'Игрок А',gk:false}];
            S.club.schedule=[{type:'match',id:'game',teamId:'north',date:'2026-12-31',age:'U14',time:'10:00',
              subject:'Кубок',place:'Поле',eventTitle:'Олимп',eventNotes:'',eventStatus:'plan'}];
            location.hash='club';
        }""")
        p.wait_for_selector('#players')

    def number(self, plan, n, start, change=False):
        p = self.page
        p.locator('[data-player-action=change]' if change else '[data-player-action=add]').first.click()
        p.select_option('#numberForm [name=plan]', plan)
        p.fill('#numberForm [name=number]', str(n))
        p.fill('#numberForm [name=from]', start)
        p.click('#numberForm [type=submit]')

    def test_board_profile_date_team_and_photo(self):
        p = self.page
        p.click('[href="#player/one"]')
        self.number('a', 14, '2026-08-01')
        p.wait_for_selector('#numberForm', state='detached')
        image = p.locator('.profile-top').screenshot()
        p.click('[data-player-action=edit]')
        p.set_input_files('[name=portrait]', {'name':'test.png','mimeType':'image/png','buffer':image})
        p.click('#playerForm [type=submit]')
        p.wait_for_selector('.player-avatar')
        p.evaluate("location.hash='club/tactics'")
        p.click('[data-tactic=settings]')
        p.check('#tSettings [name=photos]')
        p.click('#tSettings .btn.p')
        p.wait_for_selector('#tSettings', state='detached')
        for team, day, expected in [('north','2026-08-01','14'), ('south','2026-08-01','–'),
                                    ('north','2026-07-31','–'), ('north','2026-08-01','14')]:
            p.click('[data-tactic=context]')
            p.select_option('#tContext [name=team]',team)
            p.fill('#tContext [name=day]',day)
            p.click('#tContext .btn.p')
            p.wait_for_selector('#tContext', state='detached')
            self.assertEqual(p.text_content('.t-token.own b'), expected)
        p.reload()
        p.wait_for_selector('.t-token.own img')
        self.assertEqual(p.text_content('.t-token.own b'), '14')
        self.assertTrue(p.evaluate('!!normState(cl(S))'))

    def test_numbers_and_history(self):
        p = self.page
        p.click('[href="#player/one"]')
        self.number('a', 8, '2026-08-01')
        p.wait_for_selector('.number-line')
        self.number('a', 10, '2027-01-01', True)
        p.wait_for_selector('.number-line:nth-of-type(3)')
        self.number('b', 8, '2027-02-01', True)
        p.wait_for_selector('#numberForm', state='detached')
        self.number('c', 8, '2027-08-01')
        p.wait_for_selector('#numberForm', state='detached')
        self.reload()
        rows = self.state()['players'][0]['numbers']
        self.assertEqual([(n['seasonId'], n['number'], n['to']) for n in rows],
                         [('season-a', 8, '2026-12-31'), ('season-a', 10, '2027-01-31'),
                          ('season-b', 8, '2027-06-30'), ('season-c', 8, '2028-06-30')])
        self.assertEqual(p.evaluate("Players.numberAt(S.players[0],'north','2027-01-01')"), 10)
        self.assertIsNone(p.evaluate("Players.numberAt(S.players[0],'north','2027-02-01')"))
        p.evaluate("location.hash='matches/game'")
        p.click('[data-game=squad]')
        self.assertIn('№ 8', p.inner_text('.game-roster'))
        p.evaluate("location.hash='set'")
        snapshot = self.download()
        p.evaluate("S.players=[]")
        self.upload(snapshot)
        self.confirm()
        self.assertEqual(self.state()['players'][0]['numbers'], rows)
        self.assertTrue(p.evaluate("()=>{const bad=cl(S);bad.players[0].numbers[0].to='2027-01-01';return normState(bad)===null}"))

    def test_duplicate_number_dates_and_teams(self):
        p = self.page
        p.click('[href="#player/one"]')
        self.number('a', 9, '2026-08-01')
        p.wait_for_selector('.number-line')
        p.click('[data-player-action=correct]')
        p.fill('#numberForm [name=to]', '2026-12-31')
        p.click('#numberForm [type=submit]')
        p.wait_for_selector('#numberForm', state='detached')
        p.click('.player-back a')
        p.click('[href="#player/two"]')
        self.number('a', 9, '2026-12-31')
        self.assertIn('уже занят', p.inner_text('#numberForm [role=alert]'))
        p.fill('#numberForm [name=from]', '2027-01-01')
        p.click('#numberForm [type=submit]')
        p.wait_for_selector('.number-line')
        self.number('b', 9, '2026-08-01')
        p.wait_for_selector('#numberForm', state='detached')
        self.assertEqual(len(self.state()['players'][1]['numbers']), 2)
        p.click('.player-back a')
        p.select_option('#playerSeason','b')
        self.assertEqual(p.locator('.player-line a').count(), 1)

    def test_profile_from_training_and_mobile(self):
        p = self.page
        p.set_viewport_size(dict(width=360,height=800))
        p.evaluate("location.hash='doc/'+S.docs[0].id")
        p.locator('.sheet-player').first.click()
        self.assertIn('2014 г.', p.inner_text('#playerProfile'))
        p.click('[data-player-action=edit]')
        p.fill('#playerForm [name=birth]', '2014-11-15')
        p.select_option('#playerForm [name=position]', 'ЦП')
        p.check('#playerForm input[value=ЛП]')
        p.select_option('#playerForm [name=foot]', 'Левая')
        p.fill('#playerForm [name=note]', 'Видит поле')
        self.assertTrue(p.evaluate("$('#playerForm').scrollWidth <= $('#playerForm').clientWidth"))
        p.click('#playerForm [type=submit]')
        p.wait_for_selector('#playerForm', state='detached')
        self.reload()
        self.assertIn('15.11.2014', p.inner_text('#playerProfile'))
        self.assertEqual(self.state()['players'][0]['scout']['foot'],'Левая')
        self.assertTrue(p.evaluate("document.body.scrollWidth <= innerWidth"))
        p.click('.player-back a[href^="#doc"]')
        p.wait_for_selector('.sheet-player')
        p.evaluate("location.hash='club'")
        p.fill('#playerQuery','ЦП')
        self.assertEqual(p.locator('.player-line a').count(), 1)
        p.click('[data-a=padd]')
        p.fill('#playerForm [name=name]', 'Игрок В')
        p.select_option('#playerForm [name=position]', 'ВР')
        p.click('#playerForm [type=submit]')
        p.wait_for_selector('#playerProfile')
        self.assertTrue(self.state()['players'][-1]['gk'])
