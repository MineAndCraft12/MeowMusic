/** Overall framework for visualizer logic */

import * as draw        from  "./draw.js";
import * as canvas      from "../ui/canvas.js";
import * as controls    from "../ui/controls.js";
import * as themes      from "../content/themes.js";
import * as scenes      from "../content/scenes.js";
import * as preferences from "../content/preferences.js";

export {
    setup, setupContent, ready,
    play, pause,
    frame, frameCount, delta,
    themeStr, sceneStr,
    theme, scene,
    setTheme, setScene,
    toggleDebug
}


// Variables

/**
 * Total number of frames rendered since launch.
 * Inclusive of the current frame being rendered.
 * @type {number}
 */
let frameCount = 0;

/**
 * Most recent second the visualizer was rendered.
 * 
 * Only active if `visualizer.debug` is `true`.
 * @type {number}
 */
let second = 0;

/**
 * Total number of frames rendered this second.
 * Inclusive of the latest rendered frame.
 * 
 * Only active if `visualizer.debug` is `true`.
 * @type {number}
 */
let framesThisSecond = 0;

/**
 * Total number of frames rendered in the latest full second.
 * 
 * Only active if `visualizer.debug` is `true`.
 * @type {number}
 */
let fps = 0;

/**
 * Most recent frame's time in microseconds.
 * @type {number}
 */
let timing = 0;

/**
 * Target frame time for 60fps.
 * @type {number}
 */
const idealFrameTime = 1000 / 60;

/**
 * Delta Time value used to account for frame rate.
 * 
 * At 30, 60, or 120fps this value is around 2.0, 1.0, or 0.5 respectively
 * @type {number}
 */
let delta = 1;

/**
 * Whether `visualizer.frame()` is allowed to run when called by `requestAnimationFrame`
 * @type {boolean}
 */
let playing = false;

/**
 * Whether to display debug metrics on the visualizer and inside scenes
 * @type {boolean}
 */
let debug = false;

/**
 * Export name of the current theme.
 * 
 * If undefined, the visualizer is not set up yet.
 * @type {string|undefined}
 */
let themeStr;

/**
 * References the current theme.
 * 
 * Use `theme.mix(amplitude, frequency)` to get a color.
 * 
 * If undefined, the visualizer is not set up yet.
 * @type {Object|undefined}
 */
let theme;

/**
 * Export name of the current scene.
 * 
 * If undefined, the visualizer is not set up yet.
 * @type {string|undefined}
 */
let sceneStr;

/**
 * References the current scene.
 * 
 * If undefined, the visualizer is not set up yet.
 * 
 * TODO: Scenes are not yet implemented.
 * @type {Object|undefined}
 */
let scene; // TODO: do this when scenes are ready

/**
 * Signals to frame() that it needs to setup the content after a change.
 * @type {boolean}
 */
let contentDirty = true;

/**
 * Whether the visualizer is ready.
 * @type {boolean}
 */
let ready = false;


// Setup

/**
 * Prepare for rendering and render the first frame.
 * Called by analyser.js
 * 
 * The weird chain of events between modules is necessary to prevent race conditions
 */
function setup() {
    draw.registerRenderingContext();
    ready = true;
    setTheme(preferences.load("visualizer.theme") || "automatic");
    setScene(preferences.load("visualizer.scene") || "bars");
    requestAnimationFrame(frame);
}

/**
 * Reloads the current theme and scene.
 * 
 * @param {boolean} doNotFrame - Prevents automatically rendering a frame
 */
function setupContent(doNotFrame) {
    draw.clear();
    theme.setup();
    scene.setup();
    contentDirty = false;
    if (!playing || doNotFrame) {
        frame();
    }
}

/** Select a new color theme and initialize it. */
function setTheme(newTheme) {
    contentDirty = true;

    if (themes[newTheme]) {
        theme = themes[newTheme];
        themeStr = newTheme;

    } else {
        theme = themes.automatic;
        themeStr = "automatic";
    }
}

/**
 * Select a new scene and initialize it.
 * 
 * TODO: Scenes are not yet implemented.
 */
function setScene(newScene) {
    contentDirty = true;

    if (scenes[newScene]) {
        scene = scenes[newScene];
        sceneStr = newScene;

    } else {
        scene = scenes.bars;
        sceneStr = "bars";
    }
}


// Operation

/** Allows the visualizer to render on requestAnimationFrame */
function play() {
    timing = performance.now();
    playing = true;
}

/** Stops the visualizer from rendering on requestAnimationFrame */
function pause() {
    playing = false;
}

/** Toggles debug mode */
function toggleDebug() {
    debug = !debug;
}


// Rendering

/**
 * Render a visualizer frame.
 * Called by `visualizer.setup()`
 * 
 * If called outside of `requestAnimationFrame`, runs even if visualizer is paused.
 * If called inside of `requestAnimationFrame`, automatically calls itself next frame.
 * 
 * @param {number} animationFrame - Automatically passed by `requestAnimationFrame`
 */
function frame(animationFrame) {
    // Calls itself to render every frame
    if (animationFrame) {
        requestAnimationFrame(frame);
    }

    if (contentDirty) {
        setupContent(true);
    }

    // Only runs if playing or not in an animationFrame
    if (playing || !animationFrame) {
        frameCount++;

        // Calculate delta time
        let newTiming = performance.now();
        delta = (newTiming - timing) / idealFrameTime;

        timing = newTiming;

        // Draw the scene
        try {
            scene.frame();
        // Do not erase this try-catch; if scene bugs we still want further logic to survive
        } catch (error) {
            console.warn("Error in scene " + scene.title + " with theme " + theme.title);
            draw.setFill("#F00");
            draw.ctx.fillText('!', 10, 30);
            throw error;
        }

        // Framerate counter
        framesThisSecond++;
        let newSecond = Math.floor(Date.now() / 1000);
        if (newSecond !== second) {
            fps = framesThisSecond;
            framesThisSecond = 0;
            second = newSecond;
        }

        controls.updateSeekBar();

        // Debug overlay
        if (debug) {
            draw.setFill("#FFF");
            draw.ctx.fillText(`${canvas.width} x ${canvas.height}`, 20, 80);
            draw.ctx.fillText(`FPS: ${fps}`, 20, 95);
        }
    }
}