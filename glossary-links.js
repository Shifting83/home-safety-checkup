// Include the word forms used on cards. Longer phrases come first so
// "backup codes" opens the sign-in definition rather than the file backup entry.
const entries = {
  'backup codes': 'recovery-code', 'backup code': 'recovery-code',
  'recovery codes': 'recovery-code', 'recovery code': 'recovery-code',
  'two-step verification': 'two-step', 'port forwarding': 'port-forwarding',
  'public internet address': 'public-ip', 'public ip address': 'public-ip',
  'public address': 'public-ip', backups: 'backup', backup: 'backup',
  firmware: 'firmware', https: 'https', ipify: 'ipify', malware: 'malware',
  passkey: 'passkey', passkeys: 'passkey', router: 'router', routers: 'router',
  services: 'service', service: 'service', shodan: 'shodan', vpn: 'vpn'
};
const terms = new RegExp('\\b(' + Object.keys(entries).join('|') + ')\\b', 'gi');

export function linkGlossaryTerms(root) {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const nodes = [];
  while (walker.nextNode()) {
    const node = walker.currentNode;
    if (!node.parentElement.closest('a, button, summary, .sr, script, style')) nodes.push(node);
  }
  for (const node of nodes) {
    const text = node.data;
    const fragment = document.createDocumentFragment();
    let end = 0;
    for (const match of text.matchAll(terms)) {
      const term = match[0];
      const link = document.createElement('a');
      link.href = './glossary.html#' + entries[term.toLowerCase()];
      link.textContent = term;
      fragment.append(text.slice(end, match.index), link);
      end = match.index + term.length;
    }
    if (end) {
      fragment.append(text.slice(end));
      node.replaceWith(fragment);
    }
  }
}
