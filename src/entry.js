// Bundle both launch paths in a single offline file. Only initialise one HUD.
if (new URLSearchParams(location.search).get('launch') === 'nature' &&
    (location.protocol === 'file:' || location.pathname.endsWith('/Genesis.html') ||
      location.pathname === '/view/demo')) {
  require('./naturePlay.js')
} else {
  require('./app.js')
}
