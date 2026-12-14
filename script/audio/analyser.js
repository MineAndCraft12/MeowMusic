/** Represents the audio frequency analyser ("analyzer" in user interface) */

import * as calc        from "../util/calc.js";
import * as effects     from  "./effects.js";
import * as visualizer  from "../graphics/visualizer.js";
import * as preferences from "../content/preferences.js";

export {
    node, registerNode, getData,
    bufferExponent, setBufferExponent,
    setSensitivity,
    ratio, size
}


// Variables

/**
 * The AnalyserNode. If undefined it hasn't been registered yet.
 * @type {AnalyserNode|undefined}
 */
let node;

/**
 * The power of two which sets the size of the analyser.getData() array.
 * 
 * Default is 10 for 1024, minimum is 8 for 256, maximum is 14 for 16384.
 * @type {number}
 */
let bufferExponent = preferences.load("analyser.bufferExponent", 10);

/**
 * Describes the size ratios between each data bucket and the buffer.
 */
const ratio = {
    // The fft size MUST be 2x the buffer size; any other case is impossible.
    fft   : 2,
    buffer: 1,
    
    // These buckets start at the beginning of the buffer
    standard: (128 / 1024),
    bass    : ( 12 / 1024), // At buffer 256, bass becomes prime.

    // These buckets are "leftovers" of their parents
    mid   : (( 128 -  12) / 1024), // standard range which is not bass
    treble: ((1024 - 128) / 1024)  // buffer range which is not standard
}

/**
 * Describes the size of each data bucket.
 */
let size = {
    fft     : 1024 * ratio.fft,      // Default 2048
    buffer  : 1024 * ratio.buffer,   // Default 1024
    standard: 1024 * ratio.standard, // Default  128
    bass    : 1024 * ratio.bass,     // Default   12
    mid     : 1024 * ratio.mid,      // Default  116
    treble  : 1024 * ratio.treble    // Default  896
};

/** Contains the actual data buckets used by the visualizer. */
const buckets = {
    buffer: {
        source: "analyser",
        rangeAtEnd: false,
        dataPrev: new Uint8Array(size.buffer),
        data: new Uint8Array(size.buffer),

        // High sensitivity to wide ranges of quiet values, combined with very high sensitivity to small spikes of loud values.
        // End result: roughly matches my perception of the track's total loudness
        averageAmplitudeModifier: "dualSensitivityAverage",
        averageAmplitudeLoudnessSensitivity: 64,
        averageAmplitudePresenceSensitivity: 1 / 32,
        averageAmplitude: 0,

        amplitudePulsePrev: 0,
        amplitudePulse: 0,

        averageFrequency: 0,
        
        frame: {
            data            : 0,
            averageAmplitude: 0,
            averageFrequency: 0
        }
    },

    standard: {
        source: "buffer",
        rangeAtEnd: false,
        dataPrev: new Array(size.standard).fill(0),
        data: new Array(size.standard),
        amplitudeModifier: "sinusoid",

        // Some sensitivity to wide ranges of quiet values, combined with medium sensitivity to small spikes of loud values.
        // I'm not entirely satisfied with this... feels like it hangs out in the middle too often.
        // Maybe I'm taking the wrong approach. But this is the best I can do with what I've prepared for now.
        averageAmplitudeModifier: "dualSensitivityAverage",
        averageAmplitudeLoudnessSensitivity: 8,
        averageAmplitudePresenceSensitivity: 1 / 2,
        averageAmplitude: 0,

        amplitudePulsePrev: 0,
        amplitudePulse: 0,

        averageFrequency: 0,

        frame: {
            data            : 0,
            averageAmplitude: 0,
            averageFrequency: 0
        }
    },

    bass: {
        source: "standard",
        rangeAtEnd: false,
        dataPrev: new Array(size.bass).fill(0),
        data: new Array(size.bass),

        // A standard average seems to work best here.
        averageAmplitude: 0,

        amplitudePulsePrev: 0,
        amplitudePulse: 0,

        averageFrequency: 0,

        frame: {
            data            : 0,
            averageAmplitude: 0,
            averageFrequency: 0
        }
    },

    mid: {
        source: "standard",
        rangeAtEnd: true,
        dataPrev: new Array(size.mid),
        data: new Array(size.mid),

        // Slight sensitivity to wide ranges of quiet values, combined with high sensitivity to small spikes of loud values.
        // End result: Loudness of peaks are emphasized while wider pads and such still have a noticeable impact.
        averageAmplitudeModifier: "dualSensitivityAverage",
        averageAmplitudeLoudnessSensitivity: 32,
        averageAmplitudePresenceSensitivity: 1 / 1.5,
        averageAmplitude: 0,

        amplitudePulsePrev: 0,
        amplitudePulse: 0,

        averageFrequency: 0,
        
        frame: {
            data            : 0,
            averageAmplitude: 0,
            averageFrequency: 0
        }
    },

    treble: {
        source: "buffer",
        rangeAtEnd: true,
        dataPrev: new Uint8Array(size.treble).fill(0),
        data: new Uint8Array(size.treble),

        // High sensitivity to low values, emphasises wide spreads of unfocused loudness.
        // End result: mostly ignores sharp spikes of leads but responds well to snares, cymbals, etc
        averageAmplitudeModifier: "presenceSensitiveAverage",
        averageAmplitudeSensitivity: 1 / 16,
        averageAmplitude: 0,

        amplitudePulsePrev: 0,
        amplitudePulse: 0,

        averageFrequency: 0,

        frame: {
            data            : 0,
            averageAmplitude: 0,
            averageFrequency: 0
        }
    }
};


