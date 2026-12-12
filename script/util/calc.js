/** Utilities for mathematical calculations */

export {
    Tau, halfPi,

    clamp,
    project,

    sinusoid,
    arrayDifference,

    average, weightedAverage,
    presenceSensitiveAverage,
    loudnessSensitiveAverage,
    dualSensitivityAverage
}


// Mathematical Constants

/**
 * Equal to Pi times 2
 * @type {number}
 */
const Tau = Math.PI * 2;

/**
 * Equal to Pi over 2
 * @type {number}
 */
const halfPi = Math.PI / 2;


// Basic Calculations

/**
 * Returns the value, but not lower than min and not higher than max, inclusive.
 * 
 * @param {number} value - The original value
 * @param {number} min - Keep value at or above this
 * @param {number} max - Keep value at or below this
 * @returns {number}
 */
function clamp(value, min, max) {
    return Math.min(Math.max(min, value), max);
}

/**
 * Returns a point `[x, y]` projected at an angle to a distance.
 * 
 * @example
 * // Angles are measured in turns
 * angle = 0;    // => East
 * angle = 0.25; // => South
 * angle = 0.5;  // => West
 * angle = 0.75; // => North
 * angle = 1;    // => East (one full turn)
 * 
 * @param {number} angle - A decimal (0 - 1) angle, starting from the east and sweeping clockwise
 * @param {number} distance - How far along the given angle to project to
 * @returns {[number, number]}
 */
function project(angle, distance) {
    angle *= Tau;

    return [
        distance * Math.cos(angle),
        distance * Math.sin(angle)
    ];
}


// Array Calculations

/**
 * Applies a Sinusoid filter to an array of values. Originally from AaronOS Music.
 * 
 * Pulls low values down and high values up, making midranges more exaggerated.
 * 
 * @param {Array.<number>} values - An array of numbers
 * @param {number} max - The maximum value that could appear in values
 * @param {number} start - Array index to start at
 * @param {number} end - Array index to end before
 * @returns {Array.<number>}
 */
function sinusoid(values, max, start, end) {
    let array = new Array(end - start);

    let divisor    = max *  2;
    let multiplier = max / -2;
    let addend     = max /  2;

    for (let value = start; value < end; value++) {
        array[value] = Math.cos(values[value] * Tau / divisor) * multiplier + addend;
    }

    return array;
}

/**
 * Creates an array of differences between two arrays' values (subtracts oldArray from newArray)
 * 
 * `modifier = "abs"` is legacy, unintended behavior which flips all differences to positive.
 * 
 * `modifier = "floor"` was the intended behavior of the legacy `abs = true` and raises all negative differences to 0.
 * 
 * `modifier = undefined` uses plain subtraction with typical negative differences.
 * 
 * @param {Array.<number>} newArray - Array of starting values.
 * @param {Array.<number>} oldArray - Array whose values are subtracted from `newArray`
 * @param {string?} modifier - `undefined`, `"abs"`, or `"floor"`
 * @returns {Array.<number>}
 */
function arrayDifference(newArray, oldArray, modifier) {
    let result = new Array(newArray.length);

    if (modifier === "abs") {
        for (let index = 0; index < result.length; index++) {
            result[index] = Math.abs(newArray[index] - oldArray[index]);
        }
    } else if (modifier === "floor") {
        for (let index = 0; index < result.length; index++) {
            result[index] = Math.max(0, newArray[index] - oldArray[index]);
        }
    } else {
        for (let index = 0; index < result.length; index++) {
            result[index] = newArray[index] - oldArray[index];
        }
    }

    return result;
}


// Averaging Calculations

/**
 * Calculates the average value from an array of values.
 * 
 * @param {Array.<number>} values - An array of numbers
 * @returns {number}
 */
function average(values) {
    let avg = 0;

    for (let value = 0; value < values.length; value++) {
        avg += values[value];
    }

    return avg / values.length;
}

/**
 * Calculates the "heaviest" index based on the values of an array
 * 
 * @param {Array.<number>} values - An array of numbers
 * @param {number} fallback - Returned if result is 0
 * @returns {number}
 */
function weightedAverage(values, fallback) {
    let avg = 0;
    let weight = 0;

    for (let value = 0; value < values.length; value++) {
        avg += value * values[value];
        weight += values[value];
    }

    if (weight === 0) {
        return fallback;
    } else {
        return avg / weight;
    }
}

/**
 * Calculates the average value from an array of values, adjusted for sensitivity to nonzero values.
 * 
 * Any nonzero value has a substantial impact. Higher sensitivities raise small values to have a more similar impact to large values.
 * 
 * For example, at (1 / 2) large values still stand out from small values.
 * But at (1 / 256) large values and small values will have nearly the same effect.
 * 
 * Choose a low sensitivity if you still want varying loudness to be a factor, or a high one if you only care whether any loudness exists at all.
 * 
 * @param {Array.<number>} values - An array of numbers
 * @param {number} max - The maximum value that could appear in values
 * @param {number} sensitivity - A fraction i.e. `(1 / x)` where `x` increases sensitivity
 * @returns {number}
 */
function presenceSensitiveAverage(values, max, sensitivity) {
    let avg = 0;

    let multiplier = Math.pow(max, 1 - sensitivity);
    
    for (let value = 0; value < values.length; value++) {
        avg += Math.pow(values[value], sensitivity) * multiplier;
    }

    return avg / values.length;
}

/**
 * Calculates the average value from an array of values, adjusted for sensitivity to loud values.
 * 
 * Be gentle with sensitivity; a value too high can cause one spike to overpower the entire average.
 * 
 * @param {Array.<number>} values - An array of numbers
 * @param {number} sensitivity - A number which determines loudness sensitivity
 * @returns 
 */
function loudnessSensitiveAverage(values, sensitivity) {
    let avg = 0;
    
    for (let value = 0; value < values.length; value++) {
        avg += Math.pow(values[value], sensitivity);
    }

    return Math.pow(avg / values.length, 1 / sensitivity);
}

/**
 * Averages the result of the presenceSensitiveAverage and the loudnessSensitiveAverage.
 * 
 * Good if you need to emphasize loud spikes and wide sweeps at the same time.
 * 
 * @param {Array.<number>} values - An array of numbers
 * @param {number} max - The maximum value that could appear in values
 * @param {number} presenceSensitivity - A fraction i.e. `(1 / x)` where `x` increases presence sensitivity
 * @param {number} loudnessSensitivity - A number which determines loudness sensitivity
 * @returns 
 */
function dualSensitivityAverage(values, max, presenceSensitivity, loudnessSensitivity) {
    return (
        presenceSensitiveAverage(values, max, presenceSensitivity) +
        loudnessSensitiveAverage(values,      loudnessSensitivity)
    ) / 2;
}