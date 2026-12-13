/** Represents visualizer scenes */

import * as calc        from "../util/calc.js";
import * as analyser    from "../audio/analyser.js";
import * as canvas      from "../ui/canvas.js";
import * as visualizer  from "../graphics/visualizer.js";
import * as draw        from "../graphics/draw.js";
import * as themes      from  "./themes.js";
import * as preferences from  "./preferences.js";

export {
    zz_theme, zz_debugData,
    bars, levels,
    orbits
}


// Scenes

/** Displays a graph of possible colors from the theme */
const zz_theme = {
    title: "View Theme",
    theme: themes.rainbow,

    options: {
        fullSize: {
              title: "Fill Entire Screen",
              value: preferences.load("scenes.zz_theme.fullSize", false),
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
            value: preferences.load("scenes.zz_debugData.bucket", 0),
            default: 0,
            choices: ["Analyzer Buffer", "Standard", "Bass", "Mid", "Treble"]
        }
    },

    dataObj: { },
    buckets: ["buffer", "standard", "bass", "mid", "treble"],
    bucket: "buffer",
    bucketText: "",
    widthMultiplier: 1,

    padding: 32,

    setup: function() {
        this.bucket = this.buckets[this.options.bucket.value];

        this.dataObj = {};
        this.dataObj[this.bucket] = ["data", "averageAmplitude", "amplitudePulse", "averageFrequency"];

        this.bucketText = this.options.bucket.choices[this.options.bucket.value] +
            " ( " + analyser.size[this.bucket] + " / " + analyser.size.buffer + " )";

        if (this.bucket === "bass") {
            this.widthMultiplier = 8;
        } else {
            this.widthMultiplier = 1;
        }
    },

    frame: function() {
        draw.clear();
        let data = analyser.getData(this.dataObj)[this.bucket];
        let leftNudge = this.padding;
        let topNudge = this.padding * 4;


        // Amplitude Pulse
        
        draw.setFill("oklch(0.5 0 0 / 1)");
        draw.ctx.fillText(
            "Pulse",
            leftNudge + 3,
            topNudge - 6
        );

        draw.setFill("oklch(0.25 0 0 / 1)");
        draw.ctx.fillRect(
            leftNudge,
            topNudge,
            this.padding,
            -1
        );

        draw.setFill(visualizer.theme.mix(data.amplitudePulse, 0));
        draw.ctx.fillRect(
            leftNudge,
            topNudge + 256,
            this.padding,
            data.amplitudePulse * -1 - 1
        );

        leftNudge += this.padding * 2;


        // Average Amplitude
        
        draw.setFill("oklch(0.5 0 0 / 1)");
        draw.ctx.fillText(
            "Amplitude",
            leftNudge - 6,
            topNudge - 6
        );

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


        // Bucket Data
        
        draw.setFill("oklch(0.5 0 0 / 1)");
        draw.ctx.fillText(
            this.bucketText,
            leftNudge + 6,
            topNudge - 6
        );
        
        draw.setFill("oklch(0.25 0 0 / 1)");
        draw.ctx.fillRect(
            leftNudge,
            topNudge,
            analyser.size[this.bucket] * this.widthMultiplier,
            -1
        );

        draw.fillBars(
            [
                leftNudge,
                topNudge + 256 + (this.widthMultiplier - 1)
            ],
            [
                analyser.size[this.bucket] * this.widthMultiplier,
                -256
            ],
            -1, 1,
            data.data
        );

        draw.setFill("#000");
        draw.ctx.fillRect(
            leftNudge,
            topNudge + 256,
            analyser.size[this.bucket] * this.widthMultiplier,
            this.widthMultiplier - 1
        )

        topNudge += this.padding + 256;

        // Average Frequency
        
        draw.setFill("oklch(0.5 0 0 / 1)");
        draw.ctx.fillText(
            "Average Frequency",
            leftNudge + 6,
            topNudge - 6
        );

        draw.setFill("oklch(0.25 0 0 / 1)");
        draw.ctx.fillRect(
            leftNudge - 1,
            topNudge,
            1,
            this.padding
        );
        draw.ctx.fillRect(
            leftNudge + (analyser.size[this.bucket] * this.widthMultiplier),
            topNudge,
            1,
            this.padding
        );

        draw.setFill(visualizer.theme.mix(
            255,
            data.averageFrequency / analyser.size[this.bucket]
        ));
        draw.ctx.fillRect(
            leftNudge + (data.averageFrequency * this.widthMultiplier),
            topNudge,
            1,
            this.padding
        );
    }
}