// Registration

/**
 * Registers a new AnalyserNode and returns it for connection to other nodes.
 * 
 * You cannot use the analyser module until the audio module calls this function.
 * 
 * @param {AudioContext} context - The active AudioContext
 * @returns {AnalyserNode}
 */
function registerNode(context) {
    node = context.createAnalyser();

    setBufferExponent(bufferExponent);

    setSensitivity(preferences.load("analyser.sensitivity", 0));

    

    // Launch the visualizer
    requestAnimationFrame(visualizer.setup);

    return node;
}


// Methods

/**
 * Sets the volume sensitivity to normal or high.
 * @param {number} sensitivity - 0 for Normal or 1 for High
 */
function setSensitivity(sensitivity) {
    if (sensitivity) {
        // My quieter music looks about as loud as normal music around this range
        node.maxDecibels = -23;
        node.minDecibels = -65;
    } else {
        // Most of my music peaks around this range
        node.maxDecibels = -20;
        // Most of my music looks like random noise below this range
        node.minDecibels = -60;
    }
}

/**
 * Sets a new buffer length by raising 2 to a provided power.
 * 
 * @param {number} newExponent - A number between 8 and 14.
 */
function setBufferExponent(newExponent) {
    // Application breaks if exponent is outside these clamp bounds
    bufferExponent = calc.clamp(newExponent, 8, 14);
    let bufferLength = 2 ** bufferExponent;

    size = {
        fft     : bufferLength * ratio.fft,
        buffer  : bufferLength * ratio.buffer,
        standard: bufferLength * ratio.standard,
        bass    : bufferLength * ratio.bass,
        mid     : bufferLength * ratio.mid,
        treble  : bufferLength * ratio.treble
    };

    buckets.buffer  .data = new Uint8Array(size.buffer  );
    buckets.standard.data = new      Array(size.standard);
    buckets.bass    .data = new      Array(size.bass    );
    buckets.mid     .data = new      Array(size.mid     );
    buckets.treble  .data = new Uint8Array(size.treble  );

    buckets.buffer  .dataPrev = new Uint8Array(size.buffer  );
    buckets.standard.dataPrev = new      Array(size.standard).fill(0);
    buckets.bass    .dataPrev = new      Array(size.bass    ).fill(0);
    buckets.mid     .dataPrev = new      Array(size.mid     ).fill(0);
    buckets.treble  .dataPrev = new Uint8Array(size.treble  );

    node.fftSize = size.fft;
    effects.setDelayByFFT(size.fft);

    if (visualizer.ready) {
        visualizer.setupContent();
    }
}

