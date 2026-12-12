'use strict';
/* Nimbo — painel. Ícones Lucide (ISC) embutidos, sem CDN: nada de quadrado vazio se a rede falhar. */
const $=(s,r=document)=>r.querySelector(s);
const esc=s=>String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
const slug=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,48);
const store={get(k){try{return localStorage.getItem(k)||''}catch(e){return ''}},set(k,v){try{localStorage.setItem(k,v)}catch(e){}},del(k){try{localStorage.removeItem(k)}catch(e){}}};
const KEY='nimbo.chave';
const app=$('#app');
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const fmt=d=>d?new Date(d).toLocaleString('pt-BR',{dateStyle:'short',timeStyle:'short'}):'';
const fmtD=d=>d?new Date(d).toLocaleDateString('pt-BR'):'';
const traduzCommit=m=>String(m||'').replace(/^registro: criar em [^/]+\/(.+)$/,'Criou um registro em $1').replace(/^registro: editar \S+ em [^/]+\/(.+)$/,'Editou um registro em $1').replace(/^registro: apagar \S+ em [^/]+\/(.+)$/,'Apagou um registro em $1').replace(/^tabela: criar (.+) em .+$/,'Criou a tabela $1').replace(/^cluster: criar (.+)$/,'Criou o cluster $1').replace(/^cluster: nova chave em .+$/,'Criou uma chave de API').replace(/^cluster: revogar chave em .+$/,'Revogou uma chave de API');
const ICONS={"activity": "<path d=\"M22 12h-2.48a2 2 0 0 0-1.93 1.46l-2.35 8.36a.25.25 0 0 1-.48 0L9.24 2.18a.25.25 0 0 0-.48 0l-2.35 8.36A2 2 0 0 1 4.49 12H2\" />", "archive": "<rect width=\"20\" height=\"5\" x=\"2\" y=\"3\" rx=\"1\" /> <path d=\"M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8\" /> <path d=\"M10 12h4\" />", "arrow-down": "<path d=\"M12 5v14\" /> <path d=\"m19 12-7 7-7-7\" />", "arrow-left": "<path d=\"m12 19-7-7 7-7\" /> <path d=\"M19 12H5\" />", "arrow-right": "<path d=\"M5 12h14\" /> <path d=\"m12 5 7 7-7 7\" />", "arrow-up": "<path d=\"m5 12 7-7 7 7\" /> <path d=\"M12 19V5\" />", "arrow-up-down": "<path d=\"m21 16-4 4-4-4\" /> <path d=\"M17 20V4\" /> <path d=\"m3 8 4-4 4 4\" /> <path d=\"M7 4v16\" />", "arrow-up-right": "<path d=\"M7 7h10v10\" /> <path d=\"M7 17 17 7\" />", "bell": "<path d=\"M10.268 21a2 2 0 0 0 3.464 0\" /> <path d=\"M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326\" />", "book-open": "<path d=\"M12 5v16\" /> <path d=\"M20.001 19A2 2 0 0 0 22 17V5a2 2 0 0 0-1.999-2L16 3.002A5 5 0 0 0 12 5a5 5 0 0 0-4-2H4a2 2 0 0 0-2 2v12a2 2 0 0 0 1.999 2H8a5 5 0 0 1 4 2 5 5 0 0 1 4-2z\" />", "braces": "<path d=\"M8 3H7a2 2 0 0 0-2 2v5a2 2 0 0 1-2 2 2 2 0 0 1 2 2v5c0 1.1.9 2 2 2h1\" /> <path d=\"M16 21h1a2 2 0 0 0 2-2v-5c0-1.1.9-2 2-2a2 2 0 0 1-2-2V5a2 2 0 0 0-2-2h-1\" />", "calendar": "<path d=\"M8 2v3\" /> <path d=\"M16 2v3\" /> <rect x=\"3\" y=\"3\" width=\"18\" height=\"18\" rx=\"2\" /> <path d=\"M3 9h18\" />", "calendar-days": "<path d=\"M8 2v3\" /> <path d=\"M16 2v3\" /> <rect x=\"3\" y=\"3\" width=\"18\" height=\"18\" rx=\"2\" /> <path d=\"M3 9h18\" /> <path d=\"M8 13h.01\" /> <path d=\"M12 13h.01\" /> <path d=\"M16 13h.01\" /> <path d=\"M8 17h.01\" /> <path d=\"M12 17h.01\" /> <path d=\"M16 17h.01\" />", "chart-column": "<path d=\"M3 3v16a2 2 0 0 0 2 2h16\" /> <path d=\"M18 17V9\" /> <path d=\"M13 17V5\" /> <path d=\"M8 17v-3\" />", "check": "<path d=\"M20 6 9 17l-5-5\" />", "chevron-down": "<path d=\"m6 9 6 6 6-6\" />", "chevron-left": "<path d=\"m15 18-6-6 6-6\" />", "chevron-right": "<path d=\"m9 18 6-6-6-6\" />", "circle-alert": "<circle cx=\"12\" cy=\"12\" r=\"10\" /> <line x1=\"12\" x2=\"12\" y1=\"8\" y2=\"12\" /> <line x1=\"12\" x2=\"12.01\" y1=\"16\" y2=\"16\" />", "circle-check": "<circle cx=\"12\" cy=\"12\" r=\"10\" /> <path d=\"m16 9-5.5 5.5L8 12\" />", "cloud": "<path d=\"M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9\" />", "columns-3": "<rect width=\"18\" height=\"18\" x=\"3\" y=\"3\" rx=\"2\" /> <path d=\"M9 3v18\" /> <path d=\"M15 3v18\" />", "command": "<path d=\"M15 6v12a3 3 0 1 0 3-3H6a3 3 0 1 0 3 3V6a3 3 0 1 0-3 3h12a3 3 0 1 0-3-3\" />", "compass": "<circle cx=\"12\" cy=\"12\" r=\"10\" /> <path d=\"m16.24 7.76-1.804 5.411a2 2 0 0 1-1.265 1.265L7.76 16.24l1.804-5.411a2 2 0 0 1 1.265-1.265z\" />", "copy": "<rect width=\"14\" height=\"14\" x=\"8\" y=\"8\" rx=\"2\" ry=\"2\" /> <path d=\"M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2\" />", "database": "<ellipse cx=\"12\" cy=\"5\" rx=\"9\" ry=\"3\" /> <path d=\"M3 5v14a9 3 0 0 0 18 0V5\" /> <path d=\"M3 12a9 3 0 0 0 18 0\" />", "download": "<path d=\"M12 15V3\" /> <path d=\"M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4\" /> <path d=\"m7 10 5 5 5-5\" />", "dumbbell": "<path d=\"M17.596 12.768a2 2 0 1 0 2.829-2.829l-1.768-1.767a2 2 0 0 0 2.828-2.829l-2.828-2.828a2 2 0 0 0-2.829 2.828l-1.767-1.768a2 2 0 1 0-2.829 2.829z\" /> <path d=\"m2.5 21.5 1.4-1.4\" /> <path d=\"m20.1 3.9 1.4-1.4\" /> <path d=\"M5.343 21.485a2 2 0 1 0 2.829-2.828l1.767 1.768a2 2 0 1 0 2.829-2.829l-6.364-6.364a2 2 0 1 0-2.829 2.829l1.768 1.767a2 2 0 0 0-2.828 2.829z\" /> <path d=\"m9.6 14.4 4.8-4.8\" />", "ellipsis": "<circle cx=\"12\" cy=\"12\" r=\"1\" /> <circle cx=\"19\" cy=\"12\" r=\"1\" /> <circle cx=\"5\" cy=\"12\" r=\"1\" />", "external-link": "<path d=\"M15 3h6v6\" /> <path d=\"M10 14 21 3\" /> <path d=\"M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6\" />", "eye": "<path d=\"M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0\" /> <circle cx=\"12\" cy=\"12\" r=\"3\" />", "eye-off": "<path d=\"M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.8 10.8 0 0 1-1.444 2.49\" /> <path d=\"M14.084 14.158a3 3 0 0 1-4.242-4.242\" /> <path d=\"M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143\" /> <path d=\"m2 2 20 20\" />", "file-json": "<path d=\"M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z\" /> <path d=\"M14 2v5a1 1 0 0 0 1 1h5\" /> <path d=\"M10 12a1 1 0 0 0-1 1v1a1 1 0 0 1-1 1 1 1 0 0 1 1 1v1a1 1 0 0 0 1 1\" /> <path d=\"M14 18a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1 1 1 0 0 1-1-1v-1a1 1 0 0 0-1-1\" />", "file-spreadsheet": "<path d=\"M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z\" /> <path d=\"M14 2v5a1 1 0 0 0 1 1h5\" /> <path d=\"M8 13h2\" /> <path d=\"M14 13h2\" /> <path d=\"M8 17h2\" /> <path d=\"M14 17h2\" />", "filter": "<path d=\"M10 20a1 1 0 0 0 .553.895l2 1A1 1 0 0 0 14 21v-7a2 2 0 0 1 .517-1.341L21.74 4.67A1 1 0 0 0 21 3H3a1 1 0 0 0-.742 1.67l7.225 7.989A2 2 0 0 1 10 14z\" />", "fingerprint": "<path d=\"M12 10a2 2 0 0 0-2 2c0 1.02-.1 2.51-.26 4\" /> <path d=\"M14 13.12c0 2.38 0 6.38-1 8.88\" /> <path d=\"M17.29 21.02c.12-.6.43-2.3.5-3.02\" /> <path d=\"M2 12a10 10 0 0 1 18-6\" /> <path d=\"M2 16h.01\" /> <path d=\"M21.8 16c.2-2 .131-5.354 0-6\" /> <path d=\"M5 19.5C5.5 18 6 15 6 12a6 6 0 0 1 .34-2\" /> <path d=\"M8.65 22c.21-.66.45-1.32.57-2\" /> <path d=\"M9 6.8a6 6 0 0 1 9 5.2v2\" />", "flask-conical": "<path d=\"M14 2v6a2 2 0 0 0 .245.96l5.51 10.08A2 2 0 0 1 18 22H6a2 2 0 0 1-1.755-2.96l5.51-10.08A2 2 0 0 0 10 8V2\" /> <path d=\"M6.453 15h11.094\" /> <path d=\"M8.5 2h7\" />", "folder-open": "<path d=\"m6 14 1.5-2.9A2 2 0 0 1 9.24 10H20a2 2 0 0 1 1.94 2.5l-1.54 6a2 2 0 0 1-1.95 1.5H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3.9a2 2 0 0 1 1.69.9l.81 1.2a2 2 0 0 0 1.67.9H18a2 2 0 0 1 2 2v2\" />", "gamepad-2": "<line x1=\"6\" x2=\"10\" y1=\"11\" y2=\"11\" /> <line x1=\"8\" x2=\"8\" y1=\"9\" y2=\"13\" /> <line x1=\"15\" x2=\"15.01\" y1=\"12\" y2=\"12\" /> <line x1=\"18\" x2=\"18.01\" y1=\"10\" y2=\"10\" /> <path d=\"M17.32 5H6.68a4 4 0 0 0-3.978 3.59l-.017.152C2.604 9.416 2 14.456 2 16a3 3 0 0 0 3 3c1 0 1.5-.5 2-1l1.414-1.414A2 2 0 0 1 9.828 16h4.344a2 2 0 0 1 1.414.586L17 18c.5.5 1 1 2 1a3 3 0 0 0 3-3c0-1.545-.604-6.584-.685-7.258q-.01-.075-.017-.151A4 4 0 0 0 17.32 5\" />", "gauge": "<path d=\"m12 14 4-4\" /> <path d=\"M3.34 19a10 10 0 1 1 17.32 0\" />", "git-branch": "<path d=\"M15 6a9 9 0 0 0-9 9V3\" /> <circle cx=\"18\" cy=\"6\" r=\"3\" /> <circle cx=\"6\" cy=\"18\" r=\"3\" />", "git-commit-horizontal": "<circle cx=\"12\" cy=\"12\" r=\"3\" /> <line x1=\"3\" x2=\"9\" y1=\"12\" y2=\"12\" /> <line x1=\"15\" x2=\"21\" y1=\"12\" y2=\"12\" />", "graduation-cap": "<path d=\"M21.42 10.922a1 1 0 0 0-.019-1.838L12.83 5.18a2 2 0 0 0-1.66 0L2.6 9.08a1 1 0 0 0 0 1.832l8.57 3.908a2 2 0 0 0 1.66 0z\" /> <path d=\"M22 10v6\" /> <path d=\"M6 12.5V16a6 3 0 0 0 12 0v-3.5\" />", "hard-drive": "<path d=\"M10 16h.01\" /> <path d=\"M2.212 11.577a2 2 0 0 0-.212.896V18a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-5.527a2 2 0 0 0-.212-.896L18.55 5.11A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z\" /> <path d=\"M21.946 12.013H2.054\" /> <path d=\"M6 16h.01\" />", "hash": "<line x1=\"4\" x2=\"20\" y1=\"9\" y2=\"9\" /> <line x1=\"4\" x2=\"20\" y1=\"15\" y2=\"15\" /> <line x1=\"10\" x2=\"8\" y1=\"3\" y2=\"21\" /> <line x1=\"16\" x2=\"14\" y1=\"3\" y2=\"21\" />", "headphones": "<path d=\"M3 14h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-7a9 9 0 0 1 18 0v7a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3\" />", "heart": "<path d=\"M2 9.5a5.5 5.5 0 0 1 9.591-3.676.56.56 0 0 0 .818 0A5.49 5.49 0 0 1 22 9.5c0 2.29-1.5 4-3 5.5l-5.492 5.313a2 2 0 0 1-3 .019L5 15c-1.5-1.5-3-3.2-3-5.5\" />", "history": "<path d=\"M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8\" /> <path d=\"M3 3v5h5\" /> <path d=\"M12 7v5l4 2\" />", "inbox": "<polyline points=\"22 12 16 12 14 15 10 15 8 12 2 12\" /> <path d=\"M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11\" />", "key-round": "<path d=\"M2.586 17.414A2 2 0 0 0 2 18.828V21a1 1 0 0 0 1 1h3a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h1a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h.172a2 2 0 0 0 1.414-.586l.814-.814a6.5 6.5 0 1 0-4-4z\" /> <circle cx=\"16.5\" cy=\"7.5\" r=\".5\" fill=\"currentColor\" />", "key-square": "<path d=\"M12.4 2.7a2.5 2.5 0 0 1 3.4 0l5.5 5.5a2.5 2.5 0 0 1 0 3.4l-3.7 3.7a2.5 2.5 0 0 1-3.4 0L8.7 9.8a2.5 2.5 0 0 1 0-3.4z\" /> <path d=\"m14 7 3 3\" /> <path d=\"m9.4 10.6-6.814 6.814A2 2 0 0 0 2 18.828V21a1 1 0 0 0 1 1h3a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h1a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h.172a2 2 0 0 0 1.414-.586l.814-.814\" />", "layers": "<path d=\"M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83z\" /> <path d=\"M2 12a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 12\" /> <path d=\"M2 17a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 17\" />", "layout-dashboard": "<rect width=\"7\" height=\"9\" x=\"3\" y=\"3\" rx=\"1\" /> <rect width=\"7\" height=\"5\" x=\"14\" y=\"3\" rx=\"1\" /> <rect width=\"7\" height=\"9\" x=\"14\" y=\"12\" rx=\"1\" /> <rect width=\"7\" height=\"5\" x=\"3\" y=\"16\" rx=\"1\" />", "leaf": "<path d=\"M11 20a10 10 0 0 0 10-10 25.9 25.9 0 0 0-1.04-7.281 1 1 0 0 0-1.755-.325C15.833 5.5 13 5.5 9.8 6.1A7 7 0 0 0 11 20\" /> <path d=\"M2 21a5 5 0 0 1 2.911-4.544C7.613 15.212 8.351 15.24 11 13\" />", "lightbulb": "<path d=\"M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5\" /> <path d=\"M9 18h6\" /> <path d=\"M10 22h4\" />", "list-checks": "<path d=\"M13 5h8\" /> <path d=\"M13 12h8\" /> <path d=\"M13 19h8\" /> <path d=\"m3 17 2 2 4-4\" /> <path d=\"m3 7 2 2 4-4\" />", "lock": "<rect width=\"18\" height=\"11\" x=\"3\" y=\"11\" rx=\"2\" ry=\"2\" /> <path d=\"M7 11V7a5 5 0 0 1 10 0v4\" />", "log-out": "<path d=\"m16 17 5-5-5-5\" /> <path d=\"M21 12H9\" /> <path d=\"M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4\" />", "package": "<path d=\"M11 21.73a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73z\" /> <path d=\"M12 22V12\" /> <polyline points=\"3.29 7 12 12 20.71 7\" /> <path d=\"m7.5 4.27 9 5.15\" />", "pause": "<rect x=\"14\" y=\"3\" width=\"5\" height=\"18\" rx=\"1\" /> <rect x=\"5\" y=\"3\" width=\"5\" height=\"18\" rx=\"1\" />", "pencil": "<path d=\"M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z\" /> <path d=\"m15 5 4 4\" />", "play": "<path d=\"M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z\" />", "plug": "<path d=\"M12 22v-5\" /> <path d=\"M15 8V2\" /> <path d=\"M17 8a1 1 0 0 1 1 1v4a4 4 0 0 1-4 4h-4a4 4 0 0 1-4-4V9a1 1 0 0 1 1-1z\" /> <path d=\"M9 8V2\" />", "plus": "<path d=\"M5 12h14\" /> <path d=\"M12 5v14\" />", "radio": "<path d=\"M16.247 7.761a6 6 0 0 1 0 8.478\" /> <path d=\"M19.075 4.933a10 10 0 0 1 0 14.134\" /> <path d=\"M4.925 19.067a10 10 0 0 1 0-14.134\" /> <path d=\"M7.753 16.239a6 6 0 0 1 0-8.478\" /> <circle cx=\"12\" cy=\"12\" r=\"2\" />", "refresh-cw": "<path d=\"M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8\" /> <path d=\"M21 3v5h-5\" /> <path d=\"M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16\" /> <path d=\"M8 16H3v5\" />", "rocket": "<path d=\"M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5\" /> <path d=\"M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09\" /> <path d=\"M9 12a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.4 22.4 0 0 1-4 2z\" /> <path d=\"M9 12H4s.55-3.03 2-4c1.62-1.08 5 .05 5 .05\" />", "rotate-ccw": "<path d=\"M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8\" /> <path d=\"M3 3v5h5\" />", "save": "<path d=\"M15.2 3a2 2 0 0 1 1.4.6l3.8 3.8a2 2 0 0 1 .6 1.4V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z\" /> <path d=\"M17 21v-7a1 1 0 0 0-1-1H8a1 1 0 0 0-1 1v7\" /> <path d=\"M7 3v4a1 1 0 0 0 1 1h7\" />", "search": "<path d=\"m21 21-4.34-4.34\" /> <circle cx=\"11\" cy=\"11\" r=\"8\" />", "search-x": "<path d=\"m13.5 8.5-5 5\" /> <path d=\"m8.5 8.5 5 5\" /> <circle cx=\"11\" cy=\"11\" r=\"8\" /> <path d=\"m21 21-4.3-4.3\" />", "server": "<rect width=\"20\" height=\"8\" x=\"2\" y=\"2\" rx=\"2\" ry=\"2\" /> <rect width=\"20\" height=\"8\" x=\"2\" y=\"14\" rx=\"2\" ry=\"2\" /> <line x1=\"6\" x2=\"6.01\" y1=\"6\" y2=\"6\" /> <line x1=\"6\" x2=\"6.01\" y1=\"18\" y2=\"18\" />", "settings": "<path d=\"M9.671 4.136a2.34 2.34 0 0 1 4.659 0 2.34 2.34 0 0 0 3.319 1.915 2.34 2.34 0 0 1 2.33 4.033 2.34 2.34 0 0 0 0 3.831 2.34 2.34 0 0 1-2.33 4.033 2.34 2.34 0 0 0-3.319 1.915 2.34 2.34 0 0 1-4.659 0 2.34 2.34 0 0 0-3.32-1.915 2.34 2.34 0 0 1-2.33-4.033 2.34 2.34 0 0 0 0-3.831A2.34 2.34 0 0 1 6.35 6.051a2.34 2.34 0 0 0 3.319-1.915\" /> <circle cx=\"12\" cy=\"12\" r=\"3\" />", "shield-check": "<path d=\"M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z\" /> <path d=\"m9 12 2 2 4-4\" />", "shopping-cart": "<path d=\"m2.05 2.05 1.099-.028a1 1 0 0 1 1.008.815l2.69 14.347A1 1 0 0 0 7.83 18H18\" /> <path d=\"M4.563 5h16.435a1 1 0 0 1 .981 1.204l-1.026 6.226A2 2 0 0 1 18.962 14H6.25\" /> <circle cx=\"18\" cy=\"20\" r=\"2\" /> <circle cx=\"8\" cy=\"20\" r=\"2\" />", "sparkles": "<path d=\"M11.017 2.814a1 1 0 0 1 1.966 0l1.051 5.558a2 2 0 0 0 1.594 1.594l5.558 1.051a1 1 0 0 1 0 1.966l-5.558 1.051a2 2 0 0 0-1.594 1.594l-1.051 5.558a1 1 0 0 1-1.966 0l-1.051-5.558a2 2 0 0 0-1.594-1.594l-5.558-1.051a1 1 0 0 1 0-1.966l5.558-1.051a2 2 0 0 0 1.594-1.594z\" /> <path d=\"M20 2v4\" /> <path d=\"M22 4h-4\" /> <circle cx=\"4\" cy=\"20\" r=\"2\" />", "star": "<path d=\"M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.12 2.12 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.12 2.12 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.12 2.12 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.12 2.12 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.12 2.12 0 0 0 1.597-1.16z\" />", "table-2": "<path d=\"M3 9h18\" /> <path d=\"M9 3v18\" /> <rect x=\"3\" y=\"3\" width=\"18\" height=\"18\" rx=\"2\" />", "table-properties": "<path d=\"M15 3v18\" /> <rect width=\"18\" height=\"18\" x=\"3\" y=\"3\" rx=\"2\" /> <path d=\"M21 9H3\" /> <path d=\"M21 15H3\" />", "terminal": "<path d=\"M12 19h8\" /> <path d=\"m4 17 6-6-6-6\" />", "text": "<path d=\"M21 5H3\" /> <path d=\"M15 12H3\" /> <path d=\"M17 19H3\" />", "toggle-left": "<circle cx=\"9\" cy=\"12\" r=\"3\" /> <rect width=\"20\" height=\"14\" x=\"2\" y=\"5\" rx=\"7\" />", "trash-2": "<path d=\"M10 11v6\" /> <path d=\"M14 11v6\" /> <path d=\"M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6\" /> <path d=\"M3 6h18\" /> <path d=\"M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2\" />", "type": "<path d=\"M12 4v16\" /> <path d=\"M4 7V5a1 1 0 0 1 1-1h14a1 1 0 0 1 1 1v2\" /> <path d=\"M9 20h6\" />", "upload": "<path d=\"M12 3v12\" /> <path d=\"m17 8-5-5-5 5\" /> <path d=\"M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4\" />", "users": "<path d=\"M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2\" /> <path d=\"M16 3.128a4 4 0 0 1 0 7.744\" /> <path d=\"M22 21v-2a4 4 0 0 0-3-3.87\" /> <circle cx=\"9\" cy=\"7\" r=\"4\" />", "utensils": "<path d=\"M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2\" /> <path d=\"M7 2v20\" /> <path d=\"M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2zm0 0v7\" />", "wallet": "<path d=\"M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1\" /> <path d=\"M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4\" />", "webhook": "<path d=\"M18 16.98h-5.99c-1.1 0-1.95.94-2.48 1.9A4 4 0 0 1 2 17c.01-.7.2-1.4.57-2\" /> <path d=\"m6 17 3.13-5.78c.53-.97.1-2.18-.5-3.1a4 4 0 1 1 6.89-4.06\" /> <path d=\"m12 6 3.13 5.73C15.66 12.7 16.9 13 18 13a4 4 0 0 1 0 8\" />", "wifi": "<path d=\"M12 20h.01\" /> <path d=\"M2 8.82a15 15 0 0 1 20 0\" /> <path d=\"M5 12.859a10 10 0 0 1 14 0\" /> <path d=\"M8.5 16.429a5 5 0 0 1 7 0\" />", "x": "<path d=\"M18 6 6 18\" /> <path d=\"m6 6 12 12\" />", "zap": "<path d=\"M15.914 4a1.5 1.5 0 0 0-2.474-1.561l-9 9A1.5 1.5 0 0 0 5.5 14h4.002a.5.5 0 0 1 .471.666L8.086 20a1.5 1.5 0 0 0 2.475 1.56l9-9A1.5 1.5 0 0 0 18.5 10h-3.997a.5.5 0 0 1-.472-.667z\" />"};
const I=(n,s=18,c='')=>`<svg class="lu ${c}" width="${s}" height="${s}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n]||ICONS.package||''}</svg>`;
const ICONES=[['package','Caixa'],['rocket','Foguete'],['wallet','Dinheiro'],['book-open','Livros'],['lightbulb','Ideia'],['dumbbell','Treino'],['shopping-cart','Compras'],['utensils','Comida'],['gamepad-2','Jogos'],['headphones','Música'],['calendar','Agenda'],['key-round','Chaves'],['leaf','Plantas'],['flask-conical','Testes'],['users','Pessoas'],['star','Favoritos'],['database','Dados'],['cloud','Nuvem'],['heart','Saúde'],['graduation-cap','Escola']];
const LEGADO={'1f680':'rocket','1f4e6':'package','1f4b0':'wallet','1f4da':'book-open','1f4a1':'lightbulb','1f3cb':'dumbbell','1f6d2':'shopping-cart','1f355':'utensils','1f3ae':'gamepad-2','1f3a7':'headphones','1f4c5':'calendar','1f511':'key-round','1f33f':'leaf','1f9ea':'flask-conical','1f465':'users','2b50':'star'};
const iconeNome=c=>ICONS[c]?c:(LEGADO[c]||'package');
const tile=(c,s=48)=>`<span class="tile" style="--s:${s}px">${I(iconeNome(c),Math.round(s*.52))}</span>`;
const picker=sel=>ICONES.map(([c,n])=>`<button type="button" class="pk${c===sel?' on':''}" data-act="pickIcon" data-c="${c}" title="${n}" aria-label="${n}">${I(c,24)}</button>`).join('');
const head=(t,sub,acoes,icone)=>`<header class="head"><div><p class="eyebrow">${icone?I(icone,15):''}${esc(sub||'')}</p><h1>${esc(t)}</h1></div><div class="row">${acoes||''}</div></header>`;
const vazio=(ic,t,p,btn)=>`<div class="vazio"><div class="big-ic">${I(ic,30)}</div><h2>${esc(t)}</h2><p class="mut">${esc(p)}</p>${btn||''}</div>`;
const validIp=v=>/^(\d{1,3}\.){3}\d{1,3}(\/\d{1,2})?$/.test(v)||(/^[0-9a-fA-F:]+$/.test(v)&&v.includes(':'));
let N={},S={},T={},IT={},tm;

