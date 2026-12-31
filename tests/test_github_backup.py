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
        self.page.route("https://api.github.com/**", self.github)

    def github(self, route):
        request = route.request
        path = request.url.split("CoachBoard-data")[-1]
        self.requests.append((request.method, path))
        status = 200
        if request.method == 'PUT':
            payload = request.post_data_json
            if payload.get("sha") != self.sha:
                status, result = 409, {}
            else:
                self.sha = f"version{len(self.versions)+1}"
                self.versions.append(base64.b64decode(payload["content"]).decode())
                result = {"content": {"sha": self.sha}}
        elif path == '':
            result = {"private": self.private}
        elif path == '/contents':
            result = [{"type": "file", "name": "coachboard-backup.json", "sha": self.sha}] if self.sha else []
        elif path == '/git/blobs/'+str(self.sha):
            result = {"content": base64.b64encode(self.versions[-1].encode()).decode()}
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
        self.sha = 'someone-else'
        p.click('[data-git=send]')
        p.wait_for_function("document.querySelector('#gitBackup [role=status]').textContent.includes('изменилась')")
        self.assertEqual(len(self.versions), 1)
        self.private = False
        p.click('[data-git=send]')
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
