export const ENVIRONMENTS = {
  auro: { name: "AURO", tagline: "Your day, goals and wellbeing", phase: 2,
    planned: ["Reminders", "Water and wellness", "Money", "Career and wishlist"] },
  dmitri: { name: "DMITRI", tagline: "Your college, in order", phase: 3,
    planned: ["Syllabus tracking and lecture file uploads", "Assignments and timetable", "Attendance and marks", "Study planner"] },
  goo: { name: "GOO", tagline: "Study and talk with your people", phase: 4,
    planned: ["Friends and followers", "Activity feed and privacy controls", "Messaging and study rooms (Phase 5)"] },
} as const;

export type EnvironmentKey = keyof typeof ENVIRONMENTS;
