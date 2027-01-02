"""Ф2.3. Вымышленные игроки, сроки включительно, продления и решения о возврате."""
from test_backups import BrowserCase


class Medical(BrowserCase):
    def setUp(self):
        super().setUp()
        p = self.page
        p.set_default_timeout(12000)
        p.clock.set_fixed_time('2027-01-01T13:00:00')
        p.evaluate("""() => {
            S.club.planTeams=[{id:'north',name:'Север'},{id:'south',name:'Юг'}];
            S.players=[{id:'one',name:'Игрок А',gk:false},
              {id:'two',name:'Игрок Б',gk:false,stays:[{teamId:'south',from:'',to:''}]}];
            S.docs=[{...mkDoc(td(),'U14'),id:'doc',teamId:'north'}];
            S.club.schedule=[{type:'match',id:'game',teamId:'north',date:'2027-01-04',age:'U14',time:'10:00',
               subject:'Кубок',place:'Поле',eventTitle:'Север — Юг',eventNotes:'',eventStatus:'plan'}];
            window.testDoc=(id,from,to,decision='group')=>({id,from,to,decision,next:'',kind:'certificate',limits:[]});
            location.hash='medical';
        }""")
        p.wait_for_selector('#medical')

    def confirm_form(self):
        p = self.page
        if p.locator('#medConfirm').is_visible():
            p.check('#medForm [name=confirmed]')
        p.click('#medForm [type=submit]')
        p.wait_for_selector('#medForm', state='detached')

    def test_expiry_intervals_renewal_and_unknown_dates(self):
        p = self.page
        p.evaluate("""() => {
            const d=testDoc('d','2026-09-01','2027-01-31');
            S.players[0].medical={documents:[d],cases:[]};
            window.at=date=>Medical.assess(S.players[0],date);
            window.bucket=date=>at(date).alerts.map(a=>a.bucket);
            render();
        }""")
        self.assertEqual(p.evaluate("at('2026-08-31').status"),'review')
        for date, expected in [('2026-12-31',[]),('2027-01-01',[30]),('2027-01-16',[30]),
                               ('2027-01-17',[14]),('2027-01-24',[7]),('2027-01-31',[7]),('2027-02-01',[0])]:
            self.assertEqual(p.evaluate("date=>bucket(date)",date),expected)
        self.assertEqual(p.evaluate("at('2027-01-31').status"),'group')
        self.assertEqual(p.evaluate("at('2027-02-01').status"),'out')
        p.evaluate("location.hash='home'")
        p.click('[data-widget=attention] [data-med=due]')
        p.wait_for_selector('a.med-row')
        self.assertEqual(p.locator('a.med-row').count(),1)
        p.click('a.med-row')
        p.click('[data-med=read]')
        p.wait_for_selector('[data-med=read]',state='detached')
        self.assertEqual(p.evaluate("bucket('2027-01-10')"),[])
        self.assertEqual(p.evaluate("bucket('2027-01-17')"),[14])
        self.reload()
        self.assertFalse(p.locator('[data-med=read]').count())
        p.click('[data-med=document]')
        p.select_option('#medForm [name=kind]', 'exam')
        p.fill('#medForm [name=from]', '2027-02-01')
        p.fill('#medForm [name=to]', '2027-07-01')
        p.fill('#medForm [name=next]', '2027-03-10')
        p.select_option('#medForm [name=decision]', 'individual')
        self.confirm_form()
        self.assertEqual(p.locator('.med-panel>.med-record').count(),2)
        p.evaluate("window.at=date=>Medical.assess(S.players[0],date)")
        self.assertEqual(p.evaluate("at('2027-01-24').alerts"),[])
        self.assertEqual(p.evaluate("at('2027-01-31').status"),'group')
        self.assertEqual(p.evaluate("at('2027-02-01').status"),'individual')
        self.assertEqual(p.evaluate("at('2027-03-04').alerts[0].key"),'next')
        p.evaluate("""S.players[0].medical.documents.push({...S.players[0].medical.documents[0],
            id:'d3',from:'2027-03-05',to:''})""")
        self.assertEqual(p.evaluate("at('2027-03-05').status"),'review')
        self.assertIn('Срок не указан',p.evaluate("at('2027-03-05').details"))

    def test_journal_recovery_and_backup(self):
        p = self.page
        p.set_viewport_size(dict(width=360,height=800))
        p.click('[href="#medical/one"]')
        p.click('[data-med=document]')
        p.fill('#medForm [name=to]','2026-12-31')
        p.click('#medForm [type=submit]')
        self.assertIn('раньше',p.inner_text('#medForm [role=alert]'))
        p.fill('#medForm [name=to]','2027-12-31')
        p.select_option('#medForm [name=decision]','group')
        self.confirm_form()
        p.click('[data-med=case]')
        p.select_option('#medForm [name=kind]','illness')
        p.fill('#medForm [name=to]','2027-01-04')
        self.confirm_form()
        self.assertIn('Недоступен',p.inner_text('.med-current-status'))
        self.assertIn('Ограничение по 04.01.27',p.inner_text('.med-current-status'))
        self.assertIn('Допуск по 31.12.27',p.inner_text('.med-current-status'))
        self.assertEqual(p.evaluate("Medical.term(Medical.assess(S.players[0]))"),'По 31.12.27')
        p.fill('#medDate','2027-01-05')
        self.assertIn('Уточнить',p.inner_text('.med-current-status'))
        p.click('[data-med=step]')
        p.select_option('#medForm [name=stage]','rehab')
        p.check('#medForm [value=contact]')
        self.confirm_form()
        self.assertIn('Индивидуально',p.inner_text('.med-current-status'))
        self.assertIn('Без контакта',p.inner_text('.med-current-status'))
        p.click('[data-med=step]')
        p.select_option('#medForm [name=stage]','group')
        p.fill('#medForm [name=from]','2027-01-10')
        self.confirm_form()
        p.fill('#medDate','2027-01-10')
        self.assertIn('Общая группа',p.inner_text('.med-current-status'))
        self.assertTrue(p.evaluate("document.body.scrollWidth <= innerWidth"))
        p.evaluate("location.hash='set'")
        saved=self.download()
        p.evaluate("delete S.players[0].medical")
        self.upload(saved)
        self.confirm()
        self.reload()
        self.assertEqual(self.state()['players'][0]['medical'],saved['players'][0]['medical'])
        self.assertTrue(p.evaluate("""() => {
            const bad=cl(S);
            bad.players[0].medical.cases[0].steps[1].from='2025-02-29';
            if(normState(bad))return false;
            const extra=cl(S);
            extra.players[0].medical.documents[0].diagnosis='invalid';
            return !normState(extra) && !!normState(cl(S));
        }"""))
        p.evaluate("location.hash='player/one'")
        p.wait_for_selector('.med-profile')
        self.assertNotIn('Болезнь',p.inner_text('#playerProfile'))
        self.assertIn('Недоступен',p.inner_text('.med-profile'))
        p.click('.med-profile')
        self.assertIn('Болезнь',p.inner_text('#medical'))

    def test_event_date_privacy_and_membership(self):
        p = self.page
        p.evaluate("""() => {
            S.players[0].medical={documents:[testDoc('d','2026-09-01','2027-01-03')],cases:[
              {id:'c',kind:'injury',steps:[{id:'x',from:'2027-01-05',to:'',limits:['match'],stage:'individual'}]}]};
            location.hash='club';
        }""")
        self.assertIn('Общая группа',p.locator('.med-chip').first.inner_text())
        self.click_menu('#newBtn')
        p.select_option('#newSession [name=teamId]','north')
        self.assertEqual(p.locator('#newSession .med-warnings').count(),0)
        p.fill('#nd','2027-01-05')
        p.click('#newSession .med-warnings summary')
        self.assertIn('Нет действующего допуска',p.inner_text('.med-warnings'))
        self.assertNotIn('Игрок Б',p.inner_text('.med-warnings'))
        self.assertNotIn('Травма',p.inner_text('.med-warnings'))
        p.click('#newSession [data-a=mclose]')
        p.evaluate("location.hash='matches/game'")
        p.click('[data-game=squad]')
        self.assertIn('Нет действующего допуска',p.inner_text('.game-roster'))
        p.select_option('[data-roster=one]','start')
        p.wait_for_selector('.game-body .med-warnings')
        p.click('[data-game=edit]')
        self.assertIn('Недоступны',p.inner_text('#calForm .med-warnings'))
        p.fill('#calForm [name=date]','2027-01-03')
        self.assertEqual(p.locator('#calForm .med-warnings').count(),0)
        p.click('#calForm .ma .btn.p')
        p.wait_for_selector('#calForm',state='detached')
        self.assertEqual(p.input_value('[data-roster=one]'),'start')
        self.assertEqual(p.locator('.game-body .med-warnings').count(),0)
        self.assertNotIn('Травма',p.inner_text('#game'))
        p.evaluate("location.hash='doc/doc'")
        p.fill('[data-b="s|date"]','2027-01-05')
        p.click('#medSession summary')
        self.assertIn('Без матчей',p.inner_text('#medSession'))
        self.assertNotIn('Травма',p.inner_text('#medSession'))
        self.assertTrue(p.evaluate("""() => {
            PR=true;
            try {return !/med-warnings|Без матчей|Нет действующего допуска/.test(form(S.docs[0]))}
            finally {PR=false}
        }"""))

    def test_cancel_failure_edit_delete_and_legacy_link(self):
        p = self.page
        p.evaluate("location.hash='planned/medical'")
        p.wait_for_function("location.hash==='#medical'")
        p.click('#medRows a[href="#medical/one"]')
        p.click('[data-med=document]')
        p.fill('#medForm [name=to]','2027-03-10')
        p.evaluate("window.writeState=persistNow;persistNow=async()=>false")
        p.click('#medForm [type=submit]')
        self.assertIn('не сохранены',p.inner_text('#medForm [role=alert]'))
        self.assertNotIn('medical',self.state()['players'][0])
        p.evaluate("persistNow=window.writeState")
        self.confirm_form()
        self.assertEqual(len(self.state()['players'][0]['medical']['documents']),1)
        p.click('[data-med=editDoc]')
        p.fill('#medForm [name=to]','2027-04-10')
        self.confirm_form()
        p.click('[data-med=editDoc]')
        p.click('#medForm [data-med=remove]')
        p.click('[data-a=cfyes]')
        p.wait_for_selector('[data-med=editDoc]',state='detached')
        self.assertEqual(self.state()['players'][0]['medical']['documents'],[])


    def test_calendar_match_restriction_only(self):
        p = self.page
        p.evaluate("""() => {
            const d=testDoc('d','2026-09-01','2027-07-01');
            d.limits=['match'];
            S.players[0].medical={documents:[d],cases:[]};
            Calendar.openDay('2027-01-04','north','U14');
        }""")
        p.wait_for_selector('.cal-event .med-indicator')
        self.assertIn('Проверить допуск',p.get_attribute('.cal-event.match','aria-label'))
        p.click('.cal-event.match')
        p.click('#calForm .med-warnings summary')
        self.assertIn('Без матчей',p.inner_text('#calForm .med-warnings'))
        self.assertIn('Недоступен',p.inner_text('#calForm .med-warnings'))
        p.click('#calForm [data-a=mclose]')
        p.evaluate("location.hash='matches/game'")
        p.click('[data-game=squad]')
        self.assertIn('Недоступен',p.locator('.game-roster label').first.inner_text())
        self.assertEqual(p.evaluate("Medical.assess(S.players[0],'2027-01-04').status"),'group')

    def test_mobile_filters_and_overlapping_decisions(self):
        p = self.page
        p.set_viewport_size(dict(width=390,height=844))
        p.evaluate("""() => {
            const step=(id,stage,from)=>({id,from,to:'',limits:[],stage});
            S.players[0].medical={documents:[testDoc('d','2026-02-01','2027-01-08')],cases:[
              {id:'a',kind:'injury',steps:[step('s','out','2026-12-20'),step('g','group','2027-01-02')]},
              {id:'b',kind:'illness',steps:[step('s','rehab','2026-12-21'),step('g','group','2027-01-05')]}]};
            render();
        }""")
        p.select_option('#medFilter','due')
        self.assertEqual(p.locator('a.med-row').count(),1)
        self.assertIn('Недоступен',p.inner_text('a.med-row'))
        p.fill('#medDate','2027-01-02')
        self.assertIn('Индивидуально',p.inner_text('a.med-row'))
        p.fill('#medDate','2027-01-05')
        self.assertIn('Общая группа',p.inner_text('a.med-row'))
        p.fill('#medDate','2027-01-09')
        self.assertIn('Нет действующего допуска',p.inner_text('a.med-row'))
        p.select_option('#medFilter','all')
        p.fill('#medSearch','игрок б')
        self.assertEqual(p.locator('a.med-row').count(),1)
        self.assertIn('Уточнить',p.inner_text('a.med-row'))
        self.assertTrue(p.evaluate("document.body.scrollWidth <= innerWidth"))
        self.assertTrue(p.evaluate("!!normState(cl(S))"))
        self.assertFalse(p.evaluate("!!Medical.warnings({...S.docs[0],eventStatus:'cancel'})"))
        self.assertFalse(p.evaluate("!!Medical.warnings({date:td(),type:'off'})"))
