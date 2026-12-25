# Changes

## 0.5.0 2026-12-25

First entry of this change log. Earlier versions are on npm and in the git
history.

* Seneca 4: the peer dependency is `seneca` `^4.0.0`. 0.4.0 declared no peer
  and was written for Seneca 3.
* Node.js 24 or later (`engines.node` `>=24`).
* The plugin works with `@seneca/user` 7. It subscribes to
  `sys:user,register:user` and `sys:user,login:user`. 0.4.0 subscribed to
  the messages of `@seneca/user` 4, `sys:user,cmd:register` and
  `sys:user,cmd:login`, so it saw no events of `@seneca/user` 5 or later.
* `seneca-promisify` is not needed: Seneca 4 has promises built in (D4).
* The `segment` destination uses `@segment/analytics-node` 3 instead of the
  retired `analytics-node` 3. The options, the events and the batches (20
  events or 10 seconds, with 3 retries) are the same. One thing differs:
  the first event is no longer sent at once, but with the first batch.
* A registration or login with the reply `ok: false` sends nothing to
  Segment. In 0.4.0 it logged a `TypeError` for the missing user.
* When a user message fails, the `segment` destination writes the pattern,
  the message id and the error text to the Seneca log at level error. 0.4.0
  printed the whole message to the console, with the password. The entry
  for an error in a destination also has the pattern and the id instead of
  the message.
* The `event` function of a destination gets the name of the event,
  `register` or `login`, as the fourth argument. `msg.cmd` is not set by
  `@seneca/user` 7.
* The log entries of the plugin name the destination. In 0.4.0 `dest` was
  undefined.
* Unknown options stop the plugin with `invalid_plugin_option` (B13).
  Seneca 3 ignored them.
* The package now contains `user-telemetry-doc.js`. The `files` list named
  `user-telemetry-docs.js`, which does not exist. The file has the form that
  `@seneca/doc` 9 needs.
* README: the install line, an example, and the options.
* Tests run on `node:test` with `node:assert/strict`, and keep the line
  coverage threshold of 50%. The Segment tests are offline: they use the
  real client with a stub for `fetch`. Sending to Segment itself was not
  tested. `@hapi/lab`, `@hapi/code`, `seneca-basic`, `seneca-doc`,
  `seneca-entity` and `seneca-promisify` are removed. The repository has an
  `.nvmrc` that selects Node.js 24.
* `.travis.yml`, `package-lock.json` and the coveralls script are removed.
  `repository.url` points to `senecajs/seneca-user-telemetry`.
