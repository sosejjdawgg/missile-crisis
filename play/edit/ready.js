// Runs after the maps, before the game: the editor's unsaved drafts take the place of the saved maps.
const DRAFTS = (() => { try { return JSON.parse(localStorage.getItem('mc-editor') || '{}'); } catch { return {}; } })(); DRAFTS.maps ||= {};
MAPKIT.source = name => DRAFTS.maps[name] || MAPS[name];
document.body.classList.add('editing');
