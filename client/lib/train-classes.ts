export const TRAIN_CLASSES = [
  { code: "AC_CLASS", name: "AC Class" },
  { code: "AC_BERTH", name: "AC Berth" },
  { code: "AC_CHAIR", name: "AC Chair" },
  { code: "NON_AC", name: "Non-AC" },
  { code: "SNIGDHA", name: "Snigdha" },
  { code: "SHOVAN_CHAIR", name: "Shovan Chair" },
  { code: "SHOVON", name: "Shovon" },
  { code: "AC_BATH", name: "AC Bath" },
] as const;

export type TrainClassOption = (typeof TRAIN_CLASSES)[number];

export const SEARCH_CLASS_OPTIONS = [
  { value: "Any class", label: "Any class" },
  ...TRAIN_CLASSES.map((trainClass) => ({
    value: trainClass.code,
    label: trainClass.name,
  })),
];

export function getClassLabel(value: string): string {
  if (!value || value === "Any class") return "Any class";
  const match = TRAIN_CLASSES.find(
    (trainClass) =>
      trainClass.code === value ||
      trainClass.name.toLowerCase() === value.toLowerCase(),
  );
  return match?.name ?? value;
}
