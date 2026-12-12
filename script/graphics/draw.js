/** Cotains the rendering context and helper functions for drawing */

import * as calc       from "../util/calc.js";
import * as canvas     from "../ui/canvas.js";
import * as visualizer from  "./visualizer.js";

export {
    ctx, registerRenderingContext,

    clear, setStroke, setFill,
    setAlpha, resetAlpha,

    fillBar, fillBars,
    fillBobber, fillBobbers,
    fillGrid, fillProgress,

    fillCircle
}


// Variables

/**
 * The standard canvas rendering context.
 * If undefined it hasn't been registered yet.
 * @type {CanvasRenderingContext2D|undefined}
 */
let ctx;


// Registration

/**
 * Sets up the rendering context.
 * This is called by visualizer.js
 */
function registerRenderingContext() {
    ctx = canvas.getContext();
}


// Interaction

/** Erase the canvas. */
function clear() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
}

/**
 * Sets the stroke color.
 * @param {string} newColor - A valid CSS color
 */
function setStroke(newColor) {
    ctx.strokeStyle = newColor;
}

/**
 * Sets the fill color.
 * @param {string} newColor - A valid CSS color
 */
function setFill(newColor) {
    ctx.fillStyle = newColor;
}

/**
 * Sets the global alpha.
 * @param {number} newAlpha - Alpha between 0 - 1
 */
function setAlpha(newAlpha) {
    ctx.globalAlpha = newAlpha;
}

/** Resets the global alpha to default. */
function resetAlpha() {
    ctx.globalAlpha = 1;
}


// Helpers

/**
 * Calculates common values across multiple bars in a set.
 * 
 * Values returned: width, space, footLength, parallel, perpendicular
 * 
 * @param {[number, number]} position - Starting (x, y) position for the set.
 * @param {[number, number]} dimensions - Width and height of the set.
 * @param {number} foot - Extra length at the beginning of the bar.
 * @param {number} ratio - Ratio of bar width to empty space.
 * @param {number} totalIndices - Total length of the set.
 * @param {boolean?} vertical - `true` for vertical spacing instead of horizontal.
 * @returns {Object} width, space, footLength, parallel, perpendicular
 */
function calculatePositioning(position, dimensions, foot, ratio, totalIndices, vertical) {
    let parallel = 0;
    let perpendicular = 1;

    if (vertical) {
        parallel = 1;
        perpendicular = 0;
    }

    let width = Math.round(dimensions[parallel] / totalIndices * ratio);
    let space = Math.round(dimensions[parallel] / totalIndices * (1 - ratio));
    // Since we round to integers the total width is not precise; offset to account for this.
    let nudge = Math.round(((width + space) * totalIndices - dimensions[parallel]) / 2);

    return {
        width: width,
        space: space,
        footLength: Math.round(width * foot),
        parallel: Math.round(position[parallel]) - nudge,
        perpendicular: Math.round(position[perpendicular])
    };
}

/**
 * Draws a single bar in a set.
 * 
 * @param {Object} positioning - Common values from `calculatePositioning`
 * @param {number} maxLength - How long a bar could be if `amount` were 255.
 * @param {number} totalIndices - Total length of the set.
 * @param {number} index - Index of this bar in the set.
 * @param {number} amount - Value of this bar in the set.
 * @param {boolean?} vertical - `true` for a vertical bar instead of horizontal.
 * @param {boolean?} centered - `true` for a centered bar.
 */
function drawBar(positioning, maxLength, totalIndices, index, amount, vertical, centered) {
    let offset = index * (positioning.width + positioning.space);
    let length = Math.round(amount / 255 * maxLength);

    let nudge = 0;
    if (centered) {
        nudge = Math.round(0.5 * (maxLength - length) - (0.5 * positioning.footLength));
    }

    setFill(visualizer.theme.mix(amount, index / (totalIndices - 1)));
    if (vertical) {
        ctx.fillRect(
            positioning.perpendicular + nudge,
            positioning.parallel + offset,
            positioning.footLength + length,
            positioning.width
        );
    } else {
        ctx.fillRect(
            positioning.parallel + offset,
            positioning.perpendicular + nudge,
            positioning.width,
            positioning.footLength + length
        );
    }
}

/**
 * Draws a single bobber in a set.
 * 
 * @param {Object} positioning - Common values from `calculatePositioning`
 * @param {number} maxLength - How long a supposed bar could be if `amount` were 255.
 * @param {number} totalIndices - Total length of the set.
 * @param {number} index - Index of this bobber in the set.
 * @param {number} amount - Value of this bobber in the set.
 * @param {boolean?} centered - `true` for two bobbers around a centered supposed bar.
 * @param {boolean?} vertical - `true` for a vertical supposed bar instead of horizontal.
 */
