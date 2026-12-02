/** Represents visualizer scenes */

import * as analyser    from "../audio/analyser.js";
import * as canvas      from "../ui/canvas.js";
import * as visualizer  from "../graphics/visualizer.js";
import * as draw        from "../graphics/draw.js";
import * as themes      from  "./themes.js";
import * as preferences from  "./preferences.js";

export {
    zz_theme, zz_debugData,
    bars, levels
}


// Scenes

/** Displays a graph of possible colors from the theme */
const zz_theme = {
    title: "View Theme",
    theme: themes.rainbow,

    options: {
        fullSize: {
              title: "Fill Entire Screen",
              value: preferences.load("scenes.theme.fullSize", false),
            default: false
        }
    },

    setup: function() {
        let left = 0;
        let top = 0;
        let size = 256;

        if (this.options.fullSize.value) {
            if (canvas.width > canvas.height) {
                size = canvas.height;
                left = Math.round((canvas.width - canvas.height) / 2);
            } else {
                size = canvas.width;
                top = Math.round((canvas.height - canvas.width) / 2);
            }
        } else {
            left = Math.round(canvas.width / 2) - 128;
            top = Math.round(canvas.height / 2) - 128;
        }

        let bottom = canvas.height - top;
        let inverseSize = 1 / size;
        let rectifier = inverseSize * 255;

        // This looks repetitive and I don't like it, but it is more efficient.

        if (visualizer.theme.usesFrequency) {
            // Theme uses frequency and amplitude; draw pixels
            if (visualizer.theme.usesAmplitude) {
                for (let frequency = 0; frequency < size; frequency++) {
                    for (let amplitude = 0; amplitude < size; amplitude++) {
                        draw.ctx.fillStyle = visualizer.theme.mix(
                            amplitude * rectifier,
                            frequency * inverseSize
                        );
                        draw.ctx.fillRect(
                            left   + frequency,
                            bottom - amplitude,
                            1, 1
                        );
                    }
                }

            // Theme only uses frequency; draw columns
            } else {
                for (let frequency = 0; frequency < size; frequency++) {
                    draw.ctx.fillStyle = visualizer.theme.mix(255, frequency * inverseSize);
                    draw.ctx.fillRect(left + frequency, top, 1, size);
                }
            }

        } else {
            // Theme only uses amplitude; draw rows
            for (let amplitude = 0; amplitude < size; amplitude++) {
                draw.ctx.fillStyle = visualizer.theme.mix(
                    amplitude * rectifier,
                    0
                );
                draw.ctx.fillRect(
                    left,
                    bottom - amplitude,
                    size,
                    1
                );
            }
        }
    },

    frame: function() { }
};


/** Displays various graphs of audio data values */
const zz_debugData = {
    title: "View Data",
    theme: themes.meowmusic,

    options: {
        bucket: {
            title: "Data Bucket",
            value: preferences.load("scenes.debugData.bucket", 0),
            default: 0,
            choices: ["Analyzer Buffer", "Standard", "Bass", "Mid", "Treble"]
        }
    },

    padding: 32,
    buckets: ["buffer", "standard", "bass", "mid", "treble"],
    bucket: "buffer",
    bucketText: "",
    dataObj: { },

    setup: function() {
        this.dataObj = {};
        this.bucket = this.buckets[this.options.bucket.value];
        this.dataObj[this.bucket] = ["data", "averageAmplitude", "averageFrequency"];
        this.bucketText = this.options.bucket.choices[this.options.bucket.value] +
            " ( " + analyser.size[this.bucket] + " / " + analyser.size.buffer + " )";
    },

    frame: function() { // TODO: Show all data fields
        draw.clear();
        let data = analyser.getData(this.dataObj)[this.bucket];
        let leftNudge = this.padding;
        let topNudge = this.padding * 3;

        // Average Amplitude

        draw.setFill("oklch(0.25 0 0 / 1)");
        draw.ctx.fillRect(
            leftNudge,
            topNudge,
            this.padding,
            -1
        );

        draw.setFill(visualizer.theme.mix(data.averageAmplitude, 0));
        draw.ctx.fillRect(
            leftNudge,
            topNudge + 256,
            this.padding,
            data.averageAmplitude * -1 - 1
        );

        leftNudge += this.padding * 2;

        // Bucket Name & Length
        
        draw.setFill("oklch(0.5 0 0 / 1)");
        draw.ctx.fillText(
            this.bucketText,
            leftNudge + 6,
            topNudge - 6
        );

        // Bucket Data
        
        draw.setFill("oklch(0.25 0 0 / 1)");
        draw.ctx.fillRect(
            leftNudge,
            topNudge,
            analyser.size[this.bucket],
            -1
        );

        draw.fillBars(
            [
                leftNudge,
                topNudge + 256
            ],
            [
                analyser.size[this.bucket],
                -256
            ],
            -1, 1,
            data.data
        );

        topNudge += this.padding + 256;

        // Average Frequency

        draw.setFill("oklch(0.25 0 0 / 1)");
        draw.ctx.fillRect(
            leftNudge - 1,
            topNudge,
            1,
            this.padding
        );
        draw.ctx.fillRect(
            leftNudge + analyser.size[this.bucket],
            topNudge,
            1,
            this.padding
        );

        draw.setFill(visualizer.theme.mix(
            255,
            data.averageFrequency / analyser.size[this.bucket]
        ));
        draw.ctx.fillRect(
            leftNudge + data.averageFrequency,
            topNudge,
            1,
            this.padding
        );
    }
}


