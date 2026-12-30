// One entry per design system: where its component docs live, and which box
// on those pages holds the rendered demo. Sites build every component page
// from one template, so a single selector normally covers the whole system.
export type SiteRule = {
  /** CSS selector for the demo box. Missing means the system is not captured yet. */
  demo?: string;
  /** Selector for the iframe that holds the docs, when demo lives inside one. Nested frames: "outer >> inner". */
  frame?: string;
  /** Where to start looking for component links, when site_url is wrong or too broad. */
  docsUrl?: string;
  /** Only links whose path starts with one of these count as components. */
  allowPaths?: string[];
  /** The exact component pages, when the docs menu is not in the HTML or lists too many internal parts. Relative to docsUrl. */
  pages?: string[] | Record<string, string>;
  /** The site answers with this error code on pages that do open in a browser. */
  ignoreStatus?: number;
  /** Page listing every component with a picture. Covers come from the picture that links to each component. */
  coversPage?: string;
  /** What this system calls a component, keyed by our component slug, when the name is not a general alias. */
  aliases?: Record<string, string[]>;
  /** Site sends the first visit of a session to a welcome page. */
  visitTwice?: boolean;
  /** CSS added to the page before capture, to hide clutter around the demo. */
  css?: string;
  /** How far a color must differ from the background to count, 0 to 255. Lower it for pale components. */
  threshold?: number;
  /** Extra milliseconds to wait for slow demos. */
  wait?: number;
  /** Visit one page at a time with this many milliseconds between them, for sites that limit requests. */
  pause?: number;
  /** Do not capture, with the reason. */
  skip?: string;
  /** Component names whose capture looked wrong in review. */
  reject?: string[];
  /** Per component overrides, keyed by component name. */
  components?: Record<string, {
    /** Take the picture here instead, when the docs page has no live demo. */
    page?: string;
    demo?: string;
    /** Open the component before capture, for menus and overlays. Uses the first button in the demo, or its center for a right click. */
    open?: "click" | "hover" | "rightclick" | "focus";
    /** What to click or hover inside the demo, when it is not the first button. */
    trigger?: string;
    /** Capture only this opened element, with the rest of the page hidden behind it. */
    shot?: string;
    /** CSS for this component only, on top of the site's own. */
    css?: string;
    /** Freeze the demo animation at this many milliseconds. */
    freezeAt?: number;
  }>;
};

type Overrides = NonNullable<SiteRule["components"]>;

// Instructure's preview box touches the bottom edge of its field.
const FIELD = "[class*=playground] [class*=preview] { padding-bottom: 32px !important; }";
// Wide examples end up tiny on a card. Gives each one a narrower box, in pixels, plus CSS that leaves out repeated parts.
const narrow = (box: string, sizes: Record<string, number | [number, string]>): Overrides =>
  Object.fromEntries(Object.entries(sizes).map(([name, size]) => {
    const [width, extra] = typeof size === "number" ? [size, ""] : size;
    return [name, { css: `${box} { box-sizing: border-box; width: ${width}px !important; } ${extra}` }];
  }));

// Some docs are a Storybook, where every address looks alike. Name each component and give its story id.
const storyDocs = (stories: Record<string, string>) =>
  Object.fromEntries(Object.entries(stories).map(([name, id]) => [name, `index.html?path=/docs/components-${id}--docs`]));

// The same stories on their own page, without the Storybook menus around them.
const storyPages = (base: string, stories: Record<string, string>, suffix: string, extra: Overrides = {}, prefix = "components-", demo?: string): Overrides =>
  Object.fromEntries(Object.entries(stories).map(([name, id]) => [name, { page: `${base}iframe.html?viewMode=story&id=${prefix}${id}${suffix}`, ...(demo && { demo }), ...extra[name] }]));

const MOMENTUM = { Accordion: "accordion-accordion", "App header": "appheader", Avatar: "avatar-avatar", Badge: "badge", Banner: "banner", Button: "button", "Link button": "linkbutton", Calendar: "calendar", Card: "card-card", Checkbox: "checkbox", Chip: "chip-chip", Combobox: "combobox", "Date picker": "datepicker", Dialog: "dialog", "Empty state": "emptystate", Icon: "icon", Input: "input", Link: "link", List: "list", "List box": "listbox", "Menu popover": "menupopover-menupopover", "Number input": "numberinput", "Progress bar": "progressbar", "Progress spinner": "progressspinner", Radio: "radio", "Search field": "searchfield", Select: "select-select", "Side navigation": "sidenavigation-sidenavigation", Skeleton: "skeleton", Slider: "slider", Spinner: "spinner", Stepper: "stepper-stepper", "Tab list": "tablist", Textarea: "textarea", "Time picker": "timepicker", Toast: "toast", Toggle: "toggle", Toggletip: "toggletip", Tooltip: "tooltip" };

const CMS_STORY = "body { box-sizing: border-box; width: 640px; padding: 24px !important; }";

// Siemens iX examples whose file name differs from the component's.
const IX_EXAMPLES: Record<string, string> = {
  "Application menu": "vertical-tabs", Button: "buttons", Checkbox: "form-checkbox", "Date picker": "datepicker", "Date time picker": "datetimepicker",
  Grid: "aggrid", "Html grid": "html-table", "Layout grid": "grid", "Loading modal": "loading", "Message modal": "message", "Time picker": "timepicker", "Toggle button": "toggle-button-secondary",
};
const IX_SAME_NAME = ["Avatar", "Badge", "Breadcrumb", "Card", "Chat input", "Date dropdown", "Dropdown", "Dropdown button", "Empty state", "Event list", "Expanding search", "Input", "Key value list", "Modal", "Pagination", "Progress indicator", "Radio", "Select", "Slider", "Spinner", "Split button", "Tabs", "Tile", "Toast", "Toggle", "Tooltip"];
const ixPages = (extra: Overrides): Overrides =>
  Object.fromEntries([...IX_SAME_NAME.map((name) => [name, name.toLowerCase().replaceAll(" ", "-")]), ...Object.entries(IX_EXAMPLES)].map(([name, file]) => [name, {
    page: `https://ix.siemens.io/demo/v2/preview/html/preview-examples/${file}.html?no-margin=true&theme=brand&colorSchema=light`, demo: "body", ...extra[name],
  }]));

// Okta Odyssey: the id of each component's docs, and the story that shows it best.
const ODYSSEY: Record<string, [string, string]> = { Accordion: ["components-accordion", "multi"], Button: ["components-button", "all-variants"], Callout: ["components-callout", "all-variants"], Card: ["components-card", "default"], "Circular progress": ["components-circularprogress", "indeterminate"], "Data table": ["components-data-visualizations-datatable", "default"], "Data view": ["components-data-visualizations-dataview", "default"], "Empty state": ["components-data-visualizations-emptystate", "default"], Autocomplete: ["components-fields-autocomplete", "playground"], Checkbox: ["components-fields-checkbox", "all-states"], "Checkbox group": ["components-fields-checkboxgroup", "playground"], "Date picker": ["components-fields-datepicker", "default"], "Date time picker": ["components-fields-datetimepicker", "default"], "File uploader": ["components-fields-fileuploader", "drag-and-drop-with-icon"], Form: ["components-fields-form", "simple"], "Radio group": ["components-fields-radiogroup", "playground"], "Search field": ["components-fields-searchfield", "playground"], Select: ["components-fields-select", "playground"], Switch: ["components-fields-switch", "all-states"], "Text field": ["components-fields-textfield", "playground"], Link: ["components-link", "all-variants"], Dialog: ["components-overlays-dialog", "default"], Drawer: ["components-overlays-drawer", "overlay"], "Menu button": ["components-overlays-menubutton", "simple"], Toast: ["components-overlays-toast", "playground"], Tooltip: ["components-overlays-tooltip", "default"], "Breadcrumb list": ["components-page-structures-breadcrumbs-breadcrumblist", "default"], Status: ["components-status", "all-variants"], Tabs: ["components-tabs", "icons"], Tag: ["components-tag", "all-variants"], "Side nav": ["unified-ui-shell-sidenav", "default"], "Top nav": ["unified-ui-shell-topnav", "default"], "Page template": ["components-page-structures-pagetemplate", "form"] };
const ODYSSEY_URL = "https://odyssey-storybook.okta.design/odyssey-core-storybook/";

// Base UI ships no styles, so its pictures show the plain styling of the docs examples.
const BASE_UI = ["accordion", "alert-dialog", "autocomplete", "avatar", "button", "checkbox", "checkbox-group", "collapsible", "combobox", "context-menu", "dialog", "drawer", "form", "input", "listbox", "menu", "menubar", "navigation-menu", "number-field", "otp-field", "password-field", "progress", "radio-group", "select", "separator", "slider", "switch", "tabs", "toast", "toggle", "tooltip"];
// Room under the trigger for the list it opens.
const BASE_UI_ROOM = ".DemoPlaygroundInner { box-sizing: border-box; min-height: 340px !important; padding-top: 48px !important; align-items: flex-start !important; }";

// Grafana Saga: the id of each component's docs, and the story that shows it best.
const GRAFANA: Record<string, [string, string]> = { Alert: ["information-alert", "basic"], Avatar: ["iconography-avatar", "basic"], "Users indicator": ["iconography-usersindicator", "basic"], Badge: ["information-badge", "examples"], Banner: ["information-banner", "basic"], Button: ["inputs-button", "examples"], "Icon button": ["inputs-iconbutton", "basic"], "Inline button": ["inputs-inlinebutton", "inline"], "Clipboard button": ["inputs-clipboardbutton", "clipboard-button"], "Toolbar button": ["navigation-toolbarbutton", "basic-with-text"], Card: ["layout-card", "basic"], Checkbox: ["inputs-checkbox", "stacked-list"], Collapse: ["layout-collapse", "basic"], "Collapsable section": ["layout-collapsablesection", "basic"], Combobox: ["inputs-combobox", "basic"], "Multi combobox": ["inputs-multicombobox", "basic"], "Date picker with input": ["date-time-pickers-datepickerwithinput", "basic"], "Date time picker": ["date-time-pickers-datetimepicker", "basic"], "Time range picker": ["date-time-pickers-timerangepicker", "basic"], "Time of day picker": ["date-time-pickers-timeofdaypicker", "basic"], Divider: ["layout-divider", "basic"], Drawer: ["overlays-drawer", "global"], Dropdown: ["overlays-dropdown", "examples"], "Empty state": ["information-emptystate", "basic"], "File dropzone": ["inputs-filedropzone", "basic"], "File upload": ["inputs-fileupload", "basic"], Grid: ["layout-grid", "columns-number"], Icon: ["iconography-icon", "icons-overview"], Input: ["inputs-input", "simple"], "Secret input": ["inputs-secretinput", "basic"], "Filter input": ["inputs-filterinput", "basic"], "Text link": ["foundations-textlink", "example"], Menu: ["overlays-menu", "examples"], "Context menu": ["overlays-contextmenu", "basic"], Modal: ["overlays-modal", "basic"], "Confirm modal": ["overlays-confirmmodal", "basic"], Pagination: ["navigation-pagination", "with-pages"], "Panel chrome": ["plugins-panelchrome", "examples"], "Radio button group": ["inputs-radiobuttongroup", "radio-buttons"], "Radio button list": ["inputs-radiobuttonlist", "default"], Slider: ["inputs-slider", "basic"], "Range slider": ["inputs-rangeslider", "basic"], Spinner: ["information-spinner", "basic"], Switch: ["inputs-switch", "controlled"], "Interactive table": ["layout-interactivetable", "basic"], Tabs: ["navigation-tabs", "simple"], Tag: ["information-tag", "single"], "Tag list": ["information-taglist", "list"], "Text area": ["inputs-textarea", "basic"], Tooltip: ["overlays-tooltip", "basic"], Toggletip: ["overlays-toggletip", "basic"] };
const GRAFANA_URL = "https://developers.grafana.com/ui/latest/";

const NVIDIA = ["accordion", "alert", "avatar", "badge", "breadcrumb", "button", "copy-button", "icon-button", "sort-button", "card", "checkbox", "combobox", "data-grid", "date", "datetime", "month", "week", "dialog", "divider", "drawer", "dropdown", "dropzone", "file", "forms", "icon", "input", "list", "listbox", "logo", "menu", "notification", "page", "page-header", "page-loader", "pagination", "panel", "password", "progress-bar", "progress-ring", "radio", "range", "search", "select", "skeleton", "steps", "switch", "tabs", "tag", "textarea", "time", "toast", "toggletip", "tooltip"];
const pageNames = (slugs: string[], folder: string, end = "") =>
  Object.fromEntries(slugs.map((slug) => [slug[0].toUpperCase() + slug.slice(1).replaceAll("-", " "), `${folder}${slug}${end}`]));

