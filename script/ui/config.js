/** Represents the config menu */

import * as error      from "../util/error.js";
import * as dom        from "../util/dom.js";
import * as ui         from  "./ui.js";
import * as menus      from "../content/menus.js";
import * as themes     from "../content/themes.js";
import * as scenes     from "../content/scenes.js";
import * as visualizer from "../graphics/visualizer.js";

export { show }


// Variables

/**
 * The DOM node which hosts the config menu.
 * @type {HTMLElement}
 */
const node = dom.get("#config");


// Event Handlers

/**
 * Handles clicks on links to menus
 * @param {Event} event 
 */
function handleMenuLink(event) {
    show(event.target.id.split("-")[2]);
}


// DOM Node Construction

/**
 * Creates a link to a menu
 * @param {string} menuName
 * @returns {HTMLParagraphElement}
 */
function createMenuLink(menuName) {
    let menu;
    let linkType;
    let title;
    let node;

    // Determine if this is a back button or regular link
    if (menuName == null) {
        menu = menus.landing;
        linkType = "config-return";
        title = "Back"
        node = dom.create("button", {
            id: "config-linkto-landing",
            classList: ["config-return", "icon-button", "header-icon"],
            eventListeners: {click: handleMenuLink}
        })
    } else {
        node = ui.createParagraphContainer(["config-container", "config-link"], [
            dom.create("button", {
                id: "config-linkto-" + menuName,
                textContent: menus[menuName].title,
                classList: ["config-link-button", "immersive-button"],
                eventListeners: {click: handleMenuLink}
            })
        ]);
    }

    return node;
}


// Config Menu Operation

/** Deletes all children of the config DOM node */
function clearContent() {
    node.replaceChildren();
    node.scrollTop = 0;
}

/**
 * Shows a menu from menus module, by default menus.landing
 * 
 * @param {string?} menuName - A menu from menus module
 */