/** A series of bars with bobbers and a treble bar */
const bars = {
    title: "Bars",
    theme: themes.meowmusic,

    options: {
        bobbers: {
              title: "Use Bobbers",
              value: preferences.load("scenes.bars.bobbers", false),
            default: false
        },
        treble: {
              title: "Treble Footer",
              value: preferences.load("scenes.bars.treble", true),
            default: true
        }
    },

    peaks: null,
    peakFrames: null,
    bobberTime: 15,
    bobberSpeed: 1,

    left: 0,
    base: 0,
    width: 0,
    height: 0,

    foot: -1 / 5,
    ratio: 5 / 6,

    setup: function() {
        this.peaks = new Uint8Array(analyser.size.standard);
        this.peakFrames = new Array(analyser.size.standard);

        this.left = canvas.width * 0.1;
        this.base = canvas.height * 0.75;
        this.width = canvas.width * 0.8;
        this.height = canvas.height * -0.5;
    },

    frame: function() {
        draw.clear();

        let data = analyser.getData({
            standard: ["data"]
        }).standard.data;

        let trebleHints;

        if (this.options.bobbers.value) {

            for (let bobber = 0; bobber < analyser.size.standard; bobber++) {
                // If bobber has been pushed up, reset it.
                if (data[bobber] >= this.peaks[bobber]) {
                    this.peaks[bobber] = data[bobber];
                    this.peakFrames[bobber] = visualizer.frameCount;
                // If the bobber isn't at the bottom...
                } else if (this.peaks[bobber] > 0) {
                    // If it's been floating longer than desired...
                    let waitFrames = this.bobberTime * visualizer.delta;
                    if (visualizer.frameCount - this.peakFrames[bobber] > waitFrames) {
                        // Fall.
                        this.peaks[bobber] = Math.max(this.peaks[bobber] - this.bobberSpeed * visualizer.delta, 0);
                    }
                }
            }

            trebleHints = draw.fillBars(
                [this.left, this.base],
                [this.width, this.height],
                this.foot, this.ratio,
                data, this.peaks
            );
        } else {
            trebleHints = draw.fillBars(
                [this.left, this.base],
                [this.width, this.height],
                this.foot, this.ratio,
                data
            );
        }

        if (this.options.treble.value) {
            let trebleData = analyser.getData({
                treble: ["averageAmplitude"]
            }).treble.averageAmplitude;

            let trebleDecimal = trebleData / 255;

            let trebleTop = trebleHints.space * 2;
            let trebleFactor = this.height * -0.2;
            let treblePush = trebleDecimal * trebleFactor;
            let trebleWidth = analyser.size.standard * (trebleHints.width + trebleHints.space) - trebleHints.space;
            let trebleHeight = Math.max(trebleHints.space, 1);

            draw.setFill(visualizer.theme.mix(trebleData, trebleDecimal));
            draw.ctx.fillRect(
                trebleHints.left,
                Math.round(this.base + trebleTop + treblePush),
                trebleWidth,
                trebleHeight
            );
        }
    }
};

/** Three centered bars, one for each bucket's amplitude */
const levels = {
    title: "Levels",
    theme: themes.rainbow,

    options: {
        style: {
            title: "Style",
            value: preferences.load("scenes.levels.style", 0),
            default: 0,
            choices: ["Retro", "Simple"]
        },
        frequency: {
            title: "Frequency Response",
            value: preferences.load("scenes.levels.frequency", 1),
            default: true
        }
    },

    left: 0,
    base: 0,
    width: 0,
    height: 0,

    levelOffset: 0,
    levelHeight: 0,

    ratio: 2 / 3,
    buckets: ["bass", "mid", "treble"],
    frequencies: [0, 0, 0],

    setup: function() {
        this.left = canvas.width * 0.1;
        this.base = canvas.height * 0.75;
        this.width = canvas.width * 0.8;
        this.height = canvas.height * -0.5;

        this.levelOffset = 1 / 3 * this.height;
        this.levelHeight = 1 / 4 * this.height;

        // Originally [0, 0.5, 1] but this means bass and treble are the same color.
        // So instead I'm using the middle of each bucket's range
        this.frequencies = [
             analyser.size.bass   * 0.5                           / analyser.size.buffer,
            (analyser.size.mid    * 0.5 + analyser.size.bass    ) / analyser.size.buffer,
            (analyser.size.treble * 0.5 + analyser.size.standard) / analyser.size.buffer
        ];
    },

    frame: function() {
        draw.clear();
        let data;

        // Frequency Response
        if (this.options.frequency.value && visualizer.theme.usesFrequency) {
            data = analyser.getData({
                bass  : ["averageAmplitude", "averageFrequency"],
                mid   : ["averageAmplitude", "averageFrequency"],
                treble: ["averageAmplitude", "averageFrequency"]
            });
        
        // No Frequency
        } else {
            data = analyser.getData({
                bass  : ["averageAmplitude"],
                mid   : ["averageAmplitude"],
                treble: ["averageAmplitude"]
            });
        }

        // Simple style
        if (this.options.style.value) {
            let frequencies;

            if (this.options.frequency.value && visualizer.theme.usesFrequency) {
                frequencies = [
                    data.bass  .averageFrequency / analyser.size.bass,
                    data.mid   .averageFrequency / analyser.size.mid,
                    data.treble.averageFrequency / analyser.size.treble
                ];
            } else {
                frequencies = this.frequencies;
            }

            for (let bucket in this.buckets) {
                draw.fillProgress(
                    [
                        this.left,
                        this.base + this.levelOffset * bucket
                    ],
                    [
                        this.width,
                        this.levelHeight
                    ],
                    true,
                    data[this.buckets[bucket]].averageAmplitude,
                    frequencies[bucket]
                );
            }

        // Retro style
        } else {
            // TODO: Implement
        }
    }
};