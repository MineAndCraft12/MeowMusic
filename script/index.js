/** Top-level script which launches the application */

import * as view   from "./ui/view.js";   // REQUIRED: Loads most of the application
import * as config from "./ui/config.js"; // REQUIRED: Loads the config screens


// Global Scope Variables

/**
 * Global var which tracks whether debug is enabled.
 * @type {boolean}
 */
window.debugMode = false;

/**
 * Global function which enables debug mode.
 * Intended to be called from the developer console.
 */
window.enableDebug = function enableDebug(){
    if (!window.debugMode) {
        import("./util/debug.js");
        window.debugMode = true;
        return "Success";
    } else {
        return "Debug Mode is already enabled.";
    }
}


// Variables

/**
 * Parameters from the URL
 * @type {URLSearchParams}
 */
const params = new URLSearchParams(window.location.search);

/**
 * Styles console text like a code block
 * @type {string}
 */
const consoleCodeStyle = "background: rgba(127, 127, 127, 0.25); font-weight: bold; padding: 2px 0;";

const consoleWarnStyle = "background: rgba(255, 64, 64, 0.15); font-weight: bold; padding: 2px 0; color: #FF3333;";

/**
 * Resets style on console text after a code block
 * @type {string}
 */
const consoleInitStyle = "background: inherit; font-weight: normal; color: inherit;";


// Actions

view.set("view-config");
config.show("musiclibrary");


// Developer Console Messages

console.log("MeowMusic is ready.");

if (typeof params.get("debug") === "string") {
    console.log(
        "              Console debugging is enabled by the URL Parameter %c ?debug %c\n" +
        "%c [ WARNING ] %c Remember to test without %c ?debug %c to ensure modules are properly imported!",
        consoleCodeStyle, consoleInitStyle,
        consoleWarnStyle, consoleInitStyle,
        consoleCodeStyle, consoleInitStyle
    );
    enableDebug();

} else {
    console.log(
        "To enable console debugging, use %c enableDebug() %c\n" +
        "Alternatively, add the URL Parameter %c ?debug ",
        consoleCodeStyle, consoleInitStyle,
        consoleCodeStyle
    );
}