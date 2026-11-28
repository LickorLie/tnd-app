type Bezier = [number, number, number, number];
export const ease: { silk: Bezier; standard: Bezier } = { silk: [0.2, 0.7, 0.2, 1], standard: [0.4, 0, 0.2, 1] };
export const dur = { press: 0.09, hover: 0.12, exit: 0.16, base: 0.2, sheet: 0.24, toast: 0.28, card: 0.34, bar: 0.5, poll: 0.7 } as const;
