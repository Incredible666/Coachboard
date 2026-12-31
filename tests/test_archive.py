"""Общий архив открывает исходные записи и не меняет фильтры рабочих разделов."""
from test_backups import BrowserCase


class Archive(BrowserCase):
    def open_archive(self):
        p = self.page
        p.evaluate("""() => {
            S.club.planTeams=[{id:"north",name:"Север"}];
            S.annual=[{id:"winter",name:"Зимний сезон",from:"2026-12-01",to:"2027-01-31",
                year:2026,teamId:"north",age:"U12",themeIds:[],goals:"Баланс"}];
            S.club.schedule=[{id:"game",type:"match",date:"2027-01-15",age:"U12",teamId:"north",
                time:"10:00",subject:"Контрольная",eventTitle:"Север — Юг",eventStatus:"plan",place:"Стадион"}];
            Object.assign(S.meso[0],{from:"2026-12-25",to:"2027-01-21",name:"Переходный блок"});
            S.ex[0].name='Финты <b>техника</b>';
            U.q='Иной запрос'; U.age='U14';
            location.hash="archive";
        }""")
        p.wait_for_selector('#archiveResults')

    def test_scoped_filters_and_links(self):
        self.open_archive()
        p = self.page
        self.assertEqual(p.locator('#archive [data-kind]').count(),
                         p.evaluate("S.docs.length+S.micro.length+S.meso.length+S.annual.length+S.ex.length+1"))
        p.select_option('[data-archive=year]', '2027')
        p.select_option('[data-archive=month]', '01')
        self.assertEqual(p.locator('#archive [data-kind]').count(), 3)
        p.fill('[data-archive=q]', 'север')
        self.assertEqual(p.locator('#archive [data-kind]').count(), 2)
        p.select_option('[data-archive=kind]', 'annual')
        p.click('#archive a[href="#annual/winter"]')
        p.wait_for_selector('#season')
        p.go_back()
        p.wait_for_selector('#archiveResults')
        self.assertEqual(p.input_value('[data-archive=q]'), 'север')
        p.click('.archive-tools [data-archive-reset]')
        self.assertEqual(p.evaluate('[U.q,U.age]'), ['Иной запрос', 'U14'])
        p.click('#archive a[href="#matches/game"]')
        p.wait_for_function("location.hash==='#matches/game'")

    def test_undated_exercise_and_small_screens(self):
        self.open_archive()
        p = self.page
        p.select_option('[data-archive=year]', 'none')
        self.assertEqual(p.locator('#archive [data-kind]').count(), len(self.state()['ex']))
        p.fill('[data-archive=q]', 'финты <b>')
        self.assertIn('<b>техника</b>', p.inner_text('.archive-name'))
        for width in (360, 768, 1024, 1440):
            p.set_viewport_size(dict(width=width, height=800))
            self.assertTrue(p.evaluate("$('#archive').scrollWidth <= $('#archive').clientWidth"), width)
        p.click('#archive [data-kind=lib]')
        p.fill('#modal [data-b$="|name"]', 'Приём мяча')
        p.click('#modal .ma [data-a=mclose]')
        p.wait_for_selector('#archive .empty')
        p.click('#archive .empty [data-archive-reset]')
        self.assertIn('Приём мяча', p.inner_text('#archiveResults'))
        self.assertEqual(self.state()['ex'][0]['name'], 'Приём мяча')
