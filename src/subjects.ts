export const SUBJECTS = ["Maths", "Physics", "Mobile", "OOP"] as const;

export function isSubject(value: unknown): value is (typeof SUBJECTS)[number] {
  return (
    typeof value === "string" &&
    SUBJECTS.some((subject) => subject === value)
  );
}
