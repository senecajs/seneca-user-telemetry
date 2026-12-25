// Run with: node trial/konsole-trial.js

const Seneca = require('seneca')

Seneca()
  .use('@seneca/entity')
  .use('@seneca/user')
  .use('../user-telemetry', {
    dest: [{ name: 'noop' }, { name: 'konsole' }],
  })
  .ready(async function () {
    await this.post('sys:user,register:user', {
      name: 'Joe Bloggs',
      email: 'joe.bloggs@example.com',
    })
    await this.post('sys:user,login:user', {
      email: 'joe.bloggs@example.com',
      auto: true,
    })
    await this.close()
  })
