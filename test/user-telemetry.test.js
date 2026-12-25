/* Copyright (c) 2019-2026 voxgig and other contributors, MIT License */
'use strict'

const { test } = require('node:test')
const assert = require('node:assert/strict')

const PluginValidator = require('seneca-plugin-validator')
const Seneca = require('seneca')
const Plugin = require('..')

test('validate', PluginValidator(Plugin, module))

test('happy', async () => {
  var log = []
  var si = await seneca_instance(null, {
    dest: [
      {
        name: 'test',
        log: () => log,
      },
    ],
  }).ready()

  var out = await si.post(
    'sys:user,register:user,user:{name:"Joe Bloggs",email:joe.bloggs@example.com}',
  )
  assert.equal(out.ok, true)

  out = await si.post(
    'sys:user,login:user,email:joe.bloggs@example.com,auto:true',
  )
  assert.equal(out.ok, true)

  assert.deepEqual(log, ['init', 'event/register', 'event/login'])

  var stats = await si.post('sys:user-telemetry,get:stats')
  assert.equal(stats.register, 1)
  assert.equal(stats.login, 1)
  assert.equal(stats._instance, si.id)
  assert.ok(stats._start < stats._last)

  await si.close()
})

test('dest', async (t) => {
  var print = t.mock.method(console, 'log', () => {})
  var log = []
  var si = await seneca_instance(null, {
    dest: [
      { name: 'noop' },
      { name: 'konsole' },
      { name: 'test', log: () => log, active: true },
      { name: 'test', log: () => assert.fail(), active: false },
      { active: true },
    ],
  }).ready()

  await si.post('sys:user,register:user,email:alice@example.com')
  assert.deepEqual(log, ['init', 'event/register'])

  var lines = print.mock.calls.map((call) => call.arguments[0])
  assert.deepEqual(
    lines.filter((line) => /^KONSOLE/.test(line)),
    ['KONSOLE INIT', 'KONSOLE EVENT'],
  )

  await si.close()
})

test('no-dest', async () => {
  var si = await seneca_instance().ready()
  await si.post('sys:user,register:user,email:alice@example.com')

  var stats = await si.post('sys:user-telemetry,get:stats')
  assert.equal(stats.register, 1)
  assert.equal(stats.login, 0)

  await si.close()
})

test('invalid-options', async () => {
  var load = (options) =>
    new Promise((resolve) => {
      Seneca({ legacy: false, debug: { undead: true } })
        .test(resolve)
        .quiet()
        .use(Plugin, options)
    })

  assert.equal((await load({ dest: 'test' })).code, 'invalid_plugin_option')
  assert.equal((await load({ dests: [] })).code, 'invalid_plugin_option')
})

// A destination that throws does not stop the message, or other destinations.
test('dest-throws', async () => {
  var log = []
  var si = seneca_instance(null, {
    dest: [{ name: 'segment' }, { name: 'test', log: () => log }],
  }).quiet()
  var errors = log_errors(si)
  await si.ready()

  var out = await si.post('sys:user,register:user,email:alice@example.com')
  assert.equal(out.ok, true)
  assert.deepEqual(log, ['init', 'event/register'])

  // The segment destination needs an apikey.
  assert.deepEqual(
    errors.map((entry) => [entry.what, entry.dest]),
    [
      ['init', 'segment'],
      ['event', 'segment'],
    ],
  )

  await si.close()
})

function log_errors(si) {
  var errors = []
  si.on('log', (entry) => {
    if (500 === entry.level && null != entry.what) {
      errors.push(entry)
    }
  })
  return errors
}

function seneca_instance(config, plugin_options) {
  return Seneca(config, { legacy: false })
    .test()
    .use('@seneca/entity')
    .use('@seneca/user')
    .use(Plugin, plugin_options)
}