function show(menuName) {
    let menu;
    
    // Handle parameter
    if (menuName == null) {
        menu = menus.landing;
    } else if (typeof menuName !== "string"){
        throw error.type("config.show", "menuName", ["string", "undefined"], typeof menuName);
    } else {
        menu = menus[menuName];
    }

    clearContent();

    // Create the app logo
    node.appendChild(ui.createAppLogo());

    // Create a back button if we're not at home
    if (menu !== menus.landing) {
        node.appendChild(createMenuLink());
    }

    node.appendChild(ui.createParagraph(menu.title, ["config-title"]));

    // In the current menu, look at every entry...
    for (let item in menu) {
        // The menu title is not an entry...
        if (item !== "title") {
            let current;
            let fieldset;
            
            switch (menu[item].type) {
                // Link to another menu
                case "menulink":
                    fieldset = ui.createFieldset(
                        menu[item].title,
                        ["config-fieldset"],
                        []
                    );

                    fieldset.appendChild(createMenuLink(menu[item].target));

                    node.appendChild(fieldset);
                    break;

                case "menulinks":
                    fieldset = ui.createFieldset(
                        menu[item].title,
                        ["config-fieldset"],
                        []
                    );

                    for (let entry in menu[item].targets) {
                        fieldset.appendChild(createMenuLink(menu[item].targets[entry]));
                    }

                    node.appendChild(fieldset);
                    break;

                // Display a set of paragraphs
                case "paragraphs":
                    fieldset = ui.createFieldset(
                        menu[item].title,
                        ["config-fieldset"],
                        []
                    );

                    for (let text in menu[item].details) {
                        fieldset.appendChild(ui.createParagraph(
                            menu[item].details[text],
                            ["config-paragraph"]
                        ));
                    }

                    node.appendChild(fieldset);
                    break;

                // Display a set of image links
                case "imagelinks":
                    fieldset = ui.createFieldset(
                        menu[item].title,
                        ["config-fieldset"],
                        []
                    );

                    for (let entry in menu[item].details) {
                        let classList = ["config-image-link"];

                        if (menu[item].details[entry].responsive) {
                            classList.push("config-responsive-image-link");
                        } else if (menu[item].details[entry].smarticon) {
                            classList.push("config-smarticon-image-link");
                        }

                        fieldset.appendChild(dom.create("a", {
                            attributes: {
                                title: menu[item].details[entry].alt,
                                href: menu[item].details[entry].href,
                                target: "_blank"
                            },
                            children: [
                                dom.create("img", {
                                    classList: classList,
                                    attributes: {
                                        src: menu[item].details[entry].image,
                                        alt: menu[item].details[entry].alt
                                    }
                                })
                            ]
                        }));
                    }

                    node.appendChild(fieldset);
                    break;

                // Show options for a theme or scene
                case "options":
                    current = visualizer[menu[item].target];

                    // Special case: Automatic theme shows options for another theme.
                    // If auto theme hasn't been set up yet, fallback to visualizer scene's theme
                    if (current === themes.automatic) {
                        current = themes.automatic.current || visualizer.scene.theme;
                    }

                    fieldset = ui.createFieldset(
                        `${menu[item].title}: <i>${current.title}</i>`,
                        ["config-fieldset"],
                        []
                    );

                    let optionCount = 0;
                    for (let option in current.options) {
                        optionCount++;

                        // Boolean option
                        if (typeof current.options[option].default === "boolean") {
                            fieldset.appendChild(
                                ui.createParagraphContainer(
                                    ["config-container", "config-checkbox"],
                                    [
                                        ui.createCheckboxInput( // Implement checkbox input
                                            `${menu[item].target}-${option}`,
                                            current.options[option].value,
                                            menu[item].onchange
                                        ),
                                        ui.createLabel(
                                            current.options[option].title,
                                            `${menu[item].target}-${option}`
                                        )
                                    ]
                                )
                            );

                        // Select option
                        } else if (current.options[option].hasOwnProperty("choices")) {
                            fieldset.appendChild(
                                ui.createParagraphContainer(
                                    ["config-container", "config-select-input"],
                                    [
                                        ui.createLabel(
                                            current.options[option].title + ": ",
                                            `${menu[item].target}-${option}`
                                        ),
                                        ui.createSelectInput(
                                            `${menu[item].target}-${option}`,
                                            current.options[option].value,
                                            current.options[option].choices,
                                            menu[item].onchange
                                        )
                                    ]
                                )
                            );

                        // Unrecognized option
                        } else {
                            fieldset.appendChild(
                                ui.createParagraphContainer(["config-container", "config-simple"], [
                                    ui.createParagraph(`Unknown option configuration for "${option}"`)
                                ])
                            );
                        }
                    }

                    if (optionCount === 0) {
                        fieldset.appendChild(
                            ui.createParagraphContainer(["config-container", "config-simple"], [
                                ui.createParagraph(`This ${menu[item].target} has no options.`)
                            ])
                        );
                    }

                    node.appendChild(fieldset);
                    break;

                // List all themes or scenes
                case "list":
                    fieldset = ui.createFieldset(
                        `${menu[item].title}`,
                        ["config-fieldset"],
                        []
                    );

                    if (menu[item].target === "theme") {
                        current = themes;
                    } else {
                        current = scenes;
                    }

                    for (let option in current) {
                        fieldset.appendChild(
                            ui.createParagraphContainer(
                                ["config-container", "config-radio"],
                                [
                                    ui.createRadioInput(
                                        `select-${menu[item].target}-${option}`,
                                        (current[option] === visualizer[menu[item].target]),
                                        `select-${menu[item].target}`,
                                        menu[item].onchange
                                    ),
                                    ui.createLabel(
                                        `<img src="image/${menu[item].target}/${option}.png"> ${current[option].title}`,
                                        `select-${menu[item].target}-${option}`
                                    )
                                ]
                            )
                        );
                        
                        node.appendChild(fieldset);
                    }
                    break;

                case "button":
                    node.appendChild(
                        ui.createFieldset(
                            menu[item].title,
                            ["config-fieldset"],
                            [
                                ui.createParagraphContainer(
                                    ["config-container", "config-button-input"],
                                    [dom.create("button", {
                                        text: menu[item].text,
                                        eventListeners: {
                                            click: menu[item].onclick
                                        }
                                    })]
                                ),
                                ui.createParagraphContainer(
                                    ["config-container", "config-simple"],
                                    [ui.createParagraph(menu[item].details)]
                                )
                            ]
                        )
                    );
                    break;

                case "select":
                    node.appendChild(
                        ui.createFieldset(
                            menu[item].title,
                            ["config-fieldset"],
                            [
                                ui.createParagraphContainer(
                                    ["config-container", "config-select-input"],
                                    [ui.createSelectInput(
                                        `config-select-${menuName}-${item}`,
                                        menu[item].value,
                                        menu[item].options,
                                        menu[item].onchange
                                    )]
                                ),
                                ui.createParagraphContainer(
                                    ["config-container", "config-simple"],
                                    [ui.createParagraph(menu[item].details)]
                                )
                            ]
                        )
                    );
                    break;

                // Directory File Input for the tracklist
                case "directory":
                    node.appendChild(
                        ui.createFieldset(
                            menu[item].title,
                            ["config-fieldset"],
                            [
                                ui.createParagraphContainer(
                                    ["config-container", "config-directory-input"],
                                    [ui.createDirectoryInput(menu[item].onchange)]
                                ),
                                ui.createParagraphContainer(
                                    ["config-container", "config-simple"],
                                    [ui.createParagraph(menu[item].details)]
                                )
                            ]
                        )
                    );
                    break;

                case "ko-fi":
                    node.appendChild(
                        dom.create("iframe", {
                            classList: ["config-kofi-frame"],
                            attributes: {
                                src: `https://ko-fi.com/${menu[item].details}/?hidefeed=true&widget=true&embed=true&preview=true`
                            }
                        })
                    );
                    break;

                // Menu type not recognized
                default:
                    ui.createParagraphContainer(["config-container", "config-simple"], [
                        ui.createParagraph(`Unknown menu option "${menu[item].type}"`)
                    ]);
            }
        }
    }
}