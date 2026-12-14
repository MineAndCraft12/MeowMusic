/** Represents menus in the config screen */

import * as error       from "../util/error.js";
import * as library     from "../tracks/library.js";
import * as analyser    from "../audio/analyser.js";
import * as visualizer  from "../graphics/visualizer.js";
import * as view        from "../ui/view.js";
import * as config      from "../ui/config.js";
import * as catalog     from "../ui/catalog.js";
import * as modal       from "../ui/modal.js";
import * as preferences from  "./preferences.js";

export {
    landing, musiclibrary,
    visualizerScene, visualizerTheme,
    audioAnalyser,
    help, about, supportDeveloper
}


// Event Handlers

/**
 * Event handler for switching library folders
 * 
 * @param {Event} event 
 */
function handleLibraryChange(event) {
    library.loadDirectory(event.target.files);
    config.show();
    view.set("view-library");
}

/**
 * Event handler for changing library options
 * 
 * @param {Event} event
 */
function handleLibraryOption(event) {
    let target = event.target.id.substring(event.target.id.lastIndexOf("-") + 1);
    library.options[target] = parseInt(event.target.value);

    library.renameTracks();
    catalog.clearUI();
    catalog.buildUI();

    preferences.save(`library.${target}`, parseInt(event.target.value));
}

/**
 * Event handler for configuring a content item
 * 
 * @param {Event} event 
 */
function handleContentOption(event) {
    let target = event.target.name.split("-");
    let currentContent = visualizer[`${target[0]}Str`];
    let saveTarget = visualizer[target[0]];

    // If automatic theme, find the correct actual theme
    if (target[0] === "theme" && currentContent === "automatic") {
        // visualizer.theme === themes.automatic
        currentContent = visualizer.theme.current.name;
        saveTarget = visualizer.theme.current;
    }

    if (event.target.type === "checkbox") {
        saveTarget.options[target[1]].value = event.target.checked;
        preferences.save(`${target[0]}s.${currentContent}.${target[1]}`, event.target.checked);
    } else if (event.target.tagName === "SELECT") {
        saveTarget.options[target[1]].value = parseInt(event.target.value);
        preferences.save(`${target[0]}s.${currentContent}.${target[1]}`, parseInt(event.target.value));
    } else {
        throw error.custom(
            "menus.handleContentOption",
            "Option " + `${target[0]}s.${currentContent}.${target[1]}` + " not recognized; changes not applied."
        );
    }

    visualizer.setupContent();
}

/**
 * Event handler for selecting a content item
 * 
 * @param {Event} event 
 */
function handleContentSelect(event) {
    let target = event.target.id.split("-");

    if (target[2] === "theme") {
        visualizer.setTheme(target[3]);
        config.show("visualizerTheme");
        preferences.save("visualizer.theme", target[3]);

    } else if (target[2] === "scene") {
        visualizer.setScene(target[3]);
        config.show("visualizerScene");
        preferences.save("visualizer.scene", target[3]);
    }
}

/**
 * Event handler for changing Analyser Level of Detail
 * 
 * @param {Event} event 
 */
function handleAnalyserLOD(event) {
    let newValue = parseInt(event.target.value) + 8;

    analyser.setBufferExponent(newValue);
    audioAnalyser.lod.value = newValue;
    preferences.save("analyser.bufferExponent", newValue);
}

/**
 * Event handler for changing Analyser Sensitivity
 * 
 * @param {Event} event
 */
function handleAnalyserSensitivity(event) {
    let newValue = parseInt(event.target.value);

    analyser.setSensitivity(newValue);
    audioAnalyser.sensitivity.value = newValue;
    preferences.save("analyser.sensitivity", newValue);
}

/**
 * Event handler for restoring default settings
 */
function handleClearPreferences() {
    modal.promptChoice(
        preferences.clear,
        "Are you sure you want to restore the default settings?\n\nThis action is permanent.",
        ["Erase my preferences"]
    );
}