export const SITES: Record<string, SiteRule> = {
  "base-ui": {
    docsUrl: "https://base-ui.com/",
    pages: pageNames(BASE_UI, "react/components/"),
    demo: ".DemoPlaygroundInner",
    // The site refuses quick visits.
    pause: 3000,
    components: {
      Accordion: { open: "click" },
      Collapsible: { open: "click" },
      Dialog: { open: "click", shot: "[role=dialog]" },
      "Alert dialog": { open: "click", shot: "[role=alertdialog]" },
      Drawer: { open: "click", shot: "[role=dialog]" },
      Toast: { open: "click", shot: "[role=dialog]" },
      "Context menu": { open: "rightclick", shot: "[role=menu]" },
      Tooltip: { open: "focus", trigger: "button", css: BASE_UI_ROOM },
      ...Object.fromEntries(["Select", "Menu", "Menubar", "Navigation menu"].map((name) => [name, { open: "click" as const, css: BASE_UI_ROOM }])),
      Combobox: { open: "click", css: `${BASE_UI_ROOM} .DemoPlaygroundInner { min-height: 480px !important; }` },
    },
    aliases: { combobox: ["autocomplete"], checkbox: ["checkbox group"], list: ["listbox"], menu: ["menubar", "navigation menu", "context menu"], "text-field": ["number field", "otp field", "password field"], radio: ["radio group"], divider: ["separator"], button: ["toggle"], dialog: ["alert dialog"] },
  },
  "grafana-saga": {
    docsUrl: GRAFANA_URL,
    pages: Object.fromEntries(Object.entries(GRAFANA).map(([name, [id]]) => [name, `index.html?path=/docs/${id}--docs`])),
    demo: "body",
    css: "body { box-sizing: border-box; width: 640px; padding: 24px !important; }",
    wait: 1200,
    components: storyPages(GRAFANA_URL, Object.fromEntries(Object.entries(GRAFANA).map(([name, [id, story]]) => [name, `${id}--${story}`])), "", {
      ...narrow("body", { Alert: 440, Banner: 440, Card: 440, Divider: 320, "File dropzone": 400, "Filter input": 320, "Multi combobox": 360, "Secret input": 360, Grid: 480,
        Button: [900, "#storybook-root > div > div > div:nth-child(n+2), #storybook-root > div > *:nth-child(n+2) { display: none !important; }"],
        Icon: [660, "#storybook-root > div > div:first-child, #storybook-root > div > div:last-child > div:nth-child(n+13) { display: none !important; }"],
        Menu: [460, "[role=menu] { box-shadow: none !important; } #storybook-root > div > div:nth-child(n+3) { display: none !important; }"],
        "Panel chrome": [560, "#storybook-root > div > div > div:nth-child(n+2), #storybook-root > div > div > div > div:nth-child(n+3) { display: none !important; }"] }),
      Collapse: { open: "click", css: "body { width: 440px !important; }" },
      "Collapsable section": { open: "click", css: "body { width: 440px !important; }" },
      "Date picker with input": { open: "click", trigger: "input", css: "body { width: 440px !important; min-height: 440px; }" },
      Dropdown: { open: "click", shot: "[role=menu]" },
      Drawer: { open: "click", shot: "[role=dialog]" },
      Modal: { shot: "[role=dialog]" },
      "Confirm modal": { shot: "[role=dialog]" },
      "Context menu": { shot: "[role=menu]" },
      Tooltip: { open: "hover", css: "body { padding: 90px 24px !important; }" },
      Toggletip: { open: "click", css: "body { min-height: 300px; padding: 120px 24px !important; }" },
      // Its still version is an hourglass, so catch the moving one.
      Spinner: { freezeAt: 200 },
    }, "", "body"),
    aliases: { button: ["icon button"], "avatar-group": ["users indicator"], accordion: ["collapse", "collapsable section"], alert: ["banner"], combobox: ["multi combobox"], "date-picker": ["date picker with input", "date time picker", "time range picker"], "time-picker": ["time of day picker"], "file-upload": ["file dropzone"], search: ["filter input"], link: ["text link"], menu: ["context menu"], dialog: ["confirm modal"], panel: ["panel chrome"], radio: ["radio button group", "radio button list"], table: ["interactive table"], tag: ["tag list"], tooltip: ["toggletip"] },
  },
  "nvidia-elements": {
    docsUrl: "https://nvidia.github.io/elements/",
    pages: { ...pageNames(NVIDIA, "docs/elements/", "/"), "Code block": "docs/code/code-block/" },
    demo: "nvd-canvas",
    // The example alone, without the source bar and the handle that resizes it.
    css: "nvd-canvas { width: 380px !important; } nvd-canvas, .resizer, :host(nvd-canvas) > [internal-host] { border-color: transparent !important; background: none !important; box-shadow: none !important; } nve-button.source-button, .toolbar, .code, .preview-resize-handle { display: none !important; }",
    // Its badge is almost as pale as the page.
    threshold: 4,
    // A still picture of the loader shows only part of its ring.
    reject: ["Page loader"],
    // Toasts close by themselves after a moment.
    wait: 300,
    components: {
      ...narrow("nvd-canvas", { "Data grid": 640, Page: 640, "Page header": 640, Steps: 640, Listbox: 460, Forms: [460, "nvd-canvas > div > div > *:nth-child(n+5) { display: none !important; }"] }),
      Accordion: { open: "click", trigger: "nve-accordion-header" },
      Combobox: { open: "click", trigger: "input", css: ".resizer { min-height: 280px !important; }" },
      // The first ring spins and is only a dot when it stands still.
      "Progress ring": { css: "nvd-canvas nve-progress-ring:first-child { display: none !important; }" },
      Dialog: { open: "click", trigger: "nve-button", shot: "nve-dialog" },
      Drawer: { open: "click", trigger: "nve-button", shot: "nve-drawer" },
      Notification: { open: "click", trigger: "nve-button", shot: "nve-notification" },
      Dropdown: { open: "click", trigger: "nve-button", css: ".resizer { min-height: 160px !important; }" },
      Toast: { open: "click", trigger: "nve-button", css: ".resizer { padding: 72px 64px 24px !important; }" },
      Toggletip: { open: "click", trigger: "nve-button", css: ".resizer { padding-top: 72px !important; }" },
      Tooltip: { open: "hover", trigger: "nve-button", css: ".resizer { padding-top: 72px !important; }" },
    },
    aliases: { button: ["icon button"], breadcrumbs: ["breadcrumb"], table: ["data grid"], "date-picker": ["date", "datetime", "month", "week"], "file-upload": ["dropzone", "file"], form: ["forms"], list: ["listbox"], toast: ["notification"], spinner: ["page loader"], "text-field": ["password"], "progress-bar": ["progress ring"], "progress-indicator": ["steps"], "text-area": ["textarea"], "time-picker": ["time"], tooltip: ["toggletip"], "code-block": ["code block"] },
  },
  "okta-odyssey": {
    docsUrl: ODYSSEY_URL,
    pages: Object.fromEntries(Object.entries(ODYSSEY).map(([name, [id]]) => [name, `index.html?path=/docs/${id}--docs`])),
    demo: "body",
    // Room for lists that open by themselves, and no line that describes the example.
    css: "body { box-sizing: border-box; width: 640px; min-height: 880px; padding: 24px !important; } #storybook-root section > p:first-child { display: none; }",
    wait: 1500,
    components: storyPages(ODYSSEY_URL, Object.fromEntries(Object.entries(ODYSSEY).map(([name, [id, story]]) => [name, `${id}--${story}`])), "", {
      Dialog: { shot: "[role=dialog]" },
      Drawer: { shot: "[role=presentation] .MuiDrawer-paper" },
      "Menu button": { shot: "[role=menu]" },
      Toast: { shot: "[role=status]" },
      "Data table": { css: "body { width: 1000px !important; } tbody tr:nth-child(n+7) { display: none; }" },
      "Data view": { css: "body { width: 900px !important; } tbody tr:nth-child(n+7) { display: none; }" },
      "Side nav": { css: "#side-nav-expandable { height: 460px !important; } #side-nav-expandable > div:first-child { display: none; }" },
      Tooltip: { open: "hover" },
    }, "", "body"),
    aliases: { alert: ["callout"], spinner: ["circular progress"], table: ["data table", "data view"], combobox: ["autocomplete"], checkbox: ["checkbox group"], "date-picker": ["date time picker"], "file-upload": ["file uploader"], radio: ["radio group"], search: ["search field"], menu: ["menu button"], button: [], breadcrumbs: ["breadcrumb list"], badge: ["status"], "navigation-system": ["side nav", "top nav"], page: ["page template"] },
  },
  astryx: {
    docsUrl: "https://astryx.atmeta.com/components/",
    pages: ["Collapsible", "Avatar", "AvatarGroup", "Badge", "Banner", "Breadcrumbs", "Button", "IconButton", "ToggleButton", "Calendar", "Card", "ClickableCard", "SelectableCard", "CheckboxInput", "CodeBlock", "ContextMenu", "ContextMenuItem", "DateInput", "Dialog", "AlertDialog", "Divider", "Drawer", "DropdownMenu", "EmptyState", "FileInput", "Grid", "Heading", "Icon", "Link", "List", "MultiSelector", "NumberInput", "Pagination", "PowerSearch", "ProgressBar", "RadioList", "Selector", "SideNav", "Skeleton", "Slider", "Spinner", "Stepper", "Switch", "Table", "TextArea", "TextInput", "TimeInput", "Toast", "Tooltip", "TopNav", "VisuallyHidden"],
    demo: "[id^='example-'] .astryx-card",
    // Component styles can arrive after the demo is already on the page.
    wait: 2500,
    components: {
      "Context menu": { open: "rightclick", shot: ".astryx-context-menu" },
      "Context menu item": { open: "rightclick", shot: ".astryx-context-menu" },
      Drawer: { open: "click", shot: "dialog.astryx-drawer[open]" },
      "Dropdown menu": { open: "click" },
      // Halfway through the pulse, because the resting state is nearly invisible.
      Skeleton: { freezeAt: 2450 },
      Tooltip: { open: "hover" },
    },
    aliases: { menu: ["context menu item"], "text-field": ["text input"], "date-picker": ["date input"], "time-picker": ["time input"], "file-upload": ["file input"], checkbox: ["checkbox input"], radio: ["radio list"], select: ["selector"], "navigation-system": ["side nav", "top nav"] },
  },
  heroui: {
    docsUrl: "https://heroui.com/en/docs/react/components",
    allowPaths: ["/en/docs/react/components/"],
    demo: ".component-preview-container .preview",
    css: ".docs-demo-controls, .component-preview-container :has(> .docs-demo-controls-toggle) { display: none !important; }",
    threshold: 3,
    wait: 800,
    components: {
      // The first example is a code for the mobile app.
      Disclosure: { demo: ".component-preview-container .preview:has(.max-w-sm .disclosure)", open: "click" },
      "Alert dialog": { open: "click", shot: ".alert-dialog__backdrop" },
      Drawer: { open: "click", shot: ".drawer__backdrop, .drawer__dialog" },
      Dropdown: { open: "click", shot: ".dropdown__popover" },
      Modal: { open: "click", shot: ".modal__backdrop" },
      Sheet: { open: "click", shot: ".sheet__dialog" },
      Toast: { open: "click", shot: ".toast" },
      Tooltip: { open: "hover", shot: ".tooltip" },
    },
    aliases: { search: ["search field"], divider: ["separator"], radio: ["radio group"], checkbox: ["checkbox group"], dialog: ["alert dialog"], drawer: ["sheet"], tag: ["chip"], "time-picker": ["time field"], "date-picker": ["date field", "date range picker"], combobox: ["autocomplete"], "progress-bar": ["progress circle"], "text-field": ["number field", "input otp"], list: ["list box"] },
  },
  "red-hat-design-system": {
    docsUrl: "https://ux.redhat.com/elements/",
    allowPaths: ["/elements/"],
    frame: "uxdot-demo iframe",
    demo: "body",
    // The demo frame is very wide, which leaves small components tiny.
    css: "body:not(:has(uxdot-demo)) { box-sizing: border-box; width: 640px; padding: 24px !important; } rh-tile img { display: none; }",
    wait: 1500,
    components: {
      // The docs frame is too short for these, so open the example itself.
      "Navigation vertical": { page: "https://ux.redhat.com/elements/navigation-vertical/demo/", demo: "body" },
      Table: { page: "https://ux.redhat.com/elements/table/demo/", demo: "body", css: "body:not(:has(uxdot-demo)) { width: 860px !important; }" },
      "Menu dropdown": { open: "click", shot: "rh-menu-dropdown #menu-list", css: "body:not(:has(uxdot-demo)) { padding: 48px !important; }" },
      "Code block": { demo: "rh-code-block" },
      Dialog: { open: "click", shot: "rh-dialog, rh-dialog dialog" },
      "Skip link": { open: "focus" },
      Tooltip: { open: "hover" },
    },
    aliases: { "navigation-system": ["navigation primary", "navigation secondary", "navigation vertical", "subnavigation"], "dropdown-menu": ["menu dropdown"], tag: ["chip"] },
  },
  "ons-design-system": {
    docsUrl: "https://service-manual.ons.gov.uk/design-system/",
    // Listed by hand, because "Share page" and others are not the components their names suggest.
    pages: ["breadcrumbs", "pagination", "section-navigation", "tabs", "address-input", "autosuggest", "button", "checkboxes", "error-panels", "input", "radios", "select", "textarea", "timeout-modal", "upload", "accordion", "card", "details", "phase-banner", "table", "announcement-banner", "description-list", "document-list", "image", "panel", "success-panel", "warning-panels"].map((page) => `components/${page}`),
    frame: ".example-embed__frame iframe",
    demo: "body",
    css: "body:not(.ons-modal-overlay, :has(.example-embed)) { box-sizing: border-box; width: 640px; padding: 24px !important; }",
    wait: 800,
    components: { "Document list": { demo: ".ons-document-list__item" } },
    aliases: { "navigation-system": ["section navigation"], alert: ["error panels", "warning panels", "success panel"], "file-upload": ["upload"], dialog: ["timeout modal"], checkbox: ["checkboxes"], radio: ["radios"], "text-area": ["textarea"], combobox: ["autosuggest"], accordion: ["details"] },
  },
  "cisco-momentum": {
    docsUrl: "https://momentum.design/storybook-static/",
    pages: storyDocs(MOMENTUM),
    demo: ".backgroundGradient",
    css: ".backgroundGradient { background: #ffffff !important; box-sizing: border-box; width: 640px; padding: 24px; }",
    wait: 1500,
    components: storyPages("https://momentum.design/storybook-static/", MOMENTUM, "--example&globals=theme:lightWebex", {
      // The basic story is a menu bar, which has no button to press.
      Dialog: { open: "click", shot: "mdc-dialog" },
      "Menu popover": { page: "https://momentum.design/storybook-static/iframe.html?viewMode=story&id=components-menupopover-menupopover--button-trigger&globals=theme:lightWebex", open: "click", shot: "mdc-menupopover" },
      Toggletip: { open: "click", shot: "mdc-toggletip" },
      Tooltip: { open: "hover", shot: "mdc-tooltip" },
    }),
    aliases: { "text-area": ["textarea"], button: ["link button"], menu: ["menu popover"], search: ["search field"], tabs: ["tab list"], "navigation-system": ["side navigation", "app header"], spinner: ["progress spinner"], tooltip: ["toggletip"], tag: ["chip"], list: ["list box"], "text-field": ["number input"] },
  },
  "deque-cauldron": {
    docsUrl: "https://cauldron.dequelabs.com/components/",
    pages: ["Accordion", "ActionList", "ActionMenu", "Address", "Alert", "Badge", "BottomSheet", "Breadcrumb", "Button", "Checkbox", "Code", "Combobox", "CopyButton", "DescriptionList", "Drawer", "EmptyState", "FieldGroup", "Icon", "IconButton", "ImpactBadge", "Link", "Listbox", "Loader", "LoaderOverlay", "MetadataList", "Modal", "NavBar", "Notice", "Offscreen", "PageHeader", "Pagination", "Panel", "ProgressBar", "RadioGroup", "RadioCardGroup", "SearchField", "SectionHeader", "Select", "SkipLink", "Stepper", "Table", "Tabs", "Tag", "TagButton", "TextField", "Toast", "Tooltip", "TopBar", "TwoColumnPanel"],
    ignoreStatus: 404,
    demo: ".Component__example__react",
    wait: 1000,
    components: {
      "Action menu": { open: "click", shot: ".ActionMenu" },
      Alert: { open: "click", shot: ".Alert .Dialog__inner" },
      "Loader overlay": { open: "click", shot: ".Loader__overlay" },
      "Bottom sheet": { open: "click", shot: ".BottomSheet" },
      Drawer: { open: "click", shot: ".Drawer--open" },
      Modal: { open: "click", shot: ".Dialog--show .Dialog__inner" },
      "Skip link": { open: "focus", shot: ".Component__example__react .SkipLink" },
      Toast: { open: "click", shot: ".Toast.FadeIn--flex:not(.Toast--non-dismissible)" },
      Tooltip: { open: "hover", shot: ".Tooltip:not(.Tooltip--hidden)" },
    },
    aliases: { menu: ["action menu"], "code-block": ["code"], drawer: ["bottom sheet"], spinner: ["loader", "loader overlay"], search: ["search field"], radio: ["radio group", "radio card group"], "navigation-system": ["nav bar", "top bar"], alert: ["notice"], "visually-hidden": ["offscreen"], list: ["action list", "list box"] },
  },
  "the-guardian-source": {
    docsUrl: "https://theguardian.design/2a1e5182b/p/",
    pages: { Accordion: "38c5aa-accordion", "Alerts banner": "647ae3-alerts-banner", Button: "435225-button", Cards: "56c764-cards-web", Checkbox: "466fad-checkbox", Chips: "52e241-chips-app", "Choice card": "65ffe9-choice-card", Dialog: "20e21d-dialog-app", "Dot badges": "77eee4-dot-badges", "Feature card": "93e1de-feature-card-web", "Masthead navigation": "431dad-masthead-navigation", Link: "43c26b-link", "Loading spinner": "4992fd-loading-spinner-buttons", "Pagination arrows": "391797-pagination-arrows", "Progress bar": "95556c-progress-bar", "Radio button": "363755-radio-button", "Select box": "663879-select-box", Sheet: "066d78-sheet-app-", "Step indicator": "85e37a-step-indicator", "Text area": "567182-text-area", "Text input field": "437902-text-input-field" },
    demo: ".lightbox-button-holder img",
    css: "#storybook-root { box-sizing: border-box; width: 600px; padding: 24px; }",
    wait: 1500,
    // The docs describe components with pictures. Where a live story exists, use that instead.
    components: storyPages("https://main--5e933197d94d9c002275a15e.chromatic.com/", { Accordion: "accordion--with-cta-labels", Button: "button--primary-priority", Checkbox: "checkboxgroup--default", "Choice card": "choicecardgroup--default-in-2-columns", Link: "link--primary-link", "Loading spinner": "spinner--medium-size", "Radio button": "radiogroup--default", "Select box": "select--default", "Text area": "textarea--default", "Text input field": "textinput--default" }, "-default-theme", {}, "react-components-", "#storybook-root"),
    aliases: { alert: ["alerts banner"], card: ["cards", "choice card"], tag: ["chips"], badge: ["dot badges"], "navigation-system": ["masthead navigation"], pagination: ["pagination arrows"], radio: ["radio button"], select: ["select box"], drawer: ["sheet"], "progress-indicator": ["step indicator"], "text-field": ["text input field"] },
  },
  "web-awesome": {
    docsUrl: "https://webawesome.com/docs/components/",
    // Listed by hand to leave out parts that only work inside another component, like "Tab panel".
    pages: ["accordion", "animated-image", "avatar", "badge", "breadcrumb", "button", "callout", "card", "checkbox", "checkbox-group", "code-highlighter", "combobox", "copy-button", "data-grid", "date-input", "date-picker", "dialog", "divider", "drawer", "dropdown", "file-input", "icon", "input", "number-input", "otp-input", "page", "pagination", "progress-bar", "progress-ring", "radio-group", "select", "skeleton", "slider", "spinner", "split-panel", "stepper", "switch", "tab-group", "tag", "textarea", "time-input", "toast", "tooltip"].map((page) => `${page}/`),
    demo: ".code-example-preview",
    // Later examples are hidden so that an opened popup is always the first one.
    css: ".code-example-resizer, .code-example:not(.code-example-anatomy-only) ~ .code-example { display: none !important; } .code-example-preview { padding: 24px !important; } wa-dropdown[open] > [slot=trigger] { opacity: 0 !important; }",
    wait: 1000,
    components: {
      Accordion: { demo: ".code-example-content" },
      "Data grid": { demo: ".code-example-content" },
      Dialog: { open: "click", shot: ".code-example-content wa-dialog, .code-example-content wa-dialog dialog" },
      Drawer: { open: "click", shot: ".code-example-content wa-drawer, .code-example-content wa-drawer dialog" },
      Dropdown: { open: "click", shot: ".code-example-content wa-dropdown, .code-example-content wa-dropdown #menu" },
      Toast: { open: "click", shot: "wa-toast, wa-toast-item" },
      Tooltip: { open: "hover", shot: ".code-example-content wa-tooltip, .code-example-content wa-tooltip [part=popup]" },
    },
    aliases: { "text-area": ["textarea"], table: ["data grid"], alert: ["callout"], tabs: ["tab group"], radio: ["radio group"], checkbox: ["checkbox group"], "progress-bar": ["progress ring"], "text-field": ["number input", "otp input"], "date-picker": ["date input"], "time-picker": ["time input"], "file-upload": ["file input"], "code-block": ["code highlighter"] },
  },
  "nigerian-design-system": {
    docsUrl: "https://www.design.gov.ng/components/",
    allowPaths: ["/components/"],
    demo: ".docs-live-example-card__stage",
    wait: 1000,
    components: {
      // Wider than the example box, which cuts them off.
      ...Object.fromEntries(Object.entries({ "Data table": 1010, Stepper: 900 }).map(([name, width]) => [name, { css: `.docs-live-example-card__stage { box-sizing: border-box; width: ${width}px !important; }` }])),
    },
    aliases: { search: ["search field"], alert: ["banner"], "text-field": ["text input"], "text-area": ["textarea"], "date-picker": ["date input"], switch: ["toggle"] },
  },
  "innovaccer-masala": {
    docsUrl: "https://design.innovaccer.com/components/",
    pages: Object.fromEntries(Object.entries({ "AI button": "AIButton", Avatar: "avatar", "Avatar group": "avatarGroup", Badge: "badges", Breadcrumb: "breadcrumbs", Button: "button", Calendar: "calendar", Card: "card", Checkbox: "checkbox", Chips: "chips", Combobox: "combobox", "Date picker": "datePicker", Dividers: "dividers", Dropdown: "dropdowns", "Empty state": "emptyState", Icon: "icons", "Inline editable fields": "inlineEditableFields", "Interactive card": "interactiveCard", Input: "inputs", Link: "links", "Link button": "linkButton", Listbox: "listbox", Menu: "menu", Message: "message", Modal: "modals", "Navigation horizontal": "navigationHorizontal", "Navigation vertical": "navigationVertical", "Page header": "pageHeaders", Pagination: "pagination", Pills: "pills", "Progress indicators": "progressIndicators", Radio: "radio", Select: "select", "Side sheet": "sidesheet", Slider: "slider", Steppers: "steppers", Switch: "switch", Table: "table", Tabs: "tabs", "Time picker": "timePicker", Toast: "toast", Tooltip: "tooltip" }).map(([name, slug]) => [name, `${slug}/usage/`])),
    demo: ".live-provider",
    // The example card around the demo is narrower than wide demos, and its border would show in the crop.
    css: ".live-provider { box-sizing: border-box; width: 640px; } :has(.live-provider) { border-color: transparent !important; } .overflow-scroll:has(> .live-provider), [class*=Card]:has(.live-provider) { overflow: visible !important; }",
    wait: 1000,
    components: {
      ...narrow(".live-provider", {
        Calendar: [420, ".live-provider > :nth-child(n+3) { display: none !important; }"],
        "Navigation vertical": [320, ".live-provider [class*=MenuItem]:nth-child(n+9) { display: none !important; } .live-provider .vh-75 { height: auto !important; }"],
      }),
      Avatar: { css: ".live-provider { width: 460px !important; } .live-provider .d-flex { flex-wrap: wrap; row-gap: 16px; }" },
      // The picture in this example no longer loads.
      "Empty state": { css: ".live-provider img { display: none !important; }" },
      "Inline editable fields": { open: "click", trigger: "[role=button]" },
      Chips: { demo: ".gatsby-resp-image-wrapper:has(img[alt='with icon on left'])" },
      Dropdown: { open: "click", shot: "[data-test='DesignSystem-Popover']" },
      Card: { demo: ".live-provider:has([class*=Badge])" },
      Icon: { demo: ".gatsby-resp-image-wrapper" },
      "Interactive card": { demo: ".gatsby-resp-image-wrapper:has(img[src*='Custom-interactive-cards'])" },
      Listbox: { demo: ".gatsby-resp-image-wrapper" },
      Menu: { open: "click", shot: "[data-test='DesignSystem-Popover']" },
      Modal: { open: "click", shot: "[data-test='DesignSystem-Modal']" },
      "Side sheet": { open: "click", shot: "[class*='Sidesheet-animation--open']" },
      Tooltip: { open: "hover" },
    },
    aliases: { tag: ["chips", "pills"], divider: ["dividers"], "inline-edit": ["inline editable fields"], alert: ["message"], "navigation-system": ["navigation horizontal", "navigation vertical"], "progress-indicator": ["steppers"], "progress-bar": ["progress indicators"], drawer: ["side sheet"], list: ["listbox"] },
  },
  newskit: {
    docsUrl: "https://newskit.co.uk/components/",
    pages: { "Accordion": "accordion/", "Banner": "banner/", "Breadcrumbs": "breadcrumbs/", "Button": "button/", "Card": "card-composable/", "Checkbox": "checkbox/", "Divider": "divider/", "Drawer": "drawer/", "Flag": "flag/", "Form": "form/", "Grid": "grid-layout/", "Headline": "headline/", "Icons": "icons/", "Image": "image/", "Inline message": "inline-message/", "Link": "link/", "Menu": "menu/", "Modal": "modal/", "Ordered list": "ordered-list/", "Pagination": "pagination/", "Popover": "popover/", "Progress indicator": "progress-indicator/", "Radio button": "radio-button/", "Select": "select/", "Slider": "slider/", "Structured list": "structured-list/", "Switch": "switch/", "Tabs": "tabs/", "Tag": "tag/", "Text area": "text-area/", "Text field": "text-field/", "Title bar": "title-bar/", "Toast": "toast/", "Tooltip": "tooltip/", "Unordered list": "unordered-list/" },
    demo: "#storybook-root > div",
    css: "#storybook-root > div { max-width: 640px; }",
    components: storyPages("https://storybook.newskit.co.uk/", { "Accordion": "accordion--story-accordion-default", "Banner": "banner--story-banner-default", "Breadcrumbs": "breadcrumbs--story-default", "Button": "button--story-button-default", "Card": "cardcomposable--story-default", "Checkbox": "checkbox--story-checkbox-default", "Divider": "divider--story-divider-default", "Drawer": "drawer--story-drawer-default", "Flag": "flag--story-flag-default", "Form": "form--story-form-default", "Grid": "grid-layout--story-responsive-example", "Headline": "headline--story-headline-default", "Icons": "icons--story-default-icons", "Image": "image--story-image-default", "Inline message": "inline-message--story-inline-message-default", "Link": "link--story-link-default", "Menu": "menu--story-menu-default", "Modal": "modal--story-modal-default", "Ordered list": "ordered-list--story-ordered-list-default", "Pagination": "pagination--story-default", "Popover": "popover--story-popover-default", "Progress indicator": "progress-indicator--story-progress-indicator", "Radio button": "radio-button--story-radio-button-default", "Select": "select--story-select-default", "Slider": "slider--story-slider-default", "Structured list": "structured-list--story-structured-list-default", "Switch": "switch--story-switch-default", "Tabs": "tabs--story-tabs-default", "Tag": "tag--story-tag-default", "Text area": "text-area--text-area-sizes", "Text field": "text-field--story-text-field-default", "Title bar": "title-bar--story-title-bar", "Toast": "toast--story-toast-default", "Tooltip": "tooltip--story-tooltip-default", "Unordered list": "unordered-list--story-unordered-list-default" }, "", {
      Drawer: { open: "click", trigger: "button:has-text('Right')", shot: "[role=dialog]" },
      Modal: { open: "click", shot: "[role=dialog]" },
      Popover: { open: "click", shot: "[role=dialog]" },
      Tooltip: { open: "hover", shot: ".Tooltip" },
    }),
    aliases: { badge: ["flag"], alert: ["inline message", "banner"], heading: ["headline"], "progress-indicator": ["progress indicator"], radio: ["radio button"], list: ["structured list", "ordered list", "unordered list"], dialog: ["modal"], icon: ["icons"], "page-header": ["title bar"] },
  },
  "freshworks-crayons": {
    docsUrl: "https://crayons.freshworks.com/components/core/",
    pages: ["accordion", "avatar", "button", "checkbox", "country-phone", "data-table", "datepicker", "file-uploader", "form", "icon", "inline-message", "input", "kebab-menu", "modal", "options-list", "pagination", "pill", "popover", "progress-loader", "radio", "select", "skeleton", "spinner", "tabs", "tag", "textarea", "timepicker", "toast", "toggle", "tooltip"].map((page) => `${page}/`),
    demo: ".preview",
    css: ".seeCode { display: none !important; } .preview { border-color: transparent !important; } .preview:has(fw-tooltip) { padding: 72px 96px 24px !important; } .preview:has(fw-list-options) { min-height: 280px; }",
    wait: 1500,
    components: {
      ...narrow(".preview", {
        Button: [480, ".preview section:nth-child(n+4) { display: none !important; }"],
        Form: [460, "fw-form-control:nth-of-type(n+4) { display: none !important; }"],
        "Progress loader": 420, Tabs: 420, Tag: 360,
        Select: [400, "fw-select:nth-of-type(n+3), fw-select ~ :not(fw-select) { display: none !important; }"],
        Skeleton: [400, "fw-skeleton:nth-of-type(n+4), .preview label:nth-of-type(n+4) { display: none !important; }"],
      }),
      "Kebab menu": { open: "click", trigger: "fw-kebab-menu", shot: "fw-kebab-menu fw-popover .popper-content" },
      Modal: { open: "click", shot: "fw-modal, fw-modal .modal" },
      Toast: { open: "click", shot: "fw-toast, fw-toast-message, fw-toast-message .toast" },
      "Country phone": { demo: ".preview fw-country-phone", css: "fw-country-phone { display: block; width: 420px; min-height: 96px; padding: 8px; }" },
      Input: { demo: ".preview fw-input", css: "fw-input { display: block; width: 320px; padding: 8px; }" },
      "Options list": { open: "click", trigger: "fw-button" },
      Tooltip: { open: "hover", trigger: "fw-button" },
    },
    aliases: { "text-field": ["input", "country phone"], table: ["data table"], "file-upload": ["file uploader"], alert: ["inline message"], "dropdown-menu": ["kebab menu"], dialog: ["modal"], tag: ["pill"], switch: ["toggle"], "progress-bar": ["progress loader"], list: ["options list"], "date-picker": ["datepicker"], "time-picker": ["timepicker"] },
  },
  "backstage-ui": {
    docsUrl: "https://ui.backstage.io/components/",
    pages: ["accordion", "alert", "avatar", "badge", "button", "button-icon", "button-link", "card", "checkbox", "checkbox-group", "combobox", "date-picker", "date-range-picker", "dialog", "empty-state", "grid", "header", "link", "list", "menu", "number-field", "password-field", "plugin-header", "popover", "radio-group", "search-field", "select", "separator", "skeleton", "slider", "status", "switch", "table", "tabs", "tag-group", "text-area-field", "text-field", "toggle-button", "tooltip", "visually-hidden"],
    demo: "[class*=previewContent]",
    css: "[class*=preview] > [class*=_trigger] { display: none !important; } [class*=previewContent], [class*=_preview] { background: #f5f5f5 !important; }",
    // White fields on a light grey page.
    threshold: 4,
    wait: 1000,
    components: {
      Dialog: { open: "click", shot: ".bui-Dialog" },
      Menu: { open: "click", shot: ".bui-MenuPopover" },
      Popover: { open: "click", shot: ".bui-Popover" },
      Tooltip: { open: "hover", shot: ".bui-Tooltip" },
    },
    aliases: { "page-header": ["header", "plugin header"], "text-field": ["number field", "password field"], "text-area": ["text area field"], divider: ["separator"], tag: ["tag group"], radio: ["radio group"], search: ["search field"], "date-picker": ["date range picker"] },
  },
  "arco-design": {
    docsUrl: "https://arco.design/react/en-US/components/",
    pages: ["button", "icon", "link", "divider", "grid", "avatar", "badge", "calendar", "card", "carousel", "collapse", "empty", "image", "list", "popover", "table", "tabs", "tag", "tooltip", "tree", "auto-complete", "checkbox", "date-picker", "form", "input", "input-number", "radio", "select", "slider", "switch", "time-picker", "upload", "alert", "drawer", "message", "modal", "notification", "popconfirm", "progress", "spin", "skeleton", "breadcrumb", "dropdown", "menu", "page-header", "pagination", "steps"],
    demo: ".codebox-wrapper .demo",
    css: ".codebox-wrapper .demo { border-color: transparent !important; }",
    wait: 1000,
    components: {
      ...narrow(".codebox-wrapper .demo", {
        Alert: 400, Collapse: 520, Menu: 640, "Page header": 640, Tabs: 420,
        Table: [600, ".codebox-wrapper .demo :is(th, td, col):nth-child(4), .codebox-wrapper .demo .arco-pagination { display: none !important; }"],
        Divider: [660, ".divider-demo:nth-child(n+2) { display: none !important; }"],
        Steps: [620, ".codebox-wrapper .demo .arco-steps ~ * { display: none !important; }"],
      }),
      Calendar: { demo: ".codebox-wrapper .demo:has(.arco-space)" },
      Drawer: { open: "click", shot: ".arco-drawer" },
      Dropdown: { open: "hover", shot: ".arco-dropdown-menu" },
      Message: { open: "click", shot: ".arco-message" },
      Modal: { open: "click", shot: ".arco-modal" },
      Notification: { open: "click", shot: ".arco-notification" },
      Popconfirm: { open: "click", shot: ".arco-popconfirm-content" },
      Popover: { open: "hover", shot: ".arco-popover-content" },
      Tooltip: { open: "hover", trigger: "span", shot: ".arco-tooltip-content" },
    },
    aliases: { accordion: ["collapse"], "empty-state": ["empty"], combobox: ["auto complete"], "text-field": ["input", "input number"], "file-upload": ["upload"], toast: ["message", "notification"], dialog: ["modal", "popconfirm"], "progress-bar": ["progress"], spinner: ["spin"], "progress-indicator": ["steps"], "dropdown-menu": ["dropdown"] },
  },
  "talend-coral": {
    docsUrl: "https://talend.github.io/ui/main/design-system/",
    pages: { "Accordion": "?path=/docs/navigation-accordion--docs", "Badge": "?path=/docs/messaging-badge--docs", "Breadcrumbs": "?path=/docs/navigation-breadcrumbs--docs", "Button": "?path=/docs/clickable-button--docs", "Button icon": "?path=/docs/clickable-buttonicon--docs", "Card": "?path=/docs/layout-card--docs", "Checkbox": "?path=/docs/form-fields-checkbox--docs", "Combobox": "?path=/docs/form-fields-combobox--docs", "Date": "?path=/docs/form-fields-date--docs", "Divider": "?path=/docs/navigation-divider--docs", "Dropdown": "?path=/docs/clickable-dropdown--docs", "Empty state": "?path=/docs/feedback-emptystate--docs", "File": "?path=/docs/form-fields-file--docs", "Floating drawer": "?path=/docs/navigation-floatingdrawer--docs", "Form": "?path=/docs/form-form--docs", "Icon": "?path=/docs/icons-icon--docs", "Inline editing": "?path=/docs/form-inlineediting--docs", "Inline message": "?path=/docs/messaging-inlinemessage--docs", "Link": "?path=/docs/clickable-link--docs", "Loading": "?path=/docs/feedback-loading--docs", "Message": "?path=/docs/messaging-message--docs", "Modal": "?path=/docs/layout-modal--docs", "Popover": "?path=/docs/messaging-popover--docs", "Radio": "?path=/docs/form-fields-radio--docs", "Rich radio button": "?path=/docs/form-richradiobutton--docs", "Search": "?path=/docs/form-fields-search--docs", "Select": "?path=/docs/form-fields-select--docs", "Skeleton": "?path=/docs/feedback-skeleton--docs", "Status": "?path=/docs/feedback-status--docs", "Stepper": "?path=/docs/navigation-stepper-stepper--docs", "Switch": "?path=/docs/form-switch--docs", "Tabs": "?path=/docs/navigation-tabs--docs", "Tag": "?path=/docs/messaging-tag--docs", "Text": "?path=/docs/form-fields-text--docs", "Textarea": "?path=/docs/form-fields-textarea--docs", "Time": "?path=/docs/form-fields-time--docs", "Toggle switch": "?path=/docs/form-fields-toggleswitch--docs", "Tooltip": "?path=/docs/messaging-tooltip--docs" },
    demo: "#storybook-root",
    // The width limit would cut off an open drawer.
    css: "#storybook-root:not(:has([role=dialog])) { box-sizing: border-box; width: 640px; padding: 24px; }",
    wait: 1000,
    components: storyPages("https://talend.github.io/ui/main/design-system/", { "Accordion": "navigation-accordion--simple-collapsible-panel", "Badge": "messaging-badge--story-badge-value", "Breadcrumbs": "navigation-breadcrumbs--basic", "Button": "clickable-button--primary", "Button icon": "clickable-buttonicon--default", "Card": "layout-card--default-card", "Checkbox": "form-fields-checkbox--basic", "Combobox": "form-fields-combobox--default", "Date": "form-fields-date--date", "Divider": "navigation-divider--default", "Dropdown": "clickable-dropdown--basic", "Empty state": "feedback-emptystate--large", "File": "form-fields-file--file", "Floating drawer": "navigation-floatingdrawer--with-disclosure", "Form": "form-form--default", "Icon": "icons-icon--all-icons", "Inline editing": "form-inlineediting--text", "Inline message": "messaging-inlinemessage--default-demo", "Link": "clickable-link--default", "Loading": "feedback-loading--default", "Message": "messaging-message--default-message-demo", "Modal": "layout-modal--with-disclosure", "Popover": "messaging-popover--default-story", "Radio": "form-fields-radio--basic", "Rich radio button": "form-richradiobutton--default-story", "Search": "form-fields-search--search", "Select": "form-fields-select--select", "Skeleton": "feedback-skeleton--skeleton-paragraph-story", "Status": "feedback-status--successful", "Stepper": "navigation-stepper-stepper--horizontal", "Switch": "form-switch--default", "Tabs": "navigation-tabs--styles", "Tag": "messaging-tag--default", "Text": "form-fields-text--text", "Textarea": "form-fields-textarea--textarea", "Time": "form-fields-time--time", "Toggle switch": "form-fields-toggleswitch--toggle-switch-inline", "Tooltip": "messaging-tooltip--top" }, "", {
      // The icon never loads and leaves a gap.
      Button: { css: "[class*=button__icon] { display: none !important; }" },
      Message: { css: "#storybook-root { width: 1180px !important; }" },
      Dropdown: { open: "click", shot: "[role=menu]" },
      "Floating drawer": { open: "click", shot: "[role=dialog]" },
      Modal: { open: "click", shot: "[role=dialog]" },
      Popover: { open: "click", shot: "[role=dialog]" },
      Tooltip: { open: "hover", shot: "[role=tooltip]" },
    }, ""),
    // The icon pictures do not load in the public docs.
    reject: ["Icon"],
    aliases: { "date-picker": ["date"], "time-picker": ["time"], "text-field": ["text"], "file-upload": ["file"], "dropdown-menu": ["dropdown"], drawer: ["floating drawer"], alert: ["inline message", "message"], dialog: ["modal"], switch: ["toggle switch"], radio: ["rich radio button"], spinner: ["loading"], "progress-indicator": ["stepper"], badge: ["status"] },
  },
  "fremtind-jokul": {
    docsUrl: "https://jokul.fremtind.no/komponenter/",
    pages: ["autosuggest", "breadcrumbs", "button", "card", "checkbox", "checkbox-panel", "chip", "combobox", "date-input", "description-list", "expander", "file-input", "icon-button", "icons", "image", "link", "link-list", "list", "loader", "logo", "menu", "message", "modal", "nav-link", "number-input", "pagination", "popover", "progress-bar", "radio-button", "radio-panel", "search", "segmented-control", "select", "summary-table", "system-message", "table", "tabs", "tag", "text-area", "text-input", "title", "toast", "toggle-switch", "tooltip"],
    // The server answers 500, but the pages open and work.
    ignoreStatus: 500,
    // Each page shows its Storybook example in a frame.
    frame: "iframe[src*='fremtind.github.io']",
    demo: "#storybook-root",
    css: ".jkl-logo { width: 320px; height: auto !important; }",
    wait: 2000,
    components: {
      Toast: { open: "click" },
      ...storyPages("https://fremtind.github.io/jokul/latest/", { Expander: "expander--standalone-in-card", List: "list-ordered-list--ordered-list", Logo: "logo-logo--logo", Menu: "menu-menu--standard", Modal: "modal--bekreft-kansellering", Tooltip: "tooltip--tooltip" }, "", {
        List: { demo: "#storybook-root" },
        Menu: { open: "click", shot: "[role=menu]" },
        // Opens by itself.
        Modal: { shot: ".jkl-modal" },
        Tooltip: { open: "hover", shot: "[role=tooltip]" },
      }, "komponenter-"),
    },
    aliases: { accordion: ["expander"], combobox: ["autosuggest"], tag: ["chip"], "date-picker": ["date input"], "file-upload": ["file input"], icon: ["icons"], alert: ["message", "system message"], dialog: ["modal"], radio: ["radio panel"], checkbox: ["checkbox panel"], switch: ["toggle switch"], table: ["summary table"], spinner: ["loader"], heading: ["title"], list: ["link list", "description list"], "text-field": ["number input", "text input"], tabs: ["segmented control"], "navigation-system": ["nav link"] },
  },
  "wonderflow-wanda": {
    docsUrl: "https://design.wonderflow.ai/get-started/components/",
    pages: ["actions/accordion", "actions/button", "actions/disclosure", "actions/expander", "actions/icon-button", "actions/split-button", "actions/toggle-button", "dialogs/drawer", "dialogs/info-state", "dialogs/modal", "dialogs/popover", "dialogs/snackbar", "dialogs/tooltip", "inputs/autocomplete", "inputs/input-group", "inputs/select", "inputs/selection-controls", "inputs/slider", "inputs/textfield", "layouts/card", "layouts/grid", "layouts/product-card", "layouts/separator", "layouts/table", "loading/circular-progress", "loading/linear-progress", "loading/skeleton", "loading/spinner", "navigation/menu", "navigation/pagination", "navigation/tab", "typography/list", "widgets/avatar", "widgets/chip", "widgets/datetime", "widgets/symbol"],
    demo: "[class*=LiveArea]",
    css: "[class*=LiveArea] { background: #ffffff !important; border-color: transparent !important; } [class*=LiveArea] > [class*=LinearProgress] { flex: none; width: 320px; }",
    wait: 1000,
    components: {
      Drawer: { open: "click", shot: "[class*=drawer_Content]" },
      Modal: { open: "click", shot: "[class*=modal_Container]" },
      Popover: { open: "click" },
      Tooltip: { open: "hover", trigger: "[aria-describedby]", shot: "[role=tooltip]" },
    },
    aliases: { "empty-state": ["info state"], toast: ["snackbar"], combobox: ["autocomplete"], checkbox: ["selection controls"], radio: ["selection controls"], switch: ["selection controls"], "text-field": ["textfield"], divider: ["separator"], "progress-indicator": ["circular progress"], "progress-bar": ["linear progress"], tabs: ["tab"], tag: ["chip"], icon: ["symbol"], dialog: ["modal"], accordion: ["disclosure", "expander"] },
  },
  "instructure-ui": {
    docsUrl: "https://instructure.design/",
    pages: ["Alert", "Avatar", "Badge", "Breadcrumb", "Button", "Calendar", "Checkbox", "CheckboxGroup", "CloseButton", "DateInput2", "DateTimeInput", "Drilldown", "FileDrop", "Grid", "Heading", "IconButton", "Img", "InPlaceEdit", "Link", "List", "Menu", "Modal", "NumberInput", "Pagination", "Pill", "Popover", "ProgressBar", "ProgressCircle", "RadioInputGroup", "RangeInput", "Select", "SideNavBar", "SimpleSelect", "SkeletonLoader", "SourceCodeEditor", "Spinner", "Table", "Tabs", "Tag", "TextArea", "TextInput", "TimeSelect", "ToggleDetails", "Tooltip", "TopNavBar", "Tray"],
    // One script draws every page, so the server answers 404 even though the page is there.
    ignoreStatus: 404,
    demo: "[class*=playground] [class*=preview]",
    wait: 1500,
    components: {
      ...narrow("[class*=playground] [class*=preview]", {
        "Date time input": 460, "Range input": [360, "[class*=preview] > div > div > :nth-child(2) { display: none !important; }"], "Number input": [360, FIELD], Select: [340, FIELD], "Simple select": [340, FIELD], "Time select": [340, FIELD], Tabs: 420, "Text area": [380, FIELD], "Toggle details": 380,
                "Side nav bar": [200, "nav { height: auto !important; } nav li:nth-child(n+6) { display: none !important; }"],
        "Source code editor": [480, "[class*=view-flexItem]:first-child { display: none !important; } .cm-editor { height: 300px !important; }"],
        Table: [420, "[class*=preview] [class*=flex-flex] { display: none !important; }"],
      }),
      Breadcrumb: { css: "[class*=breadcrumb] > li:is(:nth-child(3), :nth-child(4)) { display: none !important; }" },
      Grid: { demo: "[class*=playground] [class*=preview]" },
      "Close button": { demo: "[class*=playground] [class*=preview]:has(h2)", css: "[class*=playground] [class*=preview] { width: 480px !important; }" },
      Menu: { open: "click", shot: "[role=menu]" },
      Modal: { open: "click", shot: "[role=dialog]" },
      Popover: { open: "click" },
      // Another example keeps its tooltip open further down the page.
      Tooltip: { open: "hover", shot: "[class*=contextView__content]:has-text('Hello')" },
      "Top nav bar": { open: "click", shot: "[role=dialog] nav", css: "[role=dialog] nav { width: 700px !important; }" },
      Tray: { open: "click", shot: "[role=dialog]" },
    },
    aliases: { accordion: ["toggle details"], tag: ["pill"], drawer: ["tray"], dialog: ["modal"], image: ["img"], "inline-edit": ["in place edit"], "file-upload": ["file drop"], "date-picker": ["date input2", "date input", "date time input", "calendar"], "time-picker": ["time select"], "code-block": ["source code editor"], skeleton: ["skeleton loader"], "progress-indicator": ["progress circle"], radio: ["radio input group"], slider: ["range input"], "text-field": ["number input", "text input"], "navigation-system": ["side nav bar", "top nav bar"], checkbox: ["checkbox group"] },
  },
  vaadin: {
    docsUrl: "https://vaadin.com/docs/latest/components/",
    pages: ["accordion", "avatar", "badge", "breadcrumbs", "button", "card", "checkbox", "combo-box", "confirm-dialog", "context-menu", "date-picker", "date-time-picker", "details", "dialog", "email-field", "grid", "icons", "list-box", "menu-bar", "multi-select-combo-box", "notification", "number-field", "password-field", "popover", "progress-bar", "radio-button", "select", "side-nav", "slider", "switch", "tabs", "text-area", "text-field", "time-picker", "tooltip", "tree-grid", "upload"],
    demo: ".code-example [class*=_render_]",
    // The theme switch floats over the corner of each example.
    css: "[class*=_topControls_] { display: none !important; } .code-example, .code-example [class*=_render_] { border-color: transparent !important; } [class*=_render_]:has(tooltip-basic-tsx-imported) { min-height: 140px !important; }",
    wait: 2000,
    components: {
      // Leaves out the panel of options beside the card.
      Card: { demo: ".code-example [class*=_render_]:has(card-features-ts-imported)", css: "vaadin-checkbox-group, vaadin-checkbox, vaadin-select { display: none !important; }" },
      "Context menu": { open: "rightclick" },
      // Shown in a frame on the docs page, where it opens by itself.
      Notification: { page: "https://vaadin.com/docs/latest/example?embed=notification-basic-wc.js&import=component/notification/notification-basic.ts,component/notification/react/notification-basic.tsx&theme=lumo", demo: "body", shot: "vaadin-notification-card" },
      Popover: { open: "click" },
      Tooltip: { open: "hover", trigger: "vaadin-text-field" },
    },
    aliases: { table: ["grid", "tree grid"], accordion: ["details"], toast: ["notification"], dialog: ["confirm dialog"], menu: ["menu bar", "context menu"], combobox: ["combo box", "multi select combo box"], "text-field": ["email field", "number field", "password field"], "date-picker": ["date time picker"], icon: ["icons"], list: ["list box"], radio: ["radio button"], "navigation-system": ["side nav"], "file-upload": ["upload"], grid: [] },
  },
  "juspay-blend": {
    docsUrl: "https://blend.juspay.design/docs/components/",
    // V1 pages carry a "will be deprecated soon" notice, so only V2 pages count.
    pages: ["accordion-v2/", "alert-v2/", "avatar-v2/", "breadcrumb-v2/", "button-v2/", "button-group-v2/", "card-v2/", "checkbox-v2/", "drawer-v2/", "menu-v2/", "modal-v2/", "multi-select-v2/", "progress-bar-v2/", "radio-v2/", "search-input-v2/", "sidebar-v2/", "single-select-v2/", "snackbar-v2/", "stepper-v2/", "switch-v2/", "tabs-v2/", "tag-v2/", "tag-group-v2/", "text-area-v2/", "text-input-v2/", "tooltip-v2/", "upload-v2/"],
    demo: "[data-component-preview='true'] > div:first-child",
    // Their docs page gives the straight progress bars no width, so they collapse.
    css: "[data-component-preview] [data-progressbar]:not(:has(svg)) { width: 100%; }",
    wait: 1500,
    components: {
      Drawer: { open: "click", shot: "[data-vaul-overlay], [data-vaul-drawer]" },
      Menu: { open: "click", shot: "[role=menu][data-state=open]" },
      Modal: { open: "click", shot: "#blend-modal-portal > div" },
      Snackbar: { open: "click", shot: "[data-snackbar]" },
      Tooltip: { open: "hover" },
    },
    aliases: { search: ["search input"], select: ["single select", "multi select"], toast: ["snackbar"], "navigation-system": ["sidebar"], "file-upload": ["upload"] },
  },
  ux4g: {
    docsUrl: "https://www.ux4g.gov.in/components/",
    pages: ["button", "checkbox", "aadhaar-input", "input", "otp-input", "pan-card-input", "radio", "search", "toggle", "date-picker", "time-picker", "dropdown", "combobox", "file-upload", "range-slider", "slider", "avatar", "image", "badge", "chip", "tag", "card", "accordion", "divider", "spinner", "progress", "context-alert", "system-alert", "empty-state", "link", "tabs", "breadcrumb", "mega-menu", "pagination", "tooltip", "modal", "drawer", "stepper", "table", "list"],
    demo: "#examples .ux4g-card .ux4g-bg-neutral > div",
    pause: 6000,
    // Wide demos scroll sideways inside their box, which cuts them off.
    css: "#examples .cd-visible-scrollbar, #examples :has(> .cd-visible-scrollbar) { overflow: visible !important; } #examples :has(.cd-visible-scrollbar) { background: #ffffff !important; border-color: transparent !important; box-shadow: none !important; }",
    components: {
      Checkbox: { demo: "#examples .cd-visible-scrollbar > div", css: "#examples .cd-visible-scrollbar > div { box-sizing: border-box; width: 1000px; padding: 24px; position: relative; z-index: 9999; background: #ffffff; }" },
      Dropdown: { open: "click", shot: "#examples [role=menu]", css: "#examples :has([role=menu]) { overflow: visible !important; }" },
      Drawer: { open: "click", shot: ".ux4g-fixed[role=dialog]" },
      "Mega menu": { demo: "#examples .cd-visible-scrollbar > div" },
      Tooltip: { open: "hover" },
    },
    aliases: { tag: ["chip"] },
  },
  "adobe-spectrum": {
    demo: ".playground-preview iframe",
    docsUrl: "https://spectrum.adobe.com/",
    allowPaths: ["/web/rsp/components/"],
    components: {
      "Standard dialog": { open: "click" },
      "Takeover dialog": { open: "click" },
      Toast: { open: "click" },
      Tooltip: { open: "focus" },
    },
  },
  "alibaba-ant-design": {
    demo: ".code-box-demo",
    css: ".code-box-meta { visibility: hidden !important; }",
    allowPaths: ["/components/"],
    components: {
      Drawer: { open: "click", shot: ".ant-drawer-section" },
      Dropdown: { open: "hover", trigger: "a", shot: ".ant-dropdown-menu" },
      Modal: { open: "click", shot: ".ant-modal-container" },
      Tooltip: { open: "hover", trigger: "span", shot: ".ant-tooltip" },
    },
  },
  "braid-design-system": {
    docsUrl: "https://seek-oss.github.io/braid-design-system/components/",
    demo: ".o0m60n0",
    css: ".o0m60n0 { background: #ffffff !important; }",
    // Its demo is a gray placeholder, not a link.
    reject: ["Link"],
    allowPaths: ["/braid-design-system/components/"],
  },
  "github-primer": {
    demo: "[class*='ComponentExample__preview']",
    allowPaths: ["/product/components/"],
    components: {
      "Action menu": { open: "click", shot: "[class*='prc-Overlay-Overlay']" },
      "Confirmation dialog": { open: "click", shot: "[class*='prc-Dialog-Dialog-']" },
      Dialog: { open: "click", shot: "[class*='prc-Dialog-Dialog-']" },
      Tooltip: { open: "hover", shot: "[role=tooltip]" },
    },
  },
  "gov-uk-design-system": {
    demo: "iframe.app-example__frame",
    css: "iframe { resize: none !important; }",
    reject: ["Skip link"],
    docsUrl: "https://design-system.service.gov.uk/components/",
    allowPaths: ["/components/"],
  },
  "hashicorp-helios": {
    // Wireframes or fragments instead of the component.
    reject: ["Tag", "Table", "Advanced table", "Badge"],
    allowPaths: ["/components/"],
    // No demo box on this site. Examples sit loose between paragraphs, as an
    // example row, a single component, or an image of the component.
    demo: "#guidelines > .doc-layout, #guidelines > p img, #guidelines > [class*='hds-']:not(.hds-icon, .hds-text)",
    // The first picture on these pages is a row of small variants.
    components: {
      Accordion: { demo: "#guidelines img[src*='/content-text']", css: "#guidelines img { box-sizing: content-box; padding: 24px; background: #ffffff; }" },
      Dropdown: { demo: "#guidelines img[src*='dropdown-button-chevrons']" },
      Toast: { demo: "#guidelines img[src*='neutral-and-success']" },
    },
  },
  "shopify-polaris": {
    // Shopify's own component pictures, used only for Polaris.
    coversPage: "https://shopify.dev/docs/api/app-home/latest/web-components",
    demo: "img",
    docsUrl: "https://shopify.dev/docs/api/app-home/latest/web-components",
    // Everything except /analytics/, which is a separate add-on library.
    allowPaths: ["/docs/api/app-home/latest/web-components/actions/", "/docs/api/app-home/latest/web-components/feedback-and-status-indicators/", "/docs/api/app-home/latest/web-components/forms/", "/docs/api/app-home/latest/web-components/layout-and-structure/", "/docs/api/app-home/latest/web-components/media-and-visuals/", "/docs/api/app-home/latest/web-components/overlays/", "/docs/api/app-home/latest/web-components/typography-and-content/"],
    // Nearly empty outlines that do not show the component.
    reject: ["Page", "Divider"],
    aliases: { search: ["search field"], "file-upload": ["drop zone"], radio: ["choice list"], tag: ["chip"] },
  },
  mantine: {
    docsUrl: "https://mantine.dev/",
    allowPaths: ["/core/", "/dates/", "/charts/"],
    demo: ".m_a3c6e060",
    components: {
      Dialog: { open: "click", shot: ".mantine-Dialog-root" },
      Drawer: { open: "click", shot: ".mantine-Drawer-content" },
      "Hover card": { open: "hover", shot: ".mantine-HoverCard-dropdown" },
      Menu: { open: "click", shot: ".mantine-Menu-dropdown" },
      Modal: { open: "click", shot: ".mantine-Modal-content" },
      Tooltip: { open: "hover", shot: ".mantine-Tooltip-tooltip" },
    },
  },
  "mesh-design-system": {
    demo: "[class*='CodeBlock_Preview']",
    allowPaths: ["/components/"],
    // The page only shows the paging buttons, not a table.
    reject: ["Table"],
    // The frame leaves a white strip under demos that have their own background.
    components: {
      ...Object.fromEntries(["Alert", "Banner", "Card", "Feature panel", "Product card", "Switch toggle"].map((name) => [name, { demo: "[class*='CodeBlock_Preview'] > :first-child" }])),
      Modal: { open: "click", shot: "dialog > [class*='mds-Wrapper']" },
      Tooltip: { open: "hover", trigger: "svg", shot: "[role=tooltip]" },
    },
  },
  "morningstar-design-system": {
    frame: "iframe.component-page__iframe",
    // The first exhibit is an annotated anatomy diagram, so start after Usage.
    demo: "#usage ~ figure .mdps-exhibit__content",
    // Shown inside a larger screen where something else dominates.
    reject: ["Button", "Avatar"],
    docsUrl: "https://design.morningstar.com/systems/product/components/overview",
    allowPaths: ["/systems/product/components/"],
  },
  vercel: {
    docsUrl: "https://vercel.com/geist/introduction",
    allowPaths: ["/geist/"],
  },
  "visa-product-design-system": {
    visitTwice: true,
    demo: ".code-display iframe",
    css: ".code-display, .checkerboard { background: #ffffff !important; }",
    wait: 3500,
    // Its preview frame is too short and cuts these off.
    reject: ["Banner", "Section message", "Flag"],
    allowPaths: ["/components/"],
    components: {
      ...narrow(".code-display iframe", { Accordion: 380, Combobox: 360, Input: 360, Select: 360, "Content card": 480, Tabs: 520, Table: [520, ".checkerboard { background-image: none !important; }"] }),
      Progress: { page: "https://design.visa.com/angular/version/7.0.0/examples/components/progress/completed-progress-bar", demo: "body", css: "body { box-sizing: border-box; width: 480px; padding: 24px !important; } .checkerboard { background: #ffffff !important; }" },
      Dialog: { open: "click" },
      "Dropdown menu": { open: "click" },
      "Navigation drawer": { open: "click", css: ".code-display iframe { width: 560px !important; height: 460px !important; }" },
      Panel: { open: "click", css: ".code-display iframe { width: 780px !important; }" },
      Tooltip: { open: "hover" },
    },
  },
  "semrush-intergalactic-design-system": {
    demo: ".canvas-runtime",
    components: {
      Breadcrumbs: { css: ".canvas-runtime { width: 480px !important; } :has(> .canvas-runtime) { overflow: visible !important; }" },
      Dropdown: { open: "click", shot: "[data-ui-name='Dropdown.Popper']" },
      Tooltip: { open: "hover", shot: "[data-ui-name='Tooltip.Popper']" },
    },
  },
  // Templates and CSS examples are whole pages, not components.
  nordhealth: {
    demo: ".example-preview",
    allowPaths: ["/components/"],
    // Room for the open menu inside the example box.
    css: ".example-preview:has(nord-dropdown, nord-popout) { min-height: 220px; }",
    components: {
      Resizable: { page: "https://nordhealth.design/playground/iframe.html?viewMode=story&id=components-resizable--overview", demo: "body", css: "body { box-sizing: border-box; width: 760px; padding: 24px !important; }" },
      Dropdown: { open: "click" },
      Popout: { open: "click" },
      Toast: { open: "click", shot: "nord-toast:last-child" },
      Tooltip: { open: "hover" },
    },
    aliases: { tabs: ["tab"], panel: ["resizable"], tooltip: ["popout"] },
  },
  "singapore-government-design-system": {
    // The site itself shows an empty box for these.
    reject: ["Form", "Multi step form"],
    threshold: 6,
    demo: ".interactive-demo [role=tabpanel], .interactive-demo:not(:has([role=tabpanel]))",
    // Each demo ends with a sentence about the chosen variant.
    css: ".interactive-demo [role=tabpanel] > div > p, .interactive-demo > div > p { display: none !important; }",
    components: {
      Divider: { css: ".interactive-demo [role=tabpanel] { width: 360px !important; flex: none !important; }" },
      Drawer: { open: "click", trigger: "sgds-button", shot: "sgds-drawer .drawer-panel, sgds-drawer [role=dialog]" },
      Modal: { demo: ".interactive-demo .portal-modal-preview" },
      Dropdown: { open: "click", trigger: "sgds-button", shot: "sgds-dropdown .dropdown-menu" },
      "Overflow menu": { open: "click", trigger: "sgds-overflow-menu", shot: ".interactive-demo >> nth=0 >> .dropdown-menu" },
      Tooltip: { open: "hover", trigger: "sgds-button", shot: "sgds-tooltip [role=tooltip], sgds-tooltip .tooltip" },
    },
  },
  reshaped: {
    demo: "[class*='ComponentPreview-module'][class*='__root']",
    components: {
      Accordion: { demo: "[class*='ComponentPreview-module'][class*='__root']:has([class*='radius-module'] [aria-expanded])" },
      "Building a dropdown": { open: "click", shot: "[class*='Flyout-module'][class*='__content']" },
      "Context menu": { open: "rightclick", shot: "[class*='Flyout-module'][class*='__content']" },
      "Dropdown menu": { open: "click", shot: "[class*='Flyout-module'][class*='__content']" },
      Modal: { open: "click", shot: "[class*='Overlay-module'] [role=dialog]" },
      Toast: { open: "click", shot: "[class*='Toast-module'][class*='__container']" },
      Tooltip: { open: "hover", shot: "[class*='Flyout-module'][class*='__content']" },
    },
  },
  "shadcn-ui": {
    demo: "[data-slot='preview']",
    components: {
      "Context menu": { open: "rightclick", shot: "[data-slot=context-menu-content]" },
      Dialog: { open: "click", shot: "[data-slot=dialog-content]" },
      Drawer: { open: "click", shot: "[data-slot=drawer-content]" },
      "Dropdown menu": { open: "click", shot: "[data-slot=dropdown-menu-content]" },
      "Hover card": { open: "hover", shot: "[data-slot=hover-card-content]" },
      // The page places this one far below the screen.
      Tooltip: { open: "hover", shot: "[data-slot=tooltip-content]", css: "[data-slot=tooltip-content] { position: fixed !important; inset: 400px auto auto 400px !important; }" },
    },
  },
  "scottish-government-design-system": { demo: ".mg_preview__iframe, .mg_preview__illustration" },
  "gitlab-design-system-pajamas": {
    demo: ".background-example-pattern .live-example-preview",
    css: ".background-example-pattern { background: #ffffff !important; } .live-example-resize-handle, .background-example-pattern::before { display: none !important; } .live-example-preview { padding: 16px !important; } .gl-drawer { left: auto !important; width: 400px !important; }",
    components: {
      Drawer: { open: "click", shot: ".gl-drawer" },
      Modal: { open: "click", shot: ".modal-content" },
      Toast: { open: "click", shot: ".gl-toast, .b-toast .toast" },
      Tooltip: { open: "hover", shot: ".gl-tooltip" },
    },
  },
  shoelace: {
    demo: ".code-preview__preview",
    // A "now Web Awesome" announcement dialog opens on every visit.
    css: "body > sl-dialog, .code-preview__resizer { display: none !important; } .code-preview__preview { border-color: transparent !important; }",
    components: {
      Dialog: { open: "click", trigger: "sl-button", shot: ".code-preview__preview sl-dialog .dialog__panel" },
      Drawer: { open: "click", trigger: "sl-button", shot: ".code-preview__preview sl-drawer .drawer__panel" },
      Dropdown: { open: "click", trigger: "sl-button", shot: ".code-preview__preview sl-menu" },
      Tooltip: { open: "hover", trigger: "sl-button", shot: ".code-preview__preview sl-tooltip .tooltip__body" },
    },
  },
  "u-s-cms-gov-design-system": {
    demo: ".c-storybook-example__iframe",
    components: {
      // The preview frames are too short for these, so take them from the story itself.
      ...storyPages("https://design.cms.gov/storybook/", { Accordion: "accordion--default", Alert: "alert--default", Icon: "icons--available-icons", Radio: "choicelist--default-radio", Table: "table--default" }, "&globals=theme:core", {
        Accordion: { css: CMS_STORY }, Alert: { css: CMS_STORY }, Radio: { css: CMS_STORY },
        Icon: { css: `${CMS_STORY} tbody tr:nth-child(n+7) { display: none; }` },
        Table: { css: `${CMS_STORY} body { width: 1000px !important; } tbody tr:nth-child(n+4) { display: none; }` },
      }, "components-", "body"),
      Drawer: { open: "click" },
      "Modal dialog": { open: "click" },
      Tooltip: { open: "hover", css: ".c-storybook-example__iframe { position: relative; z-index: 9; height: 260px !important; background: #ffffff; }" },
    },
  },
  kolibri: {
    demo: ".preview > div:first-child",
    css: ".preview > div:first-child { padding: 16px !important; } .kol-tooltip__floating { display: none !important; } .kol-modal { width: 480px !important; }",
    allowPaths: ["/docs/components/"],
    components: {
      Dialog: { open: "click", trigger: "kol-button", shot: "kol-dialog dialog[open], kol-modal dialog[open]" },
      Drawer: { open: "click", trigger: "kol-button", shot: "kol-drawer .kol-drawer__wrapper--open" },
      Modal: { open: "click", trigger: "kol-button", shot: "kol-modal dialog[open], kol-dialog dialog[open]" },
    },
  },
  // Visually hidden has nothing to show.
  duet: {
    reject: ["Visually hidden"], demo: ".component-iframe iframe", css: ".component-iframe > :not(iframe), html::after { display: none !important; }",
    components: {
      // The preview frames are too short for these, so open the example itself.
      "Hero area image": { page: "https://www.duetds.com/templates/examples/image-hero-area-template/", demo: "duet-hero" },
      Link: { page: "https://www.duetds.com/components/examples/various-link-style/", demo: "duet-grid" },
      Panel: { page: "https://www.duetds.com/components/examples/panel-in-different-styles/", demo: "duet-grid", css: "duet-panel:nth-child(n+4) { display: none !important; }" },
      "Status icon": { page: "https://www.duetds.com/components/examples/all-varitations/", demo: "table" },
      "Notification drawer": { open: "click" },
      "Popup menu": { open: "click" },
    },
  },
  "aws-cloudscape-design-system": {
    // The box around the demo has its own "Preview" heading and a button.
    demo: "#playground .playground__custom-preview, #playground > div > [class*='awsui_content_']:not(:has(.playground__custom-preview))",
    // Notes about the example itself.
    css: ".playground__custom-preview .system-alert { display: none !important; } .playground__custom-preview { padding: 16px !important; }",
    components: {
      Dropdown: { open: "click", shot: "#playground [class*='awsui_dropdown_'][data-open='true'], [class*='awsui_dropdown-content-wrapper']" },
      Modal: { open: "click", shot: "[role=dialog] [class*='awsui_container_'], [role=dialog] > div" },
      Dialog: { open: "click", shot: "#playground [role=dialog]" },
      "Split panel": { demo: "main [role=tabpanel] img" },
      Tooltip: { open: "hover", shot: "[class*='awsui_container_']:has(> [class*='awsui_container-arrow'])" },
    },
  },
  "zendesk-garden": {
    demo: "[class*='CodeExample___StyledDiv2-']",
    components: {
      // These examples spread several across a wide row.
      Avatar: { demo: "[class*='CodeExample___StyledDiv2-'] [data-garden-id='grid.col']" },
      Spinner: { demo: "[class*='CodeExample___StyledDiv2-'] [data-garden-id='grid.col']" },
      Drawer: { open: "click", shot: "[data-garden-id='modals.drawer_modal']" },
      Menu: { open: "click", shot: "[role=menu]" },
      Modal: { open: "click", shot: "[data-garden-id='modals.modal']" },
      Tooltip: { open: "hover", shot: "[class*='CodeExample___StyledDiv2-'] [role=tooltip]" },
    },
  },
  "nsw-design-system": {
    demo: ".nsw-docs__example",
    // The example box fits tightly, so without room the crop eats into the component.
    css: ".nsw-docs__example { box-sizing: border-box; padding: 24px !important; }",
    components: {
      Grid: { demo: ".nsw-docs__example:has(.nsw-col-lg-4)" },
      "Progress indicator": { css: ".nsw-docs__example { width: 480px !important; }" },
      Dialog: { open: "click", shot: ".nsw-dialog.active .nsw-dialog__wrapper" },
      Tooltip: { demo: ".nsw-docs__example", open: "hover", trigger: ".js-tooltip", shot: ".nsw-tooltip__element.active" },
    },
  },
  // The top demo is a props panel with code; the examples below show the component alone.
  "amplify-ui": {
    demo: ".example", css: ".example-code { display: none !important; }",
    components: {
      Menu: { open: "click", shot: "[role=menu]" },
    },
  },
  patternfly: {
    demo: "[class^='ws-react-']",
    // The example box fits tightly, so without room the crop eats into the component.
    css: "[class^='ws-react-'] { box-sizing: border-box; padding: 24px !important; }",
    components: {
      "About modal": { open: "click", shot: ".pf-v6-c-about-modal-box" },
      ...narrow("[class^='ws-react-']", {
        Accordion: 440, Button: 440, "Catalog tile": 360, "Data list": 440, "Empty state": 460, Grid: 560, "Progress stepper": 420, "Simple file upload": 460, "Simple list": 300,
        "Description list": [360, ".pf-v6-c-description-list__group:nth-child(n+4) { display: none !important; }"],
        "Filter side panel": [260, ".filter-panel-pf-category:nth-child(n+4) { display: none !important; }"],
        Form: [420, ".pf-v6-c-form > :nth-child(n+4):not(:last-child) { display: none !important; }"],
        Menu: [300, ".pf-v6-c-menu ~ div { display: none !important; }"],
        "Multi content card": [440, ".pf-v6-l-flex > .pf-m-flex-1:nth-last-child(1) { display: none !important; }"],
        "Multiple file upload": [440, ".pf-v6-c-check { display: none !important; }"],
        "Notification drawer": [440, ".pf-v6-c-notification-drawer__list-item:nth-child(n+3) { display: none !important; }"],
        Page: [720, ".pf-v6-c-page { height: 440px !important; min-height: 0 !important; }"],
        "Properties side panel": [300, ".properties-side-panel-pf-property:nth-child(n+5) { display: none !important; }"],
        Slider: [420, "[class^='ws-react-'] > :nth-child(n+7) { display: none !important; }"],
        Table: [560, "thead tr > :nth-child(n+5), tbody tr > :nth-child(n+5):not(:last-child), tbody tr:nth-child(n+5) { display: none !important; }"],
        Tabs: [400, ".pf-v6-c-tabs__item:nth-child(n+4), .pf-v6-c-check { display: none !important; }"],
        "Vertical tabs": [300, ".vertical-tabs-pf > li:nth-child(n+3) { display: none !important; }"],
      }),
      Divider: { demo: "#ws-react-c-divider-using-li", css: "[class^='ws-react-'] { width: 320px !important; }" },
      Drawer: { open: "click", css: "[class^='ws-react-'] { width: 600px !important; } .pf-v6-c-drawer__panel { flex-basis: 260px !important; min-width: 0 !important; }" },
      Spinner: { freezeAt: 700 },
      ...Object.fromEntries(["Alert", "Date picker", "Text area", "Text input", "Time picker"].map((name) => [name, { css: "[class^='ws-react-'] { width: 480px !important; }" }])),
      Dropdown: { open: "click", shot: ".pf-v6-c-menu" },
      "Options menu": { open: "click", shot: ".pf-v6-c-menu" },
      Panel: { demo: "#ws-react-c-panel-header-and-footer", css: "[class^='ws-react-'] { width: 480px !important; }" },
      Modal: { open: "click", shot: ".pf-v6-c-modal-box", css: ".pf-v6-c-modal-box { width: 560px !important; }" },
      Tooltip: { open: "hover", shot: ".pf-v6-c-tooltip" },
      "Warning modal": { open: "click", shot: ".pf-v6-c-modal-box" },
    },
  },
  "contentful-forma-36": {
    demo: ".css-1tuyv8s",
    components: {
      Menu: { open: "click", shot: "[role=menu]" },
      Modal: { open: "click", shot: "[data-test-id=cf-ui-modal]" },
      Tooltip: { open: "hover", trigger: "[aria-describedby]", shot: "[role=tooltip]", demo: ".css-1tuyv8s:has(b[aria-describedby])", css: ".css-1tuyv8s p { color: transparent !important; }" },
    },
  },
  // The guide pages only have numbered drawings. The live examples have a page of their own.
  "siemens-ix": {
    demo: "[class*='img_']",
    // White parts on a light gray page.
    threshold: 6,
    css: "body:not(:has(#__docusaurus)) { box-sizing: border-box; width: 640px; padding: 24px !important; }",
    components: ixPages({
      "Application menu": { css: "body { height: 340px !important; overflow: hidden; }" },
      // Shorter, so the last row shows in full.
      Grid: { css: "body { width: 1280px !important; } #grid-container { height: 219px !important; }" },
      Dropdown: { open: "click", trigger: "ix-button", shot: "ix-dropdown" },
      "Dropdown button": { open: "click", trigger: "ix-dropdown-button", shot: "ix-dropdown" },
      "Date dropdown": { open: "click", trigger: "ix-date-dropdown", shot: "ix-dropdown" },
      "Loading modal": { open: "click", trigger: "ix-button", shot: "ix-modal dialog" },
      "Message modal": { open: "click", trigger: "ix-button", shot: "ix-modal dialog" },
      Modal: { open: "click", trigger: "ix-button", shot: "ix-modal dialog" },
      Toast: { open: "click", trigger: "ix-button", shot: "ix-toast:last-of-type" },
      Tooltip: { open: "hover", trigger: "ix-button", shot: "ix-tooltip dialog" },
    }),
  },
  "u-s-web-design-standards": {
    demo: ".site-component-preview .usa-accordion__content",
    components: {
      // Each page shows every variant in one box, so keep the first one or two.
      Accordion: { demo: "#accordion-preview-content", css: "#accordion-preview-content { width: 480px; } #accordion-preview-content > h3, #accordion-preview-content > :nth-child(n+3) { display: none !important; }" },
      "Address form": { css: "#address-form-preview-content fieldset > :nth-child(n+9) { display: none !important; }" },
      Card: { css: "#card-preview-content > h3, #card-preview-content > :nth-child(n+3), #card-preview-content li:nth-child(n+3) { display: none !important; }" },
      Checkbox: { css: "#checkbox-preview-content > h3, #checkbox-preview-content > :nth-child(n+3) { display: none !important; }" },
      "Documentation page": { css: "#documentation-page-preview-content .media__link { max-height: 440px; overflow: hidden; } #documentation-page-preview-content .site-button { display: none !important; }" },
      "File input": { css: "#file-input-preview-content > h3, #file-input-preview-content > :nth-child(n+3) { display: none !important; }" },
      "Landing page": { css: "#landing-page-preview-content .media__link { max-height: 440px; overflow: hidden; } #landing-page-preview-content .site-button { display: none !important; }" },
      "Name form": { css: "#name-form-preview-content form:nth-of-type(n+2) { display: none !important; }" },
      Search: { css: "#search-preview-content > :nth-child(n+5) { display: none !important; } #search-preview-content section { width: 360px; }" },
      Icon: { demo: "#icon-preview-content", css: "#icon-preview-content > [role=region], .icon-example:nth-of-type(n+7) { display: none !important; } #icon-preview-content { width: 532px; }" },
      Modal: { open: "click", trigger: "a.usa-button", shot: ".usa-modal" },
      Tooltip: { open: "hover", shot: ".usa-tooltip__body.is-visible" },
    },
  },
  "just-eat-takeaway-com-pie-design-system": {
    demo: ".c-contentPage-img",
    components: { Divider: { demo: ".c-contentPage-img:has(img[src*='default-label'])" } },
  },
  "michelin-motion": { demo: ".intro img" },
  "dell-design-system": { demo: ".visualCue" },
  cedar: {
    frame: ".storybook-demo__iframe >> #storybook-preview-iframe",
    demo: ".docs-story",
    wait: 1500,
    // The docs frame cuts these off, so take them from the story itself.
    css: "body:not(:has(.docs-story, .storybook-demo__iframe)) { box-sizing: border-box; width: 640px; padding: 48px 24px !important; }",
    components: storyPages("https://rei.github.io/rei-cedar/", {
      Accordion: "accordion--opened", Grid: "grid--three-columns", Modal: "modal--default", Pagination: "pagination--default", Radio: "radio--default",
      Skeleton: "skeleton--card-layout", Table: "table--default", Toast: "toast--default", Tooltip: "tooltip--default",
    }, "", {
      Modal: { open: "click", shot: "[role=dialog]" },
      Skeleton: { css: "body { width: 360px !important; }" },
      Toast: { open: "click" },
      Tooltip: { open: "hover" },
    }, "components-", "body"),
  },
  "nhs-uk-service-manual": {
    demo: ".app-design-example__frame",
    components: {
      "Skip link": { page: "https://service-manual.nhs.uk/design-example/components/skip-link/default", demo: "body", open: "focus", trigger: ".nhsuk-skip-link", shot: ".nhsuk-skip-link" },
    },
  },
  "new-york-state-design-system": {
    demo: ".code-preview__preview",
    css: "html, body { background: #ffffff !important; }",
    components: {
      Modal: { open: "click", trigger: "nys-button", shot: "nys-modal .nys-modal" },
      Tooltip: { open: "hover", trigger: "nys-button", css: ".code-preview__preview { width: 260px !important; background: #ffffff !important; border-color: transparent !important; } .code-preview__resizer { display: none !important; }" },
    },
  },
  "priceline-design-system": {
    demo: ".react-live-preview",
    components: {
      Tooltip: { css: ".react-live-preview { padding: 24px 24px 72px !important; }" },
      Modal: { open: "click", shot: "[role=dialog]", css: "[role=dialog] { box-shadow: 0 2px 12px rgb(0 0 0 / 0.2) !important; }" },
    },
  },
  kontur: {
    demo: ".yt-example",
    components: {
      Modal: { open: "click", shot: "[data-tid=modal-content]" },
      Toast: { open: "click", shot: "[data-tid=ToastView__root]" },
      Tooltip: { open: "click", trigger: "a", shot: "[data-tid=Tooltip__root]" },
    },
  },
  "lemon-squeezy-wedges": {
    demo: ".preview > div:first-child",
    threshold: 4,
    // The dark mode switch floats over the demo.
    css: ".preview > button { display: none !important; }",
    components: {
      "Dropdown menu": { open: "click", shot: "[role=menu]" },
      Tooltip: { open: "hover", trigger: "span", shot: "[data-radix-popper-content-wrapper] > div" },
    },
  },
  "mozilla-protocol": {
    demo: ".Preview-iframe",
    components: {
      Menu: { open: "hover", trigger: "[aria-haspopup=true]" },
      Modal: { open: "click" },
    },
  },
  "denmark-common-design-system": {
    demo: ".component-example",
    components: {
      Modal: { open: "click", shot: "#modal-example .modal-content" },
      Tooltip: { open: "click", shot: ".tooltip, [role=tooltip]" },
    },
  },
  "enigma-boundless": {
    demo: ".demo-section-example",
    // Its example is a YouTube video, which hides the dialog itself.
    reject: ["Dialog"],
    components: {
      Modal: { open: "click", shot: ".b-dialog" },
    },
  },
  "wmca-design-system": { demo: ".wmcads-website-code-example__inner-wrap" },
  "bold-bridge-design-system": {
    demo: ".css-am8j60",
    // Without room below, the bottom border of a field is taken for the border of the box.
    css: ".css-am8j60 { box-sizing: border-box; width: 640px !important; padding: 32px !important; }",
    components: {
      Dropdown: { open: "click", shot: "ul[role=menu]" },
      Modal: { open: "click", shot: "[role=dialog]" },
      Tooltip: { open: "hover", shot: "[role=tooltip]" },
    },
  },
  "welcome-ui": { demo: "[class^='card_body'] > div" },
  "google-material-design": {
    demo: "iframe",
    wait: 1500,
    components: {
      "Buttons floating action button": { page: "https://m2.material.io/inline-tools/fab/", demo: ".stage-transition-container-variant--show" },
    },
  },
  "semi-design": {
    demo: ".liveCodeDemoCenter",
    components: {
      Dropdown: { open: "hover", shot: ".semi-dropdown" },
    },
  },
  "untitled-ui": {
    docsUrl: "https://www.untitledui.com/react/components/",
    pages: { "Avatar": "avatars", "Badge group": "badge-groups", "Badge": "badges", "Button group": "button-groups", "Button": "buttons", "Social button": "social-buttons", "Utility button": "utility-buttons", "Checkbox": "checkboxes", "Context menu": "context-menus", "Dropdown": "dropdowns", "Featured icon": "featured-icons", "Input": "inputs", "Verification code input": "verification-code-inputs", "Progress indicator": "progress-indicators", "Radio button": "radio-buttons", "Radio group": "radio-groups", "Select": "select", "Multi select": "multi-select", "Slider": "sliders", "Tag": "tags", "Textarea": "textareas", "Toggle": "toggles", "Tooltip": "tooltips", "Alert": "alerts", "Breadcrumbs": "breadcrumbs", "Calendar": "calendars", "Card header": "card-headers", "Code snippet": "code-snippets", "Command menu": "command-menus", "Content divider": "content-dividers", "Date picker": "date-pickers", "Empty state": "empty-states", "File uploader": "file-uploaders", "Header navigation": "header-navigations", "Loading indicator": "loading-indicators", "Modal": "modals", "Notification": "notifications", "Page header": "page-headers", "Pagination": "pagination", "Progress steps": "progress-steps", "Section header": "section-headers", "Sidebar navigation": "sidebar-navigations", "Drawer": "drawers", "Table": "tables", "Tabs": "tabs" },
    demo: "[id*='tabpanel-preview']",
    // Full width examples shrink to nothing on a card. Tables and headers need the room.
    css: "[data-handle] { display: none !important; } [id*='tabpanel-preview']:not(:has(table, header)) { width: 640px !important; }",
    wait: 1500,
    components: {
      "Context menu": { open: "rightclick", shot: "[role=menu]" },
      Dropdown: { open: "click", shot: "[role=menu]" },
      Tooltip: { open: "hover", shot: "[role=tooltip]" },
      // These examples sit in frames, and open by themselves.
      "Command menu": { page: "https://www.untitledui.com/react/iframe/command-menus/command-menu-actions", demo: "body", shot: "[role=dialog]" },
      Drawer: { page: "https://www.untitledui.com/react/iframe/drawers/user-settings-menu", demo: "body", shot: "[role=dialog]" },
      Modal: { page: "https://www.untitledui.com/react/iframe/modals/stacked-left-aligned-modal", demo: "[role=dialog]", shot: "[role=dialog]" },
      "Sidebar navigation": { page: "https://www.untitledui.com/react/iframe/sidebar-navigation/sidebar-navigation-simple-demo", demo: "aside" },
    },
    aliases: { badge: ["badge group"], "dropdown-menu": ["dropdown", "context menu"], menu: ["command menu"], icon: ["featured icon"], "text-field": ["input", "verification code input"], "progress-bar": ["progress indicator"], "progress-indicator": ["progress steps"], radio: ["radio button", "radio group"], combobox: ["multi select"], "text-area": ["textarea"], switch: ["toggle"], "date-picker": ["calendar", "date picker"], "code-block": ["code snippet"], divider: ["content divider"], "file-upload": ["file uploader"], "navigation-system": ["header navigation", "sidebar navigation"], spinner: ["loading indicator"], dialog: ["modal"], toast: ["notification"], "page-header": ["page header", "section header"], card: ["card header"] },
  },
  // Its links were copied from the site by hand and are marked "by-hand", so a rebuild keeps them.
  "servicenow-horizon": { demo: "main", skip: "the site refuses automated visits" },
  "astro-uxds": { demo: "main", skip: "component pages now redirect to a sign in page" },
  "adjust-atlas": {
    demo: "main",
    skip: "every link redirects to atlas.adeven.com home",
    docsUrl: "https://atlas.adeven.com/",
    allowPaths: ["/docs/components/", "/docs/patterns/"],
  },
};
