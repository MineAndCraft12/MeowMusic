/** Represents visualizer scenes */

import * as analyser    from "../audio/analyser.js";
import * as canvas      from "../ui/canvas.js";
import * as visualizer  from "../graphics/visualizer.js";
import * as draw        from "../graphics/draw.js";
import * as preferences from  "./preferences.js";

export {
    theme, debugData,
    bars
}


// Scenes

/** Displays a graph of possible colors from the theme */
const theme = {
    title: "View Theme",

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

        for (var frequency = 0; frequency < size; frequency++) {
            for (var amplitude = 0; amplitude < size; amplitude++) {
                draw.setFill(visualizer.theme.mix(amplitude / size * 255, frequency / size));
                draw.ctx.fillRect(left + frequency, bottom - amplitude, 1, 1);
            }
        }
    },

    frame: function() { }
};


/** Displays various graphs of audio data values */
const debugData = {
    title: "View Data",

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

    options: {
        bobbers: {
              title: "Use Bobbers",
              value: preferences.load("scenes.bars.bobbers", false),
            default: false
        },
        treble: {
              title: "Treble Line",
              value: preferences.load("scenes.bars.treble", true),
            default: true
        }
    },

    peaks: null,
    peakFrames: null,
    foot: -1 / 5,
    ratio: 5 / 6,

    setup: function() {
        this.peaks = new Uint8Array(analyser.size.standard);
        this.peakFrames = new Array(analyser.size.standard);
    },

    frame: function() {
        draw.clear();

        let data = analyser.getData({
            standard: ["data"]
        }).standard.data;

        let left = canvas.width * 0.1;
        let base = canvas.height * 0.75;
        let width = canvas.width * 0.8;
        let height = canvas.height * -0.5;

        let trebleHints;

        if (this.options.bobbers.value) {
            // Bobber frames at 60fps
            let bobberTime = 15;
            let bobberSpeed = 1;

            for (let bobber = 0; bobber < analyser.size.standard; bobber++) {
                // If bobber has been pushed up, reset it.
                if (data[bobber] >= this.peaks[bobber]) {
                    this.peaks[bobber] = data[bobber];
                    this.peakFrames[bobber] = visualizer.frameCount;
                // If the bobber isn't at the bottom...
                } else if (this.peaks[bobber] > 0) {
                    // If it's been floating longer than desired...
                    let waitFrames = bobberTime * visualizer.delta;
                    if (visualizer.frameCount - this.peakFrames[bobber] > waitFrames) {
                        // Fall.
                        this.peaks[bobber] = Math.max(this.peaks[bobber] - bobberSpeed * visualizer.delta, 0);
                    }
                }
            }

            trebleHints = draw.fillBars(
                [left, base],
                [width, height],
                this.foot, this.ratio,
                data, this.peaks
            );
        } else {
            trebleHints = draw.fillBars(
                [left, base],
                [width, height],
                this.foot, this.ratio,
                data
            );
        }

        if (this.options.treble.value) {
            let trebleData = analyser.getData({
                treble: ["averageAmplitude"]
            }).treble.averageAmplitude;

            let trebleDec = trebleData / 255;

            let trebleTop = trebleHints.space * 2;
            let trebleFactor = height * -0.2;
            let treblePush = trebleDec * trebleFactor;
            let trebleWidth = analyser.size.standard * (trebleHints.width + trebleHints.space) - trebleHints.space;
            let trebleHeight = Math.max(trebleHints.space, 1);

            draw.setFill(visualizer.theme.mix(trebleData, trebleDec));
            draw.ctx.fillRect(
                trebleHints.left,
                Math.round(base + trebleTop + treblePush),
                trebleWidth,
                trebleHeight
            );
        }
    }
};