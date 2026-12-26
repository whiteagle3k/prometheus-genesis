// Bundle both launch paths in one file. Only initialise one HUD.
if (new URLSearchParams(location.search).get('launch') === 'nature' &&
    (location.protocol === 'file:' || location.pathname.endsWith('/Genesis.html') ||
      location.pathname === '/view/demo')) {
  require('./naturePlay.js')
} else {
  const boot=()=>require('./app.js')
  if(location.pathname==='/view/demo' && window.parent!==window && localStorage.getItem('evosim-native')==='1')
    require('./watchAgents.js').connect().then(boot)
  else boot()
}