/* ---------- efeitos ---------- */
document.addEventListener('pointerdown',e=>{
  const b=e.target.closest&&e.target.closest('.btn,.pk,.rb,.si');if(!b||b.disabled)return;
  const r=b.getBoundingClientRect(),d=Math.max(r.width,r.height);
  const s=document.createElement('span');s.className='ripple';s.style.cssText=`width:${d}px;height:${d}px;left:${e.clientX-r.left-d/2}px;top:${e.clientY-r.top-d/2}px`;
  b.appendChild(s);setTimeout(()=>s.remove(),700);
});
document.addEventListener('pointermove',e=>{const c=e.target.closest&&e.target.closest('.spot');if(!c)return;const r=c.getBoundingClientRect();c.style.setProperty('--mx',(e.clientX-r.left)+'px');c.style.setProperty('--my',(e.clientY-r.top)+'px')});
function countUp(){document.querySelectorAll('[data-count]').forEach(el=>{const to=+el.dataset.count,t0=performance.now(),d=900;(function f(t){const p=Math.min(1,(t-t0)/d);el.textContent=Math.round(to*(1-Math.pow(1-p,3))).toLocaleString('pt-BR');if(p<1)requestAnimationFrame(f)})(t0)})}
async function busy(el,fn){if(el)el.classList.add('loading');try{return await fn()}finally{if(el)el.classList.remove('loading')}}
function shake(el){if(!el)return;el.classList.remove('shake');void el.offsetWidth;el.classList.add('shake')}

/* ---------- api ---------- */

/* ---------- demonstração (site público, sem autenticação) ---------- */
const DEMO_CLUSTERS=[{id:'meu-negocio',nome:'Meu Negócio',icone:'package',criado:'2026-12-11T20:00:00Z',ips:['189.40.12.77'],permissoes:{clientes:{c:true,r:true,u:true,d:false},pedidos:{c:true,r:true,u:true,d:true}},chaves:2,tabelas:2},
{id:'treino',nome:'Treino',icone:'dumbbell',criado:'2026-12-12T10:00:00Z',ips:[],permissoes:{},chaves:0,tabelas:1}];
const DEMO_TABS=[{id:'clientes',nome:'clientes',icone:'users',campos:[{nome:'nome',tipo:'texto'},{nome:'email',tipo:'texto'},{nome:'idade',tipo:'numero'},{nome:'ativo',tipo:'booleano'}],registros:128},
{id:'pedidos',nome:'pedidos',icone:'shopping-cart',campos:[{nome:'produto',tipo:'texto'},{nome:'valor',tipo:'numero'},{nome:'pago',tipo:'booleano'}],registros:342}];
const DEMO_REGS=[{id:'r1',nome:'Marina Silva',email:'marina@estudio.com',idade:31,ativo:true,criado:'2026-12-12T12:40:00Z',atualizado:'2026-12-12T12:40:00Z'},
{id:'r2',nome:'João Pedro',email:'joao@loja.com.br',idade:24,ativo:true,criado:'2026-12-12T11:15:00Z',atualizado:'2026-12-12T11:15:00Z'},
{id:'r3',nome:'Ana Beatriz',email:'ana@cafe.com',idade:28,ativo:false,criado:'2026-12-11T18:02:00Z',atualizado:'2026-12-11T18:02:00Z'},
{id:'r4',nome:'Carlos Mendes',email:'carlos@oficina.com',idade:42,ativo:true,criado:'2026-12-11T09:30:00Z',atualizado:'2026-12-11T09:30:00Z'}];
const DEMO_COMMITS=[{sha:'a75b773',mensagem:'registro: criar em meu-negocio/clientes',autor:'nimbo',data:'2026-12-12T13:02:00Z',url:'https://github.com/diego-dev-oficial/nimbo'},
{sha:'038e81e',mensagem:'tabela: criar pedidos em meu-negocio',autor:'nimbo',data:'2026-12-12T12:19:00Z',url:'https://github.com/diego-dev-oficial/nimbo'},
{sha:'37ff57d',mensagem:'cluster: criar meu-negocio',autor:'nimbo',data:'2026-12-11T20:14:00Z',url:'https://github.com/diego-dev-oficial/nimbo'}];
async function demoApi(method,path,body){
  await wait(180);
  const p=path.split('?')[0];
  if(method!=='GET'){
    if(p.endsWith('/sql'))return{comando:'SELECT',tabela:'clientes',colunas:['nome','email','idade','ativo'],total:4,linhas:DEMO_REGS.map(r=>({nome:r.nome,email:r.email,idade:r.idade,ativo:r.ativo}))};
    toast('Demonstração: nada é salvo de verdade aqui. Pra usar, instala o teu pelo GitHub.');
    return{ok:true,id:'demo',nome:'fotos',registros:0,usuario:{id:'u_9',email:'novo@exemplo.com'},token:'exemplo',chave:'nmb_exemplo'};
  }
  if(p==='/status')return{api:'ok',versao:'2.2.0',seuIp:'189.40.12.77',github:{ok:true,repo:'exemplo/nimbo-data',privado:true,limite:5000,restantes:4721}};
  if(p==='/clusters')return{clusters:DEMO_CLUSTERS};
  if(/^\/clusters\/[a-z0-9-]+$/.test(p))return{...DEMO_CLUSTERS[0],tabelas:DEMO_TABS};
  if(p.endsWith('/estatisticas'))return{tabelas:2,registros:470,chaves:2,ips:1,porTabela:[{id:'clientes',nome:'clientes',registros:128},{id:'pedidos',nome:'pedidos',registros:342}]};
  if(p.endsWith('/atividade')||p.endsWith('/historico'))return{commits:DEMO_COMMITS};
  if(p.endsWith('/chaves'))return{chaves:[{id:'k_1',nome:'site-loja',prefixo:'nmb_a1b2c3',permissao:'escrita',criado:'2026-12-12T10:00:00Z'},{id:'k_2',nome:'relatorio',prefixo:'nmb_d4e5f6',permissao:'leitura',criado:'2026-12-12T10:05:00Z'}]};
  if(/\/tabelas\/[a-z0-9-]+$/.test(p))return DEMO_TABS.find(t=>p.endsWith('/'+t.id))||DEMO_TABS[0];
  if(p.endsWith('/registros'))return{total:128,limit:25,offset:0,registros:DEMO_REGS};
  if(p.endsWith('/auth/usuarios'))return{usuarios:[{id:'u_1',email:'marina@estudio.com',nome:'Marina Silva',criado:'2026-12-11T20:00:00Z',ultimoLogin:'2026-12-12T12:40:00Z'},{id:'u_2',email:'joao@loja.com.br',nome:'João Pedro',criado:'2026-12-12T10:00:00Z',ultimoLogin:null}]};
  if(p.endsWith('/storage'))return{buckets:[{nome:'fotos',arquivos:2},{nome:'documentos',arquivos:1}]};
  if(/\/storage\/[a-z0-9-]+$/.test(p))return{bucket:'fotos',arquivos:[{nome:'logo.png',tipo:'image/png',tamanho:48213,criado:'2026-12-12T11:00:00Z'},{nome:'banner.jpg',tipo:'image/jpeg',tamanho:912340,criado:'2026-12-12T11:05:00Z'}]};
  if(p.endsWith('/webhooks'))return{webhooks:[{id:'w_1',nome:'avisar-discord',url:'https://discord.com/api/webhooks/exemplo',eventos:['registro.criado'],criado:'2026-12-12T10:00:00Z'}]};
  if(p.endsWith('/advisors'))return{advisors:[{nivel:'aviso',titulo:'Apagar liberado em pedidos',detalhe:'A permissão D está ligada: chave/senha do cluster pode apagar registros de pedidos.',aba:'crud'},{nivel:'info',titulo:'Chave com escrita ativa',detalhe:'Quem tiver essa chave pode criar, editar e apagar registros nas tabelas permitidas.',aba:'chaves'}]};
  return{ok:true};
}

async function api(method,path,body){
  if(store.get(KEY)==='demo')return demoApi(method,path,body);
  const r=await fetch('/api'+path,{method,headers:{'content-type':'application/json','x-api-key':store.get(KEY)},body:body===undefined?undefined:JSON.stringify(body)});
  const t=await r.text();let d={};try{d=t?JSON.parse(t):{}}catch(e){}
  if(!r.ok){const e=new Error(d.mensagem||('Erro '+r.status+(r.status===404?' (rota não encontrada na API)':'')));e.status=r.status;throw e}
  return d;
}
async function apiR(m,p,b,n=5){for(let i=0;;i++){try{return await api(m,p,b)}catch(e){if(e.status===404&&i<n-1){await wait(700);continue}throw e}}}
async function baixar(path,nome){
  const r=await fetch('/api'+path,{headers:{'x-api-key':store.get(KEY)}});
  if(!r.ok)throw new Error('Falha ao baixar o arquivo');
  const b=await r.blob(),a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=nome;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);
}
function toast(msg,tipo='ok'){const el=document.createElement('div');el.className='toast '+tipo;el.innerHTML=`${I(tipo==='ok'?'circle-check':'circle-alert',20)}<span></span>`;el.querySelector('span').textContent=msg;$('#toasts').appendChild(el);setTimeout(()=>{el.classList.add('sai');setTimeout(()=>el.remove(),320)},3800)}
function modal(html,wide){closeModal();const o=document.createElement('div');o.className='overlay';o.innerHTML=`<div class="modal${wide?' wide':''}" role="dialog" aria-modal="true">${html}</div>`;document.body.appendChild(o);o.addEventListener('mousedown',e=>{if(e.target===o)closeModal()});const f=o.querySelector('input:not([type=checkbox]),select,textarea');if(f)setTimeout(()=>f.focus(),60);return o}
function closeModal(){const o=document.querySelector('.overlay');if(o)o.remove()}
function closeDrawer(){document.querySelectorAll('.drawer,.drawer-ov').forEach(e=>e.remove())}
document.addEventListener('keydown',e=>{if(e.key==='Escape'){closeModal();closeDrawer()}});
function confirmar(titulo,texto,rotulo,perigo){return new Promise(res=>{const o=modal(`<h3>${esc(titulo)}</h3><p class="mut">${esc(texto)}</p><div class="row end"><button class="btn" data-x="n">Cancelar</button><button class="btn ${perigo?'danger':'primary'}" data-x="s">${esc(rotulo||'Confirmar')}</button></div>`);o.addEventListener('click',e=>{const b=e.target.closest('[data-x]');if(!b)return;closeModal();res(b.dataset.x==='s')})})}

