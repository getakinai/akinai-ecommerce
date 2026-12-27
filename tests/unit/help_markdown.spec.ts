import { test } from '@japa/runner'
import { renderHelpMarkdown } from '#utils/help_markdown'

test.group('renderHelpMarkdown', () => {
  test('renders headings and paragraphs', ({ assert }) => {
    const rendered = renderHelpMarkdown('## Shipping\n\nOrders leave in two days.')

    assert.include(rendered.html, '<h2>Shipping</h2>')
    assert.include(rendered.html, '<p>Orders leave in two days.</p>')
    assert.equal(rendered.text, 'Shipping Orders leave in two days.')
    assert.deepEqual(rendered.paragraphs, ['Shipping', 'Orders leave in two days.'])
  })

  test('strips scripts and javascript links from the stored HTML', ({ assert }) => {
    const rendered = renderHelpMarkdown(
      'Read [this](javascript:alert(1))\n\n<script>alert(1)</script>'
    )

    assert.notInclude(rendered.html, '<script')
    assert.notInclude(rendered.html, 'javascript:')
    assert.notInclude(rendered.text, 'alert(1)')
  })
})
