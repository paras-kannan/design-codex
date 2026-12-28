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
  /** The site answers 404 on pages that do exist, because one script draws them all. */
  ignore404?: boolean;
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
    /** Capture only this opened element, with the rest of the page hidden behind it. */
    shot?: string;
    /** Freeze the demo animation at this many milliseconds. */
    freezeAt?: number;
  }>;
};

type Overrides = NonNullable<SiteRule["components"]>;

// Some docs are a Storybook, where every address looks alike. Name each component and give its story id.
const storyDocs = (stories: Record<string, string>) =>
  Object.fromEntries(Object.entries(stories).map(([name, id]) => [name, `index.html?path=/docs/components-${id}--docs`]));

// The same stories on their own page, without the Storybook menus around them.
const storyPages = (base: string, stories: Record<string, string>, suffix: string, extra: Overrides = {}, prefix = "components-", demo?: string): Overrides =>
  Object.fromEntries(Object.entries(stories).map(([name, id]) => [name, { page: `${base}iframe.html?viewMode=story&id=${prefix}${id}${suffix}`, ...(demo && { demo }), ...extra[name] }]));

const MOMENTUM = { Accordion: "accordion-accordion", "App header": "appheader", Avatar: "avatar-avatar", Badge: "badge", Banner: "banner", Button: "button", "Link button": "linkbutton", Calendar: "calendar", Card: "card-card", Checkbox: "checkbox", Chip: "chip-chip", Combobox: "combobox", "Date picker": "datepicker", Dialog: "dialog", "Empty state": "emptystate", Icon: "icon", Input: "input", Link: "link", List: "list", "List box": "listbox", "Menu popover": "menupopover-menupopover", "Number input": "numberinput", "Progress bar": "progressbar", "Progress spinner": "progressspinner", Radio: "radio", "Search field": "searchfield", Select: "select-select", "Side navigation": "sidenavigation-sidenavigation", Skeleton: "skeleton", Slider: "slider", Spinner: "spinner", Stepper: "stepper-stepper", "Tab list": "tablist", Textarea: "textarea", "Time picker": "timepicker", Toast: "toast", Toggle: "toggle", Toggletip: "toggletip", Tooltip: "tooltip" };

export const SITES: Record<string, SiteRule> = {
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
    ignore404: true,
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
      Chips: { demo: ".gatsby-resp-image-wrapper:has(img[alt='with icon on left'])" },
      Dropdown: { open: "click", shot: "[data-test='DesignSystem-Popover']" },
      Card: { demo: ".live-provider:has([class*=Badge])" },
      Icon: { demo: ".gatsby-resp-image-wrapper" },
      "Interactive card": { demo: ".gatsby-resp-image-wrapper" },
      Listbox: { demo: ".gatsby-resp-image-wrapper" },
      Menu: { open: "click", shot: "[data-test='DesignSystem-Popover']" },
      Modal: { open: "click", shot: "[data-test='DesignSystem-Modal']" },
      "Side sheet": { open: "click", shot: "[class*='Sidesheet-animation--open']" },
      Tooltip: { open: "hover" },
    },
    aliases: { tag: ["chips", "pills"], divider: ["dividers"], "inline-edit": ["inline editable fields"], alert: ["message"], "navigation-system": ["navigation horizontal", "navigation vertical"], "progress-indicator": ["steppers"], "progress-bar": ["progress indicators"], drawer: ["side sheet"], list: ["listbox"] },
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
  },
  "alibaba-ant-design": {
    demo: ".code-box-demo",
    css: ".code-box-meta { visibility: hidden !important; }",
    allowPaths: ["/components/"],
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
  },
  "mesh-design-system": {
    demo: "[class*='CodeBlock_Preview']",
    allowPaths: ["/components/"],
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
  },
  "semrush-intergalactic-design-system": { demo: ".canvas-runtime" },
  nordhealth: { demo: ".example-preview" },
  "singapore-government-design-system": { demo: ".interactive-demo" },
  reshaped: { demo: "[class*='ComponentPreview-module'][class*='__root']" },
  "shadcn-ui": { demo: "[data-slot='preview']" },
  "scottish-government-design-system": { demo: ".mg_preview__iframe, .mg_preview__illustration" },
  "gitlab-design-system-pajamas": {
    demo: ".background-example-pattern",
    css: ".background-example-pattern { background: #ffffff !important; }",
  },
  shoelace: {
    demo: ".code-preview__preview",
    // A "now Web Awesome" announcement dialog opens on every visit.
    css: "body > sl-dialog { display: none !important; }",
  },
  "u-s-cms-gov-design-system": { demo: ".c-storybook-example__iframe" },
  kolibri: { demo: ".preview", allowPaths: ["/docs/components/"] },
  duet: { demo: ".component-iframe iframe" },
  "aws-cloudscape-design-system": { demo: "[data-testid='preview']" },
  "zendesk-garden": { demo: "[class*='CodeExample___StyledDiv-']" },
  "nsw-design-system": { demo: ".nsw-docs__example" },
  // The top demo is a props panel with code; the examples below show the component alone.
  "amplify-ui": { demo: ".example", css: ".example-code { display: none !important; }" },
  patternfly: { demo: "[class^='ws-react-']" },
  "contentful-forma-36": { demo: ".css-1tuyv8s" },
  // The live playground sits on a /code tab; the default guide tab has an image.
  "siemens-ix": { demo: "[class*='img_']" },
  "u-s-web-design-standards": { demo: ".site-component-preview .usa-accordion__content" },
  "just-eat-takeaway-com-pie-design-system": { demo: ".c-contentPage-img" },
  "michelin-motion": { demo: ".intro" },
  "dell-design-system": { demo: ".visualCue" },
  cedar: { frame: ".storybook-demo__iframe >> #storybook-preview-iframe", demo: ".docs-story", wait: 1500 },
  "nhs-uk-service-manual": { demo: ".app-design-example__frame" },
  "new-york-state-design-system": { demo: ".code-preview__preview" },
  "priceline-design-system": { demo: ".react-live-preview" },
  kontur: { demo: ".yt-example" },
  "lemon-squeezy-wedges": { demo: ".preview" },
  "mozilla-protocol": { demo: ".Preview-iframe" },
  "denmark-common-design-system": { demo: ".component-example" },
  "enigma-boundless": { demo: ".demo-section-example" },
  "wmca-design-system": { demo: ".wmcads-website-code-example__inner-wrap" },
  "bold-bridge-design-system": { demo: ".css-am8j60" },
  "welcome-ui": { demo: "[class^='card_body'] > div" },
  "google-material-design": { demo: "iframe", wait: 1500 },
  "semi-design": { demo: ".liveCodeDemoCenter" },
  "untitled-ui": { demo: "iframe", skip: "demos are Figma embeds that answer 403 to automated visits" },
  "astro-uxds": { demo: "main", skip: "component pages now redirect to a sign in page" },
  "adjust-atlas": {
    demo: "main",
    skip: "every link redirects to atlas.adeven.com home",
    docsUrl: "https://atlas.adeven.com/",
    allowPaths: ["/docs/components/", "/docs/patterns/"],
  },
};
