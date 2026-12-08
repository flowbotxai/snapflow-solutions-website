// Referral codes are untrusted attribution evidence, never authentication.
const code = new URLSearchParams(location.search).get('am_id');
if (code && /^[a-zA-Z0-9_-]{1,160}$/.test(code)) {
  const destination = new URL('https://links.snapflowsolutions.com/widget/form/XIJY8XyUtOslH6hQvZgC');
  destination.searchParams.set('am_id', code);
  const frame = document.querySelector('[data-referral-inquiry]');
  const fallback = document.querySelector('[data-inquiry-fallback]');
  if (frame) frame.src = destination.href;
  if (fallback) fallback.href = destination.href;
}
