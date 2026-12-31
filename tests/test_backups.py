"""Run with python3 tests/test_backups.py (Playwright and Chromium)."""
import json
import shutil
import unittest
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread

from playwright.sync_api import sync_playwright


class StaticFiles(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=Path(__file__).resolve().parents[1], **kwargs)

    def log_message(self, *args):
        pass


class BrowserCase(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.server = ThreadingHTTPServer(("127.0.0.1", 0), StaticFiles)
        Thread(target=cls.server.serve_forever, daemon=True).start()
        cls.pw = sync_playwright().start()
        cls.browser = cls.pw.chromium.launch(executable_path=shutil.which("chromium"))

    @classmethod
    def tearDownClass(cls):
        cls.browser.close()
        cls.pw.stop()
        cls.server.shutdown()
        cls.server.server_close()

    def setUp(self):
        self.errors = []
        self.page = self.browser.new_page()
        self.page.set_default_timeout(4000)
        self.page.on("pageerror", lambda error: self.errors.append(str(error)))
        self.page.goto(f"http://127.0.0.1:{self.server.server_port}/#set")
        self.page.wait_for_function("S && document.querySelector('[data-a=expall]')")

    def tearDown(self):
        self.page.close()
        self.assertEqual(self.errors, [])

    def state(self):
        return self.page.evaluate("S")

    def click_menu(self, selector):
        target = self.page.locator(selector)
        if not target.is_visible():
            self.page.click("#menuToggle")
        target.click()

    def download(self, action="expall"):
        with self.page.expect_download() as exported:
            self.page.click(f'[data-a="{action}"]')
        return json.loads(exported.value.path().read_bytes())

    def upload(self, data):
        self.page.set_input_files("#file", {
            "name": "backup.json", "mimeType": "application/json",
            "buffer": json.dumps(data).encode(),
        })

    def confirm(self):
        self.page.click("[data-a=cfyes]")
        self.page.get_by_text("Копия восстановлена", exact=True).wait_for()

    def reload(self):
        self.page.reload()
        self.page.wait_for_function("S && document.querySelector('#app').children.length")


class Backups(BrowserCase):
    def assert_links(self, data):
        micro_id = data["meso"][0]["weeks"][0]["microId"]
        micro = next(m for m in data["micro"] if m["id"] == micro_id)
        linked = [day["docId"] for day in micro["days"] if day["docId"]]
        self.assertTrue(linked)
        self.assertTrue(set(linked) <= {d["id"] for d in data["docs"]})

    def test_full_round_trip(self):
        self.page.evaluate("""() => {
            S.docs[0].cards[0].desc = "Т".repeat(4500);
            S.micro[0].days[0].docId = S.docs[0].id;
            S.micro[0].days[1].docId = S.docs[0].id;
            S.views.push({id:"filter", name:"Юниоры", q:"", age:"U12", sort:"date"});
            S.set.theme = "light";
        }""")
        before = self.state()
        data = self.download()
        self.assertEqual(data["format"], "cb.full")
        self.assertEqual(data["v"], 10)
        self.page.evaluate("S = seed()")
        self.upload(data)
        self.confirm()
        self.reload()
        after = self.state()
        self.assert_links(after)
        for key in before:
            self.assertEqual(after[key], before[key], key)
        self.assertEqual(self.page.get_attribute("html", "data-theme"), "light")
        self.page.evaluate("location.hash = '#miedit/' + S.micro[0].id")
        self.page.locator("a.mc-mini").first.click()
        self.page.wait_for_selector(".fp")
        self.assertEqual(self.page.evaluate("doc().id"), before["docs"][0]["id"])

    def test_legacy_unversioned_backup(self):
        data = self.state()
        data.pop("v")
        data.pop("set")
        data["format"] = "cb.full"
        self.page.evaluate("S.set.theme = 'light'")
        self.upload(data)
        self.confirm()
        self.reload()
        restored = self.state()
        self.assert_links(restored)
        self.assertEqual(restored["docs"], data["docs"])
        self.assertEqual(restored["set"]["theme"], "light")
        self.assertEqual(restored["v"], 10)

    def test_legacy_local_storage(self):
        for v in (8, 9):
            with self.subTest(v=v):
                self.page.evaluate("""async v => {
                    let old = seed();
                    old.v = v;
                    old.club.name = "Клуб v" + v;
                    delete old.views;
                    delete old.micro[0].mc;
                    old.micro[0].goals = ["Техника"];
                    await dbDel(ST_MAIN, "S");
                    localStorage.setItem("coachboard.v" + v, JSON.stringify(old));
                }""", v)
                self.reload()
                state = self.state()
                self.assertEqual(state["club"]["name"], f"Клуб v{v}")
                self.assertEqual(state["v"], 10)
                self.assertEqual(state["micro"][0]["goals"][0]["t"], "Техника")
                self.assertEqual(state["views"], [])
                self.assert_links(state)
                self.assertEqual(self.page.evaluate('dbGet(ST_MAIN,"S")'), state)
                self.reload()
                self.assertEqual(self.state(), state)

    def test_indexed_db_migration(self):
        self.page.evaluate("""() => dbPut(ST_MAIN, "S", {...S, v:9})""")
        before = self.state()
        self.reload()
        self.assertEqual(self.page.evaluate('dbGet(ST_MAIN,"S")'), {**before, "v": 10})
        self.assert_links(self.state())

    def test_partial_imports_create_copies(self):
        before = self.state()
        self.upload(self.download("expdocs"))
        self.page.wait_for_function("S.docs.length === 4")
        self.upload(self.download("explib"))
        self.page.wait_for_function("S.ex.length === 8")
        state = self.state()
        self.assert_links(state)
        self.assertEqual(state["micro"], before["micro"])
        for key in ("docs", "ex"):
            self.assertEqual(len({o["id"] for o in state[key]}), len(state[key]))
        self.assertNotEqual(state["docs"][0]["cards"][0]["id"],
                            before["docs"][0]["cards"][0]["id"])

    def test_daily_backup_and_cancel(self):
        before = self.state()
        self.page.evaluate("""async () => {
            await dbPut(ST_BAK, "2024-01-05", {...S, v:8});
            S=seed();
            await save();
        }""")
        current = self.state()
        for cancel in (True, False):
            self.page.click("[data-a=backups]")
            self.page.select_option("#backupDate", "2024-01-05")
            self.page.click("[data-a=restore]")
            if cancel:
                self.page.click("#modal [data-a=mclose]")
                self.assertEqual(self.state(), current)
                self.assertEqual(self.page.evaluate('dbGet(ST_MAIN,"S")'), current)
            else:
                self.confirm()
        self.reload()
        restored = self.state()
        self.assert_links(restored)
        self.assertEqual(restored["docs"], before["docs"])
        self.assertEqual(restored["v"], 10)
        self.assertEqual(self.page.evaluate('dbGet(ST_BAK,"2024-01-05").then(s=>s.v)'), 8)

    def test_deletion_and_undo(self):
        before = self.state()
        micro = before["micro"][0]
        doc_id = next(day["docId"] for day in micro["days"] if day["docId"])
        for route, action, key in (("docs", "ddel", doc_id), ("micro", "micdel", micro["id"])):
            self.page.click(f"#nav [data-n={route}]")
            self.page.click(f'[data-a="{action}"][data-id="{key}"]')
            self.page.click("[data-a=cfyes]")
            self.assertEqual(self.page.evaluate("missingLinks(S)"), 0)
            self.page.click("[data-a=undo]")
            self.assertEqual(self.state(), before)

    def test_emergency_save_recovers_over_older_indexed_db(self):
        self.page.evaluate("""async () => {
            await save();
            dbPut=async () => {throw new Error("quota")};
            S.club.name="Последняя правка";
            await save();
        }""")
        self.assertTrue(self.page.evaluate("!!localStorage.getItem(KEY)"))
        self.reload()
        self.assertEqual(self.state()["club"]["name"], "Последняя правка")
        self.assertEqual(self.page.evaluate('dbGet(ST_MAIN,"S")'), self.state())
        self.assertIsNone(self.page.evaluate("localStorage.getItem(KEY)"))

    def test_failed_restore_keeps_current_data(self):
        before = self.state()
        self.page.evaluate("""async () => {
            await save();
            dbPut=async () => {throw new Error("quota")};
            Storage.prototype.setItem=() => {throw new Error("quota")};
        }""")
        self.upload(self.page.evaluate('({...seed(),format:"cb.full"})'))
        self.page.click("[data-a=cfyes]")
        self.page.wait_for_selector("#toasts .tt.err")
        self.assertEqual(self.state(), before)
        self.reload()
        self.assertEqual(self.state(), before)

    def test_future_database_is_not_overwritten(self):
        future = {**self.state(), "v": 11}
        self.page.evaluate('s=>dbPut(ST_MAIN,"S",s)', future)
        self.page.reload()
        self.page.wait_for_selector("#app [role=alert]")
        self.assertIsNone(self.state())
        self.assertEqual(self.page.evaluate('dbGet(ST_MAIN,"S")'), future)

    def mock_cloud(self, cloud):
        self.page.route("https://api.jsonbin.io/**", lambda route: route.fulfill(
            json={"record": {"state": cloud, "rev": 42}},
            headers={"Access-Control-Allow-Origin": "*",
                     "Access-Control-Allow-Headers": "content-type"}))
        self.page.evaluate('localStorage.setItem("cb.cloud.bin","test")')

    def test_empty_device_loads_cloud_instead_of_uploading_demo(self):
        cloud = {**self.state(), "v": 9}
        self.mock_cloud(cloud)
        self.reload()
        self.page.get_by_text("Данные загружены из облака", exact=True).wait_for()
        self.assertEqual(self.state()["docs"], cloud["docs"])
        self.assertEqual(self.page.evaluate('dbGet(ST_MAIN,"S")'), self.state())
        self.assert_links(self.state())

    def test_legacy_cloud_pull(self):
        cloud = {**self.state(), "v": 9, "set": {"theme": "light"}}
        self.mock_cloud(cloud)
        self.page.evaluate("""() => {
            S=seed();
            render();
        }""")
        self.page.click("[data-a=cbpull]")
        self.page.click("[data-a=cfyes]")
        self.page.wait_for_function("S.set.theme==='light'")
        self.assert_links(self.state())
        self.assertEqual(self.state()["docs"], cloud["docs"])
        self.assertEqual(self.state()["v"], 10)
        self.assertEqual(self.page.get_attribute("html", "data-theme"), "light")

    def test_daily_rotation_preserves_history_on_write_failure(self):
        result = self.page.evaluate("""async () => {
            await dailyBackup(S);
            const first = await dbGet(ST_BAK, td());
            S.club.name = "Изменение после запуска";
            await dailyBackup(S);
            const unchanged = (await dbGet(ST_BAK, td())).club.name === first.club.name;
            await dbDel(ST_BAK, td());
            for(let day=1;day<=14;day++)
                await dbPut(ST_BAK,"2020-01-"+String(day).padStart(2,"0"),S);
            const put=dbPut;
            dbPut=async () => {throw new Error("quota")};
            let failed=false;
            try{await dailyBackup(S)}catch{failed=true}
            dbPut=put;
            const old=await listBackups();
            await dailyBackup(S);
            const current=await listBackups();
            return [unchanged,failed,old.length,current.length,current[0]===td(),current.at(-1)];
        }""")
        self.assertEqual(result, [True, True, 14, 14, True, "2020-01-02"])

    def test_missing_reference_is_reported_without_guessing(self):
        data = self.state()
        day = data["micro"][0]["days"][0]
        day["docId"] = "missing"
        day["date"] = data["docs"][0]["date"]
        self.upload({**data, "format": "cb.full"})
        self.page.get_by_text("Проверьте привязки вручную", exact=False).wait_for()
        self.confirm()
        self.assertEqual(self.state()["micro"][0]["days"][0]["docId"], "missing")

    def test_edit_and_save_links_in_forms(self):
        before = self.state()
        micro = before["micro"][0]
        meso = before["meso"][0]
        doc_id = before["docs"][0]["id"]
        self.page.evaluate("id=>location.hash='#meedit/'+id", meso["id"])
        self.page.select_option(f'[data-b="me|{meso["id"]}|w|1|microId"]', micro["id"])
        self.page.evaluate("id=>location.hash='#miedit/'+id", micro["id"])
        self.page.select_option(f'[data-b="mi|{micro["id"]}|d|0|docId"]', doc_id)
        self.page.fill(f'[data-b="mi|{micro["id"]}|name"]', "Новая неделя")
        self.page.wait_for_function("document.querySelector('#sv').textContent.startsWith('Сохранено ')")
        self.reload()
        state = self.state()
        self.assertEqual(state["micro"][0]["name"], "Новая неделя")
        self.assertEqual(state["micro"][0]["days"][0]["docId"], doc_id)
        self.assertEqual(state["meso"][0]["weeks"][1]["microId"], micro["id"])

    def test_invalid_full_backup_never_replaces_data(self):
        before = self.state()
        for change in ({"v": 11}, {"docs": [None]}, {"micro": {}},
                       {"docs": [before["docs"][0]] * 2}, {"ex": [None]}):
            with self.subTest(field=next(iter(change))):
                self.page.evaluate("document.getElementById('toasts').replaceChildren()")
                self.upload({**before, "format": "cb.full", **change})
                self.page.wait_for_selector("#toasts .tt.err")
                self.assertEqual(self.page.locator("[data-a=cfyes]").count(), 0)
                self.assertEqual(self.state(), before)


if __name__ == "__main__":
    unittest.main(verbosity=2)
