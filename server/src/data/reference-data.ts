// Seed data for the demo railway network.
// Times are 24-hour strings. `dayOffset` is how many days after the journey
// start the train reaches that stop (used for overnight trains).

export type SeedStation = {
  code: string;
  name: string;
  active: boolean;
};

export type SeedStop = {
  station: string;
  arrival?: string;
  departure?: string;
  dayOffset?: number;
};

export type SeedTrainClass = {
  code: string;
  name: string;
  fare: number;
  capacity: number;
  /** Demo baseline of seats already sold. */
  booked: number;
};

export type SeedTrain = {
  code: string;
  name: string;
  active: boolean;
  route: SeedStop[];
  classes: SeedTrainClass[];
  amenities?: string[];
};

export const stations: SeedStation[] = [
  { code: 'DHK', name: 'Dhaka (Kamalapur)', active: true },
  { code: 'DAC', name: 'Dhaka Airport (Biman Bandar)', active: true },
  { code: 'CTC', name: 'Chattogram', active: true },
  { code: 'CXB', name: "Cox's Bazar", active: true },
  { code: 'SYL', name: 'Sylhet', active: true },
  { code: 'RAJ', name: 'Rajshahi', active: true },
  { code: 'KHL', name: 'Khulna', active: true },
  { code: 'BGR', name: 'Bogura', active: true },
  { code: 'CML', name: 'Comilla', active: true },
  { code: 'FEN', name: 'Feni', active: true },
  { code: 'JSR', name: 'Jashore', active: true },
  { code: 'DIN', name: 'Dinajpur', active: true },
  { code: 'RNG', name: 'Rangpur', active: true },
  { code: 'MYM', name: 'Mymensingh', active: true },
];

function cls(
  code: string,
  name: string,
  fare: number,
  capacity: number,
  booked: number,
): SeedTrainClass {
  return { code, name, fare, capacity, booked };
}

// Cox's Bazar corridor (Dhaka -> Chattogram -> Cox's Bazar)
const coxsBazarClasses = (booked: [number, number, number, number]) => [
  cls('SHOVAN_CHAIR', 'Shovan Chair', 495, 100, booked[0]),
  cls('SNIGDHA', 'Snigdha', 1325, 60, booked[1]),
  cls('AC_CHAIR', 'AC Chair', 1500, 40, booked[2]),
  cls('AC_BERTH', 'AC Berth', 1385, 20, booked[3]),
];

