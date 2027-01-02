"""Сетка подготовки и события месяца в годовом плане."""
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
        self.assertEqual(p.locator('#season [data-mode]').all_text_contents(), ['Месяц', 'Весь год'])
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
        self.assertEqual(p.locator('#season [data-mode]').all_text_contents(), ['Месяц', 'Весь год'])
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
        p.wait_for_selector('.season-months button')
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
        p.click('[data-month="11"]')
        self.assertNotIn('Вне сезона', p.inner_text('.season-events'))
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

    def test_inclusive_periods_and_gaps(self):
        p = self.page
        p.set_viewport_size(dict(width=390, height=844))
        p.evaluate("""() => {
            S.annual=[{id:'one',year:2026,from:'2026-08-03',to:'2026-09-10',age:'U12'}];
            location.hash='annual/one'
        }""")
        new = '[data-season=period]:not([data-period])'
        save = '#periodForm [type=submit]'
        p.click(new)
        self.assertEqual(p.input_value('#periodForm [name=from]'), '2026-08-03')
        self.assertEqual(p.input_value('#periodForm [name=to]'), '2026-08-31')
        p.select_option('#periodForm select', 'Подготовительный')
        p.fill('#periodForm textarea', 'Скорость и координация')
        p.fill('#periodForm [name=to]', '2026-08-02')
        self.assertFalse(p.evaluate("periodForm.checkValidity()"))
        p.fill('#periodForm [name=to]', '2026-08-14')
        p.evaluate("""() => {
            const original=persistNow;
            persistNow=async()=>{persistNow=original;return false};
        }""")
        p.click(save)
        p.wait_for_selector('#periodForm [role=alert]')
        self.assertNotIn('periods', self.state()['annual'][0])
        p.click(save)
        p.wait_for_selector('[data-period]')
        p.click(new)
        self.assertEqual(p.input_value('#periodForm [name=from]'), '2026-08-15')
        p.select_option('#periodForm select', 'Соревновательный')
        p.fill('#periodForm [name=from]', '2026-08-14')
        p.click(save)
        self.assertIn('Подготовительный', p.inner_text('#periodForm [role=alert]'))
        p.fill('#periodForm [name=from]', '2026-08-15')
        p.fill('#periodForm [name=to]', '2026-09-03')
        p.click(save)
        p.wait_for_selector('#periodForm', state='hidden')
        self.assertEqual(p.locator(new).count(), 0)
        self.assertEqual(p.locator('[data-period]').count(), 2)
        original = self.state()['annual'][0]['periods']
        p.locator('[data-period]').last.click()
        p.fill('#periodForm [name=from]', '2026-08-17')
        p.click(save)
        p.wait_for_selector('#periodForm', state='hidden')
        p.click(new)
        self.assertEqual(p.input_value('#periodForm [name=from]'), '2026-08-15')
        self.assertEqual(p.input_value('#periodForm [name=to]'), '2026-08-16')
        p.select_option('#periodForm select', 'Переходный')
        p.fill('#periodForm [name=to]', '2026-08-15')
        p.click(save)
        p.wait_for_selector('#periodForm', state='hidden')
        self.reload()
        a, b, c = self.state()['annual'][0]['periods']
        self.assertEqual((a, c['id']), (original[0], original[1]['id']))
        self.assertEqual(b['from'], b['to'])
        self.assertIn('Скорость и координация', p.inner_text('.season-periods'))
        self.assertTrue(p.evaluate('document.documentElement.scrollWidth <= innerWidth'))
        p.click('[data-a=annualEdit]')
        p.fill('#seasonTo', '2026-09-02')
        p.click('#planForm [type=submit]')
        self.assertIn('Соревновательный', p.inner_text('#planError'))
        p.keyboard.press('Escape')
        p.click('[data-month="8"]')
        self.assertEqual(p.locator('[data-period]').count(), 1)
        p.click('[data-mode=year]')
        self.assertEqual(p.locator('[data-period]').count(), 3)
        p.locator('[data-period]').nth(1).click()
        p.click('[data-delete-period]')
        p.click('[data-a=cfyes]')
        p.wait_for_function('S.annual[0].periods.length===2')
        self.reload()
        self.assertEqual(self.state()['annual'][0]['periods'], [a, c])

    def test_periods_in_calendar_by_team(self):
        p = self.page
        p.evaluate("""() => {
            S.docs=[];
            S.club.planTeams=[{id:'a',name:'Север'},{id:'b',name:'Юг'}];
            S.annual=S.club.planTeams.map(({id})=>({id,teamId:id,age:'U12',year:2026,
                from:'2026-12-01',to:'2027-01-31',periods:[{id:'winter',from:'2026-12-29',
                to:'2027-01-03',name:'Переходный',goals:id==='a'?'Гибкость':'Баланс'}]}));
            S.club.schedule=['a','b','',''].map((teamId,i)=>({
                id:'item'+i,date:'2027-01-02',age:i===3?'U11':'U12',teamId,type:i<2?'match':'off',
                eventTitle:['Кубок','Спарринг','Отдых','Отпуск'][i],
                subject:'',eventStatus:'plan',time:'',eventNotes:'',place:''}));
            location.hash='annual/a'
        }""")
        p.click('[data-month="0"]')
        self.assertEqual(p.locator('.season-events [data-event]').count(), 2)
        p.click('[data-season=calendar]')
        p.wait_for_selector('.cal-periods')
        self.assertEqual(p.input_value('[data-calendar=teamId]'), 'a')
        self.assertEqual(p.input_value('[data-calendar=date]'), '2027-01-01')
        self.assertEqual(p.locator('.cal-periods a').count(), 1)
        self.assertIn('Гибкость', p.inner_text('.cal-periods'))
        self.assertIn('29.12.26 – 03.01.27', p.inner_text('.cal-periods'))
        self.assertEqual(p.locator('.cal-event').count(), 2)
        self.assertEqual(p.locator('.cal-day[data-day="2027-01-03"] .cal-period.last').count(), 1)
        self.assertEqual(p.locator('.cal-day[data-day="2027-01-04"] .cal-period').count(), 0)
        p.click('.cal-day[data-day="2027-01-04"] [data-cal=new]')
        self.assertEqual(p.input_value('#calForm [name=teamId]'), 'a')
        p.keyboard.press('Escape')
        p.select_option('[data-calendar=teamId]', 'b')
        self.assertIn('Баланс', p.inner_text('.cal-periods'))
        self.assertNotIn('Гибкость', p.inner_text('.cal-periods'))
        self.assertNotIn('Кубок', p.inner_text('.cal-grid'))
        self.assertIn('Спарринг', p.inner_text('.cal-grid'))
        p.click('.cal-event.match')
        p.fill('#calForm [name=date]', '2027-01-05')
        p.click('#calForm [type=submit]')
        p.wait_for_selector('.cal-day[data-day="2027-01-05"] .cal-event.match')
        p.set_viewport_size(dict(width=390, height=844))
        self.assertTrue(p.evaluate('document.documentElement.scrollWidth <= innerWidth'))
        p.click('[data-cal=view][data-value=list]')
        self.assertEqual(p.locator('.cal-event').count(), 2)
        p.click('.cal-periods a')
        p.wait_for_selector('.season-periods')
        self.assertIn('Юг', p.text_content('#season h2'))
        self.assertEqual(p.get_attribute('[data-month="0"]', 'aria-pressed'), 'true')
        self.assertIn('05.01.27', p.inner_text('.season-events .match'))
        p.click('[data-mode=year]')
        self.assertIn('Игры и матчи · 1', p.inner_text('.season-periods'))
        self.assertIn('Выходные и отпуска · 1', p.inner_text('.season-periods'))
        self.assertEqual(len(self.state()['club']['schedule']), 4)

    def test_legacy_month_periods_and_backup(self):
        p = self.page
        p.evaluate("""() => {
            const months=MON.map(()=>({goals:'',period:'',weeks:[0,1,2,3].map(()=>({themeIds:[]}))}));
            months[11].goals='Точность передач';
            months[11].period='Подготовительный';
            months[0].period='Переходный';
            S.annual=[{id:'old',year:2026,from:'2026-12-10',to:'2027-01-19',age:'U12',months}];
            location.hash='annual/old'
        }""")
        p.click('[data-mode=year]')
        self.assertIn('10.12.26 – 31.12.26', p.inner_text('.season-periods'))
        self.assertIn('01.01.27 – 19.01.27', p.inner_text('.season-periods'))
        self.assertNotIn('periods', self.state()['annual'][0])
        p.locator('[data-period]').first.click()
        p.fill('#periodForm [name=to]', '2026-12-30')
        p.fill('#periodForm textarea', 'Открывание под передачу')
        p.click('#periodForm [type=submit]')
        p.wait_for_selector('#periodForm', state='hidden')
        p.click('[data-n=set]')
        data = self.download()
        plan, = data['annual']
        self.assertEqual(plan['months'][11]['period'], '')
        self.assertEqual(plan['months'][11]['goals'], 'Точность передач')
        self.assertEqual(plan['periods'][0]['goals'], 'Открывание под передачу')
        self.assertEqual(plan['months'][0]['period'], 'Переходный')
        self.assertTrue(p.evaluate("""() => {
            const bad=[{from:'2026-12-09'}, {from:'2026-12-31'}, {to:'2027-01-01'},
                {to:'2026-12-32'}, {id:S.annual[0].periods[1].id}, {name:''}, {goals:42}];
            return bad.every(change=>{
                const copy=cl(fullBackup());
                Object.assign(copy.annual[0].periods[0],change);
                return !normState(copy);
            });
        }"""))
        p.evaluate('S.annual=[]')
        self.upload(data)
        self.confirm()
        self.reload()
        self.assertEqual(self.state()['annual'][0], {**plan, 'themeIds': []})

    def test_four_week_blocks_across_periods(self):
        p = self.page
        p.set_viewport_size(dict(width=390, height=844))
        p.evaluate("""() => {
            S.club.planTeams=[{id:'north',name:'Север'},{id:'south',name:'Юг'}];
            S.annual=[{id:'season',year:2026,age:'U12',teamId:'north',
                from:'2026-11-01',to:'2027-01-20',periods:[
                {id:'b',name:'Соревновательный',from:'2026-12-27',to:'2027-01-20',goals:'Прессинг'},
                {id:'a',name:'Подготовительный',from:'2026-11-15',to:'2026-12-26',goals:'Баланс'}]}];
            S.meso[0].teamId='south';
            S.club.schedule=Array.from({length:25},(_,i)=>({id:'game'+i,teamId:'north',
                date:microDate('2026-11-15',i*2),age:'U12',type:'match',subject:'Официальный',
                eventTitle:'Игра',eventStatus:'plan',time:'',eventNotes:'',place:''}));
            location.hash='annual/season'
        }""")
        original = self.state()
        p.click('[data-season=meso]')
        self.assertEqual(p.locator('#seasonBlocks li').count(), 3)
        self.assertIn('Окончание за пределами сезона', p.inner_text('#seasonBlocks'))
        self.assertTrue(p.evaluate("""() => {
            const box=document.querySelector('.mo');
            return box.scrollWidth<=box.clientWidth && box.getBoundingClientRect().right<=innerWidth
        }"""))
        p.click('#seasonBlocks [data-a=mclose]')
        self.assertEqual(self.state()['meso'], original['meso'])
        p.click('[data-mode=year]')
        p.click('[data-season=meso]')
        p.evaluate('window.realPersist=persistDraft; persistDraft=async()=>false')
        p.click('#seasonBlocks [type=submit]')
        self.assertIn('Не удалось', p.inner_text('#seasonBlocks [role=alert]'))
        self.assertEqual(self.state()['meso'], original['meso'])
        p.evaluate('persistDraft=window.realPersist')
        p.click('#seasonBlocks [type=submit]')
        p.wait_for_selector('.season-blocks a')
        self.assertEqual(p.locator('.season-blocks a').count(), 3)
        self.reload()
        saved = self.state()
        blocks = saved['meso'][:3]
        self.assertEqual([(b['from'], b['to']) for b in blocks], [
            ('2026-11-15', '2026-12-12'), ('2026-12-13', '2027-01-09'), ('2027-01-10', '2027-02-06')])
        self.assertTrue(all(len(b['weeks']) == 4 and b['teamId'] == 'north' and b['age'] == 'U12' for b in blocks))
        self.assertEqual(saved['meso'][3:], original['meso'])
        self.assertEqual(saved['club']['schedule'], original['club']['schedule'])
        self.assertEqual(blocks[0]['goals'], 'Баланс')
        self.assertIn('Баланс', blocks[1]['goals'])
        self.assertIn('Прессинг', blocks[1]['goals'])
        self.assertEqual(blocks[2]['goals'], 'Прессинг')
        self.assertEqual(p.evaluate("""['2026-12-26','2026-12-27'].map(date=>
            Season.goalsFor(S.meso[1],{from:date,to:date}))"""), ['Баланс', 'Прессинг'])
        self.assertTrue(p.evaluate('!!normState(cl(fullBackup()))'))
        self.assertFalse(p.evaluate("""() => {
            const b=cl(fullBackup());b.meso[1].periodSource.periods[0].to='2027-01-01';
            return !!normState(b)
        }"""))
        p.click('[data-season=meso]')
        self.assertEqual(p.locator('#seasonBlocks [type=submit]').count(), 0)
        p.keyboard.press('Escape')
        p.evaluate("""() => {
            S.meso[1].weeks[0].microId=S.micro[0].id;
            S.meso[1].weeks[0].focus='Моя тема';
            S.meso[2].goals='Своя цель';
            S.annual[0].periods[0].goals='Отбор';
        }""")
        before = self.state()
        p.click('[data-season=meso]')
        self.assertIn('цели тренера сохранятся', p.inner_text('#seasonBlocks'))
        p.click('#seasonBlocks [type=submit]')
        p.wait_for_selector('#seasonBlocks', state='hidden')
        self.reload()
        after = self.state()
        self.assertEqual([m['id'] for m in after['meso']], [m['id'] for m in saved['meso']])
        self.assertEqual(after['meso'][1]['weeks'], before['meso'][1]['weeks'])
        self.assertIn('Отбор', after['meso'][1]['goals'])
        self.assertEqual(after['meso'][2]['goals'], 'Своя цель')
        for key in ('docs', 'micro'):
            self.assertEqual(after[key], before[key])

    def test_short_periods_and_manual_block(self):
        p = self.page
        p.evaluate("""() => {
            S.annual=[{id:'a',year:2028,age:'U12',periods:[
                {id:'p1',name:'Сбор',from:'2028-02-28',to:'2028-02-28',goals:''},
                {id:'p2',name:'Игры',from:'2028-02-29',to:'2028-03-04',goals:''},
                {id:'p3',name:'Отдых',from:'2028-03-05',to:'2028-04-23',goals:''}]}];
            S.meso=[{...newMeso(),teamId:'',name:'Вручную',age:'U12',from:'2028-04-01',to:'2028-04-28'}];
            location.hash='annual/a'
        }""")
        manual = self.state()['meso'][0]
        p.click('[data-season=meso]')
        self.assertEqual(p.locator('#seasonBlocks li').count(), 2)
        self.assertIn('Пропустить', p.inner_text('#seasonBlocks'))
        p.click('#seasonBlocks [type=submit]')
        p.wait_for_selector('.season-blocks a')
        block, kept = self.state()['meso']
        self.assertEqual(kept, manual)
        self.assertEqual(block['to'], '2028-03-26')
        self.assertEqual(len(block['periodSource']['periods']), 3)
        p.click('.season-blocks a')
        p.click('[data-a=messetup]')
        p.fill('#planFrom', '2028-02-29')
        self.assertEqual(p.input_value('#planTo'), '2028-03-27')
        self.assertTrue(p.locator('#planTo').evaluate('el=>el.readOnly'))
