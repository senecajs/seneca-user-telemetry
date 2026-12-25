# @seneca/user-telemetry

[![Npm][BadgeNpm]][Npm]
[![Build][BadgeBuild]][Build]


A [Seneca](http://senecajs.org) plugin that provides basic user telemetry operations and integrates with various third party services.


## Install

```sh
$ npm install seneca@^4 @seneca/entity @seneca/user @seneca/user-telemetry
```

Version 0.5 needs Seneca 4 and Node.js 24 or later. It counts and forwards
the registrations and logins of the
[@seneca/user](https://www.npmjs.com/package/@seneca/user) plugin, version 7
or later.


## Quick Example

```js
const Seneca = require('seneca')

async function main() {
  const seneca = Seneca()
    .use('@seneca/entity')
    .use('@seneca/user')
    .use('@seneca/user-telemetry', {
      dest: [{ name: 'konsole' }],
    })
  await seneca.ready()

  // Each of these messages is printed by the konsole destination.
  await seneca.post('sys:user,register:user,handle:alice')
  await seneca.post('sys:user,login:user,handle:alice,auto:true')

  const stats = await seneca.post('sys:user-telemetry,get:stats')
  console.log(stats.register, stats.login) // 1 1

  await seneca.close()
}

main()
```


## Options

* `dest` : a list of destinations. Each one is an object with these
  properties:
  * `name` : the name of the destination. The destinations are:
    * `segment` : sends the events to [Segment](https://segment.com). A
      registration is an `identify` call and a `signed-up` event, and a login
      is a `signed-in` event. Events are sent in batches: when there are 20
      events, or after 10 seconds.
    * `konsole` : prints the messages and the replies to the console, with
      the passwords in them. Only use it for debugging.
    * `noop` : does nothing.
  * `active` : set to `false` to ignore this destination.
  * `apikey` : the write key of the Segment source (`segment` only).
  * `test` : the value of the `test` property of each event, `false` by
    default (`segment` only).



<!--START:action-list-->


## Action Patterns

* [get:stats,sys:user-telemetry](#-getstatssysusertelemetry-)


<!--END:action-list-->

<!--START:action-desc-->


## Action Descriptions

### &laquo; `get:stats,sys:user-telemetry` &raquo;

Get event collection statistics.




#### Examples



* `get:stats,sys:user-telemetry,get:stats`
  * 



#### Replies With


```
{
  _start: 'Start time',
  _last: 'Last event time',
  _instance: 'Seneca instance id',
  user_cmd: 'Count of _user_cmd_ (e.g. register, login, ...) events seen'
}
```


----------


<!--END:action-desc-->


[BadgeBuild]: https://github.com/senecajs/seneca-user-telemetry/actions/workflows/build.yml/badge.svg
[BadgeNpm]: https://badge.fury.io/js/%40seneca%2Fuser-telemetry.svg
[Build]: https://github.com/senecajs/seneca-user-telemetry/actions/workflows/build.yml
[Npm]: https://www.npmjs.com/package/@seneca/user-telemetry
