(() => {
  const shapes = {
    mask:'<path d="M12 22s8-3 8-10V5l-8-3-8 3v7c0 7 8 10 8 10Z"/><path d="M8.5 11.8l2.3 2.3 4.9-5.2"/>',
    clean:'<path d="M4 16v-11a2 2 0 0 1 2-2h8l5 5v5m-6-9v5h5M7 12h4M7 16h2M4 20h7"/><path d="M17 13q0 4 4 4-4 0-4 4 0-4-4-4 4 0 4-4Z"/>',
    back:'<path d="M3 4v6h6M3.5 10A9 9 0 1 1 4 16"/><path d="M12 7v5l3 2"/>',
    undo:'<path d="M8 4 3 9l5 5M4 9h10a6 6 0 0 1 0 12h-3"/>',
    file:'<path d="M14 2H6a2 2 0 0 0-2 2v16q0 2 2 2h12q2 0 2-2V8Zm0 1v6h6M8 13h8m-8 4h6M8 9h2"/>',
    folder:'<path d="M3 19V5q0-2 2-2h5l3 3h6q2 0 2 2v2H7l-4 9q0 2 2 2h13q1 0 2-2l2-9h-2"/>',
    clipboard:'<path d="M8 5H6q-2 0-2 2v13q0 2 2 2h12q2 0 2-2V7q0-2-2-2h-2"/><rect x="8" y="2" width="8" height="5" rx="1.5"/>',
    help:'<circle cx="12" cy="12" r="9.4"/><path d="M9.3 9q.4-2.5 2.9-2.5c3.2 0 4 3.2 1.5 4.8Q12 12.4 12 13.6M12 17h.01"/>',
    upload:'<path d="M12 16V3m-5 5 5-5 5 5M3 15v4q0 2 2 2h14q2 0 2-2v-4"/>',
    download:'<path d="M12 3v13m-5-5 5 5 5-5M3 16v3q0 2 2 2h14q2 0 2-2v-3"/>',
    trash:'<path d="M3 6h18M9 6V3h6v3M6 6l1 14q0 1 1 1h8q1 0 1-1l1-14m-8 4v7m4-7v7"/>',
    copy:'<rect x="8" y="8" width="13" height="13" rx="2.3"/><path d="M15 5q0-2-2-2H5Q3 3 3 5v8q0 2 2 2"/>',
    down:'<path d="m6 9 6 6 6-6"/>',
    right:'<path d="M4 12h16m-6-6 6 6-6 6"/>',
    list:'<path d="M10 5h11m-11 7h11m-11 7h11M3 5l1.2 1.2L7 3.5M3 12l1.2 1.2L7 10M3 19l1.2 1.2L7 17"/>',
    plus:'<path d="M5 12h14M12 5v14"/>',
    close:'<path d="M6 6l12 12M6 18 18 6"/>',
    check:'<path d="M4.5 12l5.1 5.1L20 6.6"/>',
    rules:'<path d="M3 7h4m4 0h10M3 17h10m4 0h4"/><circle cx="9" cy="7" r="2.5"/><circle cx="15" cy="17" r="2.5"/>',
    lock:'<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 1 1 8 0v3m-4 5v2"/>',
    expand:'<path d="M9 3H3v6m12-6h6v6m0 6v6h-6M3 15v6h6"/>',
    pin:'<circle cx="12" cy="12" r="7.7"/><circle cx="12" cy="12" r="2.4"/><path d="M12 1v3m0 16v3M1 12h3m16 0h3"/>',
    info:'<circle cx="12" cy="12" r="9.4"/><path d="M12 11v5.5m0-9h.01"/>',
    text:'<path d="M8 3h2q2 0 2 2v14q0 2-2 2H8m8-18h-2q-2 0-2 2v14q0 2 2 2h2M7 7H3v10h4m10-10h4v10h-4"/>',
    sample:'<path d="M3 3h5q4 0 4 4 0-4 4-4h5v16h-5q-4 0-4 2 0-2-4-2H3Zm9 4v14"/>',
    eye:'<path d="M2 12Q12-3 22 12 12 27 2 12Z"/><circle cx="12" cy="12" r="3"/>',
    key:'<circle cx="8" cy="8" r="5"/><path d="M12 12l9 9m-6-6 2-2m1 5 2-2"/>',
    warning:'<path d="M10.2 4.2q1.8-3 3.6 0l8 14q1.2 2.6-2 2.6H4.2q-3.2 0-2-2.6Zm1.8 5v4m0 3.5h.01"/>',
    person:'<circle cx="12" cy="8" r="4"/><path d="M4 21a8 7 0 1 1 16 0"/>',
    email:'<rect x="2" y="5" width="20" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
    phone:'<path d="m3 4 4-1q1-.3 2 2l1.2 3q.3 1-1 2l-1 1q1 3 5 5l1-1q1-1.3 2-1l4 1.6q1 .4 1 1.5l-.5 3q0 1-2 1C11 21 3 13 3 5Z"/>',
    id:'<rect x="2" y="5" width="20" height="14" rx="2"/><circle cx="8" cy="10.5" r="1.7"/><path d="M5 15q3-4 6 0m3-5h5m-5 4h3"/>',
    ip:'<circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/>',
    tag:'<path d="M3 3h9l9 9-9 9-9-9Z"/><circle cx="8" cy="8" r="1"/>',
    project:'<path d="m12 2 9 5v10l-9 5-9-5V7Zm0 20V12M3 7l9 5 9-5M8 4l9 5"/>',
    org:'<path d="M3 21h18M6 21V3h12v18M9 7h1m4 0h1m-6 4h1m4 0h1m-4 10v-5h4v5"/>'
  };
  const aliases = [['secret','key'], ['path','folder'], ['custom','tag']];
  for (const [name,shape] of aliases) shapes[name]=shapes[shape];
  globalThis.icon=(name,size=18)=>'<svg aria-hidden="true" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linejoin="round" stroke-linecap="round">'+shapes[name]+'</svg>';
  document.querySelectorAll('[data-icon]').forEach(el=>el.outerHTML=icon(el.dataset.icon,Number(el.dataset.size)||18));
})();
