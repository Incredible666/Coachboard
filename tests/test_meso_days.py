"""Мезоцикл, дневной набор упражнений и переход на текущую дату."""
from test_backups import BrowserCase


class MesoDays(BrowserCase):
    def setUp(self):
        super().setUp()
        self.page.set_default_timeout(10000)
        self.page.evaluate("""() => {
            const m=newMeso();
            Object.assign(m,{id:'winter',age:'U12',from:'2028-12-29',to:'2029-01-04',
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
        for key, label, kind, topic, name in [
            ('focus', 'Тема недели', 'physical', 'agility', 'Ловкость'),
            ('regime', 'Режим нагрузки', 'physical', 'strength', 'Сила'),
            ('principle', 'Принцип', 'mental', 'initiative', 'Инициативность'),
        ]:
            p.click(f'[data-field="{key}"][data-a=mesTopics]')
            p.click(f'#topicKinds [data-key="{kind}"]')
            p.check(f'#topicResults input[value="{topic}"]')
            p.click('[data-cmd=apply]')
            p.wait_for_selector('#themePicker', state='hidden')
            self.assertEqual(p.locator('.cycle-row').get_by_label(label, exact=True).input_value(), name)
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
        self.assertIn('Инициативность', p.evaluate('Meso.grid(S.meso[0],true)'))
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
            const m=newMicro(); m.age='U12'; m.from='2028-12-29'; redate(m);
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
