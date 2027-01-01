"""Основная команда в новых формах и явный выбор тренера."""
from test_backups import BrowserCase


class MainTeam(BrowserCase):
    def setUp(self):
        super().setUp()
        self.page.set_default_timeout(12000)

    def test_creation_defaults_and_manual_choice(self):
        p = self.page
        self.assertTrue(p.evaluate("""() => {
            const id=S.club.planTeams.find(t=>t.name==='U13').id;
            return [...S.docs,...S.micro,...S.meso].every(x=>x.age==='U13' && x.teamId===id)
        }"""))
        p.evaluate("""() => {
            S.club.planTeams=[{id:'other',name:'Запад'},{id:'primary',name:'U13'}];
            S.club.ages=['U12','U13'];
        }""")
        for route, trigger, age in [
            ('annual','[data-a=annualAdd]','#planAge'),
            ('meso','[data-a=mesnew]','#planAge'),
            ('micro','[data-a=micnew]','#planAge'),
            ('calendar','#schedule .vh [data-cal=new]','[name=age]'),
            ('matches','[data-game=new]','[name=age]'),
            ('home','[data-home=event]','[name=age]'),
            ('home','#newBtn','#na'),
            ('docs','#newBtn','#na'),
        ]:
            with self.subTest(route=route, trigger=trigger):
                p.evaluate("route=>location.hash=route",route)
                p.wait_for_selector(f'body[data-page="{route}"]')
                if route=='home':
                    self.assertEqual(p.locator('#homeScope option[value="team:primary"]').inner_text(), 'U13')
                    self.assertIn('Возраст', p.locator('#homeScope option[value="age:U13"]').inner_text())
                p.locator(trigger).first.click()
                team = '#modal #planTeam' if route=='annual' else '#modal [name=teamId]'
                self.assertEqual(p.input_value('#modal '+age),'U13')
                self.assertEqual(p.input_value(team),'U13' if route=='annual' else 'primary')
                p.select_option('#modal '+age,'U12')
                self.assertEqual(p.input_value(team),'')
                p.keyboard.press('Escape')
                p.wait_for_selector('#modal form',state='detached')
        p.click('#newBtn')
        p.select_option('#newSession [name=teamId]', 'other')
        p.select_option('#na','U12')
        p.click('#newSession [type=submit]')
        p.wait_for_selector('.fp')
        self.assertEqual(self.state()['docs'][0]['teamId'],'other')

    def test_restore_and_existing_general_event(self):
        p=self.page
        self.assertTrue(p.evaluate("""() => {
            const old=cl(S);
            delete old.club.planTeams;
            old.docs[0].age='U11';
            delete old.docs[0].teamId;
            const restored=normState(old);
            return restored && mainGroup(restored.club).teamId && restored.docs[0].age==='U11' &&
              !restored.docs[0].teamId && normState(restored).club.planTeams.length===1;
        }"""))
        p.evaluate("""() => Calendar.edit({...S.docs[0],age:'U12',teamId:''})""")
        self.assertEqual(p.input_value('#calForm [name=teamId]'),'')
        self.assertEqual(p.input_value('#calForm [name=age]'),'U12')
