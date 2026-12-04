export const navLinks = [
  { label: "Home", href: "#home" },
  { label: "Search Tickets", href: "#search" },
  { label: "Destinations", href: "#destinations" },
  { label: "About", href: "#about" },
  { label: "Contact", href: "#contact" },
];

export const benefits = [
  {
    title: "Seamless booking",
    description:
      "Search, compare and pay for your seat in one place. Your e-ticket lands in your inbox the moment you confirm.",
    icon: "ticket",
  },
  {
    title: "Value for every ticket",
    description:
      "Clear fares, no hidden charges, and the best available seat for your route and budget.",
    icon: "wallet",
  },
] as const;

export const destinations = [
  {
    city: "Dhaka",
    route: "The heart of it all",
    image: "/Photo.png",
  },
  {
    city: "Sylhet",
    route: "Tea gardens & hills",
    image: "/Photo_3.png",
  },
  {
    city: "Chattogram",
    route: "The port city",
    image: "/Photo_4.png",
  },
];

export type DepartureStatus = "On time" | "Delayed" | "Boarding";

export type Departure = {
  train: string;
  number: string;
  time: string;
  platform: string;
  status: DepartureStatus;
};

export const departures: Departure[] = [
  { train: "Padma Express", number: "751", time: "06:10", platform: "03", status: "On time" },
  { train: "Subarna Express", number: "701", time: "08:45", platform: "05", status: "On time" },
  { train: "Paribagh Express", number: "703", time: "11:20", platform: "02", status: "Delayed" },
  { train: "Rajdhani Express", number: "741", time: "16:05", platform: "04", status: "On time" },
  { train: "Kasiabari Express", number: "745", time: "21:30", platform: "01", status: "Boarding" },
];

export const stationStats = [
  { value: "12", label: "Platforms" },
  { value: "300+", label: "Daily trains" },
  { value: "2.5L+", label: "Daily passengers" },
];

export const paymentMethods = [
  { name: "bKash", logo: "/bKash_logo.png", description: "Pay from your bKash wallet" },
  { name: "Nagad", logo: "/Nagad_logo.png", description: "Fast, familiar mobile money" },
  { name: "Rocket", logo: "/Rocket_logo.png", description: "Instant bank transfer" },
];

export const faqs = [
  {
    question: "How early can I book a train ticket?",
    answer:
      "You can book most Bangladesh Railway journeys up to 30 days in advance. Popular routes open early, so booking ahead gives you the best choice of seats.",
  },
  {
    question: "Can I cancel or change my ticket?",
    answer:
      "Yes. Open your booking and follow the cancel or change option. Refunds follow Bangladesh Railway rules and are sent back to your original payment method.",
  },
  {
    question: "Which payment methods do you accept?",
    answer:
      "You can pay with bKash, Nagad, Rocket, or a debit and credit card. Your ticket is confirmed as soon as the payment succeeds.",
  },
  {
    question: "Do I need to collect a physical ticket?",
    answer:
      "No. Your e-ticket has a QR code you can show at the station gate. You can also save it offline on your phone.",
  },
  {
    question: "How do I check live departure times?",
    answer:
      "The live departures board on this page shows the latest platform and status updates for Kamalapur station.",
  },
];

export const footerColumns = [
  {
    title: "Company",
    links: ["About us", "Our story", "Careers", "Newsroom"],
  },
  {
    title: "Support",
    links: ["Help centre", "Contact us", "Cancellations", "Refunds"],
  },
  {
    title: "Explore",
    links: ["Train routes", "Timetable", "Stations", "Travel guides"],
  },
  {
    title: "Legal",
    links: ["Privacy policy", "Terms of use", "Cookie policy"],
  },
];
