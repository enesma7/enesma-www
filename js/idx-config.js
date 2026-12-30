/* Public IDX front-end config. Secrets never belong here.
   idxApiBase points at the live Cloudflare Worker.
   demoDataUrl is used only when the Worker is unreachable.
*/
window.ENESMA_IDX_CONFIG = {
  idxApiBase: "https://enesma-idx.enesma.workers.dev",
  crmFavoriteUrl: "https://script.google.com/macros/s/AKfycbzYtmzYv74D0yi0sVy-_JaLDYlNLSU795sqhREsqbGYYU1BEDR5KDAB7Du9Mm0Gp4ba/exec",
  demoDataUrl: "data/idx-demo.json",
  searchPath: "homes/",
  listingPath: "homes/listing/",
  officeName: "ENESMA Realty",
  accuracyEmail: "info@enesmarealty.com",
  leadForm: {
    action: "https://docs.google.com/forms/d/e/1FAIpQLScnrGLUru4eh1LRRIeNZ4RCY7E6qnmARVZS9N7O_hLYfVNDeQ/formResponse",
    fields: {
      name: "entry.938859174",
      phone: "entry.1683481149",
      email: "entry.442064967",
      interest: "entry.1286654471",
      message: "entry.180451720",
      language: "entry.1183309562",
      reach: "entry.102429567",
      consent: "entry.229176321"
    },
    interestValue: "Buying",
    consentValue: "I agree to be contacted by ENESMA Realty about my inquiry."
  },
  map: {
    tiles: "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
    attribution: "&copy; OpenStreetMap",
    center: [34.05, -117.55],
    zoom: 9
  },
  /* Phase 2 microsites set data-idx-agent="<slug>" on <body>
     or pass ?agent=<slug>. IDX core reads that scope and does
     not need a rewrite when /agents/<slug>/ branded search lands. */
  phase2: {
    micrositePath: "agents/{slug}/",
    queryKey: "agent"
  }
};
