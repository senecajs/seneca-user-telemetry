/* Copyright (c) 2019-2026 voxgig and other contributors, MIT License */
'use strict'

// These tests are offline: `fetch` is replaced, or the analytics client is.

const { test } = require('node:test')
const assert = require('node:assert/strict')

const Seneca = require('seneca')
const Plugin = require('..')
const Segment = require('../dest/segment')

// The real client, with a stub in place of the Segment API.
test('send', async (t) => {
  var requests = []
  t.mock.method(globalThis, 'fetch', async (url, request) => {
    requests.push({ url, ...request, body: JSON.parse(request.body) })
    return { status: 200, statusText: 'OK', headers: {} }
  })

  var si = await seneca_instance({ apikey: 'k0', test: true }).ready()
  var start = Date.now()

  // Each registration is two events, and each login is one. The client sends
  // a batch of 20 events at once, so that the test does not wait.
  var user, login
  for (var i = 0; i < 9; i++) {
    var out = await si.post('sys:user,register:user', {
      handle: 'user' + i,
      email: 'user' + i + '@example.com',
    })
    user = user || out.user
  }

  // A login that fails is not an event.
  var out = await si.post('sys:user,login:user,handle:user0,pass:wrong')
  assert.equal(out.ok, false)
  out = await si.post('sys:user,login:user,handle:nobody,auto:true')
  assert.equal(out.ok, false)
  // Nor is a registration that fails.
  out = await si.post('sys:user,register:user,handle:user0')
  assert.equal(out.ok, false)

  login = (await si.post('sys:user,login:user,handle:user0,auto:true')).login
  await wait()
  assert.equal(requests.length, 0)

  await si.post('sys:user,login:user,handle:user1,auto:true')
  await wait()
  assert.equal(requests.length, 1)

  var { url, method, headers, body } = requests[0]
  assert.equal(url, 'https://api.segment.io/v1/batch')
  assert.equal(method, 'POST')
  assert.equal(
    headers.Authorization,
    'Basic ' + Buffer.from('k0:').toString('base64'),
  )
  assert.equal(body.batch.length, 20)

  var event = (type, name) =>
    body.batch.find(
      (event) =>
        type === event.type && name === event.event && user.id === event.userId,
    )

  var identify = event('identify')
  assert.deepEqual(identify.traits, { test: true, mailof: 'example.com' })
  check_time(identify)

  var signed_up = event('track', 'signed-up')
  assert.deepEqual(signed_up.properties, {
    test: true,
    from: 'speaker',
    plan: 'free',
  })
  check_time(signed_up)

  var signed_in = event('track', 'signed-in')
  assert.deepEqual(signed_in.properties, { test: true, signin: login.id })
  check_time(signed_in)

  await si.close()

  function check_time(event) {
    var time = new Date(event.timestamp).getTime()
    assert.ok(start <= time && time <= Date.now())
  }
})

test('handle', async () => {
  var calls = []
  var client = {
    identify: (event) => calls.push(['identify', event]),
    track: (event) => calls.push(['track', event]),
  }
  var { register, login } = Segment.intern.handle
  var meta = { start: 1577836800000 }
  var timestamp = new Date('2020-01-01T00:00:00.000Z')

  // Ids that are not strings are converted, and the email is optional.
  register(null, {}, client, {}, { ok: true, user: { id: 1 } }, meta)
  assert.deepEqual(calls, [
    [
      'identify',
      {
        userId: '1',
        timestamp,
        traits: { test: false, mailof: undefined },
      },
    ],
    [
      'track',
      {
        userId: '1',
        event: 'signed-up',
        timestamp,
        properties: { test: false, from: 'speaker', plan: 'free' },
      },
    ],
  ])

  calls.length = 0
  login(
    null,
    { test: true },
    client,
    {},
    { ok: true, user: { id: 'u0' }, login: { id: 'l0' } },
    meta,
  )
  assert.deepEqual(calls, [
    [
      'track',
      {
        userId: 'u0',
        event: 'signed-in',
        timestamp,
        properties: { test: true, signin: 'l0' },
      },
    ],
  ])

  calls.length = 0
  register(null, {}, client, {}, { ok: false, user: { id: 'u0' } }, meta)
  login(null, {}, client, {}, { ok: false, user: { id: 'u0' } }, meta)
  assert.deepEqual(calls, [])
})

// When the user message fails, the failure is logged without the message,
// which can hold a password.
test('user-error', async (t) => {
  var print = t.mock.method(console, 'log', () => {})
  var si = seneca_instance({ apikey: 'k0' }).quiet()
  await si.ready()
  si.add('sys:user,register:user', function (msg, reply) {
    reply(new Error('register-failed'))
  })

  var errors = []
  si.on('log', (entry) => {
    if ('user-error' === entry.what) {
      errors.push(entry)
    }
  })

  await assert.rejects(
    si.post('sys:user,register:user,handle:alice', {
      pass: 'open-sesame',
      repeat: 'open-sesame',
      note: 'open-sesame',
    }),
    /register-failed/,
  )
  assert.equal(errors.length, 1)
  assert.equal(errors[0].dest, 'segment')
  assert.equal(errors[0].pattern, 'register:user,sys:user')
  assert.ok(errors[0].id)
  assert.match(errors[0].err, /register-failed/)
  assert.ok(!JSON.stringify(errors).includes('open-sesame'))

  var text = JSON.stringify(print.mock.calls.map((call) => call.arguments))
  assert.ok(!text.includes('open-sesame'))

  await si.close()
})

function wait() {
  return new Promise((resolve) => setTimeout(resolve, 50))
}

function seneca_instance(options) {
  return Seneca({ legacy: false })
    .test()
    .use('@seneca/entity')
    .use('@seneca/user')
    .use(Plugin, { dest: [{ name: 'segment', ...options }] })
}