/* ---------- casca: trilho + barra do cluster (estilo console) ---------- */
function rail(ativo){
  const nav=[['/inicio','Início','inicio','home'],['/','Dashboard','clusters','layout-dashboard'],['/docs','API e rotas','docs','book-open']];
  return `<aside class="rail"><a class="lg" href="#/" aria-label="Nimbo — início"><img src="/logo.svg" alt="" width="38" height="32"></a>${nav.map(([h,n,k,i])=>`<a class="rb${ativo===k?' on':''}" href="#${h}" data-tip="${n}" aria-label="${n}">${I(i,20)}<span class="rb-lbl">${n==='API e rotas'?'API':n}</span></a>`).join('')}</aside>`;
}
function sidebar(cl,aba,tabela){
  const item=(h,n,ic,on)=>`<a class="si${on?' on':''}" href="#${h}">${I(ic,17)}<span>${n}</span></a>`;
  return `<aside class="sb">
    <a class="sw" href="#/">${tile(cl.icone,38)}<div><b>${esc(cl.nome)}</b><span class="mut mono">${esc(cl.id)}</span></div>${I('chevron-down',16)}</a>
    ${item('/c/'+cl.id,'Visão geral','layout-dashboard',aba==='visao')}
    <div class="sg"><span>Tabelas</span><button class="btn ghost sm ic" data-act="novaTabela" aria-label="Nova tabela">${I('plus',15)}</button></div>
    ${cl.tabelas.length?cl.tabelas.map(t=>`<a class="si${tabela===t.id?' on':''}" href="#/c/${esc(cl.id)}/t/${esc(t.id)}">${tile(t.icone,24)}<span>${esc(t.nome)}</span><span class="cnt">${t.registros}</span></a>`).join(''):'<p class="hint" style="padding:0 10px">Nenhuma tabela ainda.</p>'}
    <div class="sg"><span>Editor</span></div>
    ${item('/c/'+cl.id+'/sql','SQL Editor','terminal',aba==='sql')}
    ${item('/c/'+cl.id+'/banco','Database','database',aba==='banco')}
    <div class="sg"><span>Produtos</span></div>
    ${item('/c/'+cl.id+'/auth','Autenticação','fingerprint',aba==='auth')}
    ${item('/c/'+cl.id+'/storage','Storage','hard-drive',aba==='storage')}
    ${item('/c/'+cl.id+'/realtime','Realtime','radio',aba==='realtime')}
    ${item('/c/'+cl.id+'/webhooks','Webhooks','webhook',aba==='webhooks')}
    <div class="sg"><span>Cluster</span></div>
    ${item('/c/'+cl.id+'/chaves','Chaves de API','key-round',aba==='chaves')}
    ${item('/c/'+cl.id+'/conectar','Conectar','plug',aba==='conectar')}
    ${item('/c/'+cl.id+'/advisors','Advisors','shield-check',aba==='advisors')}
    ${item('/c/'+cl.id+'/atividade','Logs','history',aba==='atividade')}
    ${item('/c/'+cl.id+'/backups','Backups','archive',aba==='backups')}
    <div class="sg"><span>Configurações</span></div>
    ${item('/c/'+cl.id+'/config','Geral','settings',aba==='config')}
    ${item('/c/'+cl.id+'/senha','Senha','lock',aba==='senha')}
    ${item('/c/'+cl.id+'/ips','IPs autorizados','shield-check',aba==='ips')}
    ${item('/c/'+cl.id+'/crud','Permissões','list-checks',aba==='crud')}
  </aside>`;
}
function shell(inner,ativo,ctx){
  ctx=ctx||{};
  const sb=ctx.cl?sidebar(ctx.cl,ctx.aba,ctx.tabela):'';
  const main=ctx.wide?`<main class="pg wide">${inner}</main>`:`<main class="pg"><div class="wrap">${inner}</div></main>`;
  return `<div class="app${ctx.cl?' has2':''}">${rail(ativo)}${sb}${main}</div>`;
}
const skel=`<div class="loader"><div class="loader-orb"><svg class="draw-logo" viewBox="0 0 120 84" width="118" height="83" aria-hidden="true"><defs><linearGradient id="lgAm" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffc46b"/><stop offset="1" stop-color="#f2802a"/></linearGradient></defs><path class="draw-fill" d="M32 70a16 16 0 0 1-2-31.8A24 24 0 0 1 76 26a19 19 0 0 1 12 44Z" fill="url(#lgAm)"/><path class="draw-line" pathLength="100" d="M32 70a16 16 0 0 1-2-31.8A24 24 0 0 1 76 26a19 19 0 0 1 12 44Z" fill="none" stroke="#ffb84d" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/></svg></div><p class="loader-txt">Carregando teu cluster<span class="dots"><i>.</i><i>.</i><i>.</i></span></p><div class="loader-bar"><i></i></div></div><div class="grid">${"<div class='card sk-card'></div>".repeat(3)}</div>`;


/* ---------- página inicial (estilo Supabase) ---------- */
function vInicio(){
  const card=(tag,titulo,texto,extra)=>`<article class="ini-card${extra?' wide':''}"><span class="ini-tag">${tag}</span><h3>${titulo}</h3><p>${texto}</p>${extra||''}</article>`;
  app.innerHTML=`<div class="inicio">
    <header class="ini-top">
      <a class="ini-logo" href="#/"><img src="/logo.svg" alt="" width="42" height="35"><span>Nimbo</span></a>
      <nav class="ini-nav"><button class="ini-link" data-act="iniSec" data-sec="ini-produtos">Produtos</button><button class="ini-link" data-act="iniSec" data-sec="ini-seguranca">Segurança</button><a href="#/docs">API</a></nav>
      <a class="btn primary" href="#/${store.get(KEY)?'':'login'}">${store.get(KEY)?'Dashboard':'Demonstração'} ${I('arrow-right',16)}</a>
    </header>
    <section class="ini-hero">
      <svg class="draw-logo ini-draw" viewBox="0 0 120 84" aria-hidden="true"><defs><linearGradient id="lgIni" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffc46b"/><stop offset="1" stop-color="#f2802a"/></linearGradient></defs><path class="draw-fill" d="M32 70a16 16 0 0 1-2-31.8A24 24 0 0 1 76 26a19 19 0 0 1 12 44Z" fill="url(#lgIni)"/><path class="draw-line" pathLength="100" d="M32 70a16 16 0 0 1-2-31.8A24 24 0 0 1 76 26a19 19 0 0 1 12 44Z" fill="none" stroke="#ffb84d" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/></svg>
      <p class="ini-eyebrow">Banco de dados pessoal</p>
      <h1>Teu banco de dados,<br>dentro do <em>teu GitHub</em>.</h1>
      <p class="ini-sub">Clusters, tabelas, SQL, login de usuários, arquivos e tempo real, com cada alteração virando um commit no teu repositório privado. Sem servidor pra cuidar, sem mensalidade de banco.</p>
      <div class="ini-cta"><a class="btn primary big" href="#/${store.get(KEY)?'':'login'}">${store.get(KEY)?'Abrir o dashboard':'Ver a demonstração'} ${I('arrow-right',17)}</a><a class="btn big" href="#/docs">Ver a API</a></div>
    </section>
    <section class="ini-sec" id="ini-produtos" style="padding-bottom:0"><h2>Tudo que um banco precisa</h2><p class="ini-sub" style="margin:0">Os produtos do Nimbo, sem servidor pra cuidar.</p></section><section class="ini-bento">
      ${card('SQL Editor','Consulta de verdade, direto nas tabelas','SELECT, INSERT, UPDATE e DELETE com destaque de sintaxe e resultado em grade. UPDATE e DELETE exigem WHERE, pra ninguém apagar tudo sem querer.','<pre class="ini-code mono">SELECT nome, email FROM clientes<br>WHERE idade &gt;= 18 ORDER BY nome</pre>')}
      ${card('Autenticação','Login pros teus apps','Cadastro e login por cluster, senha só como hash e token assinado de 7 dias.')}
      ${card('Storage','Buckets de arquivos','Foto, logo, PDF e anexo pequeno guardados junto dos dados.')}
      ${card('Realtime','Mudou, apareceu','Registro criado ou editado entra no feed ao vivo e dispara webhook.')}
      ${card('Transbordo','Supabase primeiro, GitHub quando encher','Escreve no Supabase e, se o espaço acabar, salva automaticamente no Nimbo.')}
    </section>
    <section class="ini-sec" id="ini-seguranca">
      <h2>Segurança de banco de verdade</h2>
      <p class="ini-sub" style="margin:0">RLS fechado, zero porta aberta. O token do GitHub nunca vai pro navegador.</p>
      <ul class="ini-tick">
        <li>Chave mestra só no servidor</li><li>Senhas com hash e salt</li>
        <li>Chaves de API por cluster</li><li>Permissão por tabela</li>
        <li>IP autorizado por senha</li><li>Trava contra tentativas repetidas</li>
      </ul>
      <div class="ini-cta" style="justify-content:flex-start"><a class="btn primary big" href="#/${store.get(KEY)?'':'login'}">${store.get(KEY)?'Ir pro dashboard':'Começar agora'} ${I('arrow-right',17)}</a></div>
    </section>
    <footer class="ini-foot"><span class="ini-logo" style="font-size:16px"><img src="/logo.svg" alt="" width="30" height="25">Nimbo</span><nav class="ini-nav" style="display:flex;margin:0"><a href="#/docs">API</a><a href="https://github.com/diego-dev-oficial/nimbo" target="_blank" rel="noopener">GitHub</a><a href="#/login">Entrar</a></nav><span>Open source · MIT</span></footer>
  </div>`;
  window.scrollTo(0,0);
}

/* ---------- login ---------- */
function vLogin(){
  app.innerHTML=`<div class="login">
    <section class="hero">
      <a class="brand" href="#/"><img src="/logo.svg" alt="" width="56" height="47"><span>nimbo</span></a>
      <h1>Seu banco de dados,<br>dentro do <em>GitHub</em>.</h1>
      <p class="lede">Clusters, tabelas e registros guardados num repositório privado. Cada alteração vira um commit — o histórico é o versionamento.</p>
      <ul class="feats">
        <li>${I('table-2',18)}<span><b>Grade editável</b> — clica na célula, edita, salvou.</span></li>
        <li>${I('key-round',18)}<span><b>Chaves de API</b> por cluster, leitura ou escrita.</span></li>
        <li>${I('shield-check',18)}<span><b>Senha + IP autorizado</b> + permissão por tabela.</span></li>
        <li>${I('history',18)}<span><b>Histórico de commits</b> em tudo que muda.</span></li>
      </ul>
      <div class="hero-code mono"><span class="hc-m">POST</span> /api/clusters/meu-negocio/tabelas/clientes/registros<br><span class="hc-k">x-cluster-password:</span> ••••••••<br><span class="hc-j">{ "nome": "Marina", "email": "marina@estudio.com" }</span></div>
    </section>
    <form class="card" id="fLogin">
      <h2>Ver a demonstração</h2>
      <p class="mut">Sem cadastro e sem senha: entra e olha o painel funcionando com dados de exemplo. Nada é salvo de verdade aqui.</p>
      <button type="button" class="btn primary go" data-act="demo">Entrar na demonstração ${I('arrow-right',17)}</button>
      <p class="hint">Pra usar de verdade, instala o teu pelo <a href="https://github.com/diego-dev-oficial/nimbo" target="_blank" rel="noopener">GitHub</a> em poucos minutos.</p>
      <details class="demo-real"><summary>Já instalei o meu Nimbo</summary>
      <label>Chave mestra<span class="inp">${I('key-round',17)}<input name="chave" type="password" class="mono" autocomplete="current-password" placeholder="Cole sua chave mestra"><button type="button" class="eye" data-act="olho" aria-label="Mostrar chave">${I('eye',17)}</button></span></label>
      <p class="err" id="loginErr"></p>
      <button class="btn go">Entrar no meu painel</button></details>
      <p class="hint"><a href="#/inicio">← Voltar pra página inicial</a></p>
    </form>
  </div>`;

}

/* ---------- clusters (início) ---------- */
async function vClusters(_,vivo){
  const topo=head('Dashboard','Gerencia teus clusters, tabelas e chaves',`<a class="btn primary add" href="#/novo">${I('plus',17)}Novo cluster</a>`,'layers');
  app.innerHTML=shell(topo+skel,'clusters');
  const {clusters}=await api('GET','/clusters');if(!vivo())return;
  const tt=clusters.reduce((a,c)=>a+c.tabelas,0),ii=clusters.reduce((a,c)=>a+(c.ips||[]).length,0),kk=clusters.reduce((a,c)=>a+(c.chaves||0),0);
  const stats=`<div class="stats stg">${[['layers','clusters',clusters.length],['table-2','tabelas',tt],['shield-check','IPs',ii],['key-round','chaves',kk]].map(([ic,l,n],k)=>`<div class="card stat" style="--i:${k}"><span class="ib">${I(ic,22)}</span><div><div class="n" data-count="${n}">0</div><div class="l">${l}</div></div></div>`).join('')}</div>`;
  const busca=clusters.length>2?`<div class="searchbar"><span class="inp">${I('search',17)}<input id="buscaCluster" placeholder="Buscar cluster…" autocomplete="off"></span></div>`:'';
  const corpo=clusters.length?`<div class="grid stg" id="gridClusters">${clusters.map((c,k)=>`<a class="card cl spot" style="--i:${k+3}" data-nome="${esc((c.nome+' '+c.id).toLowerCase())}" href="#/c/${esc(c.id)}">${I('arrow-up-right',20,'go')}${tile(c.icone,56)}<div><h3>${esc(c.nome)}</h3><p class="mut mono" style="font-size:12.5px">${esc(c.id)}</p></div><div class="meta"><span>${I('table-2',15)}${c.tabelas} ${c.tabelas===1?'tabela':'tabelas'}</span><span>${I('shield-check',15)}${(c.ips||[]).length} ${(c.ips||[]).length===1?'IP':'IPs'}</span><span>${I('key-round',15)}${c.chaves||0} ${(c.chaves||0)===1?'chave':'chaves'}</span></div><p class="hint cl-foot">${I('calendar',13)} criado em ${fmtD(c.criado)}</p></a>`).join('')}</div><div id="semCluster" hidden>${vazio('search-x','Nada com esse nome','Tente outro termo de busca.')}</div>`
    :vazio('layers','Nenhum cluster ainda','Um cluster é uma pasta no GitHub com suas tabelas, senha e regras de acesso.',`<a class="btn primary add" href="#/novo">${I('plus',17)}Criar o primeiro cluster</a>`);
  app.innerHTML=shell(topo+(clusters.length?stats:'')+busca+corpo,'clusters');
  countUp();
}

/* ---------- criar cluster (assistente) ---------- */
const STEPS=['Identidade','Segurança','Tabelas'];
function meter(v){let s=0;if(v.length>=8)s++;if(v.length>=12)s++;if(/[A-Z]/.test(v)&&/[a-z]/.test(v))s++;if(/\d/.test(v)&&/[^A-Za-z0-9]/.test(v))s++;return s}
function wzStep(){
  const s=N.step;
  if(s===0)return `<section class="card"><h2>${I('sparkles',21)}Identidade</h2><p class="mut">Como esse cluster vai se chamar e qual ícone usar.</p><label>Nome do cluster<span class="inp">${I('folder-open',17)}<input name="nome" value="${esc(N.nome)}" maxlength="48" placeholder="meu-negocio" class="mono" autocomplete="off"></span></label><p class="hint">Vira a pasta: clusters/<b id="slugPrev">${esc(slug(N.nome)||'meu-negocio')}</b></p><div class="pick">${picker(N.icone)}</div></section>`;
  if(s===1){const m=meter(N.senha);return `<div class="col"><section class="card"><h2>${I('lock',21)}Senha de acesso</h2><p class="mut">Pedida nas chamadas externas deste cluster. Guardada só como hash.</p><label>Senha<span class="inp">${I('key-round',17)}<input name="senha" type="password" value="${esc(N.senha)}" class="mono" autocomplete="new-password"><button type="button" class="eye" data-act="olho" aria-label="Mostrar senha">${I('eye',17)}</button></span></label><div class="meter" id="meter">${[0,1,2,3].map(i=>`<i class="${i<m?'on':''}"></i>`).join('')}<span class="hint" id="meterTxt">${N.senha?['Fraca','Razoável','Boa','Forte','Forte'][m]+' · guardada só como hash':'Mínimo de 8 caracteres'}</span></div></section><section class="card"><h2>${I('shield-check',21)}IPs autorizados</h2><p class="mut">Só esses endereços acessam o cluster por fora do painel.</p><div class="row nw" style="margin-top:16px"><input id="ipIn" class="mono" placeholder="189.40.12.77 ou 203.0.113.0/24"><button type="button" class="btn add" data-act="addIp">${I('plus',17)}Adicionar</button></div><button type="button" class="btn-link" data-act="meuIp">${I('wifi',15)}Usar meu IP atual</button><div id="ipList" class="list"></div></section></div>`}
  return `<div class="col"><section class="card"><h2>${I('table-2',21)}Tabelas iniciais</h2><p class="mut">Opcional. Dá para criar depois.</p><div class="row nw" style="margin-top:16px"><input id="tbIn" placeholder="clientes"><button type="button" class="btn add" data-act="addTb">${I('plus',17)}Adicionar</button></div><div id="tbList" class="chips"></div></section><section class="card"><h2>${I('check',21)}Revisão</h2><div class="list"><div class="item"><span class="mut">Cluster</span><b class="mono">${esc(slug(N.nome))}</b></div><div class="item"><span class="mut">IPs autorizados</span><b>${N.ips.length}</b></div><div class="item"><span class="mut">Tabelas</span><b>${N.tabelas.length}</b></div></div></section></div>`;
}
function wzPrev(){const t=N.tabelas.length;return `<div class="card cl spot">${tile(N.icone,56)}<div><h3>${esc(N.nome.trim()||'meu-negocio')}</h3><p class="mut mono" style="font-size:12.5px">${esc(slug(N.nome)||'meu-negocio')}</p></div><div class="meta"><span>${I('table-2',15)}${t} ${t===1?'tabela':'tabelas'}</span><span>${I('shield-check',15)}${N.ips.length} ${N.ips.length===1?'IP':'IPs'}</span></div></div><p class="hint" style="text-align:center">Prévia do card na tela inicial</p>`}
function wzDraw(rev){
  const s=N.step;
  $('#stp').innerHTML=STEPS.map((n,i)=>`<div class="st${i<s?' done':''}${i===s?' on':''}"><span>${i<s?I('check',15):i+1}</span><b>${n}</b></div>${i<STEPS.length-1?`<i class="ln${i<s?' done':''}"></i>`:''}`).join('');
  const b=$('#wzBody');b.innerHTML=wzStep();b.className=rev?'slide rev':'slide';
  $('#wzNav').innerHTML=(s>0?`<button class="btn back" data-act="wzBack">${I('arrow-left',17)}Voltar</button>`:`<a class="btn" href="#/">Cancelar</a>`)+(s<2?`<button class="btn primary go" data-act="wzNext">Continuar ${I('arrow-right',17)}</button>`:`<button class="btn primary go" data-act="wzCriar">Criar cluster ${I('rocket',17)}</button>`);
  $('#prev').innerHTML=wzPrev();
  paintIps();paintTbs();
}
function vNovo(){
  N={step:0,icone:'package',nome:'',senha:'',ips:[],tabelas:[]};IT=N;
  app.innerHTML=shell(`${head('Criar cluster','Clusters / Novo',null,'plus')}<div class="wz"><div><div class="stepper" id="stp"></div><div id="wzBody"></div><div class="row end" id="wzNav"></div></div><aside class="prev" id="prev"></aside></div>`,'clusters');
  wzDraw();
}
const ipState=()=>$('#wzBody')?N.ips:S.ips;
function paintIps(){const l=$('#ipList');if(!l)return;const a=ipState();l.innerHTML=a.length?a.map((ip,i)=>`<div class="item"><span class="mono">${esc(ip)}</span><button type="button" class="btn-link rd" data-act="rmIp" data-i="${i}">${I('trash-2',15)}Remover</button></div>`).join(''):'<p class="hint">Nenhum IP. Sem IPs, só a chave mestra acessa o cluster.</p>'}
function paintTbs(){const l=$('#tbList');if(!l)return;l.innerHTML=N.tabelas.map((t,i)=>`<span class="chip mono">${esc(t)}<button type="button" data-act="rmTb" data-i="${i}" aria-label="Remover">${I('x',14)}</button></span>`).join('')}
function sucesso(id){
  const o=document.createElement('div');o.className='done-ov';
  const cores=['#FFB84D','#F2802A','#7CC4FF','#5FD6A4','#B69CFF'];
  let c='';for(let i=0;i<28;i++){const a=Math.random()*Math.PI*2,d=140+Math.random()*220;c+=`<span class="conf" style="--c:${cores[i%5]};--x:${Math.cos(a)*d}px;--y:${Math.sin(a)*d+60}px;--r:${Math.random()*540}deg"></span>`}
  o.innerHTML=`${c}<svg viewBox="0 0 52 52"><circle cx="26" cy="26" r="24"/><path d="M14 27 l8 8 16-17"/></svg><h2>Cluster criado</h2><p class="mut">Abrindo ${esc(id)}…</p>`;
  document.body.appendChild(o);
  setTimeout(()=>{location.hash='#/c/'+id;setTimeout(()=>o.remove(),250)},1700);
}

