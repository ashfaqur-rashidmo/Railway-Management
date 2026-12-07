export const navLinks = [
  { label: "Search trains", href: "/searchTrain" },
  { label: "Popular routes", href: "/destinations" },
  { label: "How it works", href: "/features" },
  { label: "Help", href: "/help" },
];

export const features = [
  {
    title: "Never overbooked",
    description:
      "Every seat is reserved atomically, so two people can never buy the last one.",
    badge: "CHA-23",
    badgeDetail: "Held for you · 09:42",
  },
  {
    title: "Secure payments",
    description:
      "Card and mobile banking payments go through SSLCommerz and are verified on our server.",
    badge: null,
    badgeDetail: null,
    paymentLogos: true,
  },
  {
    title: "Paperless tickets",
    description:
      "Your PNR ticket lives in your account. Print it or show it on your phone.",
    badge: "K7Q2XM",
    badgeDetail: "Sent by SMS and email",
  },
] as const;

export const destinations = [
  {
    city: "Dhaka → Chattogram",
    route: "Subarna, Sonar Bangla · from 5h 10m",
    image: "/Photo.png",
  },
  {
    city: "Dhaka → Cox's Bazar",
    route: "Overnight to the sea · 8h 50m",
    image: "/Photo_2.png",
  },
  {
    city: "Dhaka → Sylhet",
    route: "Through tea country · 6h 40m",
    image: "/Photo_3.png",
  },
  {
    city: "Dhaka → Rajshahi",
    route: "Silk City Express · 6h 15m",
    image: "/Photo_4.png",
  },
];

export type DepartureStatus = "On time" | "Delayed" | "Boarding" | "Sold out" | "Left";

export type Departure = {
  train: string;
  number: string;
  time: string;
  to: string;
  seats: string;
  status: DepartureStatus;
};

export const departures: Departure[] = [
  { train: "Parjatak Express", number: "", time: "06:15", to: "Cox's Bazar", seats: "212 seats", status: "On time" },
  { train: "Parabat Express", number: "", time: "06:40", to: "Sylhet", seats: "88 seats", status: "On time" },
  { train: "Sonar Bangla Express", number: "", time: "07:00", to: "Chattogram", seats: "9 left", status: "Delayed" },
  { train: "Silk City Express", number: "", time: "14:45", to: "Rajshahi", seats: "140 seats", status: "On time" },
  { train: "Subarna Express", number: "", time: "16:30", to: "Chattogram", seats: "Sold out", status: "Sold out" },
  { train: "Cox's Bazar Express", number: "", time: "22:30", to: "Cox's Bazar", seats: "42 seats", status: "On time" },
];

export const stationTabs = ["All", "Chattogram", "Cox's Bazar", "Sylhet", "Rajshahi"];

export const stationStats = [
  { value: "6", label: "Trains today" },
  { value: "212", label: "Seats available" },
  { value: "Updated 2 min ago", label: "Last refreshed" },
];

export const beforeYouBoard = [
  {
    title: "Arrive 30 minutes early",
    description: "Leave time for traffic and the entrance check.",
  },
  {
    title: "Bring ID for every passenger",
    description: "Names on the ticket are matched to an NID, passport or birth certificate.",
  },
  {
    title: "Find your coach",
    description: "Your ticket shows the coach letter (KA, KHA, GA) and seat. Coach plates are on each carriage.",
  },
  {
    title: "Boarding at the Airport?",
    description: "Many trains also stop at Dhaka Airport (Biman Bandar). Your ticket names your boarding station.",
  },
];

export const paymentMethods = [
  {
    category: "Mobile banking",
    description: "Pay from your wallet",
    logos: ["bKash", "Nagad", "Rocket"],
  },
  {
    category: "Cards",
    description: "Visa, Mastercard, Amex",
    logos: ["VISA", "Mastercard", "Amex"],
  },
  {
    category: "Net banking",
    description: "from most Bangladeshi banks, on the same secure page.",
    logos: [],
  },
] as const;

export const paymentLogos = {
  bKash: "/bKash_logo.png",
  Nagad: "/Nagad_logo.png",
  Rocket: "/Rocket_logo.png",
  VISA: "https://upload.wikimedia.org/wikipedia/commons/thumb/5/5e/Visa_Inc._logo.svg/120px-Visa_Inc._logo.svg.png",
  Mastercard:
    "https://upload.wikimedia.org/wikipedia/commons/thumb/2/2a/Mastercard-logo.svg/120px-Mastercard-logo.svg.png",
  Amex: "https://upload.wikimedia.org/wikipedia/commons/thumb/6/65/American_Express_logo_2018.svg/120px-American_Express_logo_2018.svg.png",
};

export const faqs = [
  {
    question: "Is my seat guaranteed once I pay?",
    answer:
      "Yes. Seats are held for you the moment you continue to payment, and we never sell more seats than a class has. If payment fails or you cancel, the seats are released for others.",
    open: true,
  },
  {
    question: "What is a PNR?",
    answer:
      "A PNR (Passenger Name Record) is your booking reference. It appears on your e-ticket and is sent by SMS and email.",
    open: false,
  },
  {
    question: "Which payment methods are supported?",
    answer:
      "You can pay with bKash, Nagad, Rocket, or a debit and credit card. Your ticket is confirmed as soon as the payment succeeds.",
    open: false,
  },
  {
    question: "How many seats can I book at once?",
    answer:
      "You can book up to 4 passengers per booking. Each passenger needs a valid ID for travel.",
    open: false,
  },
  {
    question: "Can I pick my coach and seat number?",
    answer:
      "Yes. During booking you can choose your coach and seat from the live seat map.",
    open: false,
  },
  {
    question: "How can I get real-time help?",
    answer:
      "Chat with RailBondhu AI or email support@railbondhu.com. Help centre is open 24/7.",
    open: false,
  },
];

export const footerColumns = [
  {
    title: "Travel",
    links: ["Search trains", "My bookings", "Create an account"],
  },
  {
    title: "Popular routes",
    links: ["Dhaka → Chattogram", "Dhaka → Cox's Bazar", "Dhaka → Sylhet", "Dhaka → Rajshahi"],
  },
  {
    title: "Help",
    links: ["How it works", "FAQ", "Refund policy"],
  },
  {
    title: "Company",
    links: ["Privacy policy", "Terms of service"],
  },
  {
    title: "Support",
    links: ["RailBondhu AI · 24/7", "Help centre", "support@railbondhu.com"],
  },
] as const;

export const footerSocials = ["Facebook", "Instagram", "YouTube"];
