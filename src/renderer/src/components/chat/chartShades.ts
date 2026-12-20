/** The shades of the accent used for the slices of a ring. Neighbours differ a lot and none fades into the background. */
export const SHADES = [1, 0.6, 0.82, 0.5, 0.7, 0.4]

/**
 * The shade of one slice; past six they repeat, and the rows of the legend say which is which.
 *
 * @param index - the place of the slice
 * @returns its opacity
 */
export const shadeOf = (index: number) => SHADES[index % SHADES.length]