/* ---------- cluster ---------- */
const ABAS=['visao','tabelas','chaves','conectar','atividade','senha','ips','crud','sql','banco','auth','storage','realtime','webhooks','advisors','backups','config'];
async function vCluster([id,aba],vivo){
  aba=ABAS.includes(aba)?aba:'visao';
  app.innerHTML=shell(skel,'clusters');
  const cl=await apiR('GET','/clusters/'+id);if(!vivo())return;
  S.cl=cl;S.ips=[...(cl.ips||[])];
  let corpo='';
  if(aba==='visao')corpo=await tabVisao(cl);
  else if(aba==='tabelas')corpo=tabTabelas(cl);
  else if(aba==='chaves')corpo=await tabChaves(cl);
  else if(aba==='atividade')corpo=await tabAtividade(cl);
  else if(aba==='senha')corpo=tabSenha();
  else if(aba==='ips')corpo=tabIps();
  else if(aba==='crud')corpo=tabCrud(cl);
  else if(aba==='sql')corpo=tabSql(cl);
  else if(aba==='banco')corpo=tabBanco(cl);
  else if(aba==='auth')corpo=await tabAuth(cl);
  else if(aba==='storage')corpo=await tabStorage(cl);
  else if(aba==='realtime')corpo=await tabRealtime(cl);
  else if(aba==='webhooks')corpo=await tabWebhooks(cl);
  else if(aba==='advisors')corpo=await tabAdvisors(cl);
  else if(aba==='backups')corpo=await tabBackups(cl);
  else if(aba==='config')corpo=tabConfig(cl);
  else corpo=tabConectar(cl);
  if(!vivo())return;
  const titulos={visao:'Visão geral',tabelas:'Tabelas',chaves:'Chaves de API',conectar:'Conectar',atividade:'Logs',sql:'SQL Editor',banco:'Database',auth:'Autenticação',storage:'Storage',realtime:'Realtime',webhooks:'Webhooks',advisors:'Advisors',backups:'Backups',config:'Configurações',senha:'Senha',ips:'IPs autorizados',crud:'Permissões'};
  app.innerHTML=shell(`<header class="head"><div class="row ttl">${tile(cl.icone,54)}<div><p class="eyebrow">${esc(cl.nome)} / ${esc(titulos[aba])}</p><h1>${esc(titulos[aba])}</h1></div><span class="badge sky">${I('table-2',13)}${cl.tabelas.length} ${cl.tabelas.length===1?'tabela':'tabelas'}</span></div>
    <div class="row"><button class="btn" data-act="palette">${I('command',16)}Buscar <kbd>Ctrl K</kbd></button><button class="btn" data-act="connect">${I('plug',16)}Connect</button>${(aba==='visao'||aba==='tabelas')?`<button class="btn primary add" data-act="novaTabela">${I('plus',17)}Nova tabela</button>`:''}</div></header>
    <div class="stg">${corpo}</div>`,'clusters',{cl,aba});
  if(aba==='ips')paintIps();
  if(aba==='sql')sqlInit(cl);
  if(aba==='realtime')rtInit(cl);
  countUp();
}
async function tabVisao(cl){
  let est=null,atv=null;
  try{est=await api('GET',`/clusters/${cl.id}/estatisticas`)}catch(e){}
  try{atv=await api('GET',`/clusters/${cl.id}/atividade`)}catch(e){}
  const regs=est?est.registros:cl.tabelas.reduce((a,t)=>a+t.registros,0);
  const stats=`<div class="stats stg">${[['database','registros',regs],['table-2','tabelas',cl.tabelas.length],['key-round','chaves',est?est.chaves:(cl.chaves||0)],['shield-check','IPs',(cl.ips||[]).length]].map(([ic,l,n],k)=>`<div class="card stat" style="--i:${k}"><span class="ib">${I(ic,22)}</span><div><div class="n" data-count="${n}">0</div><div class="l">${l}</div></div></div>`).join('')}</div>`;
  const por=est&&est.porTabela.length?est.porTabela:cl.tabelas.map(t=>({id:t.id,nome:t.nome,registros:t.registros}));
  const max=Math.max(1,...por.map(t=>t.registros));
  const grafico=por.length?`<section class="card" style="--i:4"><h2>${I('chart-column',20)}Registros por tabela</h2><div class="bars">${por.map((t,k)=>`<a class="bcol${t.registros===max?' max':''}" href="#/c/${esc(cl.id)}/t/${esc(t.id)}" title="${esc(t.nome)}: ${t.registros}"><i style="height:${Math.max(4,Math.round(100*t.registros/max))}%;--d:${k*90}ms"></i></a>`).join('')}</div><div class="barlab">${por.map(t=>`<a href="#/c/${esc(cl.id)}/t/${esc(t.id)}"><b>${t.registros.toLocaleString('pt-BR')}</b><span>${esc(t.nome)}</span></a>`).join('')}</div></section>`
    :`<section class="card" style="--i:4">${vazio('table-2','Nenhuma tabela','Crie a primeira tabela deste cluster.',`<button class="btn primary add" data-act="novaTabela">${I('plus',17)}Nova tabela</button>`)}</section>`;
  const timeline=atv&&atv.commits.length?`<section class="card" style="--i:5"><h2>${I('history',20)}Atividade recente</h2><div class="tl">${atv.commits.slice(0,6).map((c,k)=>`<a style="--i:${k}" href="${esc(c.url)}" target="_blank" rel="noopener"><span class="dotc">${I('git-commit-horizontal',16)}</span><span class="tx"><b>${esc(traduzCommit(c.mensagem))}</b><span class="mut mono" style="font-size:12px">${esc(c.sha)} · ${fmt(c.data)}</span></span></a>`).join('')}</div><a class="btn-link" href="#/c/${esc(cl.id)}/atividade">Ver tudo ${I('arrow-right',14)}</a></section>`
    :`<section class="card" style="--i:5"><h2>${I('history',20)}Atividade</h2><p class="mut">Cada alteração neste cluster vira um commit no repositório de dados.</p></section>`;
  const acoes=`<section class="card" style="--i:6"><h2>${I('zap',20)}Ações rápidas</h2><div class="quick">
    <button class="btn" data-act="expCluster">${I('download',16)}Exportar cluster (JSON)</button>
    <label class="btn" for="impCluster">${I('upload',16)}Importar JSON</label><input id="impCluster" type="file" accept=".json,application/json" hidden>
    <a class="btn" href="#/c/${esc(cl.id)}/conectar">${I('terminal',16)}Conectar um app</a>
    <a class="btn" href="#/docs">${I('book-open',16)}Testar a API</a><button class="btn" data-act="dupCluster">${I('copy',16)}Duplicar cluster</button><button class="btn danger-o" data-act="delCluster">${I('trash-2',16)}Apagar cluster</button>
  </div><p class="hint">Importar aceita o arquivo exportado daqui: tabelas que não existem são criadas, registros entram como novos.</p></section>`;
  return stats+`<div class="cols">${grafico}${timeline}</div>`+acoes;
}
const vazioTb=()=>vazio('table-2','Nenhuma tabela','Crie a primeira tabela deste cluster.',`<button class="btn primary add" data-act="novaTabela">${I('plus',17)}Nova tabela</button>`);
function tabTabelas(cl){
  if(!cl.tabelas.length)return vazioTb();
  return cl.tabelas.map((t,k)=>`<div class="row-card spot" style="--i:${k}"><a class="rc-main" href="#/c/${esc(cl.id)}/t/${esc(t.id)}">${tile(t.icone,46)}<div><b>${esc(t.nome)}</b><span class="mut mono">${esc((t.campos||[]).map(c=>c.nome).join(' · ')||'sem campos definidos')}</span></div><span class="badge">${t.registros} registros</span>${I('chevron-right',18)}</a><button class="btn sm ic ghost" data-act="dupTabela" data-t="${esc(t.id)}" aria-label="Duplicar tabela ${esc(t.nome)}" title="Duplicar">${I('copy',15)}</button></div>`).join('');
}
async function tabChaves(cl){
  let chaves=[];
  try{chaves=(await api('GET',`/clusters/${cl.id}/chaves`)).chaves||[]}catch(e){}
  const linhas=chaves.length?chaves.map(k=>`<div class="item"><span>${I('key-round',16)} <b>${esc(k.nome)}</b> <span class="mono mut">${esc(k.prefixo)}…</span> <span class="badge ${k.permissao==='leitura'?'sky':'gr'}">${esc(k.permissao)}</span><span class="hint"> criada em ${fmtD(k.criado)}</span></span><button class="btn-link rd" data-act="revogarChave" data-id="${esc(k.id)}" data-nome="${esc(k.nome)}">${I('trash-2',15)}Revogar</button></div>`).join('')
    :'<p class="hint">Nenhuma chave ainda. Apps externos também podem usar a senha do cluster.</p>';
  return `<div class="cols"><section class="card"><h2>${I('key-round',21)}Chaves deste cluster</h2><p class="mut">Enviadas no header <span class="mono">apikey</span>. A chave completa só aparece na criação.</p><div class="list">${linhas}</div></section>
  <section class="card"><h2>${I('plus',21)}Nova chave</h2><form id="fChave" autocomplete="off"><label>Nome<input name="nome" required maxlength="48" placeholder="site-da-loja"></label><label>Permissão<select name="permissao"><option value="escrita">Escrita (CRUD da tabela)</option><option value="leitura">Somente leitura</option></select></label><div class="row end"><button class="btn primary">${I('key-round',16)}Criar chave</button></div></form></section></div>`;
}
async function tabAtividade(cl){
  let commits=[];
  try{commits=(await api('GET',`/clusters/${cl.id}/atividade`)).commits||[]}catch(e){return vazio('circle-alert','Não deu para carregar',e.message)}
  if(!commits.length)return vazio('history','Sem atividade ainda','As alterações neste cluster vão aparecer aqui como commits.');
  return `<section class="card"><h2>${I('history',21)}Commits do cluster</h2><p class="mut">O histórico do Git é o versionamento dos seus dados.</p><div class="tl">${commits.map((c,k)=>`<a style="--i:${k}" href="${esc(c.url)}" target="_blank" rel="noopener"><span class="dotc">${I('git-commit-horizontal',16)}</span><span class="tx"><b>${esc(traduzCommit(c.mensagem))}</b><span class="mut mono" style="font-size:12px">${esc(c.sha)} · ${esc(c.autor||'')} · ${fmt(c.data)}</span></span>${I('external-link',15)}</a>`).join('')}</div></section>`;
}
function tabSenha(){
  return `<section class="card" style="max-width:540px"><h2>${I('lock',21)}Senha do cluster</h2><p class="mut">Enviada no header <span class="mono">x-cluster-password</span>. Trocar invalida a senha antiga na hora.</p><form id="fSenha" autocomplete="off"><label>Nova senha<span class="inp">${I('key-round',17)}<input name="s1" type="password" class="mono" minlength="8" required autocomplete="new-password"><button type="button" class="eye" data-act="olho" aria-label="Mostrar senha">${I('eye',17)}</button></span></label><label>Repita a nova senha<span class="inp">${I('key-round',17)}<input name="s2" type="password" class="mono" minlength="8" required autocomplete="new-password"></span></label><div class="row end"><button class="btn primary">${I('check',17)}Trocar senha</button></div></form></section>`;
}
function tabIps(){
  return `<section class="card" style="max-width:640px"><h2>${I('shield-check',21)}IPs autorizados</h2><p class="mut">Aceita IPv4, faixas CIDR (203.0.113.0/24) e IPv6. Lista vazia bloqueia todo acesso externo por senha.</p><div class="row nw" style="margin-top:16px"><input id="ipIn" class="mono" placeholder="189.40.12.77"><button type="button" class="btn add" data-act="addIp">${I('plus',17)}Adicionar</button></div><button type="button" class="btn-link" data-act="meuIp">${I('wifi',15)}Usar meu IP atual</button><div id="ipList" class="list"></div><div class="row end"><button class="btn primary" data-act="salvarIps">${I('check',17)}Salvar IPs</button></div></section>`;
}
function tabCrud(cl){
  if(!cl.tabelas.length)return vazioTb();
  const linhas=cl.tabelas.map(t=>{const p=cl.permissoes[t.id]||{};return `<tr><td>${tile(t.icone,28)} <span class="mono">${esc(t.id)}</span></td>${['c','r','u','d'].map(o=>`<td class="ck2"><input type="checkbox" class="cb" data-t="${esc(t.id)}" data-op="${o}"${p[o]?' checked':''} aria-label="${o.toUpperCase()} em ${esc(t.id)}"></td>`).join('')}</tr>`}).join('');
  return `<section class="card"><h2>${I('list-checks',21)}Tabelas e permissões</h2><p class="mut"><b>C</b> criar · <b>R</b> ler · <b>U</b> atualizar · <b>D</b> apagar. Vale para acessos externos (senha ou chave + IP). O painel usa a chave mestra, que tem acesso total.</p><div class="gw2"><table class="dg crud"><thead><tr><th>Tabela</th><th class="ck2">C</th><th class="ck2">R</th><th class="ck2">U</th><th class="ck2">D</th></tr></thead><tbody>${linhas}</tbody></table></div><div class="row end"><button class="btn primary" data-act="salvarCrud">${I('check',17)}Salvar permissões</button></div></section>`;
}
function tabConectar(cl){
  const base=location.origin+'/api',t=(cl.tabelas[0]&&cl.tabelas[0].id)||'tabela',bs=String.fromCharCode(92);
  const rota=`${base}/clusters/${cl.id}/tabelas/${t}/registros`;
  S.snips={
    curl:['curl '+rota+' '+bs,"  -H 'x-cluster-password: SUA-SENHA'"].join('\n'),
    fetch:`const r = await fetch('${rota}', {\n  headers: { apikey: 'nmb_SUA-CHAVE' }\n});\nconst { registros } = await r.json();`,
    criar:`await fetch('${rota}', {\n  method: 'POST',\n  headers: { apikey: 'nmb_SUA-CHAVE', 'content-type': 'application/json' },\n  body: JSON.stringify({ nome: 'Marina' })\n});`
  };
  S.snip='curl';
  return `<section class="card"><h2>${I('terminal',21)}Conectar um app ou serviço</h2><p class="mut">Use a senha do cluster (de um IP autorizado) ou uma <a class="btn-link" href="#/c/${esc(cl.id)}/chaves">chave de API</a>. A tabela precisa permitir a operação no CRUD.</p>
  <div class="seg" role="tablist">${[['curl','curl'],['fetch','fetch · ler'],['criar','fetch · criar']].map(([k,n])=>`<button type="button" class="${k==='curl'?'on':''}" data-act="snip" data-k="${k}">${n}</button>`).join('')}</div>
  <pre><button class="btn sm copy" data-act="copiarSnip">${I('copy',15)}Copiar</button><span id="snipTxt">${esc(S.snips.curl)}</span></pre>
  <div class="quick" style="margin-top:18px"><button class="btn" data-act="copiarOpenapi">${I('braces',16)}Copiar URL do OpenAPI</button><a class="btn" href="#/docs">${I('play',16)}Testar no playground</a></div>
  <p class="hint">Todas as rotas estão em <a class="btn-link" href="#/docs">API e rotas</a>.</p></section>`;
}

