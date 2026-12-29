"""Связь дневных полей, двух занятий и рекомендаций мезоцикла."""
from test_backups import BrowserCase


class SessionPlan(BrowserCase):
    def setUp(self):
        super().setUp()
        self.page.set_default_timeout(8000)
        self.page.set_viewport_size(dict(width=1024, height=800))

    def open_cycle(self):
        p = self.page
        p.evaluate("""() => {
            const m=newMicro();
            m.from="2029-01-01"; m.age="U12"; m.weekNo=4; m.amplua="Крайние защитники";
            redate(m);
            S.micro=[m]; S.meso=[]; S.docs=[];
            S.club.schedule=["Теория","Физподготовка","Собрание","Теория"].map((subject,i)=>({
                id:"extra"+i,age:i===3?"U11":"U12",type:"other",subject,eventTitle:"",time:"08:0"+i,
                date:m.from,place:"",eventNotes:"",eventStatus:i===2?"cancel":"plan"}));
            location.hash="miedit/"+m.id
        }""")
        p.wait_for_selector(".mc")

    def test_from_docs_and_calendar(self):
        self.open_cycle()
        p = self.page
        p.click('[data-list=micro]')
        p.click('#topicKinds [data-key=physical]')
        p.check('#topicResults input[value=strength]')
        p.click('[data-cmd=apply]')
        p.wait_for_selector('#themePicker', state='hidden')
        self.assertEqual(p.locator('.mc-gi').first.input_value(), 'Сила')
        self.assertEqual(p.locator('.mc .topic-summary').count(), 0)
        self.assertEqual(p.locator('.mc-hd').first.evaluate('t=>getComputedStyle(t).textAlign'), 'center')
        for k, v in [('place', 'Манеж 1/3'), ('volume', '10+60'), ('time', '09:15'),
                     ('tasks', 'Физическая · Сила'), ('md', 'MD-2')]:
            p.fill(f'[data-b$="|d|0|{k}"]', v)
        for k, v in [('nature', 'Поддерживающий'), ('magnitude', 'Средняя')]:
            p.select_option(f'[data-b$="|d|0|{k}"]', v)
        self.assertEqual(p.locator('[data-activity=pre][data-i="0"] option').count(), 3)
        p.select_option('[data-activity=pre][data-i="0"]', 'e-extra1')
        p.select_option('[data-activity=theory][data-i="0"]', 'e-extra0')
        p.click('[data-a=mcSecond][data-i="0"]')
        p.select_option('[data-b$="|second|0|subject"]', 'Индивидуальная работа')
        p.fill('[data-b$="|second|0|time"]', '17:00')
        p.fill('[data-b$="|second|0|tasks"]', 'Техническая · Удар')
        p.click('#newBtn')
        p.fill('#nd', '2029-01-01')
        self.assertEqual(p.input_value('#nt'), '09:15')
        self.assertEqual(p.input_value('#np'), 'Манеж 1/3')
        self.assertEqual(p.input_value('[data-b="draft|physical"]'), 'Сила')
        p.click('[data-a=dcreate]')
        p.wait_for_selector('.fp')
        first = self.state()['docs'][0]
        self.assertEqual(first['prepTasks']['physical'], 'Сила')
        self.assertEqual(first['themeIds'], ['strength'])
        self.assertEqual(first['load'], 'Средняя')
        self.assertEqual(first['regime'], 'Поддерживающий')
        self.assertEqual(first['md'], 'MD-2')
        self.assertEqual(first['duration'], '10+60')
        self.assertEqual(first['vol'], '')
        self.assertEqual(first['cycleWeek'], '4')
        self.assertEqual(first['amplua'], 'Крайние защитники')
        self.assertIn('Физподготовка', first['pre'])
        self.assertIn('Теория', first['theory'])
        self.assertIn('совпадают', p.inner_text('.plan-link'))
        p.click('[data-n=calendar]')
        p.click('#schedule .vh [data-cal=new]')
        p.select_option('#calForm [name=type]', 'training')
        p.fill('#calForm [name=date]', '2029-01-01')
        self.assertEqual(p.input_value('#calForm [name=time]'), '17:00')
        self.assertEqual(p.input_value('#calForm [name=subject]'), 'Индивидуальная работа')
        p.click('#calForm [type=submit]')
        p.wait_for_selector('#calForm', state='hidden')
        self.reload()
        second, previous = self.state()['docs']
        self.assertEqual(first, previous)
        self.assertEqual(second['prepTasks'], {'technical':'Удар'})
        self.assertEqual(second['taskSource']['slot'], 1)
        p.evaluate("location.hash='miedit/'+S.micro[0].id")
        p.wait_for_selector('.mc')
        p.evaluate('window.openPrint=(t,h)=>{window.pages=h}')
        p.click('[data-a=micprint]')
        for text in ['Сила', 'Удар', '17:00', '09:15', 'Физподготовка', 'Теория']:
            self.assertIn(text, p.evaluate('pages'))
        self.assertNotIn('Календарь', p.evaluate('pages'))
        self.assertTrue(p.evaluate('!!normState(cl(fullBackup()))'))

    def test_review_both_directions(self):
        self.open_cycle()
        p = self.page
        p.fill('[data-b$="|d|0|time"]','08:45')
        p.fill('[data-b$="|d|0|tasks"]','Передача')
        p.click('[data-a=mcdaynew][data-i="0"]')
        p.click('#toSession .btn.p')
        p.wait_for_selector('.fp')
        p.fill('[data-b="s|time"]','10:00')
        p.fill('[data-b="s|prepTasks.tactical"]','Взаимодействие в паре')
        p.click('.plan-link [data-a=compareSession]')
        self.assertIn('08:45',p.inner_text('#compareSession'))
        p.click('#compareSession [data-a=mclose]')
        self.assertEqual(self.state()['micro'][0]['days'][0]['time'], '08:45')
        p.click('.plan-link [data-a=compareSession]')
        p.select_option('#compareSession [aria-label="Время"]', 'plan')
        p.select_option('#compareSession [aria-label="Задачи"]', 'doc')
        p.click('#compareSession .btn.p')
        p.wait_for_selector('#compareSession',state='hidden')
        self.reload()
        self.assertEqual(self.state()['micro'][0]['days'][0]['time'], '10:00')
        self.assertEqual(self.state()['docs'][0]['prepTasks']['tactical'], 'Передача')
        p.click('.plan-link a')
        p.fill('[data-b$="|d|0|time"]','11:30')
        p.click('[data-a=compareSession]')
        self.assertIn('11:30',p.inner_text('#compareSession'))
        self.assertEqual(self.state()['docs'][0]['time'], '10:00')

    def test_meso_template_future_micro(self):
        p = self.page
        p.evaluate("""()=>{
          S.club.schedule=[{type:"off",age:"U12",date:"2029-01-02",subject:"Отдых",eventTitle:"",
            time:"",id:"rest",place:"",eventNotes:"",eventStatus:"plan"}];location.hash="meso"
        }""")
        p.click('[data-a=mesnew]')
        p.fill('#planFrom','2029-01-01')
        p.fill('#planTo','2029-01-10')
        p.check('#mesoSample')
        p.click('#planForm [type=submit]')
        p.wait_for_selector('.meso-grid')
        self.assertEqual(p.locator('.meso-grid td').count(),10)
        self.assertIn('Отдых',p.locator('.meso-grid td').nth(1).inner_text())
        self.assertEqual(p.locator('.meso-grid td').nth(1).locator('.meso-ex').count(),0)
        p.evaluate("""() => {
            S.club.schedule.push({...S.club.schedule[0],id:"match",type:"match",date:"2029-01-03",
               subject:"Официальный",eventTitle:"ФК Шторм"});
            render(1);
        }""")
        self.assertIn('ФК Шторм',p.locator('.meso-grid td').nth(2).inner_text())
        self.assertEqual(p.locator('.meso-grid td').nth(2).locator('.meso-ex').count(),0)
        p.locator('[data-a=mesDay]').first.click()
        p.fill('#mesoDay [name=exercises]','Квадрат с обменом ролями')
        p.click('#mesoDay .btn.p')
        p.wait_for_selector('#mesoDay',state='hidden')
        p.locator('[data-a=mesTopics][data-j="0"]').first.click()
        p.click('#topicKinds [data-key=physical]')
        p.check('#topicResults input[value=agility]')
        p.click('[data-cmd=apply]')
        p.wait_for_selector('#themePicker', state='hidden')
        p.fill('[data-b$="|w|0|principle"]','Инициативность')
        p.locator('[data-a=mesMicro]').first.click()
        self.assertEqual(p.input_value('#planFrom'),'2029-01-01')
        p.click('#planForm [type=submit]')
        p.wait_for_selector('.mc')
        self.reload()
        m = self.state()['micro'][0]
        self.assertEqual(m['id'],self.state()['meso'][0]['weeks'][0]['microId'])
        self.assertEqual(m['days'][1]['magnitude'],'Выходной')
        self.assertEqual(m['days'][2]['magnitude'],'Игра')
        self.assertIn('Ловкость',m['days'][0]['tasks'])
        self.assertEqual(p.locator('[data-b$="|d|1|tasks"]').count(),0)
        p.click('[data-a=mcdaynew][data-i="0"]')
        self.assertIn('Инициативность',p.inner_text('#toSession .meso-hint'))
        self.assertIn('Квадрат с обменом ролями',p.inner_text('#toSession .meso-hint'))
        p.click('#toSession [data-a=mclose]')
        p.click('#newBtn')
        p.fill('#nd','2029-01-01')
        self.assertIn('Квадрат с обменом ролями',p.inner_text('#newSession .meso-hint'))
        p.select_option('#na','U11')
        self.assertEqual(p.locator('#newSession .meso-hint').count(),0)
        self.assertTrue(p.evaluate('!!normState(cl(fullBackup()))'))

    def test_planned_training_as_preparation(self):
        self.open_cycle()
        p=self.page
        p.evaluate("""()=>{
          const m=S.micro[0]; m.teamId="north";
          S.club.planTeams=[{id:"north",name:"Север"},{id:"south",name:"Юг"}];
          Object.assign(m.days[0],{time:"11:00",tasks:"Техническая · Финты",
             second:{...blankDay(),time:"17:30",subject:"Индивидуальная работа",tasks:"Физическая · Сила"}});
          render()
        }""")
        p.click('#newBtn')
        p.fill('#nd','2029-01-01')
        p.select_option('#newSession [name=teamId]','south')
        self.assertEqual(p.locator('#sessionPlan').count(),0)
        p.select_option('#newSession [name=teamId]','north')
        self.assertEqual(p.input_value('#nt'),'11:00')
        p.select_option('#sessionPlan','1')
        self.assertEqual(p.input_value('#nt'),'17:30')
        self.assertEqual(p.input_value('[data-b="draft|technical"]'),'')
        self.assertEqual(p.input_value('[data-b="draft|physical"]'),'Сила')
        p.click('#newSession [data-a=mclose]')
        p.click('#newBtn')
        p.fill('#nd','2029-01-01')
        p.select_option('#newSession [name=teamId]','north')
        p.select_option('#ns','Физподготовка')
        self.assertEqual(p.input_value('#sessionPlan'),'-1')
        self.assertEqual(p.input_value('[data-b="draft|technical"]'),'')
        p.fill('#nt','10:15')
        p.click('[data-a=dcreate]')
        p.wait_for_selector('.fp')
        d=self.state()['docs'][0]
        self.assertNotIn('taskSource',d)
        p.evaluate("location.hash='miedit/'+S.micro[0].id")
        key='[data-activity=pre][data-i="0"]'
        p.select_option(key,'d-'+d['id'])
        p.click('[data-a=mcdaynew][data-i="0"]')
        self.assertEqual(p.input_value('#toSession [name=pre]'),'10:15 · Физподготовка')
        p.click('#toSession [data-a=mclose]')
        p.evaluate("S.docs[0].date='2029-01-02';render()")
        self.assertNotIn('10:15 · Физподготовка', p.inner_text(key))
        self.assertIn('08:01 · Физподготовка', p.inner_text(key))
        p.click('[data-a=mcdaynew][data-i="0"]')
        self.assertEqual(p.input_value('#toSession [name=pre]'),'')

    def test_manual_goals_and_duplicate_dates(self):
        self.open_cycle()
        p=self.page
        p.locator('.mc-gi').first.fill('Своя формулировка')
        p.click('[data-list=micro]')
        p.click('#topicKinds [data-key=physical]')
        p.check('#topicResults input[value=strength]')
        p.check('#topicResults input[value=speed]')
        p.click('[data-cmd=apply]')
        p.wait_for_selector('#themePicker',state='hidden')
        self.assertEqual(p.locator('.mc-gi').first.input_value(),'Своя формулировка')
        self.assertEqual(p.locator('.mc-gi').nth(1).input_value(),'Сила; Быстрота')
        p.locator('.mc-gi').nth(1).fill('Сила; Быстрота — в парах')
        p.click('[data-list=micro]')
        p.click('#topicKinds [data-key=physical]')
        p.uncheck('#topicResults input[value=strength]')
        p.click('[data-cmd=apply]')
        p.wait_for_selector('#themePicker',state='hidden')
        self.assertEqual(p.locator('.mc-gi').nth(1).input_value(),'Быстрота — в парах')
        p.click('[data-a=mcSecond][data-i="0"]')
        p.select_option('[data-activity=theory][data-i="0"]', 'e-extra0')
        p.fill('[data-b$="|second|0|tasks"]','Техническая · Финты')
        p.click('[data-a=mcshift][data-v="7"]')
        self.assertEqual(p.input_value('[data-b$="|second|0|tasks"]'),'Техническая · Финты')
        self.assertEqual(p.input_value('[data-b$="|second|0|theory"]'),'')
        self.assertEqual(p.locator('.mc-switch').count(),7)
        self.assertFalse(p.evaluate("""()=>{const b=cl(fullBackup());b.micro[0].days[0].second={tasks:2};return !!normState(b)}"""))
