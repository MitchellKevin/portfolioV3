// The time at Mitchell's desk in the Netherlands, and how dark it is outside.
// Add ?time=13 or ?time=22:30 to the address to see another moment of the day.
const HOUR = 36e5, DAY = 24 * HOUR;

// Amsterdam's clock written as if it were UTC, so getUTCHours() gives the hour there
const local = () => Date.parse(new Date().toLocaleString("sv-SE", { timeZone: "Europe/Amsterdam" }).replace(" ", "T") + "Z");
const zone = Math.round((local() - Date.now()) / 6e4) * 6e4;

const [hours, minutes = 0] = (new URLSearchParams(location.search).get("time") ?? "").split(":").map(parseFloat);
const jump = hours >= 0 && hours <= 24 ? (hours + minutes / 60) * HOUR - ((Date.now() + zone) % DAY) : 0;

export const deskTime = () => new Date(Date.now() + zone + jump);

// 0 by day, 1 at night, in between at dawn and dusk. Follows the height of the sun, so summer days are longer.
export function darkness() {
  const now = new Date(Date.now() + jump), rad = Math.PI / 180, latitude = 52.37 * rad;
  const day = (now - Date.UTC(now.getUTCFullYear(), 0, 1)) / DAY;
  const tilt = -23.44 * rad * Math.cos(((day + 10) / 365.25) * Math.PI * 2);
  const turn = ((day % 1) * 24 - 11.67) * 15 * rad; // the sun is highest at 11:40 UTC
  const height = Math.asin(Math.sin(latitude) * Math.sin(tilt) + Math.cos(latitude) * Math.cos(tilt) * Math.cos(turn)) / rad;
  const t = Math.max(0, Math.min(1, (3 - height) / 10));
  return t * t * (3 - 2 * t);
}
