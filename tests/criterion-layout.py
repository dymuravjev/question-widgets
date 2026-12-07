"""Run from any directory with Python Playwright and Chromium installed."""
from contextlib import contextmanager
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import os
from pathlib import Path
from threading import Thread

from playwright.sync_api import sync_playwright


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


@contextmanager
def site():
    root = Path(__file__).resolve().parents[1]
    handler = partial(QuietHandler, directory=root)
    with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server:
        thread = Thread(target=server.serve_forever, daemon=True)
        thread.start()
        try:
            yield f"http://127.0.0.1:{server.server_port}/"
        finally:
            server.shutdown()
            thread.join()


def marker_center(row, *, viewport=False):
    # Compare the visible glyph, including its position inside the clickable icon picker.
    marker = row.locator(".outcome-dot, .result-icon").first
    return marker.evaluate("""(el, viewport) => {
        const r = el.getBoundingClientRect();
        const x = r.left + r.width / 2, y = r.top + r.height / 2;
        if (viewport) return [x, y];
        // An intentional scroll to reach the buttons must not count as a layout shift.
        const panel = el.closest(".pg-scroll"), origin = panel.getBoundingClientRect();
        return [x - origin.left + panel.scrollLeft, y - origin.top + panel.scrollTop];
    }""", viewport)


def same_position(row, expected):
    actual = marker_center(row)
    assert actual == expected, f"Marker moved from {expected} to {actual}"


def check_criteria(page, url, question_type, width):
    page.set_viewport_size({"width": width, "height": 970})
    page.goto(f"{url}?type={question_type}")
    panel = page.locator(".bank .bk-settings")
    rubric = panel.locator('[data-choice="rubric"]')
    rubric.wait_for()
    page.evaluate("document.fonts.ready")
    rubric.click()
    panel.locator('[data-set="rubric"][data-value="по критериям"]').click()
    if width < 720:
        # The narrow layout puts the property grid below the question preview.
        panel.scroll_into_view_if_needed()
    editor = panel.locator(".criterion-detail")
    for index in range(3):
        row = panel.locator(f'[data-loc="criteria.{index}"]')
        row.scroll_into_view_if_needed()
        center = marker_center(row)
        screen = marker_center(row, viewport=True)
        row.click()
        same_position(editor, center)
        assert marker_center(editor, viewport=True) == screen
        editor.locator('[data-b="row-cancel"]').click()
        same_position(row, center)

    row = panel.locator('[data-loc="criteria.1"]')
    comment = row.locator(".criterion-comment")
    value = 'Первая строка.\nВторая строка.\nТретья строка содержит <условие> & пояснение.'
    row.scroll_into_view_if_needed()
    center = marker_center(row)
    row.click()
    condition = editor.locator('[data-path="criteria.1.condition"]')
    condition.fill(value)
    same_position(editor, center)
    editor.locator('[data-b="row-save"]').click()
    same_position(row, center)
    assert comment.text_content() == value
    assert row.get_attribute('aria-describedby') == comment.get_attribute('id')
    metrics = comment.evaluate("""el => {
        const style = getComputedStyle(el);
        return [el.clientHeight, el.scrollHeight, parseFloat(style.lineHeight), style.webkitLineClamp];
    }""")
    height, full_height, line_height, clamp = metrics
    assert height == 2 * line_height and full_height > height and clamp == '2', metrics
    assert comment.bounding_box()["x"] == row.locator(".criterion-name").bounding_box()["x"]

    # Reopen by clicking the preview itself and check that truncation is only visual.
    comment.click()
    same_position(editor, center)
    assert condition.input_value() == value
    condition.fill("Отменённая правка")
    editor.locator('[data-b="row-cancel"]').click()
    same_position(row, center)
    assert comment.text_content() == value
    row.click()
    condition.fill("")
    editor.locator('[data-b="row-save"]').click()
    same_position(row, center)
    assert comment.count() == 0 and row.bounding_box()['height'] == 24

    row.click()
    editor.locator(".outcome-color-trigger").click()
    panel.locator('[data-outcome-icon][data-value="status:check-green"]').click()
    glyph_center = marker_center(editor)
    condition.fill("Короткое условие.")
    editor.locator('[data-b="row-save"]').click()
    same_position(row, glyph_center)
    assert row.locator(".result-icon.icon-glyph").count() == 1
    assert comment.bounding_box()["height"] == line_height
    row.click()
    same_position(editor, glyph_center)
    editor.locator('[data-b="row-cancel"]').click()
    same_position(row, glyph_center)


if __name__ == "__main__":
    with site() as url, sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"))
        page = browser.new_page()
        page.set_default_timeout(5000)
        for width in [1420, 390]:
            for question_type in ["essay", "file"]:
                check_criteria(page, url, question_type, width)
                print(f"{question_type} at {width}px passed", flush=True)
        browser.close()
