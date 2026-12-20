// The site embeds the game without form navigation permission. Both a click
// and implicit Enter activate the default button. Keep validation local.
export function localForm(form, accept) {
  function confirm(event) {
    event.preventDefault()
    if (!button.disabled && form.reportValidity()) accept()
  }
  const button = form.querySelector('[type=submit]')
  button.onclick = confirm
  form.onsubmit = confirm
}
