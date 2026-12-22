import assert from 'node:assert/strict'
import { test } from 'node:test'
import { SLIDE_POINTS_MAX, SLIDE_TEXT_MAX, SLIDES_MAX } from '../src/shared/limits'
import { slidesFile } from '../src/shared/office/pptxWrite'
import { openZip } from '../src/shared/office/zip'
import { parseSlides } from '../src/shared/slides'

const deck = {
  title: 'Città & <Api>',
  slides: [
    { title: 'Città & <Api>', points: ['Perché sì'] },
    { title: 'Più miele', points: ['A & B', '1 < 2', '  '] }
  ]
}

test('reads a deck, within its limits', () => {
  const written = {
    titolo: 'Api',
    diapositive: [
      { titolo: 'Uno', punti: Array(20).fill('x'.repeat(400)) },
      { titolo: '', punti: [] },
      'no',
      ...Array(40).fill({ titolo: 'Altra' })
    ]
  }
  const read = parseSlides(JSON.stringify(written))
  assert.equal(read?.title, 'Api')
  assert.equal(read?.slides.length, SLIDES_MAX)
  assert.equal(read?.slides[0].points.length, SLIDE_POINTS_MAX)
  assert.equal(read?.slides[0].points[0].length, SLIDE_TEXT_MAX)
  assert.equal(read?.slides[1].title, 'Altra')
  for (const bad of ['{', '[]', '{"titolo":"x"}', '{"diapositive":[]}']) assert.equal(parseSlides(bad), null)
})

test('the file has every part, every link has its file, and the text is safe', async () => {
  const zip = openZip(slidesFile(deck))
  for (const name of [
    '[Content_Types].xml',
    '_rels/.rels',
    'ppt/presentation.xml',
    'ppt/theme/theme1.xml',
    'ppt/slideMasters/slideMaster1.xml',
    'ppt/slideLayouts/slideLayout1.xml',
    'ppt/slides/slide1.xml',
    'ppt/slides/slide2.xml'
  ])
    assert.ok(zip.names.includes(name), name)
  for (const rels of zip.names.filter((name) => name.endsWith('.rels'))) {
    const base = rels.replace(/_rels\/[^/]*\.rels$/, '')
    const text = await zip(rels)
    for (const [, target] of text.matchAll(/Target="([^"]+)"/g))
      assert.ok(zip.names.includes(new URL(target, `file:///${base}`).pathname.slice(1)), `${rels}: ${target}`)
    // Every r:id of the part is one of its links.
    const part = rels.replace('_rels/', '').replace(/\.rels$/, '')
    if (part)
      for (const [, id] of (await zip(part)).matchAll(/r:id="([^"]+)"/g)) assert.ok(text.includes(`Id="${id}"`), id)
  }
  const second = await zip('ppt/slides/slide2.xml')
  assert.ok(second.includes('A &#38; B') && second.includes('1 &#60; 2') && second.includes('Più miele'))
  assert.equal(second.match(/<a:buChar/g)?.length, 2)
  assert.ok(!(await zip('ppt/slides/slide1.xml')).includes('<a:buChar'))
})

test('every box of the file has a shape, or Keynote opens the slides empty', async () => {
  const zip = openZip(slidesFile(deck))
  const parts = ['slideMasters/slideMaster1', 'slideLayouts/slideLayout1', 'slides/slide1', 'slides/slide2']
  for (const name of parts) {
    const text = await zip(`ppt/${name}.xml`)
    const boxes = text.match(/<p:sp>.*?<\/p:sp>/gs) ?? []
    assert.ok(boxes.length > 0, name)
    // After the place, as the schema wants it.
    for (const box of boxes) assert.match(box, /<\/a:xfrm><a:prstGeom prst="rect"><a:avLst\/><\/a:prstGeom><\/p:spPr>/)
  }
})
