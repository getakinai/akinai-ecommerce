import { test } from '@japa/runner'
import { sanitizeEditorHtml, sanitizeRichText } from '#utils/sanitize_rich_text'

test.group('sanitizeRichText', () => {
  test('returns null for empty input', ({ assert }) => {
    assert.isNull(sanitizeRichText(null))
    assert.isNull(sanitizeRichText(''))
    assert.isNull(sanitizeRichText('<script>alert(1)</script>'))
  })

  test('keeps allowed markup and drops scripts, handlers and javascript URLs', ({ assert }) => {
    const clean = sanitizeRichText(
      '<p>Soft cotton</p><script>alert(1)</script><a href="javascript:alert(1)">Buy</a><img src=x onerror=alert(1)>'
    )

    assert.equal(clean, '<p>Soft cotton</p><a rel="noopener noreferrer nofollow">Buy</a>')
  })

  test('keeps nested lists after the HTML parser runs', ({ assert }) => {
    const clean = sanitizeRichText('<ul><li>One<ul><li>Two</li></ul></li></ul>')

    assert.equal(clean, '<ul><li>One<ul><li>Two</li></ul></li></ul>')
  })
})

test.group('sanitizeEditorHtml', () => {
  test('returns null for empty input', ({ assert }) => {
    assert.isNull(sanitizeEditorHtml(null))
    assert.isNull(sanitizeEditorHtml(undefined))
    assert.isNull(sanitizeEditorHtml('<iframe src="https://evil.example"></iframe>'))
  })

  test('keeps editor markup and strips executable HTML', ({ assert }) => {
    const clean = sanitizeEditorHtml(
      '<h1>Title</h1><p style="text-align:center">Body</p><script>alert(1)</script><a href="https://example.com">Shop</a>'
    )

    assert.equal(
      clean,
      '<h1>Title</h1><p style="text-align:center">Body</p><a href="https://example.com" rel="noopener noreferrer nofollow">Shop</a>'
    )
  })

  test('drops styles and attributes outside the editor allowlist', ({ assert }) => {
    const clean = sanitizeEditorHtml(
      '<p style="position:fixed;background:url(javascript:alert(1))" onclick="alert(1)">Hi</p>'
    )

    assert.equal(clean, '<p>Hi</p>')
  })
})
