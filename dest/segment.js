const { Analytics } = require('@segment/analytics-node')

module.exports = segment

function segment(options) {
  var analytics = null

  return {
    init: async function () {
      analytics = new Analytics({
        writeKey: options.apikey,

        // The defaults of the analytics-node package, used up to 0.4.0.
        flushAt: 20,
        flushInterval: 10000,
        maxRetries: 3,
      })
    },
    event: function (msg, res, meta, event) {
      var handler = intern.handle[event]
      if (meta.error || !handler) {
        handler = intern.handle.error
      }

      handler(this, options, analytics, msg, res, meta)
    },
  }
}

const intern = (segment.intern = {
  // Segment user ids are strings.
  user_id: function (user) {
    return null == user.id || 'string' === typeof user.id
      ? user.id
      : JSON.stringify(user.id)
  },

  handle: {
    register: function (seneca, options, analytics, msg, res, meta) {
      if (!res.ok) {
        return
      }

      analytics.identify({
        userId: intern.user_id(res.user),
        timestamp: new Date(meta.start),
        traits: {
          test: !!options.test,
          mailof: (res.user.email || '').split('@')[1],
        },
      })

      analytics.track({
        userId: intern.user_id(res.user),
        event: 'signed-up',
        timestamp: new Date(meta.start),
        properties: {
          test: !!options.test,
          from: 'speaker',
          plan: 'free',
        },
      })
    },

    login: function (seneca, options, analytics, msg, res, meta) {
      if (!res.ok) {
        return
      }

      analytics.track({
        userId: intern.user_id(res.user),
        event: 'signed-in',
        timestamp: new Date(meta.start),
        properties: {
          test: !!options.test,
          signin: res.login.id,
        },
      })
    },

    // NOTE: the message can contain a password, so it is not logged.
    error: function (seneca, options, analytics, msg, res, meta) {
      seneca.log.error({
        what: 'user-error',
        dest: 'segment',
        pattern: meta.pattern,
        id: meta.id,
        err: res instanceof Error ? res.message : res,
      })
    },
  },
})
