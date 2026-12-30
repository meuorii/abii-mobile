// Locked badges are grey. iOS has no grayscale filter for views, so the colours change instead.
export const grey = (markup: string) =>
  markup.replace(/(=")#([0-9a-fA-F]{6})(?=")/g, (_, attribute: string, hex: string) => {
    const [r = 0, g = 0, b = 0] = [0, 2, 4].map((at) => parseInt(hex.slice(at, at + 2), 16));
    const light = Math.round(0.2126 * r + 0.7152 * g + 0.0722 * b).toString(16).padStart(2, "0");
    return `${attribute}#${light}${light}${light}`;
  });
