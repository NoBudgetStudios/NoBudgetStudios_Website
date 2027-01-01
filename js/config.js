/* ============================================================
   NoBudgetStudios - the only file you need for everyday changes
   ============================================================ */
window.NBS = {
  // Steam App IDs. Find it in the store link: store.steampowered.com/app/1234567/
  // While an ID is empty, that game shows "Tell me when it's on Steam" instead.
  // Once you add it, the wishlist button and the official Steam widget appear.
  steam: {
    mechanis: "4018410",
    sanctum: "",
    nexus: "",
    vox: "",
    quiver: "",
    convergence: "",
    cards: "",
    bubbles: ""
  },

  // Free demos on Steam: the demo's own App ID. Adds a "Play the free demo" button.
  demo: {
    mechanis: "4104650"
  },

  // Newsletter. The receipt sends its answers to your Google Form, which fills your sheet.
  // The game names on the receipt must match the options of the "Games" question.
  newsletter: {
    form: "1FAIpQLSfSYgZU62lGugPZfwzO7fjFydnL6xQSW04nfwHlU13seBG7pg",
    email: "entry.445256754",
    games: "entry.437506246"
  },

  // Visitor counter: your account name at goatcounter.com. Empty = no counting.
  stats: "nobudgetstudios",

  // Links in the footer. Empty ones stay hidden.
  links: {
    Discord: "",
    YouTube: "",
    TikTok: "",
    Instagram: "",
    X: "",
    "itch.io": "",
    Email: ""            // e.g. "mailto:hello@example.com"
  }
};