// Menus

/** Options for the Music Library */
const musiclibrary = {
    title: "Music Library",

    select: {
        title: "Library Folder",
        type: "directory",
        details: "Select a folder of audio files from your device.<br><br>" +
            "<i>Your files will not be uploaded to the Internet.</i>",
        onchange: handleLibraryChange
    },

    extensions: {
        title: "File Extensions",
        type: "select",

        details: "Choose when file extensions are displayed on track titles.",

        value: preferences.load("library.extensions", 1),
        options: [
            "Never show file extensions",
            "Show on duplicate titles",
            "Always show file extensions"
        ],
        onchange: handleLibraryOption
    },

    shuffleTitles: {
        title: "Shuffle Titles",
        type: "select",

        details: "Choose how Shuffle mode displays track titles.",

        value: preferences.load("library.shuffleTitles", 0),
        options: [
            "Show title only",
            "Show path (Folder / Subfolder / Title)",
            "Show path (Folder - Subfolder - Title)",
        ],
        onchange: handleLibraryOption
    },
};


/** Options for the scene */
const visualizerScene = {
    title: "Visualizer Scene",

    related: {
        title: "Related Menu",
        type: "menulink",
        target: "visualizerTheme"
    },

    options: {
        title: "Scene Options",
        type: "options",
        target: "scene",
        onchange: handleContentOption
    },

    list: {
        title: "Select a Scene",
        type: "list",
        target: "scene",
        onchange: handleContentSelect
    }
};


/** Options for the theme */
const visualizerTheme = {
    title: "Color Theme",

    related: {
        title: "Related Menu",
        type: "menulink",
        target: "visualizerScene"
    },

    options: {
        title: "Theme Options",
        type: "options",
        target: "theme",
        onchange: handleContentOption
    },

    list: {
        title: "Select a Theme",
        type: "list",
        target: "theme",
        onchange: handleContentSelect
    }
};

const audioAnalyser = {
    title: "Audio Analyzer",

    sensitivity: {
        title: "Volume Sensitivity",
        type: "select",

        details: "Try raising the sensitivity if your music\'s bass doesn\'t reach the maximum peak, " +
            "or if your music\'s treble is missing or appears weak.<br><br>" +
            "If your music is already loud enough, raising the sensitivity can cause " +
            "background noise to interfere with the sounds you actually want to see.",

        value: preferences.load("analyser.sensitivity", 0),
        options: [
            "Normal",
            "Higher"
        ],
        onchange: handleAnalyserSensitivity
    },

    lod: {
        title: "Level of Detail",
        type: "select",

        details: "Higher settings may reveal finer details, but will slow down the audio-to-video response time and may degrade performance.<br><br>" +
            "This is not a typical \"bigger is better\" graphics setting. " +
            "In most cases, (1x) Default strikes the best balance between detail and response time.<br><br>" +
            "<i>(8x) Crazy and (16x) Insane are not recommended, as the visualizer becomes very lethargic and may break.</i>",

        value: preferences.load("analyser.bufferExponent", 10) - 8,
        options: [
            "(1/4x) Very Low",
            "(1/2x) Low",
            "(1x) Default",
            "(2x) High",
            "(4x) Very High",
            "(8x) Crazy",
            "(16x) Insane"
        ],
        onchange: handleAnalyserLOD
    }
};

