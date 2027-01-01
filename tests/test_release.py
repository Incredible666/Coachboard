"""The application and roadmap use the same milestone across all screens."""
from pathlib import Path

from test_backups import BrowserCase


class RoadmapRelease(BrowserCase):
    def test_release_matches_roadmap(self):
        plan = (Path(__file__).resolve().parents[1] / "ROADMAP.md").read_text()
        p = self.page
        release = p.evaluate("RELEASE")
        title = p.title()
        self.assertIn(f"**{title}**", plan)
        self.assertIn(f"### {release['stage']}. {release['completed']}", plan)
        self.assertIn(f"- [ ] {release['next']}.", plan)
        self.assertIn(release["stage"], title)
        self.assertIn(release["phase"], title)
        for width in (360, 1240):
            p.set_viewport_size({"width": width, "height": 800})
            banner = p.locator(".release")
            self.assertTrue(banner.is_visible())
            for value in (title, release["completed"], release["next"], release["upcoming"]):
                self.assertIn(value, banner.text_content())
            self.assertTrue(banner.evaluate("el => el.scrollWidth <= el.clientWidth"))
        for section in ("docs", "micro", "meso", "annual", "club", "medical", "club/tactics", "lib", "set"):
            p.evaluate("section => location.hash = section", section)
            p.wait_for_function("() => document.querySelector('#nav .on').dataset.n === location.hash.slice(1).split('/')[0]")
            self.assertEqual(p.locator("#footIco").text_content().strip(), title)
            self.assertEqual(p.title(), title)
        self.assertEqual(p.evaluate("fullBackup().v"), 10)