function drawBobber(positioning, maxLength, totalIndices, index, amount, vertical, centered) {
    let offset = index * (positioning.width + positioning.space);
    let barLength = Math.round(amount / 255 * maxLength);

    let nudge = 0;
    let nudge2 = 0;
    if (centered) {
        let halfFoot = 0.5 * positioning.footLength;
        nudge = 0.5 * (maxLength - length);
        nudge2 = Math.round(nudge + halfFoot);
        nudge  = Math.round(nudge - halfFoot);
        barLength = Math.round(barLength * 0.5);
    }

    setFill(visualizer.theme.mix(amount, index / (totalIndices - 1)));
    if (vertical) {
        ctx.fillRect(
            positioning.perpendicular + nudge + barLength,
            positioning.parallel + offset,
            positioning.footLength,
            positioning.width
        );
    } else {
        ctx.fillRect(
            positioning.parallel + offset,
            positioning.perpendicular + nudge + barLength,
            positioning.width,
            positioning.footLength
        );
    }
    if (centered) {
        if (vertical) {
            ctx.fillRect(
                positioning.perpendicular + nudge - barLength,
                positioning.parallel + offset,
                positioning.footLength,
                positioning.width
            );
        } else {
            ctx.fillRect(
                positioning.parallel + offset,
                positioning.perpendicular + nudge - barLength,
                positioning.width,
                positioning.footLength
            );
        }
    }
}


// Exports

/**
 * Draws one vertical bar with automatic color as if it were part of a `draw.fillBars` set.
 * 
 * Always aligns to integer positions. Negative dimensions and foot are permitted.
 * 
 * @param {[number, number]} position - Starting (x, y) position for the set.
 * @param {[number, number]} dimensions - Width and height of the set.
 * @param {number} foot - Extra length at the beginning of the bar.
 * @param {number} ratio - Ratio of bar width to empty space.
 * @param {number} totalIndices - Total length of the set.
 * @param {number} index - Index of this bar in the set.
 * @param {number} amount - Value of this bar in the set (0 - 255).
 * @param {boolean?} vertical - `true` for a vertical bar instead of horizontal.
 * @param {boolean?} centered - `true` for a centered bar.
 * @returns {Object} Calculations used for the bars - width, space, footLength, parallel, perpendicular
 */
function fillBar(position, dimensions, foot, ratio, totalIndices, index, amount, vertical, centered) {
    let positioning = calculatePositioning(position, dimensions, foot, ratio, totalIndices, vertical);

    drawBar(
        positioning, dimensions[1],
        totalIndices, index, amount,
        vertical, centered
    );

    return positioning;
}

/**
 * Draws one bobber for vertical bars with automatic color as if it were part of a `draw.fillBars` set.
 * 
 * Always aligns to integer positions. Negative dimensions and foot are permitted.
 * 
 * @param {[number, number]} position - Starting (x, y) position for the set.
 * @param {[number, number]} dimensions - Width and height of the set.
 * @param {number} foot - Extra length at the beginning of the supposed bar.
 * @param {number} ratio - Ratio of bobber width to empty space.
 * @param {number} totalIndices - Total length of the set.
 * @param {number} index - Index of this bobber in the set.
 * @param {number} amount - Value of this bobber in the set (0 - 255).
 * @param {boolean?} vertical - `true` for a vertical supposed bar instead of horizontal.
 * @param {boolean?} centered - `true` for two bobbers around a centered supposed bar.
 * @returns {Object} Calculations used for the bobbers - width, space, footLength, parallel, perpendicular
 */
function fillBobber(position, dimensions, foot, ratio, totalIndices, index, amount, vertical, centered) {
    let positioning = calculatePositioning(position, dimensions, foot, ratio, totalIndices);

    drawBobber(
        positioning, dimensions[1],
        totalIndices, index, amount,
        vertical, centered
    );

    return positioning;
}

/**
 * Draws a full set of vertical bars with automatic color.
 * 
 * Always aligns to integer positions. Negative dimensions and foot are permitted.
 * 
 * @param {[number, number]} position - Starting (x, y) position for the set.
 * @param {[number, number]} dimensions - Width and height of the set.
 * @param {number} foot - Extra length at the beginning of each bar.
 * @param {number} ratio - Ratio of bar width to empty space.
 * @param {Array.<number>} values - A set of values (0 - 255) to render into bars.
 * @param {boolean?} vertical - `true` for vertical bars instead of horizontal.
 * @param {boolean?} centered - `true` for centered bars.
 * @returns {Object} Calculations used for the bars - width, space, footLength, parallel, perpendicular
 */
function fillBars(position, dimensions, foot, ratio, values, vertical, centered) {
    let totalIndices = values.length;
    let positioning = calculatePositioning(position, dimensions, foot, ratio, totalIndices, vertical);

    for (var index = 0; index < totalIndices; index++) {
        drawBar(
            positioning, dimensions[1],
            totalIndices, index, values[index],
            vertical, centered
        );
    }

    return positioning;
}