const help = {
    title: "Help and Support",

    quietMusic: {
        title: "Quiet Music",
        type: "paragraphs",
        details: [
            "<b>Weak Visualization:</b> The visualizer can have trouble hearing your music if it\'s not loud enough.",
            "Workaround 1: Go to Settings -&gt; Audio Analyzer and change the Volume Sensitivity to Higher.",
            "Workaround 2: Try downloading your music from a primary source such as the artist\'s official download, " +
                "as certain audio or video platforms can degrade audio quality and volume."
        ]
    },

    chromeAndroid: {
        title: "Chrome on Android",
        type: "paragraphs",
        details: [
            "<b>Poor Framerate:</b> Chrome on Android enforces a mandatory framerate cap on audio analysis.",
            "Workaround 1: Use Firefox or try another browser.",
            "Workaround 2: Visit MeowMusic on PC instead."
        ]
    },

    firefoxAndroid: {
        title: "Firefox on Android",
        type: "paragraphs",
        details: [
            "<b>Poor Performance:</b> Firefox on Android can become unresponsive, freeze, or crash if a large music library folder is loaded.",
            "Workaround 1: Select a folder with a fewer audio files.",
            "Workaround 2: Visit MeowMusic on PC instead."
        ]
    },

    restoreDefaults: {
        title: "Restore Default Settings",
        type: "button",
        
        details: "Erase your saved preferences for a fresh start.",
        text: "Restore Defaults",
        onclick: handleClearPreferences
    },

    community: {
        title: "Need support?",
        type: "paragraphs",
        details: [
            'Visit our <a href="https://discord.gg/MhSEbKkyuJ" target="_blank">Discord community</a> to get in touch!',
            "I don't own many devices to test with; I will be happy to work with you to get a fix going."
        ]
    }
};

/** Information about the application */
const about = {
    title: "About MeowMusic",

    blurb: {
        title: "Summary",
        type: "paragraphs",
        details: [
            "MeowMusic is a music visualizer for audio files from your device.",
            "This project started small as an exercise in writing higher quality software, " +
                "but eventually gained a true identity of its own, becoming the spiritual " +
                "successor of my previous work, the AaronOS Music Player.",
            "Check out the AaronOS Music Player below to see what types of visualizers may come " +
                "to MeowMusic in the future."
        ]
    },

    links: {
        title: "Links",
        type: "imagelinks",
        details: [
            {
                alt: "Visit the Discord community",
                href: "https://discord.gg/MhSEbKkyuJ",
                image: "image/thirdparty/discord.svg",
                responsive: true
            },
            {
                alt: "View the source on GitHub",
                href: "https://github.com/MineAndCraft12/MeowMusic",
                image: "image/thirdparty/github.svg",
                responsive: true
            },
            {
                alt: "Check out AaronOS",
                href: "https://aaronos.dev/AaronOS/",
                image: "image/brand/aaronos.png",
                smarticon: true
            },
            {
                alt: "Check out the AaronOS Music Player",
                href: "https://aaronos.dev/AaronOS_Music/",
                image: "image/brand/aaronos-music.png",
                smarticon: true
            }
        ]
    },

    attribution: {
        title: "Attribution",
        type: "paragraphs",
        details: [
            'Button icons from Uicons by <a href="https://www.flaticon.com/uicons" target="_blank">Flaticon</a>'
        ]
    },

    legal: {
        title: "Legal",
        type: "paragraphs",
        details: [
            'Copyright © 2026 Aaron Adams. Free & Open Source at ' +
            '<a href="https://github.com/MineAndCraft12/MeowMusic" target="_blank">https://github.com/MineAndCraft12/MeowMusic/</a>',
            'Licensed under GNU AGPLv3'
        ]
    }
};

const supportDeveloper = {
    title: "Support the Developer",

    kofi: {
        type: "ko-fi",
        /* This is the ko-fi username, i.e. `ko-fi.com/${details}` */
        details: "aaronadams_aaronos"
    }
};


/**
 * Links to config menus.
 * This must stay at the bottom of the file!
 */
const landing = {
    title: "Settings",

    content: {
        title: "Content",
        type: "menulinks",

        targets: [
            "musiclibrary"
        ]
    },

    graphics: {
        title: "Graphics",
        type: "menulinks",

        targets: [
            "visualizerScene",
            "visualizerTheme",
            "audioAnalyser"
        ]
    },

    information: {
        title: "Information",
        type: "menulinks",

        targets: [
            "about",
            "help",
            "supportDeveloper"
        ]
    }
};