/** A series of bars with bobbers and an overflow bar */
const bars = {
    title: "Bars",
    theme: themes.meowmusic,

    options: {
        bucket: {
            title: "Frequency Range",
            value: preferences.load("scenes.bars.bucket", 0),
            default: 0,
            choices: [
                "Default - Bass & Mids",
                "Bass Only",
                "Mids Only",
                "Treble Only (Requires 2160p 4K)",
                "Full Range (Requires 2160p 4K)"
            ]
        },
        centered: {
            title: "Centered",
            value: preferences.load("scenes.bars.centered", true),
            default: true
        },
        overflow: {
              title: "Show Overflow Bar",
              value: preferences.load("scenes.bars.overflow", true),
            default: true
        },
        bobbers: {
              title: "Show Bobbers",
              value: preferences.load("scenes.bars.bobbers", false),
            default: false
        }
    },

    dataObj: { },
    buckets: ["standard", "bass", "mid", "treble", "buffer"],
    bucket: "standard",
    dataObjects: [
        {
            standard: ["data"],
            treble: ["averageAmplitude", "amplitudePulse", "averageFrequency"]
        },
        {
            bass: ["data"],
            mid: ["averageAmplitude", "amplitudePulse", "averageFrequency"],
            treble: ["averageAmplitude", "amplitudePulse", "averageFrequency"]
        },
        {
            mid: ["data"],
            bass: ["averageAmplitude", "amplitudePulse", "averageFrequency"],
            treble: ["averageAmplitude", "amplitudePulse", "averageFrequency"]
        },
        {
            treble: ["data"],
            standard: ["averageAmplitude", "amplitudePulse", "averageFrequency"]
        },
        {
            buffer: ["data"]
        }
    ],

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
        this.bucket = this.buckets[this.options.bucket.value];
        this.dataObj = this.dataObjects[this.options.bucket.value];

        if (this.bucket === "bass") {
            this.peaks = new Uint8Array(analyser.size[this.bucket] * 2 - 1);
            this.peakFrames = new Array(analyser.size[this.bucket] * 2 - 1);
        } else {
            this.peaks = new Uint8Array(analyser.size[this.bucket]);
            this.peakFrames = new Array(analyser.size[this.bucket]);
        }

        this.left = canvas.width * 0.075;
        this.width = canvas.width * 0.85;
        
        if (this.options.overflow.value) {
            this.base = canvas.height * 0.8;
            if (this.options.centered.value) {
                this.height = canvas.height * -0.6;
            } else {
                this.height = canvas.height * -0.675;
            }
        } else {
            this.base = canvas.height * 0.875;
            this.height = canvas.height * -0.75;
        }
    },

    frame: function() {
        draw.clear();

        let data = analyser.getData(this.dataObj);

        let overflowHints;
        let mirrorData;
        let totalLength = analyser.size[this.bucket];

        // Bass looks amateurish because it doesn't have enough bars.
        // Mirror its data to double its number of bars
        if (this.bucket === "bass") {
            let dataLength = data.bass.data.length;
            mirrorData = new Array(dataLength * 2 - 1);
            totalLength = mirrorData.length;

            for (let i = 0; i < dataLength; i++) {
                mirrorData[dataLength - 1 - i] = data.bass.data[i];
                mirrorData[dataLength - 1 + i] = data.bass.data[i];
            }
        }

        if (this.options.bobbers.value) {
            let bobberSource = data[this.bucket].data;
            if (this.bucket === "bass") {
                bobberSource = mirrorData;
            }
            for (let bobber = 0; bobber < totalLength; bobber++) {
                // If bobber has been pushed up, reset it.
                if (bobberSource[bobber] >= this.peaks[bobber]) {
                    this.peaks[bobber] = bobberSource[bobber];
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

            draw.fillBobbers(
                [this.left, this.base],
                [this.width, this.height],
                this.foot, this.ratio,
                this.peaks,
                false, this.options.centered.value
            );
        }

        if (this.bucket === "bass") {
            overflowHints = draw.fillBars(
                [this.left, this.base],
                [this.width, this.height],
                this.foot, this.ratio,
                mirrorData,
                false, this.options.centered.value
            );
        } else {
            overflowHints = draw.fillBars(
                [this.left, this.base],
                [this.width, this.height],
                this.foot, this.ratio,
                data[this.bucket].data,
                false, this.options.centered.value
            );
        }

        // If overflow enabled and bucket is not full range...
        if (this.options.overflow.value && this.bucket !== "buffer") {
            let totalOverflows = 0;
            let overflowAmplitude = 0;
            let overflowPulse     = 0;
            let overflowFrequency = 0;

            // Average the overflows
            for (let bucket in this.dataObjects[this.options.bucket.value]) {
                if (bucket !== this.bucket) {
                    overflowAmplitude += data[bucket].averageAmplitude;
                    overflowPulse     += data[bucket].amplitudePulse;
                    overflowFrequency += data[bucket].averageFrequency / analyser.size[bucket];
                    totalOverflows++;
                }
            }
            overflowAmplitude /= totalOverflows;
            overflowPulse     /= totalOverflows;
            overflowFrequency /= totalOverflows;

            let overflowValue = Math.min(255, overflowAmplitude + (overflowPulse / 2));
            let overflowDecimal = overflowValue / 255;

            // Positioning
            let overflowTop = overflowHints.space;
            let overflowFactor = this.height * -0.2;
            let overflowPush = overflowDecimal * overflowFactor;
            let overflowWidth = totalLength * (overflowHints.width + overflowHints.space) - overflowHints.space;
            let overflowHeight = Math.max(overflowHints.space, 1);

            draw.setFill(visualizer.theme.mix(overflowValue, overflowFrequency));
            draw.ctx.fillRect(
                overflowHints.parallel,
                Math.round(this.base + overflowTop + overflowPush),
                overflowWidth,
                overflowHeight
            );

            if (this.options.centered.value) {
                draw.ctx.fillRect(
                    overflowHints.parallel,
                    Math.round(this.base + this.height + overflowHints.footLength - overflowTop - overflowPush),
                    overflowWidth,
                    overflowHeight
                );
            }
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

    buckets: ["bass", "mid", "treble"],
    frequencies: [0, 0, 0],

    panelsPerSide: 7,
    panels: 11,
    dataPerPanel: 255 / 6,
    panelRatio: 3 / 4,

    setup: function() {
        this.left = canvas.width * 0.075;
        this.base = canvas.height * 0.875;
        this.width = canvas.width * 0.85;
        this.height = canvas.height * -0.75;

        this.levelOffset = 1 / 3 * this.height;
        this.levelHeight = 1 / 4 * this.height;

        this.panels = this.panelsPerSide * 2 + 1;
        this.dataPerPanel = 255 / (this.panelsPerSide + 1),

        // Originally [0, 0.5, 1] but this means all channels are the same color with Rainbow.
        // So instead I'm using certain points of each bucket's range
        this.frequencies = [
             analyser.size.bass   * (1 / 2)                           / analyser.size.buffer,
            (analyser.size.mid    * (3 / 5) + analyser.size.bass    ) / analyser.size.buffer,
            (analyser.size.treble * (1 / 6) + analyser.size.standard) / analyser.size.buffer
        ];
    },

    frame: function() {
        draw.clear();
        let data;
        let frequencies;

        // Frequency Response
        if (this.options.frequency.value && visualizer.theme.usesFrequency) {
            data = analyser.getData({
                bass  : ["averageAmplitude", "amplitudePulse", "averageFrequency"],
                mid   : ["averageAmplitude", "amplitudePulse", "averageFrequency"],
                treble: ["averageAmplitude", "amplitudePulse", "averageFrequency"]
            });

            frequencies = [
                data.bass  .averageFrequency / analyser.size.bass,
                data.mid   .averageFrequency / analyser.size.mid,
                data.treble.averageFrequency / analyser.size.treble
            ];
        
        // No Frequency
        } else {
            data = analyser.getData({
                bass  : ["averageAmplitude", "amplitudePulse"],
                mid   : ["averageAmplitude", "amplitudePulse"],
                treble: ["averageAmplitude", "amplitudePulse"]
            });

            frequencies = this.frequencies;
        }

        // Simple style
        if (this.options.style.value) {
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
            let alphas = [
                new Array(this.panels),
                new Array(this.panels),
                new Array(this.panels)
            ];
            let amplitudes = [
                new Array(this.panels),
                new Array(this.panels),
                new Array(this.panels)
            ];
            let panelFrequencies = [
                new Array(this.panels),
                new Array(this.panels),
                new Array(this.panels)
            ];

            for (let bucket in this.buckets) {
                for (let panel = 0; panel <= this.panelsPerSide; panel++) {
                    // Panel 0 is the center; use the counter to mirror both sides of the grid.
                    let currentPanels = [
                        this.panelsPerSide - panel,
                        this.panelsPerSide + panel
                    ]

                    let totalValue = Math.min(255,
                        data[this.buckets[bucket]].averageAmplitude +
                            (data[this.buckets[bucket]].amplitudePulse / 2)
                    );

                    // Clamp strength within this panel's reaction range...
                    let strength = calc.clamp(
                        totalValue - (this.dataPerPanel * panel),
                        0,
                        this.dataPerPanel
                    // Convert to decimal between 0 - 1
                    ) / this.dataPerPanel;

                    alphas[bucket][currentPanels[0]] = strength;
                    alphas[bucket][currentPanels[1]] = strength;

                    let amplitude = panel / this.panelsPerSide * 255;

                    amplitudes[bucket][currentPanels[0]] = amplitude;
                    amplitudes[bucket][currentPanels[1]] = amplitude;

                    panelFrequencies[bucket][currentPanels[0]] = frequencies[bucket];
                    panelFrequencies[bucket][currentPanels[1]] = frequencies[bucket];
                }
            }

            draw.fillGrid(
                [this.left, this.base],
                [this.width, this.height],
                this.panelRatio,
                amplitudes,
                panelFrequencies,
                alphas
            );
        }
    }
};


// The analyser is ready enough now that i think I can make visualizers without changing the analyser anymore
// Only thing now is circular math in calc. and draw.

const orbs = {
    /*
        Idea: Two orbs which rotate around each other and leave a trail
        Solvable: Some way to change orbit direction

                o
               /   o
              /   /
             /   /

        Colors:
            Rainbow Theme
            Orb 1: Bass Avg, Bass Freq
            Orb 2: Treble Avg, Treble Freq
    
        Datapoints;
            Bass
                Pulse: Orb 1 Trail
                Avg  : Orb 1 Size
                Freq : 
            Mids
                Pulse: Orbs Speed
                Avg  : Orbs Rotation
                Freq : Orbs Direction
            Treble
                Pulse: Orb 2 Trail
                Avg  : Orb 2 Size
                Freq : 
    */
}

const orbits = {
    title: "Orbits",
    theme: themes.rainbow,

    options: {
        planetBucket: {
            title: "Planet",
            value: preferences.load("scenes.orbits.planetRange", 0),
            default: 0,
            choices: [
                "Bass (Default)",
                "Mids",
                "Treble"
            ]
        },
        moonOneBucket: {
            title: "Moon 1",
            value: preferences.load("scenes.orbits.moonOneRange", 1),
            default: 1,
            choices: [
                "Bass",
                "Mids (Default)",
                "Treble"
            ]
        },
        moonTwoBucket: {
            title: "Moon 2",
            value: preferences.load("scenes.orbits.moonTwoRange", 2),
            default: 2,
            choices: [
                "Bass",
                "Mids",
                "Treble (Default)"
            ]
        },
        usePerspective: {
            title: "3D Perspective",
            value: preferences.load("scenes.orbits.usePerspective", true),
            default: true
        }
    },

    square: 0,
    center: [0, 0],

    // Mids pulse is relatively low, so its slowdown is weaker to compensate.
    // Speed is normalized between 0 - 1 and reduced one place
    slowdownMids: 255 * 10,

    // Speed is normalized between 0 - 1, reduced one place, and made 50% slower
    slowdownOther: 255 * 10 * 1.5,

    layers: ["planet", "moonOne", "moonTwo"],
    buckets: ["bass", "mid", "treble"],

    bodies: {
        planet: {
            source: "bass",

            angle: 0,
            distance: 0,
            radius: 0,
            expand: 0,

            position: [0, 0],
            projection: [0, 0],
            offset: 0,
            amplitude: 0,
            frequency: 0,
            size: 0
        },

        moonOne: {
            source: "mid",

            angle: 0,
            distance: 0,
            radius: 0,
            expand: 0,

            position: [0, 0],
            projection: [0, 0],
            offset: 0,
            amplitude: 0,
            frequency: 0,
            size: 0,

            slowdown: 0,
            direction: -1,
            flipped: false
        },

        moonTwo: {
            source: "treble",

            angle: 0.5, // Treble Moon starts on opposite side
            distance: 0,
            radius: 0,
            expand: 0,

            position: [0, 0],
            projection: [0, 0],
            offset: 0,
            amplitude: 0,
            frequency: 0,
            size: 0,

            slowdown: 0,
            direction: 1,
            flipped: false
        }
    },

    setup: function() {
        this.safezone = Math.min(canvas.width, canvas.height);

        this.center = [
            Math.round(canvas.width / 2),
            Math.round(canvas.height / 2)
        ];

        this.bodies.planet .source = this.buckets[this.options.planetBucket .value];
        this.bodies.moonOne.source = this.buckets[this.options.moonOneBucket.value];
        this.bodies.moonTwo.source = this.buckets[this.options.moonTwoBucket.value];

        // Planet is 1/10 the screen size by default
        this.bodies.planet.radius = this.safezone / 10;

        // Moons are 1/4 the planet size by default
        this.bodies.moonOne.radius = this.bodies.planet.radius / 4;

        // Moons' orbits are placed 2/3 of the way between the planet and the screen edge
        let planetToEdge = this.safezone / 2 - this.bodies.planet.radius;
        this.bodies.moonOne.distance = planetToEdge * (2 / 3) + this.bodies.planet.radius;

        // Planet can expand to 2/3 (inversed) of the distance between itself and the moons
        // Moons can expand to 1/3 (inversed) of the distance between themselves and the planet
        let expandRoom = this.bodies.moonOne.distance - this.bodies.planet.radius - this.bodies.moonOne.radius;
        this.bodies.planet .expand = expandRoom / (255 * (3 / 2));
        this.bodies.moonOne.expand = expandRoom / (255 * (3 / 1));

        // 3D Perspective
        if (this.options.usePerspective.value) {
            // 3D effect is achieved by squashing the moons' vertical projections
            this.moon3dEffect = 0.5;

            // Moons are offset so they don't collide with each other
            this.bodies.moonOne.offset = this.bodies.moonOne.radius * 2 + this.bodies.moonOne.expand * 255;

            // Planet can move up and down, up to double the offset distance
            this.bodies.planet.offset = this.bodies.moonOne.offset * 2;

        // 2D Perspective
        } else {
            this.moon3dEffect = 1;
            this.bodies.moonOne.offset = 0;
            this.bodies.planet .offset = 0;
        }

        // Copy first Moon properties to second Moon
        this.bodies.moonTwo.radius   = this.bodies.moonOne.radius;
        this.bodies.moonTwo.distance = this.bodies.moonOne.distance;
        this.bodies.moonTwo.expand   = this.bodies.moonOne.expand;
        this.bodies.moonTwo.offset   = this.bodies.moonOne.offset * -1;

        if (this.bodies.moonOne.source === "mid") {
            this.bodies.moonOne.slowdown = this.slowdownMids;
        } else {
            this.bodies.moonOne.slowdown = this.slowdownOther;
        }

        if (this.bodies.moonTwo.source === "mid") {
            this.bodies.moonTwo.slowdown = this.slowdownMids;
        } else {
            this.bodies.moonTwo.slowdown = this.slowdownOther;
        }
    },

    frame: function() {
        draw.clear();
        let data = analyser.getData({
            bass  : ["averageAmplitude", "amplitudePulse", "averageFrequency"],
            mid   : ["averageAmplitude", "amplitudePulse", "averageFrequency"],
            treble: ["averageAmplitude", "amplitudePulse", "averageFrequency"]
        })

        for (let body in this.bodies) {
            let thisBody = this.bodies[body];
            let source = thisBody.source;

            thisBody.amplitude = data[source].averageAmplitude + (data[source].amplitudePulse * 0.5);
            thisBody.frequency = data[source].averageFrequency / analyser.size[source];
            thisBody.size = thisBody.radius + (thisBody.amplitude * thisBody.expand);

            if (body === "planet") {
                thisBody.position = [
                    this.center[0],
                    this.center[1] - (thisBody.frequency - 0.5) * thisBody.offset
                ]

            // Body is a moon
            } else {
                thisBody.angle += data[source].amplitudePulse / thisBody.slowdown * thisBody.direction;
                thisBody.angle %= 1;

                // Below this pulse it feels relatively "still"
                if (data[source].amplitudePulse < 12.5) {
                    if (!thisBody.flipped) {
                        thisBody.direction *= -1;
                        thisBody.flipped = true;
                    }

                // Wait until the pulse is somewhat higher to consider flipping again
                } else if (data[source].amplitudePulse > 22.5) {
                    thisBody.flipped = false;
                }

                thisBody.projection = calc.project(thisBody.angle, thisBody.distance);
                thisBody.position = [
                    this.center[0] + thisBody.projection[0],
                    this.center[1] + thisBody.projection[1] * this.moon3dEffect + thisBody.offset
                ];
            }
        }

        // We are rendering in psuedo-3D, so we need to render each body in the correct order.
        this.layers.sort((a, b) => this.bodies[a].projection[1] - this.bodies[b].projection[1]);

        for (let layer = 0; layer < this.layers.length; layer++) {
            let thisLayer = this.bodies[this.layers[layer]];
            
            draw.setFill(visualizer.theme.mix(thisLayer.amplitude, thisLayer.frequency));
            draw.fillCircle(thisLayer.position, thisLayer.size);
        }
    }
}

/*
    No-name idea: Bass in the center and -every other- frequency on either side
    (odd indices left, even indices right)
    Perhaps Bass is a circle, idk this idea ain't fleshed out at all.
*/