/* ---------- produtos estilo Supabase: SQL, Database, Auth, Storage, Realtime, Webhooks, Advisors, Backups, Config ---------- */
function sqlInit(cl){
  const ta=$('#sqlText');if(!ta)return;
  const salvo=store.get('nimbo.sql.'+cl.id);
  if(salvo&&!ta.value)ta.value=salvo;
  const paint=()=>{const pre=$('#sqlHi');if(pre){pre.innerHTML=hiSql(ta.value)+'\n';pre.scrollTop=ta.scrollTop;pre.scrollLeft=ta.scrollLeft}const ln=$('#sqlLines');if(ln)ln.textContent=ta.value.split('\n').map((_,i)=>i+1).join('\n')};
  ta.addEventListener('input',()=>{paint();store.set('nimbo.sql.'+cl.id,ta.value)});
  ta.addEventListener('scroll',paint);
  ta.addEventListener('keydown',e=>{
    if((e.ctrlKey||e.metaKey)&&e.key==='Enter'){e.preventDefault();ACT.sqlRun()}
    if(e.key==='Tab'){e.preventDefault();const s=ta.selectionStart;ta.setRangeText('  ',s,ta.selectionEnd,'end');paint()}
  });
  paint();
}
function hiSql(s){
  return esc(s)
    .replace(/\b(SELECT|FROM|WHERE|AND|ORDER BY|LIMIT|OFFSET|INSERT INTO|VALUES|UPDATE|SET|DELETE|COUNT|LIKE|ILIKE|IS NOT NULL|IS NULL|DESC|ASC)\b/gi,'<span class="kw">$1</span>')
    .replace(/'([^']*)'/g,'<span class="str">\'$1\'</span>')
    .replace(/\b(\d+)\b/g,'<span class="num">$1</span>');
}
function tabSql(cl){
  const t0=cl.tabelas[0]?cl.tabelas[0].id:'clientes';
  const modelos=[
    ['Listar tudo',`SELECT * FROM ${t0} LIMIT 25`],
    ['Filtrar',`SELECT * FROM ${t0} WHERE id != 'x' ORDER BY criado DESC LIMIT 25`],
    ['Contar',`SELECT count(*) FROM ${t0}`],
    ['Inserir',`INSERT INTO ${t0} (nome) VALUES ('Novo registro')`],
    ['Atualizar',`UPDATE ${t0} SET nome = 'Editado' WHERE id = 'cole-o-id'`],
    ['Apagar',`DELETE FROM ${t0} WHERE id = 'cole-o-id'`]
  ];
  const hist=JSON.parse(store.get('nimbo.sqlhist.'+cl.id)||'[]');
  return `<div class="sql-wrap">
    <div class="card sql-card">
      <div class="row between"><h2>${I('terminal',19)}Consulta</h2>
      <div class="row"><select id="sqlModelo" aria-label="Modelos de SQL"><option value="">Modelos…</option>${modelos.map(([n,q])=>`<option value="${esc(q)}">${n}</option>`).join('')}</select>
      <button class="btn primary" data-act="sqlRun">${I('play',16)}Executar <kbd>Ctrl ⏎</kbd></button></div></div>
      <p class="mut">SELECT, INSERT, UPDATE e DELETE direto nas tuas tabelas. UPDATE e DELETE exigem WHERE, pra não apagar tudo sem querer.</p>
      <div class="sql-box"><pre id="sqlLines" aria-hidden="true">1</pre><div class="sql-edit"><pre id="sqlHi" aria-hidden="true"></pre><textarea id="sqlText" spellcheck="false" aria-label="Consulta SQL" placeholder="SELECT * FROM ${esc(t0)} LIMIT 25"></textarea></div></div>
      <div id="sqlOut"><p class="hint">O resultado aparece aqui em grade.</p></div>
    </div>
    <div class="card"><h2>${I('history',19)}Histórico</h2>
      ${hist.length?hist.slice(0,12).map(h=>`<button class="hist-item mono" data-act="sqlHist" data-q="${esc(h)}">${esc(h)}</button>`).join(''):'<p class="mut">Nenhuma consulta ainda. Executa uma aí em cima.</p>'}
      <h2 style="margin-top:22px">${I('table-2',19)}Tabelas</h2>
      ${cl.tabelas.length?cl.tabelas.map(t=>`<button class="hist-item" data-act="sqlTabela" data-t="${esc(t.id)}">${tile(t.icone,22)}<span>${esc(t.nome)}</span><span class="cnt">${t.registros}</span></button>`).join(''):'<p class="mut">Nenhuma tabela ainda.</p>'}
    </div>
  </div>`;
}
function tabBanco(cl){
  const perm=(t)=>{const p=(cl.permissoes||{})[t.id]||{};return ['c','r','u','d'].map(o=>`<span class="perm ${p[o]?'on':''}" title="${o.toUpperCase()}">${o.toUpperCase()}</span>`).join('')};
  return `<div class="card"><h2>${I('database',19)}Schema do cluster</h2>
    <p class="mut">Cada tabela é um arquivo JSON no repo de dados, com <span class="mono">id</span>, <span class="mono">criado</span> e <span class="mono">atualizado</span> automáticos. As letras no rodapé mostram o que a chave/senha do cluster pode fazer: C criar, R ler, U editar, D apagar.</p>
    ${cl.tabelas.length?`<div class="schema-grid">${cl.tabelas.map(t=>`<div class="schema-card">
      <div class="row between"><a class="row" href="#/c/${esc(cl.id)}/t/${esc(t.id)}">${tile(t.icone,30)}<b>${esc(t.nome)}</b></a><span class="cnt">${t.registros} registros</span></div>
      <div class="schema-fields">
        <div class="sf"><span class="mono">id</span><span class="badge">texto · chave</span></div>
        ${(t.campos||[]).map(f=>`<div class="sf"><span class="mono">${esc(f.nome)}</span><span class="badge">${esc(f.tipo==='numero'?'número':f.tipo)}</span></div>`).join('')||'<p class="hint">Sem campos definidos: aceita qualquer JSON.</p>'}
        <div class="sf"><span class="mono">criado</span><span class="badge">data</span></div>
        <div class="sf"><span class="mono">atualizado</span><span class="badge">data</span></div>
      </div>
      <div class="row between"><span class="hint">Permissões da API</span><span class="perms">${perm(t)}</span></div>
    </div>`).join('')}</div>`:vazio('database','Nenhuma tabela','Cria a primeira tabela pra ver o schema aqui.',`<button class="btn primary" data-act="novaTabela">${I('plus',16)}Nova tabela</button>`)}
  </div>
  <div class="card"><h2>${I('git-branch',19)}Branch e histórico</h2>
    <p class="mut">Branch atual: <span class="mono">main</span> do repo de dados. Cada alteração vira um commit, então o histórico completo tá em <a href="#/c/${esc(cl.id)}/atividade">Logs</a> e os <a href="#/c/${esc(cl.id)}/backups">Backups</a> são exportações desse estado.</p>
  </div>`;
}
async function tabAuth(cl){
  let usuarios=[];
  try{usuarios=(await api('GET',`/clusters/${cl.id}/auth/usuarios`)).usuarios}catch(e){}
  const base=location.origin+'/api/clusters/'+cl.id;
  return `<div class="card"><div class="row between"><h2>${I('fingerprint',19)}Usuários</h2><button class="btn primary" data-act="novoUsuario">${I('plus',16)}Novo usuário</button></div>
    <p class="mut">Login dos teus apps neste cluster. Cadastro e login devolvem um token de 7 dias; com ele, o app lê e escreve respeitando as <a href="#/c/${esc(cl.id)}/crud">permissões</a> de cada tabela.</p>
    ${usuarios.length?`<div class="gw2"><table class="dg crud auth-table"><thead><tr><th>Usuário</th><th>Nome</th><th>Criado</th><th>Último login</th><th></th></tr></thead><tbody>
      ${usuarios.map(u=>`<tr><td>${tile('users',26)}<b>${esc(u.email)}</b></td><td>${esc(u.nome||'—')}</td><td>${fmtD(u.criado)}</td><td>${u.ultimoLogin?fmt(u.ultimoLogin):'nunca'}</td>
      <td class="ck2"><button class="btn sm ic danger-o" data-act="delUsuario" data-id="${esc(u.id)}" data-email="${esc(u.email)}" aria-label="Remover ${esc(u.email)}">${I('trash-2',14)}</button></td></tr>`).join('')}
    </tbody></table></div>`:vazio('users','Nenhum usuário ainda','Cria o primeiro usuário ou deixa teu app cadastrar pela API.',`<button class="btn primary" data-act="novoUsuario">${I('plus',16)}Novo usuário</button>`)}
  </div>
  <div class="card"><h2>${I('terminal',19)}Usar no app</h2>
    <pre class="code">POST ${base}/auth/cadastro   { "email": "...", "senha": "..." }
POST ${base}/auth/login      { "email": "...", "senha": "..." }
GET  ${base}/auth/eu         Authorization: Bearer TOKEN</pre>
    <p class="hint">Senha guardada só como hash. Token assinado com a chave mestra do servidor, expira em 7 dias.</p>
  </div>`;
}
async function tabStorage(cl){
  let buckets=[];
  try{buckets=(await api('GET',`/clusters/${cl.id}/storage`)).buckets}catch(e){}
  const aberto=S.bucket;
  let arquivos=null;
  if(aberto){try{arquivos=(await api('GET',`/clusters/${cl.id}/storage/${aberto}`)).arquivos}catch(e){arquivos=[]}}
  const tam=(n)=>n>1048576?(n/1048576).toFixed(1)+' MB':n>1024?Math.round(n/1024)+' KB':n+' B';
  return `<div class="card"><div class="row between"><h2>${I('hard-drive',19)}Buckets</h2><button class="btn primary" data-act="novoBucket">${I('plus',16)}Novo bucket</button></div>
    <p class="mut">Arquivos de até ~1 MB guardados no repo de dados, junto das tabelas. Bom pra foto, logo, PDF e anexo pequeno.</p>
    ${buckets.length?`<div class="grid">${buckets.map(b=>`<div class="card cl spot bucket-card ${aberto===b.nome?'on':''}">
      <div class="row between">${tile('folder-open',44)}<button class="btn sm ic danger-o" data-act="delBucket" data-b="${esc(b.nome)}" aria-label="Apagar bucket ${esc(b.nome)}">${I('trash-2',14)}</button></div>
      <h3>${esc(b.nome)}</h3><p class="mut">${b.arquivos} ${b.arquivos===1?'arquivo':'arquivos'}</p>
      <button class="btn" data-act="abrirBucket" data-b="${esc(b.nome)}">${aberto===b.nome?'Aberto':'Abrir'}</button>
    </div>`).join('')}</div>`:vazio('hard-drive','Nenhum bucket','Cria um bucket pra guardar arquivos deste cluster.',`<button class="btn primary" data-act="novoBucket">${I('plus',16)}Novo bucket</button>`)}
  </div>
  ${aberto?`<div class="card"><div class="row between"><h2>${I('folder-open',19)}${esc(aberto)}</h2>
    <label class="btn primary" for="upArq">${I('upload',16)}Enviar arquivo</label><input id="upArq" type="file" hidden></div>
    ${arquivos&&arquivos.length?`<div class="gw2"><table class="dg crud"><thead><tr><th>Arquivo</th><th>Tipo</th><th>Tamanho</th><th>Enviado</th><th></th></tr></thead><tbody>
      ${arquivos.map(a=>`<tr><td><b>${esc(a.nome)}</b></td><td class="mut">${esc(a.tipo)}</td><td>${tam(a.tamanho)}</td><td>${fmtD(a.criado)}</td>
      <td class="ck2"><button class="btn sm ic" data-act="baixarArq" data-n="${esc(a.nome)}" aria-label="Baixar ${esc(a.nome)}">${I('download',14)}</button>
      <button class="btn sm ic danger-o" data-act="delArq" data-n="${esc(a.nome)}" aria-label="Apagar ${esc(a.nome)}">${I('trash-2',14)}</button></td></tr>`).join('')}
    </tbody></table></div>`:'<p class="mut">Bucket vazio. Envia o primeiro arquivo.</p>'}
  </div>`:''}`;
}
let RT={timer:null,pausado:false,vistos:new Set()};
function rtStop(){if(RT.timer){clearInterval(RT.timer);RT.timer=null}}
async function tabRealtime(cl){
  let commits=[];
  try{commits=(await api('GET',`/clusters/${cl.id}/atividade`)).commits}catch(e){}
  RT.vistos=new Set(commits.map(c=>c.sha));
  return `<div class="card"><div class="row between"><h2><span class="live-dot"></span>Realtime</h2>
    <div class="row"><span class="badge" id="rtStatus">ao vivo · confere a cada 5s</span>
    <button class="btn" data-act="rtPausa">${I('pause',15)}Pausar</button></div></div>
    <p class="mut">Tudo que muda neste cluster aparece aqui na hora: registro criado, editado, apagado, tabela nova, chave nova. Por baixo é o histórico de commits, conferido a cada 5 segundos.</p>
    <div class="tl" id="rtFeed">${commits.length?commits.map(c=>tlItem(c)).join(''):'<p class="mut">Nada ainda. Cria um registro numa tabela e olha aqui.</p>'}</div>
  </div>`;
}
function tlItem(c,novo){
  return `<div class="tl-i${novo?' novo':''}"><span class="tile sm">${I('git-commit-horizontal',16)}</span>
    <div><b>${esc(traduzCommit(c.mensagem))}</b><p class="mut mono">${esc(c.sha)} · ${fmt(c.data)}</p></div>
    ${novo?'<span class="badge novo-badge">novo</span>':''}</div>`;
}
function rtInit(cl){
  rtStop();RT.pausado=false;
  RT.timer=setInterval(async()=>{
    if(RT.pausado||document.hidden)return;
    try{
      const commits=(await api('GET',`/clusters/${cl.id}/atividade`)).commits;
      const feed=$('#rtFeed');if(!feed){rtStop();return}
      const novos=commits.filter(c=>!RT.vistos.has(c.sha));
      if(novos.length){
        novos.forEach(c=>RT.vistos.add(c.sha));
        feed.insertAdjacentHTML('afterbegin',novos.map(c=>tlItem(c,true)).join(''));
        toast(novos.length===1?'Mudança nova no cluster':novos.length+' mudanças novas no cluster');
      }
    }catch(e){}
  },5000);
}
async function tabWebhooks(cl){
  let hooks=[];
  try{hooks=(await api('GET',`/clusters/${cl.id}/webhooks`)).webhooks}catch(e){}
  return `<div class="card"><div class="row between"><h2>${I('webhook',19)}Webhooks</h2><button class="btn primary" data-act="novoWebhook">${I('plus',16)}Novo webhook</button></div>
    <p class="mut">Quando um registro muda, o Nimbo faz um POST na tua URL com o evento e os dados. Serve pra avisar um bot do Discord, um n8n, o que tu quiser.</p>
    ${hooks.length?hooks.map(w=>`<div class="item"><span class="tile sm">${I('webhook',16)}</span>
      <div class="grow"><b>${esc(w.nome)}</b><p class="mut mono" style="word-break:break-all">${esc(w.url)}</p>
      <p class="hint">${(w.eventos||[]).map(e=>`<span class="badge">${esc(e)}</span>`).join(' ')}</p></div>
      <button class="btn sm ic danger-o" data-act="delWebhook" data-id="${esc(w.id)}" data-nome="${esc(w.nome)}" aria-label="Remover webhook ${esc(w.nome)}">${I('trash-2',14)}</button></div>`).join('')
    :vazio('webhook','Nenhum webhook','Cria um pra receber aviso quando os dados mudarem.',`<button class="btn primary" data-act="novoWebhook">${I('plus',16)}Novo webhook</button>`)}
  </div>`;
}
async function tabAdvisors(cl){
  let adv=[];
  try{adv=(await api('GET',`/clusters/${cl.id}/advisors`)).advisors}catch(e){}
  const ic={aviso:['circle-alert','adv-aviso'],info:['shield-check','adv-info']};
  return `<div class="card"><h2>${I('shield-check',19)}Advisors</h2>
    <p class="mut">Checagens automáticas de segurança e organização deste cluster, igual ao Supabase, mas falando a tua língua.</p>
    ${adv.length?adv.map(a=>`<div class="item adv ${ic[a.nivel][1]}"><span class="tile sm">${I(ic[a.nivel][0],16)}</span>
      <div class="grow"><b>${esc(a.titulo)}</b><p class="mut">${esc(a.detalhe)}</p></div>
      <a class="btn sm" href="#/c/${esc(cl.id)}/${esc(a.aba)}">Resolver</a></div>`).join('')
    :`<div class="vazio">${I('shield-check',34)}<h3>Tudo certo por aqui</h3><p class="mut">Nenhum aviso de segurança ou organização neste cluster.</p></div>`}
  </div>`;
}
async function tabBackups(cl){
  let commits=[];
  try{commits=(await api('GET',`/clusters/${cl.id}/atividade`)).commits}catch(e){}
  return `<div class="card"><div class="row between"><h2>${I('archive',19)}Backups</h2>
    <button class="btn primary" data-act="expCluster">${I('download',16)}Baixar backup agora</button></div>
    <p class="mut">O backup é o JSON completo do cluster, tabelas e registros. E como cada alteração vira commit no GitHub, o histórico abaixo é a tua linha do tempo: dá pra ver exatamente o que mudou e quando.</p>
    <div class="quick">${cl.tabelas.map(t=>`<button class="btn" data-act="expTabela" data-t="${esc(t.id)}">${I('download',15)}${esc(t.nome)} (JSON)</button>`).join('')}</div>
  </div>
  <div class="card"><h2>${I('history',19)}Linha do tempo</h2>
    <div class="tl">${commits.length?commits.map(c=>tlItem(c)).join(''):'<p class="mut">Nenhuma alteração registrada ainda.</p>'}</div>
  </div>`;
}
function tabConfig(cl){
  IT={icone:cl.icone};
  return `<div class="card"><h2>${I('settings',19)}Geral</h2>
    <form id="fConfig" autocomplete="off">
      <label>Nome do cluster<input name="nome" value="${esc(cl.nome)}" required maxlength="48"></label>
      <p class="hint">O endereço continua <span class="mono">${esc(cl.id)}</span>, mudar o nome não quebra a API.</p>
      <div class="pick">${picker(cl.icone)}</div>
      <div class="row end"><button class="btn primary">${I('save',16)}Salvar</button></div>
    </form>
  </div>
  <div class="card"><h2>${I('plug',19)}API</h2>
    <p class="mut">URL base deste cluster:</p>
    <pre class="code">${location.origin}/api/clusters/${esc(cl.id)}</pre>
    <div class="quick"><a class="btn" href="#/c/${esc(cl.id)}/chaves">${I('key-round',15)}Chaves de API</a>
    <a class="btn" href="#/c/${esc(cl.id)}/conectar">${I('terminal',15)}Exemplos de conexão</a>
    <button class="btn" data-act="connect">${I('plug',15)}Connect</button></div>
  </div>
  <div class="card danger-zone"><h2>${I('circle-alert',19)}Zona de perigo</h2>
    <p class="mut">Duplicar cria uma cópia completa com outro nome. Apagar remove o cluster, as tabelas e os registros do repo de dados.</p>
    <div class="quick"><button class="btn" data-act="dupCluster">${I('copy',15)}Duplicar cluster</button>
    <button class="btn danger-o" data-act="delCluster">${I('trash-2',15)}Apagar cluster</button></div>
  </div>`;
}

