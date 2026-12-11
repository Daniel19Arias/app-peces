import { SPECIES } from '../data/species';
import { PLANTS } from '../data/plants';
import { PARAMS, fechaHora } from './diary';
import { textoCuando, textoRepeticion } from './reminders';
import type { Aquarium } from './aquariums';
import { getIdiomaActual, txAhora } from '../i18n/strings';
import { nom } from '../i18n/datos';

export const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

const nombrePez = (id: string) => { const s = SPECIES.find((x) => x.id === id); return s ? nom(s) : id; };
const nombrePlanta = (id: string) => { const p = PLANTS.find((x) => x.id === id); return p ? nom(p) : id; };
const valoresDe = (e: Aquarium['registros'][number]) =>
  PARAMS.filter((p) => typeof e.valores[p.id] === 'number').map((p) => `${txAhora(p.nombre)} ${(e.valores[p.id] as number).toFixed(p.decimales)}${p.unidad ? ' ' + p.unidad : ''}`);

/** Resumen en texto plano (para compartir por WhatsApp, correo…). */
export function resumenTexto(a: Aquarium, ahora: number, maxRegistros = 10): string {
  const L: string[] = [`🐠 ${a.nombre} (${txAhora(a.tipo === 'marina' ? 'agua marina' : 'agua dulce')}, ${a.litros} L)`];
  L.push(`${txAhora('Agua')}: ${a.temperatura} °C · pH ${a.ph}${a.tipo === 'marina' ? '' : ` · GH ${a.gh}`}`);
  if (a.peces.length) L.push('', txAhora('Peces:'), ...a.peces.map((p) => `• ${p.cantidad} × ${nombrePez(p.speciesId)}`));
  if (a.plantas.length) L.push('', txAhora('Plantas:') + ' ' + a.plantas.map(nombrePlanta).join(', '));
  const regs = [...a.registros].sort((x, y) => y.fecha - x.fecha).slice(0, maxRegistros);
  if (regs.length) L.push('', txAhora('Últimas mediciones:'), ...regs.map((e) => `• ${fechaHora(e.fecha)}: ${valoresDe(e).join(' · ')}`));
  const rs = a.recordatorios.filter((r) => r.activo);
  if (rs.length) L.push('', txAhora('Cuidados:'), ...rs.map((r) => `• ${txAhora(r.titulo)} (${textoRepeticion(r.cadaDias)}): ${textoCuando(r, ahora)}`));
  return L.join('\n');
}

/** Informe HTML listo para imprimir o «Guardar como PDF». Todo el texto va escapado. */
export function informeHtml(a: Aquarium, ahora: number): string {
  const regs = [...a.registros].sort((x, y) => y.fecha - x.fecha);
  const filas = regs.map((e) => `<tr><td>${esc(fechaHora(e.fecha))}</td><td>${esc(valoresDe(e).join(' · '))}</td></tr>`).join('');
  const peces = a.peces.map((p) => `<li>${p.cantidad} × ${esc(nombrePez(p.speciesId))}</li>`).join('');
  const rs = a.recordatorios.filter((r) => r.activo).map((r) => `<li>${esc(txAhora(r.titulo))} (${esc(textoRepeticion(r.cadaDias))}): ${esc(textoCuando(r, ahora))}</li>`).join('');
  return `<!doctype html><html lang="${getIdiomaActual()}"><head><meta charset="utf-8"><title>${esc(a.nombre)}</title>
<style>body{font-family:system-ui,sans-serif;max-width:720px;margin:24px auto;padding:0 16px;color:#10303f}h1{margin-bottom:0}h2{margin-top:24px;border-bottom:2px solid #2e9bd6}table{border-collapse:collapse;width:100%}td{border-bottom:1px solid #ddd;padding:4px 6px;font-size:13px}.m{color:#5b7280}</style></head><body>
<h1>🐠 ${esc(a.nombre)}</h1><p class="m">${txAhora(a.tipo === 'marina' ? 'Agua marina' : 'Agua dulce')} · ${a.litros} L · ${a.temperatura} °C · pH ${a.ph}${a.tipo === 'marina' ? '' : ` · GH ${a.gh}`}<br>${txAhora('Informe del')} ${esc(fechaHora(ahora))}</p>
${peces ? `<h2>${txAhora('Peces')}</h2><ul>${peces}</ul>` : ''}
${a.plantas.length ? `<h2>${txAhora('Plantas')}</h2><p>${esc(a.plantas.map(nombrePlanta).join(', '))}</p>` : ''}
${rs ? `<h2>${txAhora('Cuidados')}</h2><ul>${rs}</ul>` : ''}
<h2>${txAhora('Diario de parámetros')}</h2>${filas ? `<table>${filas}</table>` : `<p class="m">${txAhora('Sin mediciones.')}</p>`}
</body></html>`;
}