export const trains: SeedTrain[] = [
  {
    code: 'PTB',
    name: 'Protibha Express',
    active: true,
    amenities: ['Breakfast'],
    route: [
      { station: 'DHK', departure: '06:15' },
      { station: 'CTC', arrival: '11:55', departure: '12:05' },
      { station: 'CXB', arrival: '14:45' },
    ],
    classes: coxsBazarClasses([22, 18, 36, 20]),
  },
  {
    code: 'ACS',
    name: 'AC Super Express',
    active: true,
    amenities: ['Breakfast', 'Charging point'],
    route: [
      { station: 'DHK', departure: '10:00' },
      { station: 'CTC', arrival: '15:30', departure: '15:40' },
      { station: 'CXB', arrival: '19:05' },
    ],
    classes: coxsBazarClasses([36, 30, 40, 8]),
  },
  {
    code: 'THA',
    name: 'Taha Express',
    active: true,
    amenities: ['Charging point'],
    route: [
      { station: 'DHK', departure: '13:30' },
      { station: 'CTC', arrival: '19:00', departure: '19:10' },
      { station: 'CXB', arrival: '22:35' },
    ],
    classes: coxsBazarClasses([60, 58, 32, 15]),
  },
  {
    code: 'HML',
    name: 'Himachal Express',
    active: true,
    amenities: ['Breakfast'],
    route: [
      { station: 'DHK', departure: '16:45' },
      { station: 'CTC', arrival: '22:00', departure: '22:10' },
      { station: 'CXB', arrival: '01:50', dayOffset: 1 },
    ],
    classes: coxsBazarClasses([45, 42, 34, 17]),
  },
  {
    code: 'CXB',
    name: "Cox's Bazar Express",
    active: true,
    amenities: ['Breakfast', 'Charging point'],
    route: [
      { station: 'DHK', departure: '22:30' },
      { station: 'CTC', arrival: '03:40', departure: '03:50', dayOffset: 1 },
      { station: 'CXB', arrival: '07:20', dayOffset: 1 },
    ],
    classes: [
      ...coxsBazarClasses([20, 35, 30, 13]),
      cls('AC_BATH', 'AC Bath', 2100, 8, 2),
    ],
  },
  {
    code: 'SCK',
    name: 'Shachkati Express',
    active: true,
    route: [
      { station: 'DHK', departure: '23:45' },
      { station: 'CTC', arrival: '05:00', departure: '05:10', dayOffset: 1 },
      { station: 'CXB', arrival: '09:15', dayOffset: 1 },
    ],
    classes: coxsBazarClasses([100, 60, 40, 20]),
  },

  // Dhaka -> Chattogram
  {
    code: 'SUB',
    name: 'Subarna Express',
    active: true,
    amenities: ['Charging point'],
    route: [
      { station: 'DHK', departure: '16:30' },
      { station: 'CTC', arrival: '22:30' },
    ],
    classes: [
      cls('SHOVAN_CHAIR', 'Shovan Chair', 450, 100, 72),
      cls('SHOVON', 'Shovon', 390, 80, 66),
      cls('SNIGDHA', 'Snigdha', 900, 60, 48),
      cls('AC_CHAIR', 'AC Chair', 1100, 40, 36),
      cls('AC_BERTH', 'AC Berth', 1250, 20, 18),
    ],
  },
  {
    code: 'SNB',
    name: 'Sonar Bangla Express',
    active: true,
    amenities: ['Breakfast'],
    route: [
      { station: 'DHK', departure: '07:00' },
      { station: 'CTC', arrival: '12:20' },
    ],
    classes: [
      cls('SHOVAN_CHAIR', 'Shovan Chair', 450, 100, 30),
      cls('SNIGDHA', 'Snigdha', 900, 60, 12),
      cls('AC_CHAIR', 'AC Chair', 1100, 40, 10),
      cls('AC_BERTH', 'AC Berth', 1250, 20, 5),
    ],
  },
  {
    code: 'MNP',
    name: 'Mohanagar Provati',
    active: true,
    amenities: ['Breakfast'],
    route: [
      { station: 'DHK', departure: '07:30' },
      { station: 'CTC', arrival: '13:40' },
    ],
    classes: [
      cls('SHOVAN_CHAIR', 'Shovan Chair', 450, 100, 65),
      cls('SNIGDHA', 'Snigdha', 900, 60, 50),
      cls('AC_CHAIR', 'AC Chair', 1100, 40, 28),
    ],
  },
  {
    code: 'MNG',
    name: 'Mohanagar Godhuli',
    active: true,
    route: [
      { station: 'DHK', departure: '15:30' },
      { station: 'CTC', arrival: '21:40' },
    ],
    classes: [
      cls('SHOVAN_CHAIR', 'Shovan Chair', 450, 100, 40),
      cls('SNIGDHA', 'Snigdha', 900, 60, 22),
      cls('AC_CHAIR', 'AC Chair', 1100, 40, 15),
    ],
  },
  {
    code: 'TUR',
    name: 'Turna Nishitha',
    active: true,
    route: [
      { station: 'DHK', departure: '23:30' },
      { station: 'CTC', arrival: '05:40', dayOffset: 1 },
    ],
    classes: [
      cls('SNIGDHA', 'Snigdha', 950, 60, 20),
      cls('AC_CHAIR', 'AC Chair', 1150, 40, 6),
      cls('AC_BERTH', 'AC Berth', 1300, 20, 2),
    ],
  },

  // Dhaka -> Sylhet
  {
    code: 'PAR',
    name: 'Parabat Express',
    active: true,
    amenities: ['Breakfast'],
    route: [
      { station: 'DHK', departure: '06:40' },
      { station: 'SYL', arrival: '13:20' },
    ],
    classes: [
      cls('SHOVAN_CHAIR', 'Shovan Chair', 455, 100, 50),
      cls('SNIGDHA', 'Snigdha', 920, 60, 30),
      cls('AC_CHAIR', 'AC Chair', 1120, 40, 20),
      cls('AC_BERTH', 'AC Berth', 1260, 20, 10),
    ],
  },
  {
    code: 'JAY',
    name: 'Jayantika Express',
    active: true,
    route: [
      { station: 'DHK', departure: '12:00' },
      { station: 'SYL', arrival: '19:10' },
    ],
    classes: [
      cls('SHOVAN_CHAIR', 'Shovan Chair', 455, 100, 60),
      cls('SNIGDHA', 'Snigdha', 920, 60, 35),
      cls('AC_CHAIR', 'AC Chair', 1120, 40, 30),
      cls('AC_BERTH', 'AC Berth', 1260, 20, 16),
    ],
  },
  {
    code: 'UPA',
    name: 'Upaban Express',
    active: true,
    route: [
      { station: 'DHK', departure: '21:00' },
      { station: 'SYL', arrival: '04:10', dayOffset: 1 },
    ],
    classes: [
      cls('SHOVAN_CHAIR', 'Shovan Chair', 455, 100, 55),
      cls('SNIGDHA', 'Snigdha', 920, 60, 28),
      cls('AC_BERTH', 'AC Berth', 1260, 20, 8),
    ],
  },

  // Dhaka -> Rajshahi
  {
    code: 'SIL',
    name: 'Silk City Express',
    active: true,
    amenities: ['Breakfast'],
    route: [
      { station: 'DHK', departure: '14:45' },
      { station: 'RAJ', arrival: '21:00' },
    ],
    classes: [
      cls('SHOVAN_CHAIR', 'Shovan Chair', 430, 100, 40),
      cls('SNIGDHA', 'Snigdha', 850, 60, 20),
      cls('AC_CHAIR', 'AC Chair', 1050, 40, 12),
      cls('AC_BERTH', 'AC Berth', 1200, 20, 5),
      cls('AC_BATH', 'AC Bath', 1800, 8, 2),
    ],
  },
  {
    code: 'PAD',
    name: 'Padma Express',
    active: true,
    route: [
      { station: 'DHK', departure: '23:00' },
      { station: 'RAJ', arrival: '05:30', dayOffset: 1 },
    ],
    classes: [
      cls('SHOVAN_CHAIR', 'Shovan Chair', 430, 100, 50),
      cls('SNIGDHA', 'Snigdha', 850, 60, 30),
      cls('AC_BERTH', 'AC Berth', 1200, 20, 12),
    ],
  },
  {
    code: 'BAN',
    name: 'Banalata Express',
    active: true,
    route: [
      { station: 'RAJ', departure: '07:00' },
      { station: 'DHK', arrival: '12:40' },
    ],
    classes: [
      cls('SHOVAN_CHAIR', 'Shovan Chair', 430, 100, 48),
      cls('SNIGDHA', 'Snigdha', 850, 60, 26),
      cls('AC_CHAIR', 'AC Chair', 1050, 40, 18),
    ],
  },

  // Dhaka -> Khulna
  {
    code: 'SUN',
    name: 'Sundarban Express',
    active: true,
    amenities: ['Breakfast'],
    route: [
      { station: 'DHK', departure: '08:00' },
      { station: 'KHL', arrival: '15:30' },
    ],
    classes: [
      cls('SHOVAN_CHAIR', 'Shovan Chair', 420, 100, 60),
      cls('SNIGDHA', 'Snigdha', 820, 60, 28),
      cls('AC_CHAIR', 'AC Chair', 1000, 40, 20),
      cls('AC_BERTH', 'AC Berth', 1150, 20, 10),
    ],
  },

  // Dhaka -> Bogura / Dinajpur / Rangpur
  {
    code: 'EKO',
    name: 'Ekota Express',
    active: true,
    route: [
      { station: 'DHK', departure: '09:30' },
      { station: 'BGR', arrival: '13:00', departure: '13:10' },
      { station: 'DIN', arrival: '20:00' },
    ],
    classes: [
      cls('SHOVAN_CHAIR', 'Shovan Chair', 500, 100, 70),
      cls('SHOVON', 'Shovon', 430, 80, 58),
      cls('SNIGDHA', 'Snigdha', 980, 60, 42),
      cls('AC_CHAIR', 'AC Chair', 1200, 40, 30),
      cls('AC_BERTH', 'AC Berth', 1350, 20, 14),
    ],
  },
  {
    code: 'RNG',
    name: 'Rangpur Express',
    active: true,
    route: [
      { station: 'DHK', departure: '21:00' },
      { station: 'BGR', arrival: '00:30', departure: '00:40', dayOffset: 1 },
      { station: 'RNG', arrival: '06:00', dayOffset: 1 },
    ],
    classes: [
      cls('SHOVAN_CHAIR', 'Shovan Chair', 480, 100, 62),
      cls('SNIGDHA', 'Snigdha', 950, 60, 34),
      cls('AC_CHAIR', 'AC Chair', 1150, 40, 22),
      cls('AC_BERTH', 'AC Berth', 1300, 20, 9),
    ],
  },
  {
    code: 'DRU',
    name: 'Drutajan Express',
    active: true,
    route: [
      { station: 'DHK', departure: '20:00' },
      { station: 'BGR', arrival: '23:30', departure: '23:40' },
      { station: 'DIN', arrival: '05:30', dayOffset: 1 },
    ],
    classes: [
      cls('SHOVAN_CHAIR', 'Shovan Chair', 500, 100, 76),
      cls('SNIGDHA', 'Snigdha', 980, 60, 50),
      cls('AC_CHAIR', 'AC Chair', 1200, 40, 35),
      cls('AC_BERTH', 'AC Berth', 1350, 20, 18),
    ],
  },

  // Dhaka -> Comilla / Chattogram
  {
    code: 'CHT',
    name: 'Chattala Express',
    active: true,
    amenities: ['Breakfast'],
    route: [
      { station: 'DHK', departure: '07:15' },
      { station: 'CML', arrival: '10:30', departure: '10:40' },
      { station: 'CTC', arrival: '12:30' },
    ],
    classes: [
      cls('SHOVAN_CHAIR', 'Shovan Chair', 300, 100, 44),
      cls('SNIGDHA', 'Snigdha', 650, 60, 24),
      cls('AC_CHAIR', 'AC Chair', 800, 40, 16),
      cls('AC_BERTH', 'AC Berth', 950, 20, 7),
    ],
  },
];
