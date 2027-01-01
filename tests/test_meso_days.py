"""Мезоцикл, дневной набор упражнений и переход на текущую дату."""
from test_backups import BrowserCase


class MesoDays(BrowserCase):
    def setUp(self):
        super().setUp()
        self.page.set_default_timeout(10000)
        self.page.evaluate("""() => {
            const m=newMeso();
            Object.assign(m,{id:'winter',age:'U13',from:'2028-12-29',to:'2029-01-04',
                weeks:[{...blankWeek(0),focus:'Тема старого плана',load:'Средняя'}]});
            S.docs=[]; S.micro=[]; S.meso=[m]; S.club.schedule=[];
            const c=nc("Рондо"); c.name="Квадрат 4 × 2"; c.desc="Игра в касание";
            c.p.total="12"; c.themeIds=["strength"]; addGoals(c.dr);
            S.ex=[c];
            location.hash="meedit/"+m.id
        }""")
        self.page.wait_for_selector('.meso-grid')

    def test_week_fields_and_exercises(self):
        p = self.page
        self.assertNotIn('Фокус', p.inner_text('.cycle-row'))
        self.assertEqual(p.get_by_label('Тема недели', exact=True).input_value(), 'Тема старого плана')
        self.assertEqual(p.locator('.cycle-row [data-b]').count(), 3)
        p.click('[data-field=focus][data-a=mesTopics]')
        p.click('#topicKinds [data-key=physical]')
        p.check('#topicResults input[value=agility]')
        p.click('[data-cmd=apply]')
        p.wait_for_selector('#themePicker', state='hidden')
        self.assertEqual(p.locator('.cycle-row .focus textarea').input_value(), 'Ловкость')
        p.click('[data-field=principle][data-a=mesTopics]')
        self.assertEqual(p.inner_text('.topic-trail strong'), 'Принципы игры')
        self.assertIn('Направление', p.inner_text('#topicResults'))
        p.fill('#topicSearch', 'принципы направление')
        p.locator('#topicResults .topic-row').filter(has_text='Направление').locator('input').check()
        p.click('[data-cmd=apply]')
        p.wait_for_selector('#themePicker', state='hidden')
        self.assertEqual(p.locator('.cycle-row .principle textarea').input_value(), 'Направление')
        p.click('[data-a=mesDay][data-j="3"]')
        p.fill('#mesoDay [name=exercises]', 'Передача через ворота')
        p.click('#mesoDay [data-library]')
        p.fill('#mesoDay [type=search]', 'касание')
        p.click('#mesoDay [data-exercise]')
        p.click('#mesoDay .btn.p')
        p.wait_for_selector('#mesoDay', state='hidden')
        self.reload()
        self.assertTrue(p.evaluate('!!normState(cl(fullBackup()))'))
        day = p.locator('.meso-grid td').nth(3)
        self.assertIn('Квадрат 4 × 2', day.inner_text())
        self.assertIn('Передача через ворота', day.inner_text())
        self.assertIn('Направление', p.evaluate('Meso.grid(S.meso[0],true)'))
        p.click('#newBtn')
        p.fill('#nd','2029-01-01')
        self.assertTrue(p.is_checked('#newSession [data-use-exercises]'))
        p.click('[data-a=dcreate]')
        p.wait_for_selector('.fp')
        self.reload()
        state = self.state()
        cards = state['docs'][0]['cards']
        self.assertEqual([c['title'] for c in cards[:2]], ['Передача через ворота', 'Квадрат 4 × 2'])
        self.assertNotEqual(cards[1]['id'], state['ex'][0]['id'])
        for key in ['p', 'dr', 'themeIds', 'desc']:
            self.assertEqual(cards[1][key], state['ex'][0][key])
        p.evaluate("location.hash='meedit/winter'")
        p.click('[data-a=mesDay][data-j="3"]')
        p.fill('#mesoDay [name=exercises]', 'Другой вариант')
        p.click('#mesoDay .btn.p')
        p.wait_for_selector('#mesoDay', state='hidden')
        self.assertEqual(self.state()['docs'][0]['cards'],cards)
        p.evaluate("location.hash='doc/'+S.docs[0].id")
        p.click('[data-a=mesAddCards]')
        p.click('#mesoTransfer [data-a=mclose]')
        self.assertEqual(self.state()['docs'][0]['cards'],cards)
        p.click('[data-a=mesAddCards]')
        p.click('#mesoTransfer [type=submit]')
        p.wait_for_selector('#mesoTransfer',state='hidden')
        self.assertEqual(p.locator('[data-a=mesAddCards]').count(),0)
        updated=self.state()['docs'][0]['cards']
        self.assertEqual(updated[:-1],cards)
        self.assertEqual(updated[-1]['title'],'Другой вариант')

    def test_calendar_micro_and_two_sessions(self):
        p=self.page
        p.evaluate("""() => {
            const m=newMicro(); m.age='U13'; m.from='2028-12-29'; redate(m);
            m.days[0].second=blankDay(); S.micro=[m];
            S.meso[0].weeks[0].days=[{themeIds:[],exercises:'Пасы в тройках',exerciseRefs:['missing']}];
            location.hash='miedit/'+m.id
        }""")
        p.click('[data-a=mcdaynew][data-i="0"]')
        p.click('#toSession .btn.p')
        p.wait_for_selector('.fp')
        doc=self.state()['docs'][0]
        self.assertEqual(doc['cards'][0]['title'], 'Пасы в тройках')
        p.click('[data-n=calendar]')
        p.click('#schedule .vh [data-cal=new]')
        p.fill('#calForm [name=date]', '2028-12-29')
        self.assertIn('ТЗ 2',p.inner_text('#sessionPlan'))
        p.uncheck('#calForm [data-use-exercises]')
        p.click('#calForm [type=submit]')
        p.wait_for_selector('#calForm',state='hidden')
        self.assertEqual(self.state()['docs'][0]['cards'][0]['title'], 'П.Ч.')
        self.assertEqual(self.state()['docs'][1],doc)

    def test_today_opens_local_date(self):
        p=self.page
        p.click('[data-n=calendar]')
        for period in ('month', 'week', 'year', 'day'):
            p.select_option('[data-calendar=period]',period)
            p.fill('[data-calendar=date]','2031-07-14')
            p.click('[data-cal=today]')
            self.assertEqual(p.input_value('[data-calendar=date]'),p.evaluate('td()'))
            self.assertEqual(p.input_value('[data-calendar=period]'),'day')
            self.assertIn(p.evaluate('sd(td())'), p.inner_text('.cal-label'))

    def test_week_regime_custom_and_restore(self):
        p = self.page
        p.set_viewport_size(dict(width=390, height=844))
        themes = self.state()['club']['themes']
        self.assertEqual(p.locator('[data-field=regime]').count(), 0)
        self.assertEqual(p.inner_text('.regime-menu summary'), 'Развивающий')
        p.click('.regime-menu summary')
        self.assertEqual(p.locator('.regime-menu button').all_inner_texts(),
                         ['Развивающий', 'Поддерживающий', 'Добавить свой режим'])
        p.click('[data-value="Поддерживающий"]')
        p.wait_for_function("S.meso[0].weeks[0].regime==='Поддерживающий'")
        p.click('.regime-menu summary')
        p.click('.regime-menu button:last-child')
        p.fill('#regimeForm input', '  развивающий ')
        p.click('#regimeForm [type=submit]')
        self.assertIn('уже есть', p.inner_text('#regimeForm [role=alert]'))
        p.fill('#regimeForm input', '  Скоростной  режим  ')
        p.click('#regimeForm [type=submit]')
        p.wait_for_selector('#regimeForm', state='hidden')
        self.reload()
        self.assertEqual(p.inner_text('.regime-menu summary'), 'Скоростной режим')
        self.assertEqual(self.state()['club']['themes'], themes)
        self.assertEqual(self.state()['club']['regimes'], ['Развивающий','Поддерживающий','Скоростной режим'])
        self.assertNotIn('regimeTopics',self.state()['meso'][0]['weeks'][0])
        self.assertEqual(p.evaluate('blankWeek(1).regime'), 'Развивающий')
        self.assertTrue(p.evaluate("Meso.grid(S.meso[0],true).includes('Скоростной режим')"))
        p.click('[data-a=mesMicro]')
        p.click('#planForm [type=submit]')
        p.wait_for_selector('.mc')
        self.assertEqual(self.state()['micro'][0]['days'][0]['nature'], 'Скоростной режим')

    def test_old_regimes_and_context(self):
        p = self.page
        old = p.evaluate("""() => {
            const backup=cl(fullBackup());
            delete backup.club.weeklyRegimes;
            backup.club.regimes.push('Восстановительный','Игровой','Мой режим');
            const w=backup.meso[0].weeks[0];
            w.regime='';w.regimeTopics={themeIds:['strength']};
            backup.meso[0].weeks.push({...blankWeek(1),regime:''});
            return normState(backup)
        }""")
        self.assertEqual(old['club']['regimes'],['Развивающий','Поддерживающий','Мой режим'])
        a,b = old['meso'][0]['weeks']
        self.assertEqual(a['regime'],'Сила')
        self.assertNotIn('regimeTopics',a)
        self.assertEqual(b['regime'],'Развивающий')
        p.evaluate("""() => {
            S.meso[0].themeIds=['kicks-control'];
            S.meso[0].weeks[0].principleTopics={themeIds:['initiative']};
            render()
        }""")
        for selector, folder in [
            ('[data-field=principle]', 'Принципы игры'),
            ('[data-field=focus]', 'Остановка мяча'),
            ('[data-a=mesTopics][data-j="0"]', 'Остановка мяча'),
            ('[data-list=meso][data-a=topics]', 'Остановка мяча')
        ]:
            p.click(selector)
            self.assertEqual(p.inner_text('.topic-trail strong'), folder)
            p.click('#themePicker [data-cmd=cancel]')
        self.assertEqual(self.state()['meso'][0]['weeks'][0].get('days',[]),[])
