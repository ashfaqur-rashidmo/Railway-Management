export type SearchParams = {
  origin: string;
  destination: string;
  date: string;
  class: string;
  passengers: string;
};

export type TrainClassAvailability = {
  code: string;
  name: string;
  fare: number;
  capacity: number;
  availableSeats: number;
  status: "Available" | "Limited" | "Sold out";
};

export type TrainResult = {
  id: string;
  trainNumber: string;
  trainName: string;
  origin: string;
  destination: string;
  originCode: string;
  destinationCode: string;
  date: string;
  departureTime: string;
  arrivalTime: string;
  arrivalDayOffset: number;
  duration: string;
  durationMinutes: number;
  totalSeats: number;
  availableSeats: number;
  minFare: number;
  status: "Available" | "Limited" | "Sold out";
  classes: TrainClassAvailability[];
  amenities: string[];
};

export type SearchResponse = {
  total: number;
  count?: number;
  message?: string;
  search?: {
    origin: string | null;
    destination: string | null;
    originCode: string | null;
    destinationCode: string | null;
    date: string;
    class: string;
  };
  results: TrainResult[];
};

export type SearchTab =
  | "all"
  | "departures"
  | "fare"
  | "limited"
  | "breakfast";
