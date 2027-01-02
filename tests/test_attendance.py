"""Посещение и объём разделены. Используются только вымышленные профили."""
from test_backups import BrowserCase


class Attendance(BrowserCase):
    def setUp(self):
        super().setUp()
        p = self.page
        p.set_default_timeout(12000)
        p.clock.set_fixed_time("2027-01-03T14:00:00")
        p.evaluate("""() => {
            S.club.planTeams=[{id:'north',name:'Север'},{id:'south',name:'Юг'}];
            S.annual=[{id:'a',seasonId:'season',age:'U14',teamId:'north',year:2026,
                from:'2026-08-01',to:'2027-06-30',name:'Сезон',themeIds:[]}];
            S.players=Array.from({length:6},(_,i)=>({id:'p'+i,name:'Игрок '+i,gk:false}));
            S.docs=[{...mkDoc(td(),'U14'),id:'doc',teamId:'north',duration:'60'}];
        }""")

    def test_participation_time_and_periods(self):
        p = self.page
        p.evaluate("""() => {
            const make=(offset,a,status='done',teamId='north')=>({...S.docs[0],id:'d'+offset+status+teamId,
              date:microDate(td(),offset),eventStatus:status,teamId,roster:[{pid:'p0',attendance:a}]});
            const full={status:'full',mode:'group'},miss={status:'absent',reason:'invalid'};
            S.docs=[make(0,{status:'partial',mode:'individual',actual:30}),make(-1,full),
              make(-2,{status:'full',mode:'rehab'}),make(-3,full),make(-4,{status:'excused'}),
              make(-4,miss,'cancel'),make(-4,miss,'plan'),make(1,miss),make(-7,miss),
              make(-10,miss,'done','south'),make(-180,miss)];
            location.hash='club';
        }""")
        p.select_option('#attPeriod', 'week')
        chip = p.locator('[data-att-player=p0]')
        self.assertIn('100%', chip.inner_text())
        self.assertIn('210 / 240 мин', chip.inner_text())
        chip.click()
        self.assertIn('4 из 4', p.inner_text('.att-metrics'))
        self.assertIn('87,5%', p.inner_text('.att-metrics'))
        p.keyboard.press('Escape')
        for period, expected in [('month','150 / 180'), ('year','150 / 180'), ('season','210 / 300')]:
            p.select_option('#attPeriod', period)
            self.assertIn(expected, chip.inner_text())
        p.click('[href="#player/p0"]')
        self.assertIn('Неуважительная', p.inner_text('.att-metrics'))
        p.select_option('#attPeriod', 'month')
        p.fill('#attDate','2026-12-01')
        self.assertIn('1 из 3', p.inner_text('.att-metrics'))
        self.assertEqual(p.evaluate("Attendance.bounds('month','2024-02-13').to"),'2024-02-29')
        self.assertEqual(p.evaluate("Attendance.bounds('week',td()).from"),'2026-12-28')

    def test_mobile_editor_backup_and_duplicate(self):
        p = self.page
        p.set_viewport_size(dict(width=360,height=800))
        p.evaluate("location.hash='doc/doc'")
        p.click('.dt [data-att-doc]')
        self.assertIn('Не отмечено · 6',p.inner_text('#attCount'))
        self.assertTrue(p.evaluate("$('#attForm').scrollWidth <= $('#attForm').clientWidth"))
        p.select_option('#attForm [name=eventStatus]','done')

        def field(i, key):
            return p.locator(f'[data-index="{i}"] [data-field={key}]')

        field(0,'status').select_option('partial')
        field(0,'detail').select_option('individual')
        field(0,'actual').fill('65')
        field(1,'status').select_option('absent')
        field(1,'detail').select_option('illness')
        field(2,'status').select_option('excused')
        field(3,'plan').fill('40')
        p.click('#attBulk')
        field(3,'detail').select_option('rehab')
        p.click('#attForm [type=submit]')
        self.assertIn('меньше плана',p.inner_text('#attForm [role=alert]'))
        field(0,'actual').fill('30')
        p.click('#attForm [type=submit]')
        p.wait_for_selector('#attForm',state='detached')
        self.reload()
        self.assertIn('30 / 60',p.inner_text('.fti'))
        self.assertIn('Болезнь',p.inner_text('.fti'))
        p.fill('[data-b="s|duration"]','70')
        self.assertEqual(p.locator('.att-time').first.inner_text(),'30 / 70')
        self.assertIn('40 / 40',p.inner_text('.fti'))
        self.assertTrue(p.evaluate("""() => {
            PR=true;
            try {
                const html=form(S.docs[0]);
                return html.includes("30 / 70") && html.includes("Индивидуально") &&
                    html.includes("Болезнь") && !html.includes("data-att-doc");
            } finally {PR=false}
        }"""))
        saved = self.state()['docs'][0]
        self.assertEqual(saved['eventStatus'], 'done')
        self.assertEqual([r['attendance']['status'] for r in saved['roster']],
                         ['partial','absent','excused','full','full','full'])
        self.assertEqual(saved['roster'][3]['attendance'],dict(status='full',plan=40,mode='rehab'))
        self.assertEqual(p.evaluate("sDoc(S.docs[0]).roster[0].attendance"),saved['roster'][0]['attendance'])
        self.assertTrue(p.evaluate("()=>{const bad=cl(S);bad.docs[0].roster[0].attendance.actual=-1;return !normState(bad)}"))
        p.evaluate("location.hash='set'")
        snapshot = self.download()
        p.evaluate("S.docs=[]")
        self.upload(snapshot)
        self.confirm()
        self.assertEqual(self.state()['docs'][0]['roster'],saved['roster'])
        p.evaluate("location.hash='docs'")
        p.click('[data-a=ddup][data-id=doc]')
        self.assertTrue(p.evaluate("S.docs[0].roster.every(r=>Attendance.mark(r).status==='unset')"))

    def test_legacy_conflicts_empty_and_unknown_duration(self):
        p = self.page
        p.evaluate("""() => {
            const d=S.docs[0];
            d.eventStatus='done';d.duration='';d.time='10:00';
            d.roster=[{was:true},{not:true,inj:true},{was:true,not:true},{},{grp:true},{was:true,ill:true}]
              .map((r,i)=>({...r,pid:'p'+i,name:'Игрок '+i}));
            location.hash='club';
        }""")
        p.click('[data-att-player=p2]')
        self.assertIn('Нет данных',p.inner_text('.att-metrics'))
        self.assertIn('Проверить отметки · 1',p.inner_text('.att-note'))
        p.keyboard.press('Escape')
        p.click('[data-att-player=p0]')
        self.assertIn('Без плана · 1',p.inner_text('.att-note'))
        p.keyboard.press('Escape')
        result = p.evaluate("()=>{const {recent,...t}=Attendance.last(S.docs);return t}")
        self.assertEqual([result[k] for k in ('visits','missed','unset','conflict')],[1,1,1,3])
        self.assertEqual(result['why'], {'injury':1})
        self.assertEqual(p.evaluate("Attendance.duration({time:'09:45 – 10:30'})"),45)
        p.evaluate("location.hash='doc/doc'")
        p.locator('.att-sheet').first.click()
        p.click('#attBulk')
        p.click('#attForm [type=submit]')
        p.wait_for_selector('#attForm',state='detached')
        self.assertEqual(p.evaluate("S.docs[0].roster.map(r=>Attendance.mark(r).status)"),
                         ['full','absent','conflict','full','conflict','conflict'])
        self.assertTrue(p.evaluate("S.docs[0].roster[2].was && S.docs[0].roster[2].not"))

    def test_team_dates_inclusive(self):
        p = self.page
        p.evaluate("""() => {
            S.docs=[0,1,2,3,4].map(i=>({...S.docs[0],date:microDate(td(),-i),id:'t'+i,
                teamId:i===2?'south':'north',eventStatus:'done',roster:[{pid:'p0',was:true}]}));
            location.hash='player/p0';
        }""")
        p.click('[data-player-action=edit]')
        p.click('#attAddStay')
        p.select_option('#attStays [name=team]', 'north')
        p.fill('#attStays [name=from]', '2026-12-31')
        p.fill('#attStays [name=to]', '2027-01-02')
        p.click('#playerForm [type=submit]')
        p.wait_for_selector('#playerForm',state='detached')
        p.select_option('#attPeriod','week')
        self.assertIn('2 из 2',p.inner_text('.att-metrics'))
        self.assertTrue(p.evaluate('!!normState(cl(S))'))
        p.click('.player-back a')
        p.select_option('#playerSeason','a')
        self.assertEqual(p.locator('.player-line input[data-id=p0]').count(),1)
        self.assertIn('120 / 120',p.inner_text('[data-att-player=p0]'))


    def test_save_failure_and_cancel_leave_session_intact(self):
        p = self.page
        p.evaluate("location.hash='docs'")
        p.click('[data-att-doc=doc]')
        p.click('#attBulk')
        p.select_option('#attForm [name=eventStatus]', 'done')
        p.evaluate("persistNow=async()=>false")
        p.click('#attForm [type=submit]')
        self.assertIn('Не удалось сохранить',p.inner_text('#attForm [role=alert]'))
        self.assertIn('Были · 6',p.inner_text('#attCount'))
        p.click('#attForm [data-a=mclose]')
        self.assertEqual(p.evaluate("S.docs[0].eventStatus"),'plan')
        self.assertTrue(p.evaluate("S.docs[0].roster.every(r=>!r.was && !r.attendance)"))
