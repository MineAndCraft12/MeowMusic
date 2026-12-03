/** Cotains the rendering context and helper functions for drawing */

import * as canvas     from "../ui/canvas.js";
import * as visualizer from  "./visualizer.js";

export {
    ctx, registerRenderingContext,
    clear, setStroke, setFill,
    fillBar, fillBars,
    fillGrid, fillProgress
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


// Helpers

/**
 * Calculates common values across multiple bars in a set.
 * 
 * Values returned: width, space, footHeight, left, top
 * 
 * @param {[number, number]} position - Starting (x, y) position for the set.
 * @param {[number, number]} dimensions - Width and height of the set.
 * @param {number} foot - Extra length at the beginning of the bar.
 * @param {number} ratio - Ratio of bar width to empty space.
 * @param {number} totalIndices - Total length of the set.
 * @returns {Object} width, space, footHeight, left, top
 */
function calculateBars(position, dimensions, foot, ratio, totalIndices) {
    let width = Math.round(dimensions[0] / totalIndices * ratio);
    let space = Math.round(dimensions[0] / totalIndices * (1 - ratio));
    // Since we round to integers the total width is not precise; offset to account for this.
    let nudge = Math.round(((width + space) * totalIndices - dimensions[0]) / 2);

    return {
        width: width,
        space: space,
        footHeight: Math.round(width * foot),
        left: Math.round(position[0]) - nudge,
        top: Math.round(position[1])
    };
}

/**
 * Draws a single bar in a set.
 * 
 * @param {Object} calculated - Common values from `calculateBars`
 * @param {number} heightDimension - Height of the set.
 * @param {number} totalIndices - Total length of the set.
 * @param {number} index - Index of this bar in the set.
 * @param {number} amount - Value of this bar in the set.
 * @param {number|undefined} bobber - An optional bobber on top of the bar.
 */
function drawBar(calculated, heightDimension, totalIndices, index, amount, bobber) {
    let offset = index * (calculated.width + calculated.space);
    let height = Math.round(amount / 255 * heightDimension);

    if (bobber != null) {
        let bobberTop = Math.round(bobber / 255 * heightDimension);

        // Draw the bobber
        ctx.fillStyle = visualizer.theme.mix(bobber, index / (totalIndices - 1));
        ctx.fillRect(
            calculated.left + offset,
            calculated.top + bobberTop,
            calculated.width,
            calculated.footHeight
        );

        // Draw the bar (minus foot because bobber is the foot)
        ctx.fillStyle = visualizer.theme.mix(amount, index / (totalIndices - 1));
        ctx.fillRect(
            calculated.left + offset,
            calculated.top,
            calculated.width,
            height
        );
    } else {
        // Draw the bar
        ctx.fillStyle = visualizer.theme.mix(amount, index / (totalIndices - 1));
        ctx.fillRect(
            calculated.left + offset,
            calculated.top,
            calculated.width,
            calculated.footHeight + height
        );
    }
}


// Exports

/**
 * Draws one vertical bar with automatic color as if it were part of a `draw.fillBars` set.
 * Maximum data value is 255.
 * 
 * Always aligns to integer positions. Negative dimensions and foot are permitted.
 * 
 * @param {[number, number]} position - Starting (x, y) position for the set.
 * @param {[number, number]} dimensions - Width and height of the set.
 * @param {number} foot - Extra length at the beginning of the bar.
 * @param {number} ratio - Ratio of bar width to empty space.
 * @param {number} totalIndices - Total length of the set.
 * @param {number} index - Index of this bar in the set.
 * @param {number} amount - Value of this bar in the set.
 * @param {number|undefined} bobber - An optional bobber on top of the bar.
 * @returns {Object} Calculations used for the bars - width, space, footHeight, left, top
 */
function fillBar(position, dimensions, foot, ratio, totalIndices, index, amount, bobber) {
    let calculated = calculateBars(position, dimensions, foot, ratio, totalIndices);

    drawBar(
        calculated,
        dimensions[1], totalIndices, index, amount, bobber
    );

    return calculated;
}

/**
 * Draws a full set of vertical bars with automatic color. Maximum data value is 255.
 * 
 * Always aligns to integer positions. Negative dimensions and foot are permitted.
 * 
 * @param {[number, number]} position - Starting (x, y) position for the set.
 * @param {[number, number]} dimensions - Width and height of the set.
 * @param {number} foot - Extra length at the beginning of each bar.
 * @param {number} ratio - Ratio of bar width to empty space.
 * @param {Array.<number>} values - A set of values to render into bars.
 * @returns {Object} Calculations used for the bars - width, space, footHeight, left, top
 */
function fillBars(position, dimensions, foot, ratio, values, bobbers) {
    let totalIndices = values.length;
    let calculated = calculateBars(position, dimensions, foot, ratio, totalIndices);
    let useBobbers = (bobbers != null);

    if (useBobbers) {
        for (var index = 0; index < totalIndices; index++) {
            drawBar(calculated, dimensions[1], totalIndices, index, values[index], bobbers[index]);
        }
    } else {
        for (var index = 0; index < totalIndices; index++) {
            drawBar(calculated, dimensions[1], totalIndices, index, values[index]);
        }
    }

    return calculated;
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

    // Horizontal-like (width, left, etc) in calculatedVertical are actually vertical-like (height, top, etc)
    let calculatedHorizontal = calculateBars(position, dimensions, 0, ratio, totalHorizontal);
    let calculatedVertical = calculateBars(
        [position[1], position[0]],
        [dimensions[1], dimensions[0]],
        0, ratio, totalVertical
    );

    for (let y = 0; y < totalVertical; y++) {
        let offsetVertical =  y * (calculatedVertical.width + calculatedVertical.space);

        for (let x = 0; x < totalHorizontal; x++) {
            let offsetHorizontal = x * (calculatedHorizontal.width + calculatedHorizontal.space);

            ctx.globalAlpha = alphas[y][x];
            ctx.fillStyle = visualizer.theme.mix(amplitudes[y][x], frequencies[y][x]);
            
            ctx.fillRect(
                calculatedHorizontal.left + offsetHorizontal,
                calculatedVertical.left + offsetVertical,
                calculatedHorizontal.width,
                calculatedVertical.width
            );
        }
    }

    ctx.globalAlpha = 1;
}

function fillProgress(position, dimensions, centered, amplitude, frequency) {
    let leftNudge = 0;
    let width = Math.max(Math.round(amplitude / 255 * dimensions[0]), 2);

    if (centered) {
        leftNudge = Math.round((dimensions[0] - width) * 0.5);
    }

    ctx.fillStyle = visualizer.theme.mix(amplitude, frequency);
    ctx.fillRect(
        Math.round(position[0]) + leftNudge,
        Math.round(position[1]),
        width,
        Math.round(dimensions[1])
    )
}