"""Stdlib-only black-box regression tests for Release 31 deck synchronization and deck-site invariants."""

from html.parser import HTMLParser
from pathlib import Path
import re
import unittest
import xml.etree.ElementTree as ET

REPO_ROOT = Path(__file__).resolve().parent.parent
DECK_MD = REPO_ROOT / "DECK.md"
README_MD = REPO_ROOT / "README.md"
DECK_SITE = REPO_ROOT / "deck-site"
DECK_INDEX = DECK_SITE / "index.html"
DECK_IMG_DIR = DECK_SITE / "img"


class _TagCollector(HTMLParser):
    """Collect <img>, <meta>, <script>, <link> tags and inline style/handler attributes."""

    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.imgs: list[dict[str, str | None]] = []
        self.metas: list[dict[str, str | None]] = []
        self.scripts: list[dict[str, str | None]] = []
        self.links: list[dict[str, str | None]] = []
        self.inline_styles: list[str] = []
        self.inline_handlers: list[tuple[str, str]] = []

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        attr_map = dict(attrs)
        if "style" in attr_map:
            self.inline_styles.append(tag)
        for name, _ in attrs:
            if name.lower().startswith("on"):
                self.inline_handlers.append((tag, name))

        if tag == "img":
            self.imgs.append(attr_map)
        elif tag == "meta":
            self.metas.append(attr_map)
        elif tag == "script":
            self.scripts.append(attr_map)
        elif tag == "link":
            self.links.append(attr_map)


def _iter_deck_site_text_files() -> list[Path]:
    exts = {".html", ".md", ".css", ".js", ".mjs"}
    return sorted(
        p for p in DECK_SITE.rglob("*") if p.is_file() and p.suffix.lower() in exts
    )


def _extract_figure_svg(html_text: str, figure_id: str) -> str:
    pattern = rf'<figure\b[^>]*\bid="{re.escape(figure_id)}"[^>]*>(.*?)</figure>'
    m = re.search(pattern, html_text, flags=re.DOTALL)
    if not m:
        raise AssertionError(f"Missing <figure id=\"{figure_id}\"> in deck-site/index.html")
    svg_m = re.search(r"(<svg\b.*?</svg>)", m.group(1), flags=re.DOTALL)
    if not svg_m:
        raise AssertionError(f"Missing <svg> inside #{figure_id}")
    return svg_m.group(1)


