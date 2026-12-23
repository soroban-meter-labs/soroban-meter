const HIDDEN = '***';

/**
 * Hide the parts of an RPC URL that can hold a secret: credentials, path, query and fragment.
 * The host is kept, so a key that is part of the hostname is not hidden.
 *
 * @param {string} url
 * @returns {string} the URL unchanged when it has none of those parts, `***` when it cannot be parsed
 */
export function redactUrl(url) {
  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    return HIDDEN;
  }
  const { protocol, host, username, password, pathname, search, hash } = parsed;
  if (!username && !password && !search && !hash && (pathname === '/' || pathname === '')) return url;
  return `${protocol}//${host}/${HIDDEN}`;
}

function decode(text) {
  try {
    return decodeURIComponent(text);
  } catch {
    return text;
  }
}

/**
 * Remove parts of `url` from text that came from elsewhere, such as a fetch error or a response body.
 *
 * @param {string} text
 * @param {URL} url
 */
export function scrubUrl(text, url) {
  const whole = [url.href, `${url.pathname}${url.search}`, url.pathname].filter((part) => part.length > 1);
  // Short pieces such as "v1" are not secrets, and replacing them would garble the message.
  const pieces = [url.username, url.password, ...url.pathname.split('/'), ...url.searchParams.values()]
    .flatMap((part) => [part, decode(part)])
    .filter((part) => part.length >= 6);
  return [...whole, ...pieces]
    .sort((a, b) => b.length - a.length)
    .reduce((result, part) => result.replaceAll(part, HIDDEN), text);
}
