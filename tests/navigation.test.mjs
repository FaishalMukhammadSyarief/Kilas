import assert from 'node:assert/strict'
import { test } from 'node:test'
import { URL } from 'node:url'
import { navigationMotion } from '../src/app/navigation.ts'

const sidebar = ['/today', '/library', '/progress', '/library/bookmarks', '/library/archive',
  '/library/folders/z', '/library/folders/a', '/settings']

function motion(from, to, viaSidebar = false) {
  const route = path => new URL(path, 'https://kilas.test')
  return navigationMotion(route(from), route(to), viaSidebar)
}

test('workspace pages use the same gradual entrance in both directions', () => {
  for (const [index, path] of sidebar.slice(1).entries()) {
    const previous = sidebar[index]
    assert.equal(motion(previous, path).kind, 'menu')
    assert.equal(motion(path, previous).kind, 'menu')
  }
})

test('a sidebar click from a deck uses the menu entrance, while Back returns the tile', () => {
  for (const path of sidebar) {
    assert.equal(motion('/deck/world', path, true).kind, 'menu')
  }
  assert.equal(motion('/deck/world', '/library').kind, 'deck')
  assert.equal(motion('/library', '/library', true), undefined)
})

test('opening and closing a deck track only its tile, including from Today', () => {
  for (const path of ['/today', '/library', '/library/folders/a']) {
    const open = motion(path, '/deck/world')
    assert.deepEqual(open, { kind: 'deck', back: false, deckId: 'world', panel: false })
    assert.deepEqual(motion('/deck/world', path), { ...open, back: true })
  }
})

test('study setup shares the review panel, a resumed player skips it', () => {
  for (const path of ['/today', '/progress', '/deck/world']) {
    const setup = path === '/today' ? '/study' : '/study?deck=world'
    const enter = motion(path, setup)
    assert.equal(enter.kind, 'study')
    assert.equal(enter.panel, true)
    assert.deepEqual(motion(setup, path), { ...enter, back: true })
    assert.deepEqual(motion(path, '/study/id'), { ...enter, panel: false })
    assert.deepEqual(motion('/study/id', path), { ...enter, panel: false, back: true })
    assert.equal(motion('/study/id', setup).back, true)
  }
})

test('redirects and same-page links do not replay an entrance', () => {
  assert.equal(motion('/', '/today'), undefined)
  assert.equal(motion('/library/favorites', '/library/bookmarks'), undefined)
  assert.equal(motion('/library/', '/library#main'), undefined)
})