class DeckSyncRegressionTests(unittest.TestCase):
    """Black-box acceptance & regression suite for Release 31 talk artifacts."""

    @classmethod
    def setUpClass(cls) -> None:
        cls.index_html = DECK_INDEX.read_text(encoding="utf-8")
        cls.deck_md = DECK_MD.read_text(encoding="utf-8")
        cls.readme_md = README_MD.read_text(encoding="utf-8")
        cls.collector = _TagCollector()
        cls.collector.feed(cls.index_html)

    def test_forbidden_strings_and_paths_absent(self) -> None:
        """Verify zero stale merger names, chapter/event branding, old releases, Workshop/Atelier, Slide 26 wizard text, or local paths."""
        app_targets = [
            REPO_ROOT / "run.py",
            REPO_ROOT / "app" / "main.py",
            REPO_ROOT / "app" / "static" / "index.html",
            REPO_ROOT / "app" / "static" / "style.css",
            REPO_ROOT / "app" / "static" / "app.js",
        ]
        targets = [DECK_MD, README_MD, *_iter_deck_site_text_files(), *app_targets]
        forbidden_patterns = [
            ("GDG Cloud Montréal / Montreal", re.compile(r"GDG\s+Cloud\s+Montr[eé]al", re.IGNORECASE)),
            ("Duplicate GDG Montréal role", re.compile(r"Org\.,\s*GDG\s+Montr[eé]al.*President,\s*GDG\s+Montr[eé]al", re.IGNORECASE)),
            ("GDG Ottawa", re.compile(r"GDG\s+Ottawa", re.IGNORECASE)),
            ("Learn, Build & Jingle", re.compile(r"Learn,\s*Build\s*(?:&|&amp;)\s*Jingle", re.IGNORECASE)),
            ("2026-12-15 date", re.compile(r"2026-12-15")),
            ("December 15, 2026", re.compile(r"December\s+15,\s*2026", re.IGNORECASE)),
            ("15 décembre 2026", re.compile(r"15\s+d[eé]cembre\s+2026", re.IGNORECASE)),
            ("Release 28", re.compile(r"Release\s+28\b")),
            ("Release 29", re.compile(r"Release\s+29\b")),
            ("Release 30", re.compile(r"Release\s+30\b")),
            ("Workshop", re.compile(r"\bWorkshop\b", re.IGNORECASE)),
            ("Atelier", re.compile(r"\bAtelier\b", re.IGNORECASE)),
            ("Your turn: three questions, one way", re.compile(r"Your turn:\s*three questions,\s*one way", re.IGNORECASE)),
            ("À vous : trois questions, une façon", re.compile(r"À vous\s*:\s*trois questions,\s*une façon", re.IGNORECASE)),
            ("Windows local path", re.compile(r"C:\\Users\\", re.IGNORECASE)),
            ("macOS local path", re.compile(r"/Users/")),
            ("Container local path", re.compile(r"/home/claude/")),
        ]

        hits: list[str] = []
        for path in targets:
            text = path.read_text(encoding="utf-8")
            rel = path.relative_to(REPO_ROOT)
            for label, pat in forbidden_patterns:
                if pat.search(text):
                    hits.append(f"{rel}: matched {label}")

        self.assertEqual(hits, [], f"Forbidden terms/paths found:\n" + "\n".join(hits))

    def test_release_31_synchronized(self) -> None:
        """Verify Release 31 (and timestamp 2026-12-23 12:30) plus whisper-v3-turbo-FLM across active artifacts."""
        expected_ts = "2026-12-23 12:30"

        self.assertIn("Release 31", self.deck_md)
        self.assertIn(expected_ts, self.deck_md)
        self.assertIn("whisper-v3-turbo-FLM", self.deck_md)

        self.assertIn("Release 31", self.readme_md)
        self.assertIn("whisper-v3-turbo-FLM", self.readme_md)

        title_html = (DECK_SITE / "src" / "sections" / "01-title.html").read_text(encoding="utf-8")
        self.assertIn("Release 31", title_html)
        self.assertIn(expected_ts, title_html)

        foot_html = (DECK_SITE / "src" / "_foot.html").read_text(encoding="utf-8")
        self.assertEqual(foot_html.count("Release 31"), 2, "Expected Release 31 in both EN and FR footer spans")

        deck_site_readme = (DECK_SITE / "README.md").read_text(encoding="utf-8")
        self.assertIn("Release 31", deck_site_readme)

        deck_site_contract = (DECK_SITE / "CONTRACT.md").read_text(encoding="utf-8")
        self.assertIn("Release 31", deck_site_contract)

        self.assertIn("Release 31", self.index_html)
        self.assertIn(expected_ts, self.index_html)

        s16_match = re.search(
            r'<section\b[^>]*\bid="s16"[^>]*>(.*?)</section>',
            self.index_html,
            flags=re.DOTALL,
        )
        self.assertIsNotNone(s16_match, "Missing Slide 16 (#s16) in deck-site/index.html")
        self.assertIn("whisper-v3-turbo-FLM", s16_match.group(1))

    def test_images_and_strict_zero_network_csp(self) -> None:
        """Verify all <img> tags resolve locally with explicit dimensions/alt, and strict zero-network CSP."""
        expected_assets = {
            "img/stacy-profile.jpg",
            "img/logo-cloud-run-text.png",
            "img/logo-cloud-run-icon.png",
            "img/logo-youtube.png",
            "img/logo-antigravity.png",
            "img/logo-gemma4.jpg",
            "img/logo-ai-studio.png",
            "img/logo-gemini-notebook.png",
            "img/qr-linkedin.png",
            "img/qr-github.png",
            "img/qr-gdg-montreal.png",
        }

        self.assertGreater(len(self.collector.imgs), 0)
        seen_srcs: set[str] = set()
        for img in self.collector.imgs:
            src = img.get("src") or ""
            self.assertTrue(src.startswith("img/"), f"Unexpected non-local img src: {src!r}")
            asset_path = DECK_SITE / src
            self.assertTrue(asset_path.is_file(), f"Missing image file for src={src!r}: {asset_path}")
            self.assertGreater(asset_path.stat().st_size, 0, f"Empty image file: {asset_path}")
            seen_srcs.add(src)

            self.assertIn("width", img, f"Missing width on <img> {src}")
            self.assertIn("height", img, f"Missing height on <img> {src}")
            self.assertGreater(int(img["width"] or "0"), 0, f"Non-positive width on <img> {src}")
            self.assertGreater(int(img["height"] or "0"), 0, f"Non-positive height on <img> {src}")
            self.assertIn("alt", img, f"Missing alt attribute on <img> {src}")
            self.assertNotIn("style", img, f"Inline style= found on <img> {src}")

        missing_assets = sorted(expected_assets - seen_srcs)
        self.assertEqual(missing_assets, [], f"Expected assets not referenced in index.html: {missing_assets}")

        # CSP & zero-network checks
        csp_metas = [
            m.get("content", "")
            for m in self.collector.metas
            if (m.get("http-equiv") or "").lower() == "content-security-policy"
        ]
        self.assertEqual(len(csp_metas), 1, "Expected exactly one CSP <meta> in deck-site/index.html")
        expected_csp = (
            "default-src 'none'; script-src 'self'; style-src 'self'; "
            "img-src 'self' data:; base-uri 'none'; form-action 'none'"
        )
        self.assertEqual(csp_metas[0], expected_csp)

        self.assertEqual(self.collector.inline_styles, [], "Inline style= attributes forbidden under CSP")
        self.assertEqual(self.collector.inline_handlers, [], "Inline on*= handlers forbidden under CSP")

        for script in self.collector.scripts:
            src = script.get("src") or ""
            self.assertTrue(src.startswith("js/") and "://" not in src, f"Non-local <script>: {script}")
            self.assertNotEqual((script.get("type") or "").lower(), "module", "ES modules break file://")

        for link in self.collector.links:
            href = link.get("href") or ""
            self.assertFalse(href.startswith(("http://", "https://", "//")), f"External <link>: {link}")

        icon_hrefs = {
            link.get("href") or ""
            for link in self.collector.links
            if "icon" in (link.get("rel") or "").lower().split()
        }
        for icon in ("favicon.ico", "favicon.svg"):
            icon_path = DECK_SITE / icon
            self.assertTrue(icon_path.is_file(), f"Missing favicon file: {icon_path}")
            self.assertGreater(icon_path.stat().st_size, 0, f"Empty favicon file: {icon_path}")
            self.assertIn(icon, icon_hrefs, f"Favicon {icon!r} not linked in deck-site/index.html")

    def test_architecture_diagrams_bilingual_and_css_rules(self) -> None:
        """Verify all 5 architecture SVGs are bilingual without textLength on bilingual nodes, plus CSS hiding rules."""
        diagram_ids = ["s09-arch", "s13-arch", "s16-arch", "s20-arch", "s23-arch"]
        svg_ns = "{http://www.w3.org/2000/svg}"

        for diag_id in diagram_ids:
            svg_markup = _extract_figure_svg(self.index_html, diag_id)
            root = ET.fromstring(svg_markup)

            en_count = 0
            fr_count = 0
            for elem in root.iter():
                tag = elem.tag.removeprefix(svg_ns)
                lang = elem.attrib.get("lang")
                if tag in {"text", "tspan"}:
                    if lang == "en":
                        en_count += 1
                    elif lang == "fr":
                        fr_count += 1

                    has_bilingual_child = any(
                        child.attrib.get("lang") in {"en", "fr"} for child in elem
                    )
                    if lang in {"en", "fr"} or has_bilingual_child:
                        self.assertNotIn(
                            "textLength",
                            elem.attrib,
                            f"textLength must not be set on bilingual node in #{diag_id}: {ET.tostring(elem, encoding='unicode')}",
                        )

            self.assertGreater(en_count, 0, f"No lang='en' SVG nodes in #{diag_id}")
            self.assertEqual(en_count, fr_count, f"Mismatched EN ({en_count}) / FR ({fr_count}) SVG nodes in #{diag_id}")

        diagram_css = (DECK_SITE / "css" / "diagram.css").read_text(encoding="utf-8")
        self.assertIn(
            'html:not([data-lang="both"]) .diagram__svg .dg-sep { display: none !important; }',
            diagram_css,
        )

        base_css = (DECK_SITE / "css" / "base.css").read_text(encoding="utf-8")
        self.assertIn('html[data-lang="fr"] [lang="en"]:not(.seg__btn)', base_css)
        self.assertIn('html[data-lang="en"] [lang="fr"]:not(.seg__btn)', base_css)
        self.assertIn("display: none !important;", base_css)

    def test_slide_26_cleanup_and_slide_27_links_and_qrs(self) -> None:
        """Verify Slide 26 has no interactive wizard and Slide 27 has LinkedIn + GitHub links & QRs."""
        s26_html = (DECK_SITE / "src" / "sections" / "26-build-or-not.html").read_text(encoding="utf-8")
        self.assertNotIn("data-wizard", s26_html)
        self.assertNotIn('class="wiz', s26_html)
        self.assertNotIn("data-wizard", self.index_html)

        linkedin_url = "https://www.linkedin.com/in/stacyveronneau/"
        github_url = "https://github.com/sveronneau/youtube-summarizer"
        gdg_url = "https://gdg.community.dev/gdg-montreal/"

        # deck-site Slide 8 (inline 3 edits, no ../README.md link)
        s08_match = re.search(
            r'<section\b[^>]*\bid="s08"[^>]*>(.*?)</section>',
            self.index_html,
            flags=re.DOTALL,
        )
        self.assertIsNotNone(s08_match, "Missing Slide 8 (#s08) in deck-site/index.html")
        s08_html = s08_match.group(1)
        self.assertNotIn("../README.md", s08_html)
        for token in (
            "REPLACE_WITH_YOUR_PROJECT_ID",
            "us-central1",
            'id="s08-newloc"',
            "gemini-2.0-flash-001",
            'id="s08-newmodel"',
        ):
            self.assertIn(token, s08_html)

        # deck-site Slide 27
        s27_match = re.search(
            r'<section\b[^>]*\bid="s27"[^>]*>(.*?)</section>',
            self.index_html,
            flags=re.DOTALL,
        )
        self.assertIsNotNone(s27_match, "Missing Slide 27 (#s27) in deck-site/index.html")
        s27_html = s27_match.group(1)
        self.assertIn(linkedin_url, s27_html)
        self.assertIn(github_url, s27_html)
        self.assertIn(gdg_url, s27_html)
        self.assertIn("img/qr-linkedin.png", s27_html)
        self.assertIn("img/qr-github.png", s27_html)
        self.assertIn("img/qr-gdg-montreal.png", s27_html)
        self.assertIn("President &amp; Org., GDG Montréal", s27_html)

        # DECK.md Slide 27
        deck_s27_match = re.search(r"## Slide 27 —.*", self.deck_md, flags=re.DOTALL)
        self.assertIsNotNone(deck_s27_match, "Missing Slide 27 section in DECK.md")
        deck_s27 = deck_s27_match.group(0)
        self.assertIn(linkedin_url, deck_s27)
        self.assertIn(github_url, deck_s27)
        self.assertIn(gdg_url, deck_s27)
        self.assertIn("qr-linkedin.png", deck_s27)
        self.assertIn("qr-github.png", deck_s27)
        self.assertIn("qr-gdg-montreal.png", deck_s27)
        self.assertIn("President & Org., GDG Montréal", deck_s27)


if __name__ == "__main__":
    unittest.main(verbosity=2)
