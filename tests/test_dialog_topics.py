"""Защита черновиков, создание вариантов конструктора и удаление из справочника."""
from test_backups import BrowserCase


class DialogTopics(BrowserCase):
    def apply(self):
        self.page.click('[data-cmd=apply]')
        self.page.wait_for_selector('#themePicker', state='hidden')

    def add(self, selector, name):
        p = self.page
        p.click(selector)
        p.fill('#topicName', name)
        p.click('#topicCreate [type=submit]')
        p.wait_for_selector('#topicEdit', state='hidden')

    def test_calendar_background_escape_and_cross(self):
        p = self.page
        p.click('[data-n=calendar]')
        p.click('#schedule .vh [data-cal=new]')
        p.fill('[name=eventTitle]', 'Спартак')
        p.fill('[name=eventNotes]', 'Сбор за час')
        p.mouse.click(5, 5)
        self.assertEqual(p.input_value('[name=eventTitle]'), 'Спартак')
        self.assertEqual(p.input_value('[name=eventNotes]'), 'Сбор за час')
        p.click('#calForm [type=submit]')
        p.click('.cal-event:has-text("Спартак")')
        p.fill('[name=eventTitle]', 'Черновик')
        p.click('#calForm [data-a=ddel]')
        p.mouse.click(5, 5)
        self.assertTrue(p.is_visible('[data-a=cfyes]'))
        p.keyboard.press('Escape')
        self.assertEqual(p.input_value('[name=eventTitle]'), 'Черновик')
        p.click('.modal-cross')
        self.assertFalse(p.is_visible('#calForm'))
        p.click('#schedule .vh [data-cal=new]')
        p.keyboard.press('Escape')
        self.assertFalse(p.is_visible('#calForm'))
        p.click('.cal-event:has-text("Спартак")')
        p.fill('[name=eventTitle]', 'Новое название')
        p.click('#calForm [data-open]')
        p.wait_for_selector('.fp')
        self.assertEqual(p.evaluate('doc().eventTitle'), 'Новое название')

    def test_nested_background_and_escape(self):
        p = self.page
        p.click('#newBtn')
        p.click('#draftThemes [data-kind=physical]')
        p.check('input[value=speed]')
        p.click('[data-cmd=child][data-key=speed]')
        p.fill('#topicName', 'Рывок')
        p.mouse.click(5, 5)
        self.assertEqual(p.input_value('#topicName'), 'Рывок')
        p.keyboard.press('Escape')
        p.wait_for_selector('#topicEdit', state='hidden')
        p.mouse.click(5, 5)
        self.assertTrue(p.is_checked('input[value=speed]'))
        p.click('#themePicker [aria-label="Закрыть"]')
        self.assertTrue(p.is_visible('#draftThemes'))
        p.keyboard.press('Escape')
        self.assertFalse(p.is_visible('#draftThemes'))

    def test_constructor_combinations_and_archive(self):
        p = self.page
        p.evaluate('location.hash="doc/"+S.docs[0].id')
        p.click('[data-list=docs]')
        p.click('[data-cmd=folder][data-key=attack]')
        values = dict(action='Вскрытие блока', zone='между линиями', side='через полуфланг', speed='Смена ритма')
        for field, value in values.items():
            self.add(f'[data-cmd=option][data-key={field}]', value)
            self.assertEqual(p.input_value(f'[data-filter={field}]'), value)
        p.check('#topicResults input')
        p.click('#topicResults [data-cmd=favorite]')
        self.add('#topicResults [data-cmd=child]', 'Третий игрок')
        self.apply()
        self.reload()
        saved = self.state()['docs'][0]
        self.assertEqual(len(saved['themeIds']), 2)
        for word in [*values.values(), 'Третий игрок']:
            self.assertIn(word, saved['prepTasks']['tactical'])
        self.assertTrue(p.evaluate('''() => {
            const payload=Themes.exportDocs([doc()]);
            const original=S;
            try {
                S=seed();
                S.club.themes=Themes.importDocs(payload.themes,cl(payload.docs));
                S.docs=payload.docs;
                return payload.themes.length===2 && !!normState(cl(S));
            } finally { S=original }
        }'''))
        p.click('[data-list=docs]')
        p.select_option('[data-filter=action]', 'Завершение атаки')
        self.assertTrue(p.is_disabled('[data-filter=zone]'))
        self.assertFalse(p.is_visible('[data-cmd=option][data-key=zone]'))
        p.select_option('[data-filter=action]', values['action'])
        p.click('[data-cmd=deleteOption][data-key=action]')
        p.click('#topicEdit [data-cmd=back]')
        self.assertEqual(p.input_value('[data-filter=action]'), values['action'])
        p.click('[data-cmd=deleteOption][data-key=action]')
        p.click('#topicEdit [type=submit]')
        self.apply()
        self.reload()
        state = self.state()
        self.assertEqual(state['docs'][0]['prepTasks'], saved['prepTasks'])
        self.assertEqual(state['set']['favoriteTopics'], [])
        self.assertEqual(state['set']['recentTopics'], [])
        p.click('[data-list=docs]')
        p.fill('#topicSearch', 'Вскрытие блока')
        self.assertEqual(p.locator('.topic-row').count(), 0)
        self.assertIn('из архива', p.inner_text('#topicChosen'))

    def test_delete_custom_branch_and_transition(self):
        p = self.page
        p.set_viewport_size({'width': 360, 'height': 780})
        p.click('[data-list=catalog]')
        p.click('[data-cmd=folder][data-key=ao]')
        self.add('[data-cmd=option][data-key=action]', 'Отход')
        self.assertEqual(p.locator('#topicResults .possession').all_text_contents(), ['М+', 'М-'])
        self.assertTrue(p.evaluate('themePicker.scrollWidth<=themePicker.clientWidth'))
        p.click('#topicKinds [data-key=theory]')
        self.assertEqual(p.locator('[data-cmd=delete]').count(), 0)
        self.add('[data-cmd=child][data-key=principles]', 'Обзор поля')
        self.add('#topicResults [data-cmd=child]', 'Перед приёмом')
        self.apply()
        self.reload()
        p.click('[data-list=catalog]')
        p.fill('#topicSearch', 'обзор поля')
        p.locator('[data-cmd=delete]').first.click()
        p.keyboard.press('Escape')
        self.assertEqual(p.locator('.topic-row').count(), 2)
        p.locator('[data-cmd=delete]').first.click()
        p.click('#topicCreate [type=submit]')
        self.apply()
        self.reload()
        p.click('[data-list=catalog]')
        p.click('[data-cmd=folder][data-key=ao]')
        p.select_option('[data-filter=action]', 'Отход')
        p.fill('#topicSearch', 'обзор поля')
        self.assertEqual(p.locator('.topic-row').count(), 0)

    def test_calendar_commit_during_pending_autosave(self):
        p = self.page
        p.click('[data-n=matches]')
        p.click('[data-game=new]')
        p.fill('#calForm [name=eventTitle]', 'ФК Маяк')
        p.click('#calForm [type=submit]')
        p.click('[data-game=edit]')
        p.fill('#calForm [name=date]', '2029-03-26')
        # Имитируем задержку завершения транзакции до срабатывания таймера.
        p.evaluate("""() => {
            const original=dbPut;
            dbPut=async (store,key,state)=>{
                await original(store,key,state);
                if(state.club?.schedule?.[0]?.date==="2029-03-26")
                    await new Promise(resolve=>setTimeout(resolve,650));
            };
            autos();
            document.querySelector('#calForm').requestSubmit();
        }""")
        p.wait_for_selector('#calForm', state='hidden')
        self.reload()
        self.assertEqual(self.state()['club']['schedule'][0]['date'], '2029-03-26')