/**
 * Draws a full set of vertical bobbers with automatic color.
 * 
 * Always aligns to integer positions. Negative dimensions and foot are permitted.
 * 
 * @param {[number, number]} position - Starting (x, y) position for the set.
 * @param {[number, number]} dimensions - Width and height of the set.
 * @param {number} foot - Extra length at the beginning of each supposed bar.
 * @param {number} ratio - Ratio of bobber width to empty space.
 * @param {Array.<number>} values - A set of values (0 - 255) to render into bobbers.
 * @param {boolean?} vertical - `true` for vertical supposed bars instead of horizontal.
 * @param {boolean?} centered - `true` for pairs of bobbers around centered supposed bars.
 * @returns {Object} Calculations used for the bobbers - width, space, footLength, parallel, perpendicular
 */
function fillBobbers(position, dimensions, foot, ratio, values, vertical, centered) {
    let totalIndices = values.length;
    let positioning = calculatePositioning(position, dimensions, foot, ratio, totalIndices, vertical);

    for (var index = 0; index < totalIndices; index++) {
        drawBobber(
            positioning, dimensions[1],
            totalIndices, index, values[index],
            vertical, centered
        );
    }

    return positioning;
}

/**
 * Draws a full set of rectangles in a grid with specified amplitudes, frequencies, and alphas.
 * 
 * Always aligns to integer positions. Negative dimensions are permitted.
 * 
 * Parameters `amplitudes`, `frequencies`, and `alphas` must have identical dimensions.
 * 
 * @param {[number, number]} position - Starting (x, y) position for the grid.
 * @param {[number, number]} dimensions - Width and height of the grid.
 * @param {number} ratio - Ratio of rectangle size to empty space between rectangles.
 * @param {Array.<Array.<number>>} amplitudes - A 2D array (`array[y][x]` with values clamped 0 - 255) of amplitudes for each rectangle.
 * @param {Array.<Array.<number>>} frequencies - A 2D array (`array[y][x]` with values clamped 0 - 1) of frequencies for each rectangle.
 * @param {Array.<Array.<number>>} alphas - A 2D array (`array[y][x]` with values clamped 0 - 1) of alphas for each rectangle.
 */
function fillGrid(position, dimensions, ratio, amplitudes, frequencies, alphas) {
    let totalHorizontal = amplitudes[0].length;
    let totalVertical = amplitudes.length;

    let positioningHorizontal = calculatePositioning(position, dimensions, 0, ratio, totalHorizontal);
    let positioningVertical = calculatePositioning(position, dimensions, 0, ratio, totalVertical, true);

    for (let y = 0; y < totalVertical; y++) {
        let offsetVertical =  y * (positioningVertical.width + positioningVertical.space);

        for (let x = 0; x < totalHorizontal; x++) {
            let offsetHorizontal = x * (positioningHorizontal.width + positioningHorizontal.space);

            if (alphas[y][x] > 0) {
                setAlpha(alphas[y][x]);
                setFill(visualizer.theme.mix(amplitudes[y][x], frequencies[y][x]));
                
                ctx.fillRect(
                    positioningHorizontal.parallel + offsetHorizontal,
                    positioningVertical.parallel + offsetVertical,
                    positioningHorizontal.width,
                    positioningVertical.width
                );
            }
        }
    }

    resetAlpha();
}

// This is just a horizontal bar with a custom frequency...
// TODO: Allow bars to have a custom frequency and get rid of this.
function fillProgress(position, dimensions, centered, amplitude, frequency) {
    let leftNudge = 0;
    let width = Math.max(Math.round(amplitude / 255 * dimensions[0]), 2);

    if (centered) {
        leftNudge = Math.round((dimensions[0] - width) * 0.5);
    }

    setFill(visualizer.theme.mix(amplitude, frequency));
    ctx.fillRect(
        Math.round(position[0]) + leftNudge,
        Math.round(position[1]),
        width,
        Math.round(dimensions[1])
    )
}

/**
 * Draws a circle or optionally a slice of a circle.
 * 
 * @example
 * // Angles are measured in turns
 * angle = 0;    // => East
 * angle = 0.25; // => South
 * angle = 0.5;  // => West
 * angle = 0.75; // => North
 * angle = 1;    // => East (one full turn)
 * 
 * @param {[number, number]} position - X and Y coordinates for the center of the circle
 * @param {number} radius - Size of the circle's radius
 * @param {number?} slice - An optional decimal (0 - 1) of how much of the circle to draw, sweeping clockwise
 * @param {number?} from - An optional decimal (0 - 1) of the starting angle of the slice, starting from the east and sweeping clockwise
 */
function fillCircle(position, radius, slice, from) {
    ctx.beginPath();
    ctx.arc(
        position[0],
        position[1],
        radius,
        calc.Tau * (from || 0),
        calc.Tau * (slice || 1)
    );
    ctx.fill();
}