/** Links and contact details that more than one page shows. */
export const MENU = [
  { href: "/classes", label: "Classes" },
  { href: "/schedule", label: "Schedule" },
  { href: "/instructors", label: "Instructors" },
  { href: "/memberships", label: "Memberships" },
  { href: "/about", label: "About" },
  { href: "/visit", label: "Visit" },
] as const;

export const POLICIES = [
  { href: "/privacy", label: "Privacy" },
  { href: "/terms", label: "Terms" },
  { href: "/accessibility", label: "Accessibility" },
] as const;

// .example and 555-01xx are reserved for made-up addresses, so nobody real gets a message.
export const CONTACT = {
  email: "hello@balsa.example",
  phone: "(503) 555-0142",
  phoneHref: "tel:+15035550142",
  address: "12 Balsa Lane, Portland",
  directions: "https://www.openstreetmap.org/#map=13/45.5231/-122.6765",
  timeZone: "America/Los_Angeles",
} as const;