/* ---------- editor de tabela (grade) ---------- */
const TIPO_IC={texto:'type',numero:'hash',booleano:'toggle-left',data:'calendar-days'};
function fieldInput(c,i,v){
  const nm='c_'+i;
  if(c.tipo==='booleano')return `<label><span class="t">${I(TIPO_IC[c.tipo],13)}${esc(c.nome)}</span><span class="bool-linha"><input type="checkbox" class="cb cb-g" name="${nm}"${v?' checked':''}><span class="bool-txt">${v?'sim':'não'}</span></span></label>`;
  const ty=c.tipo==='numero'?'number':c.tipo==='data'?'date':'text';
  return `<label><span class="t">${I(TIPO_IC[c.tipo]||'type',13)}${esc(c.nome)}</span><input name="${nm}" type="${ty}"${c.tipo==='numero'?' step="any"':''} value="${esc(v==null?'':String(v).slice(0,10))}"></label>`;
}
function colunas(){
  const campos=T.meta.campos||[];
  if(campos.length)return campos;
  const nomes=[...new Set(T.data.registros.flatMap(r=>Object.keys(r)))].filter(k=>!['id','criado','atualizado'].includes(k));
  return nomes.map(n=>({nome:n,tipo:'texto'}));
}
function cel(v){
  if(v===true)return '<span class="badge gr">sim</span>';
  if(v===false)return '<span class="badge">não</span>';
  if(v==null||v==='')return '<span class="nul">NULL</span>';
  return esc(typeof v==='object'?JSON.stringify(v):v);
}
function paintRegs(){
  const box=$('#regs');if(!box)return;
  const cols=colunas(),d=T.data;
  const bulk=T.sel.size?`<div class="bulk">${I('list-checks',16)}<b>${T.sel.size} selecionado${T.sel.size>1?'s':''}</b><button class="btn sm danger-o" data-act="delSel">${I('trash-2',14)}Apagar</button><button class="btn sm" data-act="expSel">${I('download',14)}Exportar JSON</button><button class="btn-link" data-act="limparSel">Limpar</button></div>`:'';
  if(!d.registros.length){
    box.innerHTML=bulk+`<div class="te-vazio">${vazio(T.q||T.filtro?'search-x':'inbox',T.q||T.filtro?'Nada encontrado':'Sem registros',T.q||T.filtro?'Tente outro termo ou limpe o filtro.':(cols.length?'Adicione o primeiro registro desta tabela.':'Defina os campos da tabela e adicione o primeiro registro.'),T.q||T.filtro?'':`<button class="btn primary add" data-act="abrirReg">${I('plus',17)}Novo registro</button>`)}</div>`;
    return;
  }
  const ini=d.offset+1,fim=d.offset+d.registros.length;
  const seta=c=>T.ordem===c?I('arrow-up',13):T.ordem==='-'+c?I('arrow-down',13):I('arrow-up-down',13);
  box.innerHTML=bulk+`<div class="gw"><table class="dg"><thead><tr>
    <th class="ck"><input type="checkbox" class="cb" id="selAll" aria-label="Selecionar página"></th><th class="rn">#</th>
    ${cols.map(c=>`<th><button class="ch" data-act="ordenar" data-c="${esc(c.nome)}" title="Ordenar por ${esc(c.nome)}">${I(TIPO_IC[c.tipo]||'type',14)}${esc(c.nome)}${seta(c.nome)}</button></th>`).join('')}
    <th><button class="ch" data-act="ordenar" data-c="criado">${I('calendar-days',14)}criado${seta('criado')}</button></th>
    <th class="add"><button class="btn sm ic ghost" data-act="novoCampo" aria-label="Adicionar campo" title="Adicionar campo">${I('plus',15)}</button></th></tr></thead>
    <tbody>${d.registros.map((r,k)=>`<tr style="--i:${k}" class="${T.sel.has(r.id)?'sel':''}">
      <td class="ck"><input type="checkbox" class="cb selRow" data-id="${esc(r.id)}"${T.sel.has(r.id)?' checked':''} aria-label="Selecionar registro"></td>
      <td class="rn">${d.offset+k+1}</td>
      ${cols.map(c=>`<td class="cell" data-id="${esc(r.id)}" data-campo="${esc(c.nome)}" data-tipo="${esc(c.tipo)}" title="Clique para editar">${cel(r[c.nome])}</td>`).join('')}
      <td class="mut">${fmt(r.criado)}</td>
      <td class="act"><button class="btn sm ic ghost" data-act="abrirReg" data-id="${esc(r.id)}" aria-label="Abrir registro">${I('pencil',15)}</button></td></tr>`).join('')}
    </tbody></table></div>
  <div class="te-foot"><span>Mostrando <b>${ini}–${fim}</b> de <b>${d.total.toLocaleString('pt-BR')}</b> · cada alteração vira um commit</span>
    <span class="row"><label class="pag-lim">Por página <select id="limSel">${[10,25,50,100].map(n=>`<option value="${n}"${T.limit===n?' selected':''}>${n}</option>`).join('')}</select></label>
    <button class="btn sm back" data-act="pag" data-d="-1"${d.offset===0?' disabled':''}>${I('chevron-left',15)}Anterior</button>
    <button class="btn sm go" data-act="pag" data-d="1"${fim>=d.total?' disabled':''}>Próxima${I('chevron-right',15)}</button></span></div>`;
}
async function carregaRegs(){
  const q=new URLSearchParams({limit:T.limit,offset:T.offset,ordem:T.ordem});
  if(T.q)q.set('q',T.q);
  if(T.filtro)q.set(T.filtro.campo,T.filtro.op+'.'+T.filtro.valor);
  T.data=await api('GET',`/clusters/${T.c}/tabelas/${T.t}/registros?${q}`);
  paintRegs();
}
async function vTabela([c,t],vivo){
  app.innerHTML=shell(skel,'clusters');
  const cl=await apiR('GET','/clusters/'+c);if(!vivo())return;
  S.cl=cl;S.ips=[...(cl.ips||[])];
  const meta=await apiR('GET',`/clusters/${c}/tabelas/${t}`);if(!vivo())return;
  T={c,t,meta,q:'',filtro:null,ordem:'-criado',offset:0,limit:25,sel:new Set(),data:{registros:[],total:0,offset:0}};
  T.data=await api('GET',`/clusters/${c}/tabelas/${t}/registros?limit=25&ordem=-criado`);if(!vivo())return;
  const cols=colunas();
  app.innerHTML=shell(`
    <div class="te-top"><div class="row ttl">${tile(meta.icone,40)}<h2>${esc(meta.nome)}</h2><span class="badge sky" id="cnt">${meta.registros} registros</span><span class="mut mono te-rota">/clusters/${esc(c)}/tabelas/${esc(t)}</span></div>
      <div class="row te-acoes"><button class="btn sm" data-act="histTabela">${I('history',15)}Histórico</button>
      <button class="btn sm" data-act="campos">${I('columns-3',15)}Campos</button>
      <button class="btn sm danger-o" data-act="delTabela">${I('trash-2',15)}Apagar tabela</button></div></div>
    <div class="tb">
      <span class="inp">${I('search',16)}<input id="busca" placeholder="Buscar…" aria-label="Buscar em ${esc(meta.nome)}" autocomplete="off"></span>
      <span class="pw"><button class="btn sm" data-act="toggleFiltro">${I('filter',15)}Filtrar</button>
        <span class="pop" id="popFiltro">
          <div class="fr"><select id="fCampo">${cols.map(x=>`<option value="${esc(x.nome)}">${esc(x.nome)}</option>`).join('')}</select>
          <select id="fOp"><option value="eq">é igual a</option><option value="neq">é diferente de</option><option value="gt">maior que</option><option value="gte">maior ou igual</option><option value="lt">menor que</option><option value="lte">menor ou igual</option><option value="ilike">contém</option></select></div>
          <div class="fr"><input id="fValor" placeholder="valor"><button class="btn sm primary" data-act="aplicarFiltro">Aplicar</button></div>
          <p class="hint">Filtro da API v2: <span class="mono">?campo=operador.valor</span></p>
        </span></span>
      <span id="filtroChip"></span>
      <span class="grow"></span>
      <span class="pw te-menu"><button class="btn sm" data-act="toggleMenuTabela" aria-label="Mais ações">${I('ellipsis',16)}</button>
        <span class="pop menu-pop" id="popMenu">
          <button class="mi" data-act="histTabela">${I('history',15)}Histórico</button>
          <button class="mi" data-act="campos">${I('columns-3',15)}Campos</button>
          <label class="mi" for="impRegs">${I('upload',15)}Importar</label>
          <button class="mi" data-act="exp" data-f="csv">${I('file-spreadsheet',15)}Exportar CSV</button>
          <button class="mi" data-act="exp" data-f="json">${I('file-json',15)}Exportar JSON</button>
          <button class="mi rd" data-act="delTabela">${I('trash-2',15)}Apagar tabela</button>
        </span></span>
      <label class="btn sm sec" for="impRegs">${I('upload',15)}Importar</label><input id="impRegs" type="file" accept=".json,.csv" hidden>
      <button class="btn sm sec" data-act="exp" data-f="csv">${I('file-spreadsheet',15)}CSV</button>
      <button class="btn sm sec" data-act="exp" data-f="json">${I('file-json',15)}JSON</button>
      <button class="btn sm primary add btn-registro" data-act="abrirReg">${I('plus',15)}Registro</button>
    </div>
    <div id="regs" class="te-body"></div>`,'clusters',{cl,aba:'tabelas',tabela:t,wide:true});
  paintRegs();
}
function drawerReg(id){
  closeDrawer();
  const rec=id?T.data.registros.find(r=>r.id===id)||{}:{};
  const campos=T.meta.campos||[];
  const form=campos.length?campos.map((c,i)=>fieldInput(c,i,rec[c.nome])).join('')
    :`<label><span class="t">${I('braces',13)}Registro (JSON)</span><textarea name="json" class="mono">${esc(id?JSON.stringify(Object.fromEntries(Object.entries(rec).filter(([k])=>!['id','criado','atualizado'].includes(k))),null,2):'{}')}</textarea></label>`;
  const ov=document.createElement('div');ov.className='drawer-ov';ov.addEventListener('click',closeDrawer);
  const d=document.createElement('aside');d.className='drawer';d.setAttribute('role','dialog');d.setAttribute('aria-modal','true');
  d.innerHTML=`<div class="row" style="justify-content:space-between"><h3>${id?'Editar registro':'Novo registro'}</h3><button class="btn sm ic ghost" data-act="fecharDrawer" aria-label="Fechar">${I('x',16)}</button></div>
    ${id?`<p class="hint mono">id ${esc(rec.id)}<br>criado ${fmt(rec.criado)} · atualizado ${fmt(rec.atualizado)}</p>`:'<p class="mut">Preencha os campos. O id e as datas são gerados pela API.</p>'}
    <form id="fReg" data-id="${esc(id||'')}">${form}
    <div class="row end">${id?`<button type="button" class="btn danger-o" data-act="delReg" data-id="${esc(id)}">${I('trash-2',15)}Apagar</button>`:''}<span class="grow"></span><button type="button" class="btn" data-act="fecharDrawer">Cancelar</button><button class="btn primary">${I('check',16)}Salvar</button></div></form>`;
  document.body.append(ov,d);
  const f=d.querySelector('input:not([type=checkbox]),textarea');if(f)setTimeout(()=>f.focus(),80);
}

/* ---------- status e docs ---------- */
async function vStatus(_,vivo){
  app.innerHTML=shell(head('Status da API','Saúde do Nimbo e do GitHub',null,'activity')+skel,'status');
  const s=await api('GET','/status');if(!vivo())return;
  const g=s.github||{};const pct=g.limite?Math.round(100*g.restantes/g.limite):0;
  app.innerHTML=shell(`${head('Status da API','Saúde do Nimbo e do GitHub',`<button class="btn" data-act="recarregar">${I('refresh-cw',16)}Atualizar</button>`,'activity')}
  <div class="kv stg">
    <section class="card" style="--i:0"><p class="mut">API</p><div class="big"><span class="dot"></span>Online</div><p class="hint">Versão ${esc(s.versao)}</p></section>
    <section class="card" style="--i:1"><p class="mut">Repositório de dados</p><div class="big"><span class="dot${g.ok?'':' off'}"></span>${g.ok?'Conectado':'Com problema'}</div><p class="hint mono">${esc(g.repo||g.erro||'')}${g.privado===false?' · PÚBLICO, torne privado':g.privado?' · privado':''}</p></section>
    <section class="card" style="--i:2"><p class="mut">Requisições restantes no GitHub</p><div class="big" data-count="${g.restantes||0}">0</div><div class="bar"><i style="width:${pct}%"></i></div><p class="hint">${pct}% do limite${g.reinicia?' · reinicia em '+fmt(g.reinicia):''}</p></section>
    <section class="card" style="--i:3"><p class="mut">Seu IP</p><div class="big mono" style="font-size:26px">${esc(s.seuIp||'—')}</div><p class="hint">Use para autorizar este endereço em um cluster.</p></section>
  </div>`,'status');
  countUp();
}
const ROTAS=[
 ['Clusters',[['GET','/clusters','Lista os clusters','mestra'],['POST','/clusters','Cria cluster (nome, icone, senha, ips, tabelas)','mestra'],['GET','/clusters/:c','Detalhe do cluster e suas tabelas','mestra ou senha+IP'],['PATCH','/clusters/:c','Renomeia ou troca o ícone','mestra'],['DELETE','/clusters/:c','Apaga o cluster e tudo dentro','mestra'],['POST','/clusters/:c/duplicar','Duplica cluster e tabelas','mestra'],['GET','/clusters/:c/estatisticas','Totais e registros por tabela','mestra ou senha+IP'],['GET','/clusters/:c/atividade','Commits do cluster','mestra'],['GET','/clusters/:c/exportar','Baixa o cluster inteiro em JSON','mestra'],['POST','/clusters/:c/importar','Importa tabelas e registros','mestra'],['GET','/clusters/:c/openapi','Esquema OpenAPI do cluster','mestra ou senha+IP'],['POST','/clusters/:c/consulta','Consulta com filtros em JSON','R']]],
 ['Senha, IPs, permissões e chaves',[['PATCH','/clusters/:c/senha','Troca a senha','mestra'],['PUT','/clusters/:c/ips','Define os IPs autorizados','mestra'],['PUT','/clusters/:c/permissoes','Define CRUD por tabela','mestra'],['GET','/clusters/:c/chaves','Lista as chaves de API','mestra'],['POST','/clusters/:c/chaves','Cria chave (leitura ou escrita)','mestra'],['DELETE','/clusters/:c/chaves/:id','Revoga uma chave','mestra']]],
 ['Tabelas',[['GET','/clusters/:c/tabelas','Lista tabelas','mestra ou senha+IP'],['POST','/clusters/:c/tabelas','Cria tabela (nome, icone, campos)','mestra'],['GET','/clusters/:c/tabelas/:t','Esquema da tabela','R'],['PATCH','/clusters/:c/tabelas/:t','Muda nome, ícone ou campos','mestra'],['DELETE','/clusters/:c/tabelas/:t','Apaga a tabela','mestra'],['POST','/clusters/:c/tabelas/:t/duplicar','Duplica a tabela','mestra'],['GET','/clusters/:c/tabelas/:t/esquema','Campos com id e datas','R'],['GET','/clusters/:c/tabelas/:t/estatisticas','Preenchidos, distintos, min/média/max','R'],['POST','/clusters/:c/tabelas/:t/campos','Adiciona um campo','mestra'],['PATCH','/clusters/:c/tabelas/:t/campos/:nome','Renomeia ou muda o tipo','mestra'],['DELETE','/clusters/:c/tabelas/:t/campos/:nome','Remove um campo','mestra']]],
 ['Registros',[['GET','/clusters/:c/tabelas/:t/registros','Lista (?limit ?offset ?ordem ?q ?campo=eq.valor)','R'],['POST','/clusters/:c/tabelas/:t/registros','Cria um ou vários (?upsert=campo)','C'],['POST','/clusters/:c/tabelas/:t/registros/lote','Cria até 500 num commit só','C'],['PATCH','/clusters/:c/tabelas/:t/registros','Atualiza em lote com filtro','U'],['DELETE','/clusters/:c/tabelas/:t/registros','Apaga em lote com filtro','D'],['GET','/clusters/:c/tabelas/:t/registros/:rid','Lê um registro','R'],['PATCH','/clusters/:c/tabelas/:t/registros/:rid','Edita campos','U'],['DELETE','/clusters/:c/tabelas/:t/registros/:rid','Apaga','D'],['GET','/clusters/:c/tabelas/:t/registros/contagem','Conta com filtros','R'],['GET','/clusters/:c/tabelas/:t/registros/agregar','count, sum, avg, min, max','R']]],
 ['SQL, Auth, Storage e mais',[['POST','/clusters/:c/sql','SELECT, INSERT, UPDATE, DELETE nas tabelas','CRUD'],['POST','/clusters/:c/auth/cadastro','Cadastra usuário do app e devolve token','público'],['POST','/clusters/:c/auth/login','Login do usuário, token de 7 dias','público'],['GET','/clusters/:c/auth/eu','Usuário do token','Bearer'],['GET','/clusters/:c/auth/usuarios','Lista usuários do Auth','mestra'],['DELETE','/clusters/:c/auth/usuarios/:id','Remove usuário','mestra'],['GET','/clusters/:c/storage','Lista buckets','mestra'],['POST','/clusters/:c/storage','Cria bucket','mestra'],['GET','/clusters/:c/storage/:bucket','Lista arquivos','mestra'],['POST','/clusters/:c/storage/:bucket','Envia arquivo em base64 (até ~1 MB)','mestra'],['GET','/clusters/:c/storage/:bucket/:arquivo','Baixa o arquivo','mestra'],['DELETE','/clusters/:c/storage/:bucket/:arquivo','Apaga o arquivo','mestra'],['GET','/clusters/:c/webhooks','Lista webhooks','mestra'],['POST','/clusters/:c/webhooks','Cria webhook de registro','mestra'],['DELETE','/clusters/:c/webhooks/:id','Remove webhook','mestra'],['GET','/clusters/:c/advisors','Checagens de segurança','mestra']]],
 ['Extras',[['GET','/clusters/:c/tabelas/:t/busca?q=','Filtra registros por texto','R'],['GET','/clusters/:c/tabelas/:t/exportar?formato=json|csv','Baixa tudo','R'],['GET','/clusters/:c/tabelas/:t/historico','Commits como versões','R'],['GET','/saude','Saúde pública da API','—'],['GET','/status','Saúde e limite do GitHub','mestra']]]
];
function vDocs(){
  const bs=String.fromCharCode(92);
  const ex=['<b>x-api-key</b>: chave mestra (painel e administração)','<b>apikey</b>: chave do cluster (leitura ou escrita)','<b>x-cluster-password</b>: senha do cluster, de um IP autorizado','<b>Authorization: Bearer</b>: token de usuário do Auth do cluster','','curl '+esc(location.origin)+'/api/clusters/meu-negocio/tabelas/clientes/registros '+bs,"  -H 'apikey: nmb_SUA-CHAVE'"].join('\n');
  S.pg={metodo:'GET'};
  app.innerHTML=shell(`${head('API e rotas','Documentação',null,'book-open')}
  <div class="stg">
    <section class="card" style="--i:0;margin-bottom:22px"><h2>${I('play',21)}Playground</h2><p class="mut">Testa qualquer rota com a chave mestra, direto daqui.</p>
      <div class="pgr"><div>
        <div class="seg" id="pgSeg">${['GET','POST','PATCH','PUT','DELETE'].map(m=>`<button type="button" class="${m==='GET'?'on':''}" data-act="pgMetodo" data-m="${m}">${m}</button>`).join('')}</div>
        <label style="margin-top:14px">Rota<span class="inp">${I('terminal',16)}<input id="pgRota" class="mono" value="/clusters" spellcheck="false"></span></label>
        <label id="pgCorpoLbl" hidden>Corpo JSON<textarea id="pgCorpo" class="mono" placeholder="{ }"></textarea></label>
        <div class="row" style="margin-top:14px"><button class="btn primary go" data-act="pgEnviar">${I('play',16)}Enviar</button>
        <select id="pgPreset" style="width:auto"><option value="">Exemplos…</option><option value="GET|/status|">Status</option><option value="GET|/clusters|">Listar clusters</option><option value="GET|/saude|">Saúde</option></select></div>
      </div>
      <div><div class="row" style="justify-content:space-between"><b>Resposta</b><span id="pgStatus"></span></div><pre class="res" id="pgRes">A resposta aparece aqui.</pre></div></div>
    </section>
    <section class="card" style="--i:1;margin-bottom:22px"><h2>${I('key-round',21)}Autenticação</h2><p class="mut">Quatro jeitos de entrar, do mais forte para o mais limitado.</p><pre>${ex}</pre></section>
    ${ROTAS.map(([g,rs],k)=>`<section class="card rotas" style="--i:${k+2}"><h3>${g}</h3>${rs.map(([m,p,d,a])=>`<div class="rota"><span class="met ${m}">${m}</span><span class="mono">/api${esc(p)}</span><span class="mut">${esc(d)}</span><span class="badge">${esc(a)}</span></div>`).join('')}</section>`).join('')}
  </div><p class="mut">Permissões: C criar, R ler, U editar, D apagar. Versão completa com exemplos no <a href="https://github.com/diego-dev-oficial/nimbo/blob/main/API.md" target="_blank" rel="noopener">API.md do repositório</a>.</p>`,'docs');
}

