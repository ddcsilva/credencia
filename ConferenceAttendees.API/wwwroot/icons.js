const paths = {
  plus: "M12 5v14M5 12h14",
  download: "M12 3v12m-5-5 5 5 5-5M4 16v4q0 1 1 1h14q1 0 1-1v-4",
  help: "M12 2a10 10 0 1 0 0 20 10 10 0 1 0 0-20M9 9a3 3 0 1 1 4 2.8q-1 .3-1 2M12 17v.2",
  left: "m15 6-6 6 6 6",
  right: "m9 6 6 6-6 6",
  badge:
    "M9 6H4q-2 0-2 2v11q0 2 2 2h16q2 0 2-2V8q0-2-2-2h-5M10 2h4v6h-4zM8 11a2 2 0 1 0 0 4 2 2 0 1 0 0-4M5 18q3-4 6 0m3-6h5m-5 4h3",
  print: "M6 8V3h12v5M6 17H2V9q0-1 2-1h16q2 0 2 1v8h-4M6 14h12v7H6zM17 11h1",
  sort: "M8 3v18m-4-4 4 4 4-4M16 21V3m-4 4 4-4 4 4",
  globe: "M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20M2 12h20M12 2q-9 10 0 20 9-10 0-20",
  tv: "M3 4h18v13H3zM8 21h8",
  paper: "M5 4h16v15q0 2-2 2H4q-2 0-2-2V8h3v11M9 8h8M9 12h8M9 16h5",
  code: "m7 7-5 5 5 5m10-10 5 5-5 5m-3-14-4 18",
  settings: "M4 7h5m4 0h7M4 17h10m4 0h2M11 5a2 2 0 1 0 0 4 2 2 0 0 0 0-4m5 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4",
  more: "M5 12h.1m6.9 0h.1m6.9 0h.1",
  menu: "M3 6h18M3 12h18M3 18h18",
  close: "M6 6l12 12M6 18 18 6",
  home: "M3 10l9-7 9 7v11h-6v-8H9v8H3z",
  people:
    "M3 21v-2a5 5 0 0 1 5-5h3a5 5 0 0 1 5 5v2M9.5 3a4 4 0 1 0 0 8 4 4 0 1 0 0-8M16 3a4 4 0 0 1 0 8m2 3q4 1 4 7",
  bag: "M4 7h16q2 0 2 2v10q0 2-2 2H4q-2 0-2-2V9q0-2 2-2M8 7V4q0-1 1-1h6q1 0 1 1v3M2 12h20m-10-1v3",
  gender: "M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20M12 6a3 3 0 1 0 0 6 3 3 0 0 0 0-6M5 19q7-9 14 0",
  source: "M10 13a5 5 0 0 0 7 0l4-4a5 5 0 0 0-7-7l-2 2M14 11a5 5 0 0 0-7 0l-4 4a5 5 0 0 0 7 7l2-2",
  search: "M10 3a7 7 0 1 0 0 14A7 7 0 1 0 10 3m5 12 6 6",
  external: "M14 3h7v7M21 3 10 14M10 5H4q-1 0-1 1v14q0 1 1 1h14q1 0 1-1v-6",
  down: "m6 9 6 6 6-6",
  send: "m3 10 18-7-7 18-3-8zM11 13 21 3",
  copy: "M9 9h12v12H9zM5 15H3V3h12v2",
  expand: "M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6",
  shrink: "M3 9h6V3m6 0v6h6m0 6h-6v6m-6 0v-6H3",
  edit: "M4 16 17 3l4 4L8 20l-5 1zM14 6l4 4",
  trash: "M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4 0v-7",
  view: "M2 12q10-16 20 0-10 16-20 0M12 9a3 3 0 1 0 0 6 3 3 0 1 0 0-6",
};

export function icon(name) {
  const namespace = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(namespace, "svg");
  const path = document.createElementNS(namespace, "path");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("fill", "none");
  svg.setAttribute("stroke", "currentColor");
  svg.setAttribute("stroke-width", "1.8");
  svg.setAttribute("stroke-linejoin", "round");
  svg.setAttribute("stroke-linecap", "round");
  svg.setAttribute("aria-hidden", "true");
  path.setAttribute("d", paths[name]);
  svg.append(path);
  return svg;
}
