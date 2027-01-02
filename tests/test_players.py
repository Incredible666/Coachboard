"""Профиль игрока: один номер на игрока, сезонные записи — только история."""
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

    def set_number(self, pid, n):
        p = self.page
        p.click(f'[href="#player/{pid}"]')
        p.click('[data-player-action=edit]')
        p.fill('#playerForm [name=number]', str(n))
        p.click('#playerForm [type=submit]')
        p.wait_for_selector('#playerForm', state='detached')

    def test_board_profile_date_team_and_photo(self):
        p = self.page
        self.set_number('one', 14)
        self.assertIn('№ 14', p.inner_text('#playerProfile'))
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
        for team, day in [('north','2026-08-01'), ('south','2026-08-01'), ('north','2026-07-31')]:
            p.click('[data-tactic=context]')
            p.select_option('#tContext [name=team]',team)
            p.fill('#tContext [name=day]',day)
            p.click('#tContext .btn.p')
            p.wait_for_selector('#tContext', state='detached')
            self.assertEqual(p.text_content('.t-token.own b'), '14')
        p.reload()
        p.wait_for_selector('.t-token.own img')
        self.assertEqual(p.text_content('.t-token.own b'), '14')
        self.assertTrue(p.evaluate('!!normState(cl(S))'))

    def test_number_applies_everywhere_and_history(self):
        p = self.page
        self.set_number('one', 8)
        self.assertEqual(p.evaluate("Players.numberAt(S.players[0],'south','2027-01-01')"), 8)
        p.evaluate("""() => {const pl=S.players.find(x=>x.id==='one');const base={planId:'a',seasonId:'season-a',
            teamId:'north',team:'Север',season:'Осень — весна',number:8};
            pl.numbers=[{...base,id:'old1',from:'2026-08-01',to:'2026-12-31'},
              {...base,id:'old2',from:'2027-01-01',to:'2027-01-31'}];}""")
        p.evaluate("location.hash='club'")
        p.wait_for_selector('#players')
        p.click('[href="#player/one"]')
        p.wait_for_selector('.number-line')
        self.assertEqual(p.locator('[data-player-action=change]').count(), 0)
        self.assertEqual(p.locator('[data-player-action=correct]').count(), 0)
        p.evaluate("location.hash='matches/game'")
        p.click('[data-game=squad]')
        self.assertIn('№ 8', p.inner_text('.game-roster'))
        p.evaluate("location.hash='set'")
        snapshot = self.download()
        p.evaluate("S.players=[]")
        self.upload(snapshot)
        self.confirm()
        self.assertEqual(self.state()['players'][0]['number'], 8)
        self.assertTrue(p.evaluate("()=>{const bad=cl(S);bad.players[0].numbers[0].to='2027-01-01';return normState(bad)===null}"))

    def test_number_validation(self):
        p = self.page
        p.click('[href="#player/one"]')
        p.click('[data-player-action=edit]')
        p.evaluate("$('#playerForm [name=number]').removeAttribute('min');$('#playerForm [name=number]').removeAttribute('max')")
        p.fill('#playerForm [name=number]', '100')
        p.click('#playerForm [type=submit]')
        self.assertIn('Проверьте поля', p.inner_text('#playerForm [role=alert]'))
        self.assertIsNone(self.state()['players'][0].get('number'))
        p.fill('#playerForm [name=number]', '15')
        p.click('#playerForm [type=submit]')
        p.wait_for_selector('#playerForm', state='detached')
        self.assertEqual(self.state()['players'][0]['number'], 15)

    def test_search_and_plan_filter(self):
        p = self.page
        self.set_number('one', 8)
        p.evaluate("location.hash='club'")
        p.fill('#playerQuery','8')
        self.assertEqual(p.locator('.player-line a').count(), 1)
        p.fill('#playerQuery','Игрок Б')
        self.assertEqual(p.locator('.player-line a').count(), 1)
        p.fill('#playerQuery','')
        p.select_option('#playerSeason','b')
        self.assertEqual(p.locator('.player-line a').count(), 2)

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