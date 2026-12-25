module.exports = noop

function noop(options) {
  return {
    event: function () {},
  }
}
