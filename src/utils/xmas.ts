// Tijdelijke kersteditie: actief t/m 1 januari (incl.), daarna vanzelf uit.
const XMAS_END = new Date('2027-01-02T00:00:00');

export const isXmasActive = () => Date.now() < XMAS_END.getTime();