/**
 * Renders a data bucket and any prerequisite buckets.
 * 
 * @param {string} bucket 
 * @param {string} selected 
 * @returns {Object}
 */
function renderData(bucket, selected) {
    // If the selected hasn't been rendered yet...
    if (buckets[bucket].frame[selected] !== visualizer.frameCount) {
        // If this bucket's data hasn't been rendered yet...
        if (buckets[bucket].frame.data !== visualizer.frameCount) {
            let source = buckets[bucket].source;

            // Copy the old data before it's gone
            if (buckets[bucket].data instanceof Uint8Array) {
                buckets[bucket].dataPrev.set(buckets[bucket].data);
            } else {
                for (let i = 0; i < buckets[bucket].data.length; i++) {
                    buckets[bucket].dataPrev[i] = buckets[bucket].data[i];
                }
            }
            
            // If this bucket's data comes straight from the analyser...
            if (source === "analyser") {
                node.getByteFrequencyData(buckets[bucket].data);

            // If this bucket's data comes from another bucket...
            } else {
                // Recurse to render that bucket's data
                renderData(source, "data");

                // Check if this data comes from the end of the source
                let scanStart = 0;
                let scanEnd = size[bucket];
                if (buckets[bucket].rangeAtEnd) {
                    scanStart = size[source] - size[bucket];
                    scanEnd = size[source];
                }

                // Apply effects and render this bucket's data based on its source
                if (buckets[bucket].hasOwnProperty("amplitudeModifier")) {
                    
                    let amplitudeModifier = calc[buckets[bucket].amplitudeModifier];
                    buckets[bucket].data = amplitudeModifier(buckets[source].data, 255, scanStart, scanEnd);
                
                // No effects are required, just do a plain data copy
                } else {
                    for (let index = 0; index < size[bucket]; index++) {
                        buckets[bucket].data[index] = buckets[source].data[index + scanStart];
                    }
                }
            }

            buckets[bucket].frame.data = visualizer.frameCount;
            
            // If selected is data, we now have it and we are done here.
            if (selected === "data") {
                return buckets[bucket].data;
            }
        }

        // Back up previous amplitude pulse before we lose it
        if (selected === "amplitudePulse") {
            buckets[bucket].amplitudePulsePrev = buckets[bucket].amplitudePulse;
        }

        if (selected === "averageAmplitude" || selected === "amplitudePulse") {
            // If this bucket uses a special averager...
            if (buckets[bucket].hasOwnProperty("averageAmplitudeModifier")) {

                // Presence Sensitive Average
                if (buckets[bucket].averageAmplitudeModifier === "presenceSensitiveAverage") {
                    if (selected === "averageAmplitude") {
                        buckets[bucket].averageAmplitude =
                            calc.presenceSensitiveAverage(
                                buckets[bucket].data, 255,
                                buckets[bucket].averageAmplitudeSensitivity
                            );
                    } else {
                        buckets[bucket].amplitudePulse =
                            calc.presenceSensitiveAverage(
                                calc.arrayDifference(buckets[bucket].data, buckets[bucket].dataPrev, "floor"),
                                255,
                                buckets[bucket].averageAmplitudeSensitivity
                            );
                    }

                // Loudness Sensitive Average
                } else if (buckets[bucket].averageAmplitudeModifier === "loudnessSensitiveAverage") {
                    if (selected === "averageAmplitude") {
                        buckets[bucket].averageAmplitude =
                            calc.loudnessSensitiveAverage(
                                buckets[bucket].data,
                                buckets[bucket].averageAmplitudeSensitivity
                            );
                    } else {
                        buckets[bucket].amplitudePulse =
                            calc.loudnessSensitiveAverage(
                                calc.arrayDifference(buckets[bucket].data, buckets[bucket].dataPrev, "floor"),
                                buckets[bucket].averageAmplitudeSensitivity
                            );
                    }

                // Dual Sensitivity Average
                } else if (buckets[bucket].averageAmplitudeModifier === "dualSensitivityAverage") {
                    if (selected === "averageAmplitude") {
                        buckets[bucket].averageAmplitude =
                            calc.dualSensitivityAverage(
                                buckets[bucket].data, 255,
                                buckets[bucket].averageAmplitudePresenceSensitivity,
                                buckets[bucket].averageAmplitudeLoudnessSensitivity
                            );
                    } else {
                        buckets[bucket].amplitudePulse =
                            calc.dualSensitivityAverage(
                                calc.arrayDifference(buckets[bucket].data, buckets[bucket].dataPrev, "floor"),
                                255,
                                buckets[bucket].averageAmplitudePresenceSensitivity,
                                buckets[bucket].averageAmplitudeLoudnessSensitivity
                            );
                    }

                // Fallback to standard average if not recognized
                } else {
                    if (selected === "averageAmplitude") {
                        buckets[bucket].averageAmplitude = calc.average(buckets[bucket].data);
                    } else {
                        buckets[bucket].amplitudePulse = calc.average(
                            calc.arrayDifference(buckets[bucket].data, buckets[bucket].dataPrev, "floor")
                        );
                    }
                }
            // Standard average
            } else {
                if (selected === "averageAmplitude") {
                    buckets[bucket].averageAmplitude = calc.average(buckets[bucket].data);
                } else {
                    buckets[bucket].amplitudePulse = calc.average(
                        calc.arrayDifference(buckets[bucket].data, buckets[bucket].dataPrev, "floor")
                    );
                }
            }

        } else if (selected === "averageFrequency") {
            // Weighted average between current and previous frequency to prevent sharp jumps
            buckets[bucket].averageFrequency = (
                // Fall back to the last known frequency if needed; somewhat mitigates wide jumps when audio is quiet.
                0.25 * calc.weightedAverage(buckets[bucket].data, buckets[bucket].averageFrequency) +
                0.75 * buckets[bucket].averageFrequency
            );
        }

        if (selected === "amplitudePulse") {
            // TODO: Find and fix the NaN
            // Temporary stopgap for stupendously rare NaN
            if (isNaN(buckets[bucket].amplitudePulse)) {
                buckets[bucket].amplitudePulse = 0;
            }

            // Pulse raises smoothly but instantly cuts to zero when peak is reached.
            // Slight temporal lag when lowering prevents it looking glitchy when cutting to zero
            if (buckets[bucket].amplitudePulse < buckets[bucket].amplitudePulsePrev) {
                buckets[bucket].amplitudePulse = Math.max(
                    buckets[bucket].amplitudePulse,
                    buckets[bucket].amplitudePulsePrev * Math.pow(0.75, visualizer.delta)
                );
            }
        }

        buckets[bucket].frame[selected] = visualizer.frameCount;
    }

    return buckets[bucket][selected];
}

/**
 * Get a certain set of data from the AnalyserNode.
 * 
 * @example
 * // Gets all data types
 * getData({
 *     buffer  : ["data", "amplitudePulse", "averageAmplitude", "averageFrequency"],
 *     standard: ["data", "amplitudePulse", "averageAmplitude", "averageFrequency"],
 *     bass    : ["data", "amplitudePulse", "averageAmplitude", "averageFrequency"],
 *     mid     : ["data", "amplitudePulse", "averageAmplitude", "averageFrequency"],
 *     treble  : ["data", "amplitudePulse", "averageAmplitude", "averageFrequency"],
 * });
 * // Returns an object like this...
 * // Check analyser.size for the length of each data array
 * {
 *     buffer: {
 *         data: number[],
 *         averageAmplitude: number,
 *         averageFrequency: number
 *     },
 *     ...
 * }
 * 
 * @param {Object} options
 * @returns {Uint8Array}
 */
function getData(options) {
    let obj = {};

    for (let bucket in options) {
        for (let dataset in options[bucket]) {
            if (!obj.hasOwnProperty(bucket)) {
                obj[bucket] = {};
            }
            obj[bucket][ options[bucket][dataset] ] = renderData(bucket, options[bucket][dataset]);
        }
    }

    return obj;
}