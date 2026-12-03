export function brusselsInput(iso: string) {
  return new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Europe/Brussels",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  })
    .format(new Date(iso))
    .replace(" ", "T");
}
export function fromBrussels(value: string) {
  if (/[zZ]|[+-]\d\d:\d\d$/.test(value)) return new Date(value).toISOString();
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value))
    throw new Error("Choose a valid date and time.");
  const utc = new Date(value + "Z").getTime();
  let result = utc;
  for (let i = 0; i < 2; i++) {
    const offset =
      new Intl.DateTimeFormat("en", {
        timeZone: "Europe/Brussels",
        timeZoneName: "shortOffset",
      })
        .formatToParts(new Date(result))
        .find((p) => p.type === "timeZoneName")?.value || "GMT+1";
    const hours = Number(offset.replace("GMT", ""));
    result = utc - hours * 3600000;
  }
  const iso = new Date(result).toISOString();
  if (brusselsInput(iso) !== value)
    throw new Error(
      "That local time does not exist due to the clock change. Choose another time.",
    );
  return iso;
}