/* ---------- roteador ---------- */
const ROTAS_UI=[[/^\/?$/,(a,v)=>store.get(KEY)?vClusters(a,v):vInicio()],[/^\/inicio$/,vInicio],[/^\/login$/,vLogin],[/^\/novo$/,vNovo],[/^\/c\/([a-z0-9-]+)(?:\/(visao|tabelas|chaves|conectar|atividade|senha|ips|crud|sql|banco|auth|storage|realtime|webhooks|advisors|backups|config))?$/,vCluster],[/^\/c\/([a-z0-9-]+)\/t\/([a-z0-9-]+)$/,vTabela],[/^\/docs$/,vDocs]];
let seq=0;
async function render(){
  const my=++seq;const h=location.hash.replace(/^#/,'')||'/';
  closeModal();closeDrawer();rtStop();
  if(!store.get(KEY)&&h!=='/login'&&h!=='/'&&h!=='/docs'&&h!=='/inicio'){location.hash='#/';return}
  if(store.get(KEY)&&h==='/login'){location.hash='#/';return}
  for(const [re,fn] of ROTAS_UI){
    const m=h.match(re);if(!m)continue;
    try{await fn(m.slice(1),()=>my===seq)}catch(e){
      if(my!==seq)return;
      if(e.status===401){store.del(KEY);location.hash='#/login';return}
      app.innerHTML=shell(vazio('circle-alert','Algo deu errado',e.message,`<button class="btn" data-act="recarregar">${I('rotate-ccw',17)}Tentar de novo</button>`),'clusters');
    }
    return;
  }
  app.innerHTML=shell(vazio('compass','Página não encontrada','Esse endereço não existe no painel.',`<a class="btn" href="#/">Voltar ao início</a>`),'clusters');
}
addEventListener('hashchange',render);
render();

/* ---------- ações ---------- */
function modalTabela(){
  IT={icone:'package'};
  modal(`<h3>Nova tabela</h3><form id="fTabela" autocomplete="off"><label>Nome<input name="nome" required maxlength="48" placeholder="clientes"></label><div class="pick">${picker(IT.icone)}</div><label>Campos<input name="campos" class="mono" placeholder="nome, email, idade:numero, ativo:booleano"></label><p class="hint">Tipos: texto (padrão), numero, booleano, data.</p><div class="row end"><button type="button" class="btn" data-act="fechar">Cancelar</button><button class="btn primary">${I('plus',17)}Criar tabela</button></div></form>`);
}
function modalCampos(){
  const campos=T.meta.campos||[];
  const linhas=campos.length?campos.map((c,i)=>`<div class="fr2" data-i="${i}"><input class="mono" name="n${i}" value="${esc(c.nome)}" aria-label="Nome do campo"><select name="t${i}">${['texto','numero','booleano','data'].map(t=>`<option value="${t}"${c.tipo===t?' selected':''}>${t}</option>`).join('')}</select><button type="button" class="btn sm ic danger-o" data-act="delCampo" data-nome="${esc(c.nome)}" aria-label="Remover campo ${esc(c.nome)}">${I('trash-2',14)}</button></div>`).join('')
    :'<p class="hint">Sem campos definidos. Registros são editados como JSON.</p>';
  modal(`<h3>Campos da tabela</h3><p class="mut">Renomear migra os dados dos registros. Remover apaga o campo do esquema.</p><form id="fCampos">${linhas}<div class="row end"><button type="button" class="btn" data-act="novoCampo">${I('plus',15)}Adicionar campo</button><span class="grow"></span><button type="button" class="btn" data-act="fechar">Cancelar</button><button class="btn primary">${I('check',16)}Salvar</button></div></form>`,true);
}
const actions={
  demo(){store.set(KEY,'demo');location.hash='#/'},
  iniSec(el){const t=document.getElementById(el.dataset.sec);if(t)t.scrollIntoView({behavior:'smooth'})},
  recarregar(){render()},
  fechar(){closeModal()},
  fecharDrawer(){closeDrawer()},
  olho(el){const i=el.closest('.inp').querySelector('input');const show=i.type==='password';i.type=show?'text':'password';el.innerHTML=I(show?'eye-off':'eye',17)},
  pickIcon(el){IT.icone=el.dataset.c;el.closest('.pick').innerHTML=picker(IT.icone);if($('#prev'))$('#prev').innerHTML=wzPrev()},
  addIp(){const i=$('#ipIn');const v=i.value.trim();if(!v)return;if(!validIp(v)){toast('IP inválido','erro');shake(i);return}const a=ipState();if(!a.includes(v))a.push(v);i.value='';paintIps();if($('#prev'))$('#prev').innerHTML=wzPrev()},
  rmIp(el){ipState().splice(+el.dataset.i,1);paintIps();if($('#prev'))$('#prev').innerHTML=wzPrev()},
  async meuIp(){try{const s=await api('GET','/status');const a=ipState();if(s.seuIp&&!a.includes(s.seuIp))a.push(s.seuIp);paintIps();if($('#prev'))$('#prev').innerHTML=wzPrev()}catch(e){toast(e.message,'erro')}},
  addTb(){const i=$('#tbIn');const v=i.value.trim();if(!v)return;if(!slug(v))return toast('Nome inválido','erro');if(!N.tabelas.some(t=>slug(t)===slug(v)))N.tabelas.push(v);i.value='';paintTbs();$('#prev').innerHTML=wzPrev()},
  rmTb(el){N.tabelas.splice(+el.dataset.i,1);paintTbs();$('#prev').innerHTML=wzPrev()},
  wzNext(){
    if(N.step===0&&!slug(N.nome)){toast('Informe um nome para o cluster','erro');const i=$('input[name=nome]');shake(i);if(i)i.focus();return}
    if(N.step===1&&N.senha.length<8){toast('A senha precisa ter ao menos 8 caracteres','erro');const i=$('input[name=senha]');shake(i);if(i)i.focus();return}
    N.step++;wzDraw();
  },
  wzBack(){N.step--;wzDraw(true)},
  async wzCriar(el){
    try{await busy(el,()=>api('POST','/clusters',{nome:N.nome.trim(),icone:N.icone,senha:N.senha,ips:N.ips,tabelas:N.tabelas}));sucesso(slug(N.nome))}
    catch(e){toast(e.message,'erro')}
  },
  novaTabela(){modalTabela()},
  async salvarIps(el){
    const inp=$('#ipIn');const v=inp?inp.value.trim():'';
    if(v){if(!validIp(v)){toast('IP inválido','erro');shake(inp);return}if(!S.ips.includes(v))S.ips.push(v);inp.value='';paintIps()}
    try{await busy(el,()=>api('PUT',`/clusters/${S.cl.id}/ips`,{ips:S.ips}));toast('IPs salvos')}catch(e){toast(e.message,'erro')}
  },
  async salvarCrud(el){
    const p={};document.querySelectorAll('.cb[data-t]').forEach(c=>{const t=c.dataset.t;p[t]=p[t]||{};p[t][c.dataset.op]=c.checked});
    try{await busy(el,()=>api('PUT',`/clusters/${S.cl.id}/permissoes`,{permissoes:p}));toast('Permissões salvas')}catch(e){toast(e.message,'erro')}
  },
  snip(el){S.snip=el.dataset.k;el.parentElement.querySelectorAll('button').forEach(b=>b.classList.toggle('on',b===el));$('#snipTxt').textContent=S.snips[S.snip]},
  copiarSnip(el){navigator.clipboard.writeText(S.snips[S.snip]).then(()=>{el.innerHTML=I('check',15)+'Copiado';setTimeout(()=>{el.innerHTML=I('copy',15)+'Copiar'},1600)}).catch(()=>toast('Não foi possível copiar','erro'))},
  copiarOpenapi(){navigator.clipboard.writeText(location.origin+`/api/clusters/${S.cl.id}/openapi`).then(()=>toast('URL do OpenAPI copiada')).catch(()=>toast('Não foi possível copiar','erro'))},
  async revogarChave(el){
    if(!await confirmar('Revogar chave',`A chave "${el.dataset.nome}" para de funcionar na hora.`,'Revogar',true))return;
    try{await api('DELETE',`/clusters/${S.cl.id}/chaves/${el.dataset.id}`);toast('Chave revogada');render()}catch(e){toast(e.message,'erro')}
  },
  dupCluster(){
    modal(`<h3>Duplicar cluster</h3><p class="mut">Copia tabelas e registros para um cluster novo, com senha própria.</p><form id="fDupCluster"><label>Nome do novo cluster<input name="nome" required maxlength="48" placeholder="${esc(S.cl.nome)} cópia"></label><label>Senha do novo cluster<input name="senha" type="password" class="mono" minlength="8" required autocomplete="new-password"></label><label class="check-linha"><input type="checkbox" class="cb" name="copiarIps"> Copiar IPs autorizados</label><div class="row end"><button type="button" class="btn" data-act="fechar">Cancelar</button><button class="btn primary">${I('copy',16)}Duplicar</button></div></form>`);
  },
  dupTabela(el){
    const t=el.dataset.t||T.t;
    modal(`<h3>Duplicar tabela</h3><form id="fDupTabela" data-t="${esc(t)}"><label>Nome da nova tabela<input name="nome" required maxlength="48" placeholder="${esc(t)}-copia"></label><label class="check-linha"><input type="checkbox" class="cb" name="semDados"> Só a estrutura, sem registros</label><div class="row end"><button type="button" class="btn" data-act="fechar">Cancelar</button><button class="btn primary">${I('copy',16)}Duplicar</button></div></form>`);
  },
  async sqlRun(){
    const ta=$('#sqlText'),out=$('#sqlOut');if(!ta||!out)return;
    const sql=ta.value.trim();if(!sql){toast('Escreve uma consulta primeiro','erro');return}
    out.innerHTML='<p class="hint">Executando…</p>';
    const t0=performance.now();
    try{
      const r=await api('POST',`/clusters/${S.cl.id}/sql`,{sql});
      const ms=Math.round(performance.now()-t0);
      const hist=JSON.parse(store.get('nimbo.sqlhist.'+S.cl.id)||'[]');
      store.set('nimbo.sqlhist.'+S.cl.id,JSON.stringify([sql,...hist.filter(h=>h!==sql)].slice(0,20)));
      if(r.comando==='SELECT'){
        out.innerHTML=`<p class="hint">${r.total} ${r.total===1?'linha':'linhas'} · ${ms} ms</p>
        <div class="gw2 sql-res"><table class="dg"><thead><tr>${r.colunas.map(c=>`<th>${esc(c)}</th>`).join('')}</tr></thead>
        <tbody>${r.linhas.length?r.linhas.map(l=>`<tr>${r.colunas.map(c=>`<td>${cel(l[c])}</td>`).join('')}</tr>`).join(''):`<tr><td colspan="${r.colunas.length}" class="mut">Nenhuma linha.</td></tr>`}</tbody></table></div>`;
      }else{
        out.innerHTML=`<div class="sql-ok">${I('circle-check',20)}<b>${r.comando} ok</b><span>${r.afetados} ${r.afetados===1?'registro afetado':'registros afetados'} · ${ms} ms</span></div>`;
      }
    }catch(e){out.innerHTML=`<div class="sql-erro">${I('circle-alert',20)}<span>${esc(e.message)}</span></div>`}
  },
  sqlHist(el){const ta=$('#sqlText');if(ta){ta.value=el.dataset.q;ta.dispatchEvent(new Event('input'));ta.focus()}},
  sqlTabela(el){const ta=$('#sqlText');if(ta){ta.value=`SELECT * FROM ${el.dataset.t} LIMIT 25`;ta.dispatchEvent(new Event('input'));actions.sqlRun()}},
  novoUsuario(){
    modal(`<h3>Novo usuário</h3><form id="fUsuario" autocomplete="off">
      <label>Nome<input name="nome" maxlength="80" placeholder="Marina"></label>
      <label>E-mail<input name="email" type="email" required placeholder="marina@loja.com"></label>
      <label>Senha<input name="senha" type="password" required minlength="6" autocomplete="new-password"></label>
      <p class="hint">Guardada só como hash. O usuário entra pelo teu app com e-mail e senha.</p>
      <div class="row end"><button type="button" class="btn" data-act="fechar">Cancelar</button><button class="btn primary">${I('plus',16)}Criar usuário</button></div></form>`);
  },
  async delUsuario(el){
    if(!await confirmar('Remover usuário',`O usuário ${el.dataset.email} perde o acesso na hora.`,'Remover',true))return;
    try{await api('DELETE',`/clusters/${S.cl.id}/auth/usuarios/${el.dataset.id}`);toast('Usuário removido');render()}catch(e){toast(e.message,'erro')}
  },
  novoBucket(){
    modal(`<h3>Novo bucket</h3><form id="fBucket" autocomplete="off">
      <label>Nome<input name="nome" required maxlength="48" class="mono" placeholder="fotos"></label>
      <p class="hint">Vira a pasta do bucket no repo de dados. Arquivos de até ~1 MB.</p>
      <div class="row end"><button type="button" class="btn" data-act="fechar">Cancelar</button><button class="btn primary">${I('plus',16)}Criar bucket</button></div></form>`);
  },
  abrirBucket(el){S.bucket=S.bucket===el.dataset.b?null:el.dataset.b;render()},
  async delBucket(el){
    if(!await confirmar('Apagar bucket',`Remove o bucket ${el.dataset.b} e todos os arquivos dele.`,'Apagar bucket',true))return;
    try{await api('DELETE',`/clusters/${S.cl.id}/storage/${el.dataset.b}`);if(S.bucket===el.dataset.b)S.bucket=null;toast('Bucket apagado');render()}catch(e){toast(e.message,'erro')}
  },
  async baixarArq(el){try{await baixar(`/clusters/${S.cl.id}/storage/${S.bucket}/${encodeURIComponent(el.dataset.n)}`,el.dataset.n)}catch(e){toast(e.message,'erro')}},
  async delArq(el){
    if(!await confirmar('Apagar arquivo',`Remove ${el.dataset.n} do bucket ${S.bucket}.`,'Apagar',true))return;
    try{await api('DELETE',`/clusters/${S.cl.id}/storage/${S.bucket}/${encodeURIComponent(el.dataset.n)}`);toast('Arquivo apagado');render()}catch(e){toast(e.message,'erro')}
  },
  rtPausa(el){
    RT.pausado=!RT.pausado;
    el.innerHTML=RT.pausado?I('play',15)+'Retomar':I('pause',15)+'Pausar';
    const s=$('#rtStatus');if(s)s.textContent=RT.pausado?'pausado':'ao vivo · confere a cada 5s';
    document.querySelector('.live-dot')?.classList.toggle('off',RT.pausado);
  },
  novoWebhook(){
    modal(`<h3>Novo webhook</h3><form id="fWebhook" autocomplete="off">
      <label>Nome<input name="nome" maxlength="60" placeholder="avisar-discord"></label>
      <label>URL<input name="url" required class="mono" placeholder="https://..."></label>
      <div class="pick ev-pick">${['registro.criado','registro.atualizado','registro.apagado'].map(ev=>`<label class="check-linha"><input type="checkbox" class="cb" name="ev" value="${ev}" checked> ${ev}</label>`).join('')}</div>
      <p class="hint">O Nimbo faz POST nessa URL com o evento e os dados, na hora que muda.</p>
      <div class="row end"><button type="button" class="btn" data-act="fechar">Cancelar</button><button class="btn primary">${I('plus',16)}Criar webhook</button></div></form>`);
  },
  async delWebhook(el){
    if(!await confirmar('Remover webhook',`O webhook "${el.dataset.nome}" para de receber avisos.`,'Remover',true))return;
    try{await api('DELETE',`/clusters/${S.cl.id}/webhooks/${el.dataset.id}`);toast('Webhook removido');render()}catch(e){toast(e.message,'erro')}
  },
  async expTabela(el){try{await baixar(`/clusters/${S.cl.id}/tabelas/${el.dataset.t}/exportar?formato=json`,el.dataset.t+'.json');toast('Tabela baixada')}catch(e){toast(e.message,'erro')}},
  palette(){abrirPalette()},
  connect(){abrirConnect()},
  async expCluster(el){try{await busy(el,()=>baixar(`/clusters/${S.cl.id}/exportar`,S.cl.id+'.json'));toast('Cluster exportado')}catch(e){toast(e.message,'erro')}},
  delCluster(){modal(`<h3>Apagar cluster</h3><p class="mut">Isso remove todas as tabelas e registros de <b>${esc(S.cl.id)}</b> do GitHub (o histórico de commits continua). Digite o nome para confirmar.</p><form id="fDelCluster"><label><input name="n" class="mono" placeholder="${esc(S.cl.id)}" autocomplete="off"></label><div class="row end"><button type="button" class="btn" data-act="fechar">Cancelar</button><button class="btn danger">${I('trash-2',17)}Apagar cluster</button></div></form>`)},
  abrirReg(el){drawerReg(el.dataset.id)},
  async delReg(el){
    if(!await confirmar('Apagar registro','Esta ação gera um commit e não pode ser desfeita pelo painel.','Apagar',true))return;
    try{await api('DELETE',`/clusters/${T.c}/tabelas/${T.t}/registros/${el.dataset.id}`);toast('Registro apagado');closeDrawer();T.sel.delete(el.dataset.id);await carregaRegs();atualizaCnt(-1)}catch(e){toast(e.message,'erro')}
  },
  async delTabela(){if(!await confirmar('Apagar tabela',`Remove a tabela ${T.t} e todos os registros.`,'Apagar tabela',true))return;try{await api('DELETE',`/clusters/${T.c}/tabelas/${T.t}`);toast('Tabela apagada');location.hash='#/c/'+T.c}catch(e){toast(e.message,'erro')}},
  campos(){modalCampos()},
  novoCampo(){
    closeModal();
    modal(`<h3>Novo campo</h3><form id="fNovoCampo"><label>Nome<input name="nome" required maxlength="48" class="mono" placeholder="telefone"></label><label>Tipo<select name="tipo"><option value="texto">texto</option><option value="numero">numero</option><option value="booleano">booleano</option><option value="data">data</option></select></label><div class="row end"><button type="button" class="btn" data-act="fechar">Cancelar</button><button class="btn primary">${I('plus',16)}Adicionar</button></div></form>`);
  },
  async delCampo(el){
    if(!await confirmar('Remover campo',`O campo "${el.dataset.nome}" sai do esquema. Os valores salvos nos registros ficam guardados.`,'Remover',true))return;
    try{T.meta=Object.assign(T.meta,await api('DELETE',`/clusters/${T.c}/tabelas/${T.t}/campos/${encodeURIComponent(el.dataset.nome)}`));toast('Campo removido');modalCampos()}catch(e){toast(e.message,'erro')}
  },
  async histTabela(){
    const o=modal(`<h3>Histórico</h3><p class="mut">Commits que alteraram esta tabela.</p><div class="hist"><p class="hint">Carregando…</p></div>`,true);
    try{const {commits}=await api('GET',`/clusters/${T.c}/tabelas/${T.t}/historico`);o.querySelector('.hist').innerHTML=commits.length?commits.map((c,k)=>`<a style="--i:${k}" href="${esc(c.url)}" target="_blank" rel="noopener"><b>${esc(traduzCommit(c.mensagem))}</b><span class="mut mono" style="font-size:12.5px">${esc(c.sha)} · ${esc(c.autor||'')} · ${fmt(c.data)}</span></a>`).join(''):'<p class="hint">Sem commits ainda.</p>'}
    catch(e){o.querySelector('.hist').innerHTML=`<p class="err">${esc(e.message)}</p>`}
  },
  async exp(el){try{await baixar(`/clusters/${T.c}/tabelas/${T.t}/exportar?formato=${el.dataset.f}`,T.t+'.'+el.dataset.f);toast('Arquivo baixado')}catch(e){toast(e.message,'erro')}},
  async pag(el){T.offset=Math.max(0,T.offset+(+el.dataset.d)*T.limit);try{await carregaRegs()}catch(e){toast(e.message,'erro')}},
  async ordenar(el){const c=el.dataset.c;T.ordem=T.ordem===c?'-'+c:c;T.offset=0;try{await carregaRegs()}catch(e){toast(e.message,'erro')}},
  toggleFiltro(){$('#popFiltro').classList.toggle('open')},
  toggleMenuTabela(){$('#popMenu').classList.toggle('open')},
  async aplicarFiltro(){
    const campo=$('#fCampo').value,op=$('#fOp').value,valor=$('#fValor').value.trim();
    if(!valor){shake($('#fValor'));return}
    T.filtro={campo,op,valor};T.offset=0;$('#popFiltro').classList.remove('open');
    $('#filtroChip').innerHTML=`<span class="chip mono">${esc(campo)} ${esc(op)} ${esc(valor)}<button type="button" data-act="limparFiltro" aria-label="Limpar filtro">${I('x',14)}</button></span>`;
    try{await carregaRegs()}catch(e){toast(e.message,'erro')}
  },
  async limparFiltro(){T.filtro=null;T.offset=0;$('#filtroChip').innerHTML='';try{await carregaRegs()}catch(e){toast(e.message,'erro')}},
  limparSel(){T.sel.clear();paintRegs()},
  async delSel(){
    const ids=[...T.sel];
    if(!await confirmar('Apagar registros',`Apagar ${ids.length} registro${ids.length>1?'s':''} selecionado${ids.length>1?'s':''}? Cada um vira um commit.`,'Apagar',true))return;
    let n=0;
    for(const id of ids){try{await api('DELETE',`/clusters/${T.c}/tabelas/${T.t}/registros/${id}`);n++}catch(e){}}
    T.sel.clear();toast(n+' registro'+(n===1?' apagado':'s apagados'));atualizaCnt(-n);await carregaRegs();
  },
  expSel(){
    const regs=T.data.registros.filter(r=>T.sel.has(r.id));
    const b=new Blob([JSON.stringify(regs,null,2)],{type:'application/json'}),a=document.createElement('a');
    a.href=URL.createObjectURL(b);a.download=T.t+'-selecionados.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);
  },
  pgMetodo(el){S.pg.metodo=el.dataset.m;el.parentElement.querySelectorAll('button').forEach(b=>b.classList.toggle('on',b===el));const l=document.getElementById('pgCorpoLbl');if(l)l.hidden=!['POST','PATCH','PUT'].includes(S.pg.metodo)},
  async pgEnviar(el){
    const rota=$('#pgRota').value.trim()||'/clusters';
    const corpoTxt=$('#pgCorpo').value.trim();
    let corpo;
    if(corpoTxt&&S.pg.metodo!=='GET'){try{corpo=JSON.parse(corpoTxt)}catch(e){toast('Corpo JSON inválido','erro');shake($('#pgCorpo'));return}}
    const t0=performance.now();
    try{
      const r=await busy(el,()=>fetch('/api'+(rota.startsWith('/')?rota:'/'+rota),{method:S.pg.metodo,headers:{'content-type':'application/json','x-api-key':store.get(KEY)},body:corpo===undefined?undefined:JSON.stringify(corpo)}));
      const ms=Math.round(performance.now()-t0);
      const txt=await r.text();let bonito=txt;try{bonito=JSON.stringify(JSON.parse(txt),null,2)}catch(e){}
      $('#pgStatus').innerHTML=`<span class="stt ${r.status<300?'s2':r.status<500?'s4':'s5'}">${r.status} · ${ms} ms</span>`;
      $('#pgRes').textContent=bonito||'(sem corpo)';
    }catch(e){$('#pgStatus').innerHTML='<span class="stt s5">erro de rede</span>';$('#pgRes').textContent=e.message}
  }
};
function atualizaCnt(delta){
  if(T.meta)T.meta.registros=Math.max(0,(T.meta.registros||0)+delta);
  const b=$('#cnt');if(b&&T.meta)b.textContent=T.meta.registros+' registros';
}
document.addEventListener('click',e=>{
  document.querySelectorAll('.pop.open').forEach(pop=>{if(!e.target.closest('.pw'))pop.classList.remove('open')});
  const el=e.target.closest('[data-act]');
  if(el&&actions[el.dataset.act]){e.preventDefault();actions[el.dataset.act](el,e)}
});

/* ---------- edição na grade, seleção, arquivos ---------- */
document.addEventListener('click',e=>{
  const td=e.target.closest&&e.target.closest('td.cell');
  if(!td||td.classList.contains('ed'))return;
  const rec=T.data.registros.find(r=>r.id===td.dataset.id);if(!rec)return;
  const campo=td.dataset.campo,tipo=td.dataset.tipo,atual=rec[campo];
  if(tipo==='booleano'){
    const novo=atual!==true;
    td.innerHTML=cel(novo);
    api('PATCH',`/clusters/${T.c}/tabelas/${T.t}/registros/${td.dataset.id}`,{[campo]:novo})
      .then(r=>{Object.assign(rec,r);toast('Registro atualizado')})
      .catch(err=>{td.innerHTML=cel(atual);toast(err.message,'erro')});
    return;
  }
  td.classList.add('ed');
  const inp=document.createElement('input');
  inp.type=tipo==='numero'?'number':tipo==='data'?'date':'text';
  if(tipo==='numero')inp.step='any';
  inp.value=atual==null?'':String(atual).slice(0,10);
  td.innerHTML='';td.appendChild(inp);inp.focus();inp.select();
  let feito=false;
  const fechar=async(salvar)=>{
    if(feito)return;feito=true;
    td.classList.remove('ed');
    if(!salvar||inp.value===String(atual==null?'':atual)){td.innerHTML=cel(atual);return}
    const valor=tipo==='numero'?(inp.value===''?null:Number(inp.value)):inp.value;
    td.innerHTML=cel(valor);
    try{const r=await api('PATCH',`/clusters/${T.c}/tabelas/${T.t}/registros/${td.dataset.id}`,{[campo]:valor});if(r&&campo in r)Object.assign(rec,r);else rec[campo]=valor;td.innerHTML=cel(rec[campo]);toast('Registro atualizado')}
    catch(err){td.innerHTML=cel(atual);toast(err.message,'erro')}
  };
  inp.addEventListener('keydown',ev=>{if(ev.key==='Enter')fechar(true);if(ev.key==='Escape')fechar(false);ev.stopPropagation()});
  inp.addEventListener('blur',()=>fechar(true));
  inp.addEventListener('click',ev=>ev.stopPropagation());
});
document.addEventListener('change',async e=>{
  const t=e.target;
  if(t.classList&&t.classList.contains('selRow')){
    if(t.checked)T.sel.add(t.dataset.id);else T.sel.delete(t.dataset.id);
    paintRegs();return;
  }
  if(t.id==='selAll'){
    T.data.registros.forEach(r=>t.checked?T.sel.add(r.id):T.sel.delete(r.id));
    paintRegs();return;
  }
  if(t.classList&&t.classList.contains('cb-g')){const sp=t.parentElement.querySelector('.bool-txt');if(sp)sp.textContent=t.checked?'sim':'não';return}
  if(t.id==='limSel'){T.limit=+t.value;T.offset=0;try{await carregaRegs()}catch(err){toast(err.message,'erro')}return}
  if(t.id==='pgPreset'&&t.value){
    const [m,rota]=t.value.split('|');
    S.pg.metodo=m;$('#pgRota').value=rota;
    document.querySelectorAll('#pgSeg button').forEach(b=>b.classList.toggle('on',b.dataset.m===m));
    return;
  }
  if(t.id==='impCluster'&&t.files[0]){
    try{
      const dados=JSON.parse(await t.files[0].text());
      if(!dados.tabelas)throw new Error('Arquivo sem "tabelas". Use um JSON exportado do Nimbo.');
      const r=await api('POST',`/clusters/${S.cl.id}/importar`,{tabelas:dados.tabelas});
      toast(r.importados+' registros importados');render();
    }catch(err){toast(err.message,'erro')}
    t.value='';return;
  }
  if(t.id==='sqlModelo'&&t.value){const ta=$('#sqlText');if(ta){ta.value=t.value;ta.dispatchEvent(new Event('input'));ta.focus()}t.value='';return}
  if(t.id==='upArq'&&t.files[0]){
    const arq=t.files[0];
    try{
      if(arq.size>1048576)throw new Error('Arquivo maior que 1 MB.');
      const buf=new Uint8Array(await arq.arrayBuffer());
      let bin='';for(let i=0;i<buf.length;i+=8192)bin+=String.fromCharCode(...buf.subarray(i,i+8192));
      await api('POST',`/clusters/${S.cl.id}/storage/${S.bucket}`,{nome:arq.name,tipo:arq.type||'application/octet-stream',base64:btoa(bin)});
      toast('Arquivo enviado');render();
    }catch(err){toast(err.message,'erro')}
    t.value='';return;
  }
  if(t.id==='impRegs'&&t.files[0]){
    try{
      const txt=await t.files[0].text();let regs;
      if(t.files[0].name.endsWith('.csv')){
        const linhas=txt.trim().split(/\r?\n/);const cab=linhas[0].split(/[;,]/).map(s=>s.trim().replace(/^"|"$/g,''));
        regs=linhas.slice(1).filter(Boolean).map(l=>{const v=l.split(/[;,]/);const o={};cab.forEach((c,i)=>{if(!['id','criado','atualizado'].includes(c))o[c]=(v[i]||'').replace(/^"|"$/g,'')});return o});
      }else{
        const d=JSON.parse(txt);regs=Array.isArray(d)?d:(d.registros||[]);
      }
      if(!regs.length)throw new Error('Nenhum registro no arquivo.');
      if(regs.length>500)throw new Error('Máximo de 500 registros por importação.');
      const r=await api('POST',`/clusters/${T.c}/tabelas/${T.t}/registros/lote`,{registros:regs});
      toast(r.criados+' registros importados');atualizaCnt(r.criados);T.offset=0;await carregaRegs();
    }catch(err){toast(err.message,'erro')}
    t.value='';
  }
});
document.addEventListener('input',e=>{
  const t=e.target;
  if($('#wzBody')){
    if(t.name==='nome'){N.nome=t.value;const s=$('#slugPrev');if(s)s.textContent=slug(t.value)||'meu-negocio';$('#prev').innerHTML=wzPrev()}
    if(t.name==='senha'){
      N.senha=t.value;const m=meter(t.value);
      document.querySelectorAll('#meter i').forEach((b,i)=>b.classList.toggle('on',i<m));
      $('#meterTxt').textContent=!t.value?'Mínimo de 8 caracteres':['Fraca','Razoável','Boa','Forte','Forte'][m]+' · guardada só como hash';
    }
  }
  if(t.id==='busca'){clearTimeout(tm);tm=setTimeout(async()=>{T.q=t.value.trim();T.offset=0;try{await carregaRegs()}catch(err){toast(err.message,'erro')}},300)}
  if(t.id==='buscaCluster'){
    const q=t.value.trim().toLowerCase();let vis=0;
    document.querySelectorAll('#gridClusters .cl').forEach(c=>{const ok=!q||c.dataset.nome.includes(q);c.hidden=!ok;if(ok)vis++});
    const s=$('#semCluster');if(s)s.hidden=vis>0;
  }
});
document.addEventListener('keydown',e=>{
  if(e.key==='Enter'&&$('#wzBody')&&e.target.matches('input')){e.preventDefault();if(e.target.id==='ipIn')actions.addIp();else if(e.target.id==='tbIn')actions.addTb();else if(N.step<2)actions.wzNext()}
  if(e.key==='Enter'&&e.target.id==='fValor'){e.preventDefault();actions.aplicarFiltro()}
});
document.addEventListener('submit',async e=>{
  const f=e.target;e.preventDefault();
  const btn=f.querySelector('button:not([type=button])');if(btn)btn.classList.add('loading');
  try{
    if(f.id==='fLogin'){
      const k=f.elements.chave.value.trim();store.set(KEY,k);
      try{await api('GET','/status');location.hash='#/'}catch(err){store.del(KEY);$('#loginErr').textContent=err.message;shake($('#fLogin'))}
    }else if(f.id==='fSenha'){
      if(f.elements.s1.value!==f.elements.s2.value)throw new Error('As senhas não conferem.');
      await api('PATCH',`/clusters/${S.cl.id}/senha`,{senha:f.elements.s1.value});toast('Senha trocada');f.reset();
    }else if(f.id==='fTabela'){
      const campos=f.elements.campos.value.split(',').map(s=>s.trim()).filter(Boolean);
      const t=await api('POST',`/clusters/${S.cl.id}/tabelas`,{nome:f.elements.nome.value.trim(),icone:IT.icone,campos});
      closeModal();toast('Tabela criada');location.hash=`#/c/${S.cl.id}/t/${t.id}`;
    }else if(f.id==='fDelCluster'){
      if(f.elements.n.value.trim()!==S.cl.id)throw new Error('O nome não confere.');
      await api('DELETE','/clusters/'+S.cl.id);closeModal();toast('Cluster apagado');location.hash='#/';
    }else if(f.id==='fChave'){
      const k=await api('POST',`/clusters/${S.cl.id}/chaves`,{nome:f.elements.nome.value.trim(),permissao:f.elements.permissao.value});
      modal(`<h3>Chave criada</h3><p class="mut">${esc(k.aviso||'Guarde esta chave agora. Ela não será mostrada de novo.')}</p><pre><button class="btn sm copy" id="copiarChave">${I('copy',15)}Copiar</button><span id="chaveTxt">${esc(k.chave)}</span></pre><div class="row end"><button class="btn primary" data-act="fechar">Guardei</button></div>`);
      $('#copiarChave').addEventListener('click',()=>navigator.clipboard.writeText(k.chave).then(()=>toast('Chave copiada')));
      const fechar=()=>render();
      document.querySelector('.overlay').addEventListener('mousedown',ev=>{if(ev.target.classList.contains('overlay'))fechar()},{once:true});
      document.querySelector('[data-act=fechar]').addEventListener('click',fechar,{once:true});
    }else if(f.id==='fDupCluster'){
      const r=await api('POST',`/clusters/${S.cl.id}/duplicar`,{nome:f.elements.nome.value.trim(),senha:f.elements.senha.value,copiarIps:f.elements.copiarIps.checked});
      closeModal();toast('Cluster duplicado');location.hash='#/c/'+(r.id||slug(f.elements.nome.value));
    }else if(f.id==='fDupTabela'){
      const r=await api('POST',`/clusters/${S.cl.id}/tabelas/${f.dataset.t}/duplicar`,{nome:f.elements.nome.value.trim(),semDados:f.elements.semDados.checked});
      closeModal();toast('Tabela duplicada');location.hash=`#/c/${S.cl.id}/t/${r.id}`;
    }else if(f.id==='fNovoCampo'){
      T.meta=Object.assign(T.meta,await api('POST',`/clusters/${T.c}/tabelas/${T.t}/campos`,{nome:slug(f.elements.nome.value)||f.elements.nome.value.trim(),tipo:f.elements.tipo.value}));
      closeModal();toast('Campo adicionado');await carregaRegs();
    }else if(f.id==='fCampos'){
      const campos=T.meta.campos||[];
      for(let i=0;i<campos.length;i++){
        const nome=f.elements['n'+i].value.trim(),tipo=f.elements['t'+i].value;
        if(nome!==campos[i].nome||tipo!==campos[i].tipo){
          T.meta=Object.assign(T.meta,await api('PATCH',`/clusters/${T.c}/tabelas/${T.t}/campos/${encodeURIComponent(campos[i].nome)}`,{nome,tipo}));
        }
      }
      closeModal();toast('Campos salvos');await carregaRegs();
    }else if(f.id==='fUsuario'){
      const r=await api('POST',`/clusters/${S.cl.id}/auth/usuarios`,{nome:f.elements.nome.value.trim(),email:f.elements.email.value.trim(),senha:f.elements.senha.value});
      closeModal();toast('Usuário criado');render();
    }else if(f.id==='fBucket'){
      const r=await api('POST',`/clusters/${S.cl.id}/storage`,{nome:f.elements.nome.value.trim()});
      S.bucket=r.nome;closeModal();toast('Bucket criado');render();
    }else if(f.id==='fWebhook'){
      const eventos=[...f.querySelectorAll('input[name=ev]:checked')].map(x=>x.value);
      await api('POST',`/clusters/${S.cl.id}/webhooks`,{nome:f.elements.nome.value.trim(),url:f.elements.url.value.trim(),eventos});
      closeModal();toast('Webhook criado');render();
    }else if(f.id==='fConfig'){
      await api('PATCH','/clusters/'+S.cl.id,{nome:f.elements.nome.value.trim(),icone:IT.icone});
      toast('Cluster atualizado');render();
    }else if(f.id==='fReg'){
      const id=f.dataset.id;let data={};
      const campos=T.meta.campos||[];
      if(campos.length){campos.forEach((c,i)=>{const el=f.elements['c_'+i];if(c.tipo==='booleano')data[c.nome]=el.checked;else if(c.tipo==='numero')data[c.nome]=el.value===''?null:Number(el.value);else if(el.value!==''||id)data[c.nome]=el.value})}
      else{try{data=JSON.parse(f.elements.json.value||'{}')}catch(err){throw new Error('JSON inválido.')}}
      if(id)await api('PATCH',`/clusters/${T.c}/tabelas/${T.t}/registros/${id}`,data);
      else await api('POST',`/clusters/${T.c}/tabelas/${T.t}/registros`,data);
      closeDrawer();toast(id?'Registro atualizado':'Registro criado');
      if(!id)atualizaCnt(1);
      await carregaRegs();
    }
  }catch(err){toast(err.message,'erro');if(err.status===401&&f.id!=='fLogin'){store.del(KEY);location.hash='#/login'}}
  if(btn)btn.classList.remove('loading');
});

/* ---------- command palette + Connect (estilo Supabase) ---------- */
function abrirPalette(){
  const cl=S.cl;
  const itens=[
    ['Página inicial','home','#/inicio'],['Dashboard','layout-dashboard','#/'],['API e rotas','book-open','#/docs'],['Novo cluster','plus','#/novo']
  ];
  if(cl){
    const base='#/c/'+cl.id;
    itens.push(
      ['Visão geral de '+cl.nome,'layout-dashboard',base],
      ['SQL Editor','terminal',base+'/sql'],['Database','database',base+'/banco'],
      ['Autenticação','fingerprint',base+'/auth'],['Storage','hard-drive',base+'/storage'],
      ['Realtime','radio',base+'/realtime'],['Webhooks','webhook',base+'/webhooks'],
      ['Chaves de API','key-round',base+'/chaves'],['Advisors','shield-check',base+'/advisors'],
      ['Logs','history',base+'/atividade'],['Backups','archive',base+'/backups'],
      ['Configurações','settings',base+'/config']
    );
    (cl.tabelas||[]).forEach(t=>itens.push(['Tabela '+t.nome,t.icone||'table-2',base+'/t/'+t.id]));
  }
  const o=modal(`<div class="pal"><div class="pal-busca">${I('search',18)}<input id="palIn" placeholder="Buscar tela, tabela, ação…" autocomplete="off"></div>
    <div class="pal-lista">${itens.map(([n,ic,h],i)=>`<a class="pal-item${i===0?' on':''}" href="${h}" data-nome="${esc(n.toLowerCase())}">${I(ic,17)}<span>${esc(n)}</span>${I('arrow-right',15)}</a>`).join('')}</div>
    <p class="hint pal-pe">↑↓ navega · Enter abre · Esc fecha</p></div>`,true);
  const inp=o.querySelector('#palIn');
  const lista=()=>[...o.querySelectorAll('.pal-item:not([hidden])')];
  inp.addEventListener('input',()=>{
    const q=inp.value.trim().toLowerCase();let primeiro=true;
    o.querySelectorAll('.pal-item').forEach(a=>{const ok=!q||a.dataset.nome.includes(q);a.hidden=!ok;a.classList.toggle('on',ok&&primeiro);if(ok)primeiro=false});
  });
  inp.addEventListener('keydown',e=>{
    const ls=lista();const atual=ls.findIndex(a=>a.classList.contains('on'));
    if(e.key==='ArrowDown'||e.key==='ArrowUp'){
      e.preventDefault();
      const prox=ls[Math.min(ls.length-1,Math.max(0,atual+(e.key==='ArrowDown'?1:-1)))];
      if(prox){ls.forEach(a=>a.classList.toggle('on',a===prox));prox.scrollIntoView({block:'nearest'})}
    }
    if(e.key==='Enter'){const a=ls[atual]||ls[0];if(a){closeModal();location.hash=a.getAttribute('href')}}
  });
  o.querySelectorAll('.pal-item').forEach(a=>a.addEventListener('click',closeModal));
}
function abrirConnect(){
  const cl=S.cl;if(!cl)return;
  const base=location.origin+'/api/clusters/'+cl.id;
  const t=cl.tabelas[0]?cl.tabelas[0].id:'clientes';
  const snips={
    curl:`curl ${base}/tabelas/${t}/registros \\\n  -H "apikey: SUA-CHAVE"`,
    fetch:`const r = await fetch("${base}/tabelas/${t}/registros", {\n  headers: { apikey: "SUA-CHAVE" }\n});\nconst dados = await r.json();`,
    sql:`curl -X POST ${base}/sql \\\n  -H "apikey: SUA-CHAVE" -H "content-type: application/json" \\\n  -d '{"sql":"SELECT * FROM ${t} LIMIT 25"}'`,
    auth:`const r = await fetch("${base}/auth/login", {\n  method: "POST",\n  headers: { "content-type": "application/json" },\n  body: JSON.stringify({ email, senha })\n});\nconst { token } = await r.json();`
  };
  S.snips=snips;S.snip='curl';
  modal(`<h3>${I('plug',19)}Connect</h3>
    <p class="mut">Conecta teu app no cluster <b>${esc(cl.nome)}</b>. Troca <span class="mono">SUA-CHAVE</span> por uma <a href="#/c/${esc(cl.id)}/chaves">chave de API</a> deste cluster.</p>
    <div class="seg">${Object.keys(snips).map(k=>`<button data-act="snip" data-k="${k}" class="${k==='curl'?'on':''}">${k}</button>`).join('')}</div>
    <pre class="code"><button class="btn sm copy" data-act="copiarSnip">${I('copy',15)}Copiar</button><span id="snipTxt">${esc(snips.curl)}</span></pre>
    <div class="row end"><button class="btn" data-act="fechar">Fechar</button></div>`,true);
}
document.addEventListener('keydown',e=>{
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();if(store.get(KEY))abrirPalette()}
});
