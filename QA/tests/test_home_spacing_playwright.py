import contextlib
import functools
import http.server
import importlib.util
import threading
import unittest
from pathlib import Path


PLAYWRIGHT_AVAILABLE = importlib.util.find_spec("playwright") is not None
ROOT = Path(__file__).resolve().parents[2]


@unittest.skipUnless(PLAYWRIGHT_AVAILABLE, "playwright is not installed")
class HomeSpacingPlaywrightTest(unittest.TestCase):
    """Regression guards for Home master-grid spacing and photo alignment."""

    @classmethod
    def setUpClass(cls):
        from playwright.sync_api import sync_playwright

        handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(ROOT))

        # Serve requests in parallel with a deep backlog: the default single-threaded server
        # refuses connections under load, so page scripts randomly fail to load.
        class SiteServer(http.server.ThreadingHTTPServer):
            request_queue_size = 128

        try:
            cls.server = SiteServer(("127.0.0.1", 0), handler)
        except PermissionError as exc:
            raise unittest.SkipTest(f"Local socket bind is blocked in this environment: {exc}")
        cls.port = cls.server.server_address[1]
        cls.server_thread = threading.Thread(target=cls.server.serve_forever, daemon=True)
        cls.server_thread.start()

        cls.playwright = sync_playwright().start()
        cls.browser = cls.playwright.chromium.launch(headless=True)

    @classmethod
    def tearDownClass(cls):
        with contextlib.suppress(Exception):
            cls.browser.close()
        with contextlib.suppress(Exception):
            cls.playwright.stop()
        with contextlib.suppress(Exception):
            cls.server.shutdown()
            cls.server.server_close()

    def _measure_home(self, width, height):
        # Reduced motion keeps geometry deterministic across test runs.
        context = self.browser.new_context(
            viewport={"width": width, "height": height},
            reduced_motion="reduce",
        )
        page = context.new_page()
        page.goto(f"http://127.0.0.1:{self.port}/", wait_until="networkidle")

        metrics = page.evaluate(
            """
            () => {
              const grid = document.querySelector('.master-layout-grid');
              const experience = document.querySelector('#experience');
              const experienceTitle = document.querySelector('#experience .section-title');
              const focus = document.querySelector('#areas-of-focus');
              const photo = document.querySelector('.master-photo img');
              // Only the prose blurb paragraphs are direct children; the experience-logo
              // label/qualifier live inside a nested section and must not be treated as blurb copy.
              const blurbParagraphs = document.querySelectorAll('.master-blurb > p');
              const blurbBlock = document.querySelector('.master-blurb');
              const heading = document.querySelector('.master-head h1');
              // The positioning headline is the first line of the column, so the photo aligns to it.
              const blurbFirst = blurbParagraphs.length ? document.querySelector('.home-positioning h2') : null;
              // Measure the gap from the bottom of the whole left-column block (including the
              // logo band) to the OPERATING EXPERIENCE heading below it.
              const blurbLast = blurbBlock;
              if (!grid || !experience || !experienceTitle || !focus || !photo || !blurbFirst || !blurbLast || !heading) {
                return null;
              }
              const gridRect = grid.getBoundingClientRect();
              const experienceRect = experience.getBoundingClientRect();
              const experienceTitleRect = experienceTitle.getBoundingClientRect();
              const focusRect = focus.getBoundingClientRect();
              const photoRect = photo.getBoundingClientRect();
              const blurbFirstRect = blurbFirst.getBoundingClientRect();
              const blurbLastRect = blurbLast.getBoundingClientRect();
              const headingRect = heading.getBoundingClientRect();
              return {
                headingHeight: headingRect.height,
                gridToExperienceGap: experienceRect.top - gridRect.top,
                headingGap: experienceTitleRect.top - blurbLastRect.bottom,
                photoGap: experienceTitleRect.top - photoRect.bottom,
                experienceToFocusGap: focusRect.top - experienceRect.bottom,
                photoTop: photoRect.top,
                blurbTop: blurbFirstRect.top
              };
            }
            """
        )
        context.close()
        return metrics

    def test_desktop_spacing_guard(self):
        metrics = self._measure_home(1200, 900)
        self.assertIsNotNone(metrics, "Desktop metrics unavailable.")
        # The approved desktop treatment wraps this long value proposition inside its reading
        # measure. A two-line Cormorant heading is intentional; a third line is not.
        self.assertLessEqual(metrics["headingHeight"], 120, f"Desktop H1 exceeds its approved two-line measure: {metrics['headingHeight']}px")
        gap = metrics["headingGap"]
        self.assertGreaterEqual(gap, 40, f"Desktop blurb-to-experience heading gap too small: {gap}px")
        self.assertLessEqual(gap, 96, f"Desktop blurb-to-experience heading gap too large: {gap}px")
        self.assertGreaterEqual(
            metrics["experienceToFocusGap"],
            40,
            f"Desktop experience-to-focus gap too small: {metrics['experienceToFocusGap']}px",
        )
        self.assertLessEqual(
            metrics["experienceToFocusGap"],
            96,
            f"Desktop experience-to-focus gap too large: {metrics['experienceToFocusGap']}px",
        )

    def test_mobile_spacing_guard(self):
        metrics = self._measure_home(390, 844)
        self.assertIsNotNone(metrics, "Mobile metrics unavailable.")
        gap = metrics["photoGap"]
        self.assertGreaterEqual(gap, 24, f"Mobile photo-to-experience heading gap too small: {gap}px")
        self.assertLessEqual(gap, 96, f"Mobile photo-to-experience heading gap too large: {gap}px")

    def test_hero_alignment_guard(self):
        metrics = self._measure_home(1200, 900)
        self.assertIsNotNone(metrics, "Desktop metrics unavailable for alignment check.")
        delta = abs(metrics["photoTop"] - metrics["blurbTop"])
        self.assertLessEqual(
            delta,
            2,
            f"Hero photo top is not aligned to blurb first line: {delta}px",
        )


if __name__ == "__main__":
    unittest.main()
