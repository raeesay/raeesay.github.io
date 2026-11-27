function parseBibtex(text) {
  const entries = [];
  let i = 0;
  const n = text.length;
  while (i < n) {
    if (text[i] === '@') {
      const braceStart = text.indexOf('{', i);
      if (braceStart === -1) break;
      const type = text.slice(i + 1, braceStart).trim().toLowerCase();
      let depth = 1;
      let j = braceStart + 1;
      while (j < n && depth > 0) {
        if (text[j] === '{') depth++;
        else if (text[j] === '}') depth--;
        j++;
      }
      entries.push(parseEntryBody(type, text.slice(braceStart + 1, j - 1)));
      i = j;
    } else {
      i++;
    }
  }
  return entries;
}

function parseEntryBody(type, body) {
  const firstComma = body.indexOf(',');
  const key = body.slice(0, firstComma).trim();
  const fieldsStr = body.slice(firstComma + 1);
  const fields = {};
  let i = 0;
  const n = fieldsStr.length;
  while (i < n) {
    while (i < n && /[\s,]/.test(fieldsStr[i])) i++;
    if (i >= n) break;
    const eq = fieldsStr.indexOf('=', i);
    if (eq === -1) break;
    const name = fieldsStr.slice(i, eq).trim().toLowerCase();
    i = eq + 1;
    while (i < n && /\s/.test(fieldsStr[i])) i++;
    let value = '';
    if (fieldsStr[i] === '{') {
      let depth = 1;
      i++;
      const start = i;
      while (i < n && depth > 0) {
        if (fieldsStr[i] === '{') depth++;
        else if (fieldsStr[i] === '}') depth--;
        if (depth > 0) i++;
      }
      value = fieldsStr.slice(start, i);
      i++;
    } else if (fieldsStr[i] === '"') {
      i++;
      const start = i;
      while (i < n && fieldsStr[i] !== '"') i++;
      value = fieldsStr.slice(start, i);
      i++;
    } else {
      const start = i;
      while (i < n && fieldsStr[i] !== ',') i++;
      value = fieldsStr.slice(start, i).trim();
    }
    fields[name] = value.replace(/[{}]/g, '').trim();
    while (i < n && fieldsStr[i] !== ',') i++;
    i++;
  }
  return { type, key, fields };
}

const ME = /yousaf/i;

function formatAuthors(authorField) {
  if (!authorField) return [];
  return authorField.split(/\s+and\s+/).map((name) => {
    name = name.trim();
    if (name.includes(',')) {
      const [last, first] = name.split(',').map((x) => x.trim());
      name = `${first} ${last}`;
    }
    return name;
  });
}

function venueAbbr(f) {
  const year = f.year || '';
  let abbr = f.abbr;
  if (!abbr) {
    const venue = f.journal || f.booktitle || '';
    const paren = venue.match(/\(([^)]+)\)/);
    if (paren) abbr = paren[1];
    else if (/arxiv/i.test(venue + (f.eprint || ''))) abbr = 'arXiv';
  }
  if (!abbr) return year;
  return year && !abbr.includes(year) ? `${abbr} ${year}` : abbr;
}

function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
}

function renderEntry(entry) {
  const f = entry.fields;
  const venue = f.journal || f.booktitle || '';
  const li = document.createElement('li');

  const abbrDiv = el('div', 'abbr');
  const abbrText = venueAbbr(f);
  if (abbrText) abbrDiv.appendChild(el('abbr', null, abbrText));
  li.appendChild(abbrDiv);

  const body = el('div', 'pub-body');
  body.appendChild(el('div', 'pub-title', f.title));

  const authors = el('div', 'pub-author');
  formatAuthors(f.author).forEach((name, i, arr) => {
    if (i > 0) authors.appendChild(document.createTextNode(i === arr.length - 1 ? ', and ' : ', '));
    authors.appendChild(ME.test(name) ? el('em', null, name) : document.createTextNode(name));
  });
  body.appendChild(authors);

  const periodical = el('div', 'pub-periodical');
  if (venue) periodical.appendChild(el('em', null, venue));
  if (f.year) periodical.appendChild(document.createTextNode((venue ? ', ' : '') + f.year));
  body.appendChild(periodical);

  const linkDefs = [
    ['Paper', f.url],
    ['PDF', f.pdf],
    ['DOI', f.doi && `https://doi.org/${f.doi}`],
    ['Code', f.code],
    ['Poster', f.poster],
    ['Slides', f.slides],
    ['Website', f.website],
  ].filter(([, href]) => href);
  if (linkDefs.length) {
    const links = el('div', 'pub-links');
    linkDefs.forEach(([label, href]) => {
      const a = el('a', null, label);
      a.href = href;
      a.target = '_blank';
      a.rel = 'noopener';
      links.appendChild(a);
    });
    body.appendChild(links);
  }

  li.appendChild(body);
  return li;
}

document.addEventListener('DOMContentLoaded', () => {
  const list = document.getElementById('pub-list');
  if (!list) return;

  fetch('publications.bib')
    .then((res) => {
      if (!res.ok) throw new Error('Failed to load publications.bib');
      return res.text();
    })
    .then((text) => {
      const entries = parseBibtex(text);
      entries.sort((a, b) => (b.fields.year || 0) - (a.fields.year || 0));
      list.innerHTML = '';
      entries.forEach((entry) => list.appendChild(renderEntry(entry)));
    })
    .catch(() => {
      list.innerHTML = '<li><span class="placeholder">Could not load publications.bib</span></li>';
    });
});
