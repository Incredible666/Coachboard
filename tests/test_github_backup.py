"""GitHub Contents API подменён. Запросы за пределы тестового браузера не уходят."""
import base64
import json

from test_backups import BrowserCase


class GitBackup(BrowserCase):
    def setUp(self):
        super().setUp()
        self.private = True
        self.sha = None
        self.versions = []
        self.requests = []
        self.lose_response = False
        self.reject = None
        self.page.route("https://api.github.com/**", self.github)

    def github(self, route):
        request = route.request
        path = request.url.split("CoachBoard-data")[-1]
        self.requests.append((request.method, path))
        status = 200
        if request.method == 'PUT':
            payload = request.post_data_json
            if self.reject:
                status, result = self.reject, {}
            elif payload.get("sha") != self.sha:
                status, result = 409, {}
            else:
                self.sha = f"version{len(self.versions)+1}"
                self.versions.append(base64.b64decode(payload["content"]).decode())
                if self.lose_response:
                    self.lose_response = False
                    route.abort()
                    return
                result = {"content": {"sha": self.sha}}
        elif path == '':
            result = {"private": self.private}
        elif path == '/contents':
            result = [{"type": "file", "name": "coachboard-backup.json", "sha": self.sha}] if self.sha else []
        elif path == '/git/blobs/'+str(self.sha):
            result = {"content": base64.encodebytes(self.versions[-1].encode()).decode()}
        else:
            status, result = 404, {}
        route.fulfill(status=status, json=result)

    def connect(self):
        p = self.page
        p.fill('#gitOwner', 'example')
        p.fill('#gitToken', 'only-for-test')
        p.click('[data-git=connect]')
        p.wait_for_selector('[data-git=send]')

    def test_autosave_retry_and_restore(self):
        p = self.page
        p.set_viewport_size(dict(width=390, height=844))
        self.connect()
        self.assertTrue(p.evaluate("document.documentElement.scrollWidth<=innerWidth"))
        self.assertFalse(self.versions)
        p.context.set_offline(True)
        p.fill('[data-b="club|name"]', 'Вымышленный клуб ⚽')
        p.wait_for_function("localStorage.getItem('cb.github.pending')")
        self.assertFalse(self.versions)
        p.context.set_offline(False)
        p.wait_for_function("!localStorage.getItem('cb.github.pending')")
        self.assertEqual(len(self.versions), 1)
        backup = json.loads(self.versions[0])
        self.assertEqual(backup, p.evaluate('fullBackup()'))
        self.assertEqual(backup['club']['name'], 'Вымышленный клуб ⚽')
        self.assertNotIn('only-for-test', self.versions[0])
        self.assertNotIn('only-for-test', p.content())
        p.evaluate("""async () => {
            const next=cl(S);
            next.club.name="Второй вариант";
            await persistDraft(next);
        }""")
        self.reload()
        p.wait_for_function("!localStorage.getItem('cb.github.pending')")
        self.assertEqual(len(self.versions), 2)
        self.assertEqual(json.loads(self.versions[-1])['club']['name'], 'Второй вариант')
        p.click('[data-git=off]')
        p.click('[data-a=cfyes]')
        self.assertIsNone(p.evaluate("localStorage.getItem('cb.github.backup')"))
        p.evaluate("S.club.name='Другая запись';save()")
        self.connect()
        p.click('[data-git=restore]')
        p.click('#modal [data-a=mclose]')
        self.assertEqual(self.state()['club']['name'], 'Другая запись')
        p.click('[data-git=restore]')
        self.confirm()
        self.reload()
        self.assertEqual(self.state()['club']['name'], 'Второй вариант')
        self.assertEqual(len(self.versions), 2)
        self.assertIsNone(p.evaluate("localStorage.getItem('cb.github.pending')"))

    def test_medical_edit_queues_and_restores(self):
        p = self.page
        p.set_default_timeout(12000)
        self.connect()
        p.evaluate("""() => {
            S.players=[{id:'one',name:'Игрок А',gk:false}];
            location.hash='medical/one';
        }""")
        p.click('[data-med=document]')
        p.select_option('#medForm [name=kind]', 'exam')
        p.fill('#medForm [name=to]',p.evaluate('microDate(td(),14)'))
        p.click('#medForm [type=submit]')
        p.wait_for_selector('#medForm',state='detached')
        p.wait_for_function("localStorage.getItem('cb.github.pending')")
        p.evaluate("location.hash='set'")
        p.click('[data-git=send]')
        p.wait_for_function("!localStorage.getItem('cb.github.pending')")
        saved=json.loads(self.versions[-1])['players'][0]['medical']
        self.assertEqual(saved['documents'][0]['kind'],'exam')
        p.evaluate('delete S.players[0].medical')
        p.click('[data-git=restore]')
        self.confirm()
        self.reload()
        self.assertEqual(self.state()['players'][0]['medical'],saved)

    def test_private_and_concurrent_changes(self):
        p = self.page
        self.private = False
        p.fill('#gitOwner', 'example')
        p.fill('#gitToken', 'only-for-test')
        p.click('[data-git=connect]')
        p.wait_for_function("document.querySelector('#gitBackup [role=status]').textContent.includes('приватный')")
        self.assertEqual(self.requests, [('GET', '')])
        self.assertIsNone(p.evaluate("localStorage.getItem('cb.github.backup')"))
        self.private = True
        self.connect()
        p.click('[data-git=send]')
        p.wait_for_function("document.querySelector('#gitBackup [role=status]').textContent.includes('Копия сохранена')")
        p.evaluate("S.club.name='Новая местная версия'")
        self.sha = 'someone-else'
        p.click('[data-git=send]')
        p.wait_for_function("document.querySelector('#gitBackup [role=status]').textContent.includes('изменилась')")
        self.assertEqual(len(self.versions), 1)
        self.private = False
        p.click('[data-git=send]')
        p.click('[data-a=cfyes]')
        p.wait_for_function("document.querySelector('#gitBackup [role=status]').textContent.includes('приватный')")
        self.assertEqual(len(self.versions), 1)

    def test_debounce_and_retry_after_failed_request(self):
        p = self.page
        self.connect()
        p.clock.install()
        p.evaluate("""async () => {
            S.club.name='Первое изменение';
            await save();
            S.club.name='Следующее изменение';
            await save();
        }""")
        p.clock.fast_forward(12000)
        self.assertEqual(self.requests, [('GET', ''), ('GET', '/contents')])
        p.route('https://api.github.com/**', lambda route: route.abort(), times=1)
        p.clock.fast_forward(4000)
        p.wait_for_function("document.querySelector('#gitBackup [role=status]').textContent.includes('Повторим')")
        self.assertTrue(p.evaluate("!!localStorage.getItem('cb.github.pending')"))
        p.clock.fast_forward(31000)
        p.wait_for_function("!localStorage.getItem('cb.github.pending')")
        self.assertEqual(len(self.versions), 1)
        self.assertEqual(json.loads(self.versions[0])['club']['name'], 'Следующее изменение')
        self.assertEqual(self.requests[-1], ('PUT', '/contents/coachboard-backup.json'))

    def test_existing_copy_requires_decision(self):
        p = self.page
        self.sha = 'prior'
        self.versions.append('{"format":"cb.full","v":9999}')
        self.connect()
        p.evaluate('save()')
        self.assertIsNone(p.evaluate("localStorage.getItem('cb.github.pending')"))
        p.click('[data-git=restore]')
        p.wait_for_function("document.querySelector('#gitBackup [role=status]').textContent.includes('повреждена')")
        self.assertEqual(p.locator('[data-a=cfyes]').count(), 0)
        p.click('[data-git=send]')
        p.click('#modal [data-a=mclose]')
        self.assertEqual(len(self.versions), 1)
        p.click('[data-git=send]')
        p.click('[data-a=cfyes]')
        p.wait_for_function("document.querySelector('#gitBackup [role=status]').textContent.includes('Копия сохранена')")
        self.assertEqual(len(self.versions), 2)

    def wait_status(self, message):
        self.page.wait_for_function(
            "s=>document.querySelector('#gitBackup [role=status]').textContent.includes(s)", arg=message)

    def test_interrupted_upload_after_reload_with_new_edits(self):
        p = self.page
        self.connect()
        self.lose_response = True
        p.evaluate("S.club.name='Первая версия';save()")
        p.click('[data-git=send]')
        self.wait_status('Повторим')
        self.assertEqual(len(self.versions), 1)
        p.evaluate("S.club.name='Последняя версия';save()")
        self.reload()
        self.wait_status('Копия сохранена')
        self.assertEqual([json.loads(v)['club']['name'] for v in self.versions],
                         ['Первая версия', 'Последняя версия'])
        self.assertIsNone(p.evaluate("localStorage.getItem('cb.github.pending')"))
        self.assertEqual(sum(m == 'PUT' for m, _ in self.requests), 2)

    def test_already_uploaded_and_old_connection(self):
        p = self.page
        self.connect()
        self.lose_response = True
        p.click('[data-git=send]')
        self.wait_status('Не удалось')
        p.click('[data-git=send]')
        self.wait_status('Копия сохранена')
        self.assertEqual(sum(m == 'PUT' for m, _ in self.requests), 1)
        # Старая версия приложения оставила в телефоне устаревший SHA.
        p.evaluate("""() => {
            const k='cb.github.backup', c=JSON.parse(localStorage.getItem(k));
            c.sha='outdated';delete c.attempt;localStorage.setItem(k,JSON.stringify(c));
        }""")
        p.click('[data-git=send]')
        self.wait_status('Копия сохранена')
        self.assertEqual(len(self.versions), 1)
        self.assertEqual(p.evaluate("JSON.parse(localStorage.getItem('cb.github.backup')).sha"), self.sha)

    def test_real_conflict_pauses_until_confirmed(self):
        p = self.page
        p.set_viewport_size(dict(width=390, height=844))
        self.connect()
        self.sha = 'remote'
        self.versions.append(json.dumps(p.evaluate('fullBackup()')))
        p.evaluate("S.club.name='Моя команда';save()")
        p.click('[data-git=send]')
        self.wait_status('приостановлена')
        self.reload()
        self.wait_status('приостановлена')
        self.assertEqual(self.download_from_panel()['club']['name'], 'Моя команда')
        self.assertTrue(p.evaluate("document.documentElement.scrollWidth<=innerWidth"))
        p.click('[data-git=send]')
        p.click('#modal [data-a=mclose]')
        self.assertEqual(len(self.versions), 1)
        p.click('[data-git=send]')
        self.sha = 'changed-again'
        p.click('[data-a=cfyes]')
        self.wait_status('приостановлена')
        self.assertEqual(len(self.versions), 1)
        p.click('[data-git=send]')
        p.click('[data-a=cfyes]')
        self.wait_status('Копия сохранена')
        self.assertEqual(len(self.versions), 2)
        self.assertEqual(json.loads(self.versions[-1])['club']['name'], 'Моя команда')
        self.assertIsNone(p.evaluate("localStorage.getItem('cb.github.pending')"))

    def download_from_panel(self):
        with self.page.expect_download() as exported:
            self.page.click('#gitBackup [data-a=expall]')
        return json.loads(exported.value.path().read_bytes())

    def test_rejection_with_same_version(self):
        p = self.page
        self.connect()
        p.evaluate("S.club.name='Клуб';save()")
        for code in (422, 409):
            self.reject = code
            p.click('[data-git=send]')
            self.wait_status(str(code))
            self.assertTrue(p.evaluate("!!localStorage.getItem('cb.github.pending')"))
            self.assertFalse(p.locator('#gitBackup [data-a=expall]').count())
            self.assertEqual(len(self.versions), 0)
        self.reject = None
        p.click('[data-git=send]')
        self.wait_status('Копия сохранена')
        self.assertEqual(len(self.versions), 1)
