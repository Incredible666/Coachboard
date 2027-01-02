"""Tactical board, club roster, pointer interactions and saved layouts."""
import unittest

from test_backups import BrowserCase


class TacticalBoard(BrowserCase):
    def setUp(self):
        super().setUp()
        self.page.click('[data-n="club"]')

    def board(self):
        self.page.click('[href="#club/tactics"]')
        self.page.wait_for_selector('#tField')

    def act(self, action):
        self.page.click(f'[data-tactic="{action}"]')

    def pick(self, kind, menu="formation"):
        self.act(menu)
        self.page.click(f'[data-preset="{kind}"]')

    def data(self):
        return self.page.evaluate("S.club.tactics")

    def store(self, name, copy=False):
        self.act("save")
        self.page.fill("#tSave input", name)
        self.page.click('#tSave [value=copy]' if copy else '#tSave .btn.p')
        self.page.wait_for_selector('#tSave', state="detached")

    def test_choose_players_change_formation_and_replace(self):
        p = self.page
        for i in [1, 5, 20]:
            p.locator('[data-c=sel]').nth(i).check()
        p.click('[data-a=to-board]')
        p.wait_for_selector('#tField')
        self.assertEqual(p.locator('.t-token.own').count(), 2)
        self.assertEqual(p.locator('.t-token.keeper').count(), 1)
        self.pick("4-4-2")
        spots = self.data()["draft"]["spots"]
        self.assertEqual(spots[1]["player"]["id"], self.state()["players"][1]["id"])
        self.assertEqual([s["x"] for s in spots[1:5]], [26]*4)
        p.click('[data-piece=p2]')
        self.act("remove")
        self.assertEqual(p.inner_text("#tCount"), "2 / 11")
        p.fill('#tSearch', self.state()['players'][4]['name'])
        p.click('[data-member]')
        self.assertEqual(p.inner_text("#tCount"), "3 / 11")
        p.fill('#tSearch', '')
        for _ in range(8):
            p.locator('[data-member][aria-pressed=false] b.own').first.click()
        p.click('[data-piece=p3]')
        sub = p.locator('[data-member][aria-pressed=false]').first
        member = sub.get_attribute('data-member')
        sub.click()
        self.assertEqual(self.data()['draft']['spots'][3]['player']['id'], member)
        self.assertEqual(p.inner_text("#tCount"), "11 / 11")

    def test_match_numbers_and_bench(self):
        p = self.page
        p.set_default_timeout(9000)
        p.evaluate("""() => {
          S.club.planTeams=[{id:"north",name:"Север"}];
          S.players=[{id:"one",name:"Первый",gk:false},{id:"two",name:"Второй",gk:false}];
          S.players[0].numbers=[{id:"old",teamId:"north",team:"Север",planId:"a",seasonId:"s",
            season:"Весна",from:"2026-03-01",to:"2026-04-30",number:17}];
          S.club.schedule=[{type:"match",id:"game",teamId:"north",date:"2026-04-30",age:"U14",time:"10:00",
            subject:"Кубок",place:"Поле",eventTitle:"Олимп",eventNotes:"",eventStatus:"plan"}];
          location.hash="matches/game";
        }""")
        p.click('[data-game=squad]')
        p.select_option('[data-roster=one]', 'start')
        p.select_option('[data-roster=two]', 'bench')
        p.fill('[data-shirt=two]', '17')
        p.click('[data-game=board]')
        self.assertIn('17', p.inner_text('#shirtWarning'))
        p.fill('[data-shirt=two]', '25')
        p.click('[data-game=board]')
        self.assertEqual(p.text_content('[data-piece=p1]'), '17Первый')
        p.click('[data-piece=p1]')
        self.act('swap')
        p.click('[data-member=two]')
        self.assertEqual(p.text_content('[data-piece=p1]'), '25Второй')
        self.assertEqual(p.get_attribute('[data-member=one]', 'aria-pressed'), 'false')
        self.store('Финал')
        p.reload()
        p.wait_for_selector('#tField')
        self.assertEqual(p.text_content('[data-piece=p1]'), '25Второй')
        state = self.state()
        squad = state['club']['schedule'][0]['matchData']['squad']
        self.assertEqual([x['role'] for x in squad], ['start','bench'])
        self.assertNotIn('numbers', state['players'][1])
        self.assertTrue(p.evaluate('!!normState(cl(S))'))
        self.assertFalse(p.evaluate("()=>{const s=cl(S);s.club.schedule[0].matchData.squad[1].shirt=100;return !!normState(s)}"))

    def test_formats_frames_and_drawings(self):
        self.board()
        p = self.page
        p.set_default_timeout(9000)
        for n in [9,8,7,6,5,11]:
            self.act('settings')
            p.select_option('#tSettings [name=format]',str(n))
            p.select_option('#tSettings [name=opponent]',index=2)
            p.click('#tSettings .btn.p')
            self.assertEqual(p.locator('.t-token.rival').count(),n)
            self.assertEqual(len(self.data()['draft']['spots']),n)
            self.assertTrue(p.evaluate('!!normState(cl(S))'))
        self.act('arrows')
        self.act('pass')
        for x in [80,190]:
            p.click('#tField',position={'x':x,'y':70},force=True)
        self.assertEqual(p.locator('.t-lines g').count(),1)
        self.act('frames')
        self.act('record')
        self.act('mirror')
        self.act('frames')
        self.act('record')
        self.act('frames')
        self.act('watch')
        p.wait_for_function("document.querySelector('#tStep').textContent.includes('2 / 2')")
        p.click('#modal [data-a=mclose]')
        self.store('Розыгрыш')
        p.reload()
        p.wait_for_selector('#tField')
        self.assertEqual(len(self.data()['draft']['frames']),2)
        self.assertTrue(p.evaluate('!!normState(cl(S))'))
        for change in ['d.frames[0].ball.x=-1','d.home="red"','d.arrows[0].type="unknown"']:
            self.assertFalse(p.evaluate("()=>{const s=cl(S),d=s.club.tactics.draft;"+change+";return !!normState(s)}"))

    def test_drag_and_keyboard_persist(self):
        self.board()
        p = self.page
        p.set_viewport_size({'width': 1190, 'height': 810})
        field = p.locator('#tField').bounding_box()
        p.hover('[data-piece=p1]')
        p.mouse.down()
        p.mouse.move(field['x'] + field['width']*.62, field['y'] + field['height']*.7, steps=6)
        p.mouse.up()
        p.press('[data-piece=p1]', 'ArrowRight')
        p.wait_for_function('U.tm===null')
        p.reload()
        p.wait_for_selector('#tField')
        pos = self.data()['draft']['spots'][1]
        self.assertAlmostEqual(pos["x"], 63, delta=.5)
        self.assertAlmostEqual(pos["y"], 70, delta=.5)
        self.act('clear')
        p.click('[data-a=cfyes]')
        self.assertEqual(p.inner_text("#tCount"), "0 / 11")
        self.assertEqual(len(self.state()['players']), 22)

    def test_templates_independent_mirror_and_backup(self):
        self.board()
        p = self.page
        self.pick("3-5-2")
        self.store('Матч <1>')
        self.pick("corner", "play")
        self.act("rival")
        before = self.data()['draft']
        self.act("mirror")
        after = self.data()['draft']
        for key in ('spots', 'rivals'):
            self.assertEqual([s['y'] for s in after[key]], [100-s['y'] for s in before[key]])
        self.assertEqual(after['ball']['y'], 97)
        self.store('Угловой', copy=True)
        self.act('mirror')
        p.reload()
        p.wait_for_selector('#tField')
        self.act("library")
        p.locator("[data-open-board] strong", has_text="Угловой").click()
        self.assertEqual(self.data()['draft'], after)
        self.store('Угловой справа')
        self.assertEqual(len(self.data()['saved']), 2)
        self.act('library')
        p.get_by_text('Матч <1>', exact=True).click()
        self.assertEqual(self.data()['draft']['kind'], '3-5-2')
        saved = self.data()
        p.click('[data-n=set]')
        copy = self.download()
        self.assertEqual(copy['club']['tactics'], saved)
        p.evaluate("delete S.club.tactics")
        self.upload(copy)
        self.confirm()
        self.assertEqual(self.data(), saved)
        p.click('[data-n=club]')
        self.board()
        self.act('library')
        p.click('[data-delete-board="' + saved["active"] + '"]')
        p.click('[data-a=cfyes]')
        self.assertIsNone(self.data()['active'])
        self.assertEqual(len(self.data()['saved']), 1)

    def test_labels_empty_template_and_library_groups(self):
        self.board()
        p = self.page
        self.pick("corner", "play")
        name = self.state()["players"][0]["name"]
        self.act("save")
        p.fill("#tSave input", "Стандарт атаки")
        p.select_option("#tSavePhase", "Атака")
        p.select_option("#tSaveExec", value=name)
        p.click('#tSave .btn.p')
        p.wait_for_selector('#tSave', state="detached")
        self.act("empty")
        self.assertEqual(p.inner_text("#tCount"), "0 / 11")
        self.act("save")
        p.fill("#tSave input", "Пустой шаблон")
        p.select_option("#tSavePhase", "Оборона")
        p.select_option("#tSaveExec", index=0)
        p.click('#tSave [value="copy"]')
        p.wait_for_selector('#tSave', state="detached")
        saved = self.data()["saved"]
        self.assertEqual([s.get("phase") for s in saved], ["Оборона", "Атака"])
        self.assertNotIn("executor", saved[0])
        self.assertEqual(saved[1]["executor"], name)
        self.assertTrue(p.evaluate('!!normState(cl(S))'))
        self.act("library")
        text = p.locator(".mo").inner_text()
        self.assertIn("Оборона", text)
        self.assertIn("Атака", text)
        self.assertNotIn("Без метки", text)
        self.assertIn("Исполнитель: " + name, text)
        self.assertEqual(p.locator('[data-open-board]').count(), 2)

    def test_invalid_saved_labels(self):
        self.board()
        self.store('Первая')
        p = self.page
        for change in ('t.saved[0].phase="Атака "', 't.saved[0].phase=42', 't.saved[0].executor=99'):
            self.assertTrue(p.evaluate("()=>{const data=cl(S), t=data.club.tactics;" +
                                       change + ";return normState(data)===null}"))

    def test_invalid_snapshots_and_old_clubs(self):
        p = self.page
        self.assertTrue(p.evaluate('!!normState(cl(S))'))
        self.board()
        self.store('Первая')
        for change in ('t.draft.ball.x = -1', 't.saved[0].board.spots.pop()',
                       't.draft.spots[1] = t.draft.spots[2]', 't.draft.kind = "__proto__"',
                       't.saved[0].id = "<b>"', 't.draft.rivals = [{}]'):
            self.assertTrue(p.evaluate("()=>{const data=cl(S), t=data.club.tactics;" +
                                       change + ";return normState(data)===null}"))

    def test_all_presets_keep_one_keeper_and_ten_outfield_players(self):
        self.board()
        p = self.page
        self.assertEqual(p.locator(".t-token.keeper").count(), 1)
        self.assertEqual(p.locator(".t-token.own").count(), 10)
        initial = self.data()["draft"]["spots"]
        for menu, expected in (("formation", 10), ("play", 6)):
            self.act(menu)
            choices = p.locator("[data-preset]").evaluate_all("els=>els.map(el=>el.dataset.preset)")
            self.assertEqual(len(choices), expected)
            p.click(".mo [data-a=mclose]")
            for kind in choices:
                self.pick(kind, menu)
                draft = self.data()["draft"]
                self.assertEqual(draft["kind"], kind)
                self.assertEqual([s["player"] for s in draft["spots"]], [s["player"] for s in initial])
                self.assertTrue(p.evaluate("!!normState(cl(S))"))

    def test_tablet_touch_and_mobile_layout(self):
        self.board()
        p = self.page
        p.set_viewport_size({'width': 1024, 'height': 720})
        dev = p.context.new_cdp_session(p)
        dev.send('Emulation.setTouchEmulationEnabled', {'enabled': True})
        self.act('rival')
        for key in ('p1', 'r0', 'ball'):
            pos = p.locator('[data-piece='+key+']').bounding_box()
            x, y = pos['x']+pos['width']/2, pos['y']+pos['height']/2
            for event, dx in [('touchStart', 0), ('touchMove', -42), ('touchEnd', None)]:
                dev.send('Input.dispatchTouchEvent', {'type': event, 'touchPoints':
                         [] if dx is None else [{'x': x+dx, 'y': y+14}]})
            end = p.locator('[data-piece='+key+']').bounding_box()
            self.assertAlmostEqual(end['x'], pos['x']-42, delta=2)
        for width in (360, 390, 768, 1280):
            p.set_viewport_size({'width': width, 'height': 800})
            self.assertTrue(p.evaluate("document.querySelector('#tactics').scrollWidth<=innerWidth"))


if __name__ == "__main__":
    unittest.main()
